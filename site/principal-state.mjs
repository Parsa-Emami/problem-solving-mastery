import { addDays,isDate } from './data/calendar.mjs';
import { artifactTypes,budgets,capstoneDeliverables,decisionFields,rubric,trackId } from './data/principal/rules.mjs';
import { capstoneGate,principalExerciseRefs } from './data/curriculum-refs.mjs';

const collections = ['attempts','reviews','reviewAttempts','panelFeedback','artifacts','decisions','drafts'];
const bookId = /^[A-Za-z0-9-]{1,90}$/;
const versionTrack = 'mastery-24';
const entriesLimit = 20_000;
const maxText = 12000;
const object = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const text = (value,limit = maxText) => typeof value === 'string' && value.length <= limit ? value : '';
const time = value => Number.isSafeInteger(value) && value >= 0 ? value : 0;
const integer = (value,min,max) => Number.isInteger(value) && value >= min && value <= max;
const validDate = value => typeof value === 'string' && isDate(value);
const validId = value => typeof value === 'string' && bookId.test(value);
const requirementIds = new Set(capstoneDeliverables.map(item => item.id));

export const emptyPrincipal = () => ({
  settings:{track:versionTrack,budget:25,start:'',updatedAt:0},
  notes:{body:'',updatedAt:0},
  attempts:{},reviews:{},reviewAttempts:{},panelFeedback:{},artifacts:{},decisions:{},drafts:{},
});

export function principalScore(scores) {
  return rubric.reduce((sum,[id,,max]) => sum+(integer(scores?.[id],0,max) ? scores[id] : 0),0);
}

const readScores = (scores,draft) => Object.fromEntries(rubric.map(([id,,max]) => {
  const value = scores?.[id];
  if (draft && (value === '' || value === undefined)) return [id,''];
  if (!integer(value,0,max)) throw Error('Invalid Principal 90 score.');
  return [id,value];
}));

function list(values,valid,max = 30) {
  if (!Array.isArray(values) || values.length > max || values.some(value => !valid(value))) throw Error('Invalid Principal 90 reference.');
  return [...new Set(values)].sort();
}

function readEvidence(raw,draft = false) {
  const confidenceBefore = raw.confidenceBefore;
  const confidenceAfter = raw.confidenceAfter;
  const minutes = raw.minutes;
  const scalar = (value,min,max) => draft && value === '' || integer(value,min,max);
  if (!scalar(confidenceBefore,0,100) || !scalar(confidenceAfter,0,100) || !scalar(minutes,1,600)
      || !integer(raw.hint,0,3) || typeof raw.aided !== 'boolean' || typeof raw.verified !== 'boolean'
      || typeof raw.evidence !== 'string' || raw.evidence.length > maxText
      || !draft && raw.evidence.trim().length < 8) throw Error('Invalid Principal 90 evidence.');
  return {
    updatedAt:time(raw.updatedAt),minutes,confidenceBefore,confidenceAfter,
    hint:raw.hint,aided:raw.aided || raw.hint > 0,verified:raw.verified,repeated:raw.repeated === true,
    evidence:text(raw.evidence),scores:readScores(raw.scores,draft),artifactIds:list(raw.artifactIds,validId,100),
  };
}

function readGroup(group,validate) {
  if (!object(group) || Object.keys(group).length > entriesLimit) throw Error('Invalid Principal 90 records.');
  return Object.fromEntries(Object.entries(group).map(([id,value]) => {
    if (!validId(id) || !object(value)) throw Error('Invalid Principal 90 record.');
    return [id,validate(value,id)];
  }));
}

export function readPrincipal(raw) {
  if (!object(raw) || !object(raw.settings) || !object(raw.notes)) throw Error('Invalid Principal 90 backup.');
  const {track,budget,start} = raw.settings;
  if (![versionTrack,trackId].includes(track) || !budgets.includes(budget) || start !== '' && !validDate(start)
    || typeof raw.notes.body !== 'string' || raw.notes.body.length > maxText) throw Error('Invalid Principal 90 settings.');
  const state = emptyPrincipal();
  state.settings = {track,budget,start,updatedAt:time(raw.settings.updatedAt)};
  state.notes = {body:text(raw.notes.body),updatedAt:time(raw.notes.updatedAt)};
  state.attempts = readGroup(raw.attempts,value => {
    if (!principalExerciseRefs.has(value.exerciseId) || !validDate(value.date)) throw Error('Invalid Principal 90 attempt.');
    return {...readEvidence(value),exerciseId:value.exerciseId,date:value.date,submittedAt:time(value.submittedAt ?? value.updatedAt)};
  });
  function readReview(value,id,legacy) {
    const attempt = Object.hasOwn(state.attempts,value.attemptId) ? state.attempts[value.attemptId] : null;
    const intervals = principalExerciseRefs.get(attempt?.exerciseId);
    const validKey = legacy ? id === value.attemptId+'-'+value.offset : /^review-[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(id);
    if (!intervals || !intervals.includes(value.offset) || !validKey
      || !validDate(value.date) || value.date < addDays(attempt.date,value.offset)) throw Error('Invalid Principal 90 review.');
    return {...readEvidence(value),attemptId:value.attemptId,offset:value.offset,date:value.date};
  }
  state.reviews = readGroup(raw.reviews,(value,id) => readReview(value,id,true));
  state.reviewAttempts = readGroup(raw.reviewAttempts === undefined ? {} : raw.reviewAttempts,(value,id) => readReview(value,id,false));
  state.panelFeedback = readGroup(raw.panelFeedback === undefined ? {} : raw.panelFeedback,value => {
    const attempt = Object.hasOwn(state.attempts,value.attemptId) ? state.attempts[value.attemptId] : null;
    if (attempt?.exerciseId !== capstoneGate || !validDate(value.date) || value.date < attempt.date
      || !Object.hasOwn(reviewerRoles,value.role) || text(value.observation,2000).trim().length < 12
      || text(value.nextAction,2000).trim().length < 12) throw Error('Invalid capstone reviewer feedback.');
    return {attemptId:value.attemptId,date:value.date,updatedAt:time(value.updatedAt),role:value.role,
      observation:value.observation,nextAction:value.nextAction,scores:readScores(value.scores,false)};
  });
  state.artifacts = readGroup(raw.artifacts,value => {
    if (!Object.hasOwn(artifactTypes,value.type) || !text(value.title,140).trim() || text(value.body).trim().length < 8
        || typeof value.verified !== 'boolean' || value.exerciseId !== '' && !principalExerciseRefs.has(value.exerciseId)) throw Error('Invalid Principal 90 artifact.');
    return {
      type:value.type,title:text(value.title,140),body:text(value.body),verified:value.verified,
      exerciseId:value.exerciseId,deliverables:list(value.deliverables,id => requirementIds.has(id)),
      updatedAt:time(value.updatedAt),
    };
  });
  state.decisions = readGroup(raw.decisions,value => {
    const fields = Object.fromEntries(Object.keys(decisionFields).map(key => {
      if (typeof value[key] !== 'string' || value[key].length > maxText) throw Error('Invalid Principal 90 decision.');
      return [key,value[key]];
    }));
    if (!fields.decision.trim() || !fields.context.trim()) throw Error('Invalid Principal 90 decision.');
    return {...fields,updatedAt:time(value.updatedAt)};
  });
  state.drafts = readGroup(raw.drafts,(value,id) => {
    if (!principalExerciseRefs.has(id)) throw Error('Invalid Principal 90 draft.');
    if (value.cleared === true && integer(value.hint,0,3)) {
      return {cleared:true,updatedAt:time(value.updatedAt),hint:value.hint};
    }
    return readEvidence(value,true);
  });
  const evidence = [...Object.values(state.attempts),...Object.values(state.reviews),...Object.values(state.reviewAttempts),...Object.values(state.drafts)];
  if (evidence.some(value => value.artifactIds?.some(id => !Object.hasOwn(state.artifacts,id)))) {
    throw Error('Principal 90 backup references a missing artifact.');
  }
  return state;
}

function latest(a,b) {
  if (!a || !b) return a ?? b;
  if (a.updatedAt !== b.updatedAt) return a.updatedAt > b.updatedAt ? a : b;
  if (a.cleared !== b.cleared) return a.cleared ? a : b;
  return JSON.stringify(a) >= JSON.stringify(b) ? a : b;
}

export function mergePrincipal(a = emptyPrincipal(),b = emptyPrincipal()) {
  const state = {settings:latest(a.settings,b.settings),notes:latest(a.notes,b.notes)};
  for (const group of collections) {
    const ids = [...new Set([...Object.keys(a[group] ?? {}),...Object.keys(b[group] ?? {})])].sort();
    state[group] = Object.fromEntries(ids.map(id => {
      const left = a[group]?.[id];
      const right = b[group]?.[id];
      const winner = latest(left,right);
      if (group === 'attempts' && left && right) {
        const hint = Math.max(left.hint,right.hint);
        return [id,{
          ...winner,hint,aided:left.aided || right.aided || hint > 0,repeated:left.repeated || right.repeated,
          submittedAt:Math.min(left.submittedAt ?? left.updatedAt,right.submittedAt ?? right.updatedAt),
          artifactIds:[...new Set([...left.artifactIds,...right.artifactIds])].sort().slice(0,100),
        }];
      }
      if (group !== 'drafts') return [id,winner];
      const hint = Math.max(left?.hint ?? 0,right?.hint ?? 0);
      return [id,winner.cleared ? {...winner,hint} : {...winner,hint,aided:winner.aided || hint > 0}];
    }));
  }
  return state;
}

export const reviewerRoles = {engineering:'Engineer',operations:'Operations reviewer',product:'Product stakeholder',peer:'Practice peer'};
