import { addDays,daysBetween,isDate } from './data/calendar.mjs';
import { artifactTypes,budgets,capstoneDeliverables,competencies,decisionFields,rubric,trackId } from './data/principal/catalog.mjs';
import { capstoneGate,exerciseById,exercises,sections,weeks } from './data/principal/index.mjs';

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
    if (!exerciseById.has(value.exerciseId) || !validDate(value.date)) throw Error('Invalid Principal 90 attempt.');
    return {...readEvidence(value),exerciseId:value.exerciseId,date:value.date,submittedAt:time(value.submittedAt ?? value.updatedAt)};
  });
  function readReview(value,id,legacy) {
    const attempt = Object.hasOwn(state.attempts,value.attemptId) ? state.attempts[value.attemptId] : null;
    const exercise = exerciseById.get(attempt?.exerciseId);
    const validKey = legacy ? id === value.attemptId+'-'+value.offset : /^review-[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(id);
    if (!exercise || !exercise.reviewIntervals.includes(value.offset) || !validKey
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
        || typeof value.verified !== 'boolean' || value.exerciseId !== '' && !exerciseById.has(value.exerciseId)) throw Error('Invalid Principal 90 artifact.');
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
    if (!exerciseById.has(id)) throw Error('Invalid Principal 90 draft.');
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

export function meetsRubric(scores) {
  return principalScore(scores) >= 85 && rubric.every(([id,,max]) => scores[id] >= Math.ceil(max*0.7));
}

export function qualifies(attempt) {
  return attempt?.verified === true && !attempt.aided && !attempt.hint && !attempt.repeated
    && attempt.evidence.trim().length >= 8 && meetsRubric(attempt.scores);
}

export const reviewerRoles = {engineering:'Engineer',operations:'Operations reviewer',product:'Product stakeholder',peer:'Practice peer'};

function compareDate(a,b) {
  return a.date.localeCompare(b.date) || (a.submittedAt ?? a.updatedAt)-(b.submittedAt ?? b.updatedAt) || a.id.localeCompare(b.id);
}

export function hasGateEvidence(result) {
  return Boolean(result?.verified.length && (result.original || result.verified.length >= 2));
}

export function reportPrincipal(state,today,budget = state.settings.budget) {
  const byExercise = new Map();
  const reviews = new Map();
  for (const [id,attempt] of Object.entries(state.attempts)) {
    if (attempt.date > today) continue;
    const group = byExercise.get(attempt.exerciseId) ?? [];
    group.push({...attempt,id});
    byExercise.set(attempt.exerciseId,group);
  }
  for (const group of byExercise.values()) {
    group.sort((a,b) => Number(Boolean(a.repeated))-Number(Boolean(b.repeated)) || compareDate(a,b));
    group.slice(1).forEach(attempt => { attempt.repeated = true; });
  }
  for (const [id,review] of Object.entries({...state.reviews,...state.reviewAttempts})) {
    if (review.date > today) continue;
    const group = reviews.get(review.attemptId) ?? [];
    group.push({...review,id,exerciseId:state.attempts[review.attemptId].exerciseId});
    reviews.set(review.attemptId,group);
  }

  for (const group of reviews.values()) group.sort(compareDate);
  const evidenceByExercise = new Map();
  const due = [];
  for (const [exerciseId,attempts] of byExercise) {
    const item = exerciseById.get(exerciseId);
    const original = attempts.find(qualifies);
    const anchor = original ?? attempts[0];
    let lastDate = anchor.date;
    const verified = [];
    for (const offset of item.reviewIntervals) {
      const entries = reviews.get(anchor.id)?.filter(review => review.offset === offset) ?? [];
      const target = addDays(anchor.date,offset);
      const nextDay = addDays(lastDate,1);
      const date = target > nextDay ? target : nextDay;
      const entry = entries.find(review => review.date >= date && qualifies(review));
      if (entry) {
        verified.push(entry);
        lastDate = entry.date;
      } else {
        const latest = entries.at(-1);
        const retry = latest ? addDays(latest.date,1) : date;
        const eligible = retry > date ? retry : date;
        if (eligible <= today) due.push({item,attemptId:anchor.id,offset,due:eligible,sequence:entries.length+1});
        break;
      }
    }
    const first = attempts[0];
    const independent = original ?? (verified.length >= 2 ? verified[0] : undefined);
    const observed = independent ?? (first.verified && !first.aided && !first.hint && !first.repeated ? first : undefined);
    evidenceByExercise.set(exerciseId,{original,anchor,verified,first,independent,observed});
  }
  due.sort((a,b) => a.due.localeCompare(b.due) || Number(b.item.core)-Number(a.item.core) || a.item.day-b.item.day);
  const selected = exercises.filter(item => item.stretch <= budget);
  const core = exercises.filter(item => item.core);
  const covered = item => evidenceByExercise.has(item.id);
  const artifacts = Object.values(state.artifacts).filter(item => item.verified);
  const deliverables = capstoneDeliverables.map(item => ({
    ...item,count:artifacts.filter(artifact => artifact.deliverables.includes(item.id) && (!item.type || artifact.type === item.type)).length,
  }));
  const documented = deliverables.filter(item => item.count >= item.minimum).length;
  const gate = id => hasGateEvidence(evidenceByExercise.get(id));
  const passed = new Set(weeks.filter(week => gate(week.gate)
    && artifacts.some(artifact => artifact.type === week.artifact && artifact.exerciseId === week.gate)).map(week => week.id));
  const competencyScores = competencies.map(competency => {
    const relevant = core.filter(item => item.competencies.includes(competency.id));
    const outcomes = relevant.map(item => evidenceByExercise.get(item.id)).filter(Boolean);
    const qualified = outcomes.filter(item => item.independent);
    const observed = outcomes.filter(item => item.observed);
    return {...competency,count:qualified.length,total:relevant.length,
      score:Math.round(mean(relevant.map(item => principalScore(evidenceByExercise.get(item.id)?.independent?.scores)))),
      average:observed.length ? Math.round(mean(observed.map(item => principalScore(item.observed.scores)))) : null,
    };
  }).sort((a,b) => a.score-b.score || b.total-a.total || a.title.localeCompare(b.title));

  const assessments = core.filter(item => item.assessment);
  const independentPoints = items => mean(items.map(item => principalScore(evidenceByExercise.get(item.id)?.independent?.scores)));
  const coreRetention = mean(core.map(item => principalScore(evidenceByExercise.get(item.id)?.verified.at(-1)?.scores)));
  const expectedTypes = Object.keys(artifactTypes);
  const artifactCoverage = 100*expectedTypes.filter(type => artifacts.some(item => item.type === type)).length/expectedTypes.length;
  const independent = core.filter(item => evidenceByExercise.get(item.id)?.independent);
  const dimensions = keys => mean(core.map(item => {
    const scores = evidenceByExercise.get(item.id)?.independent?.scores;
    return mean(rubric.filter(([id]) => keys.includes(id)).map(([id,,max]) => 100*(scores?.[id] ?? 0)/max));
  }));
  const implementation = dimensions(['implementation']);
  const tradeoffs = dimensions(['tradeoffs','communication']);
  const quality = dimensions(['measurement']);
  const consistency = 100*independent.filter(item => {
    const evidence = evidenceByExercise.get(item.id);
    return evidence.independent.artifactIds.some(id => state.artifacts[id]?.verified) || evidence.verified.length > 0;
  }).length/core.length;
  const attempts = [...byExercise.values()].flat();
  const calibration = [...evidenceByExercise.values()].filter(({first}) => !first.aided && !first.hint)
    .map(({first}) => Math.abs(first.confidenceBefore-principalScore(first.scores)));
  const capstoneMilestones = core.filter(item => item.domain === 'capstone' && item.id !== capstoneGate);
  const ready = passed.size === weeks.length && gate(sections.at(-2).gate)
    && documented === deliverables.length && capstoneMilestones.every(item => evidenceByExercise.get(item.id)?.independent)
    && gate(capstoneGate);
  const stretch = selected.filter(item => !item.core);
  return {
    byExercise,evidenceByExercise,due,passed,competencyScores,selected,deliverables,documented,ready,
    coreTotal:core.length,coreCompleted:core.filter(covered).length,stretchTotal:stretch.length,stretchCompleted:stretch.filter(covered).length,
    coverage:Math.round(100*core.filter(covered).length/core.length),
    independent:Math.round(independentPoints(core)),retention:Math.round(coreRetention),quality:Math.round(quality),
    artifactCoverage:Math.round(artifactCoverage),calibration:calibration.length ? Math.round(mean(calibration)) : null,
    minutes:attempts.reduce((sum,value) => sum+value.minutes,0)+[...reviews.values()].flat().reduce((sum,value) => sum+value.minutes,0),
    attempts:attempts.sort((a,b) => compareDate(b,a)),
    reviewHistory:[...reviews.values()].flat().sort((a,b) => compareDate(b,a)),
    defenses:byExercise.get(capstoneGate) ?? [],
    panelFeedback:Object.entries(state.panelFeedback).filter(([,item]) => item.date <= today)
      .map(([id,item]) => ({...item,id})).sort((a,b) => compareDate(b,a)),
    mastery:Math.round(.30*independentPoints(assessments)+.20*coreRetention+.20*artifactCoverage+.15*implementation+.10*tradeoffs+.05*consistency),
  };
}

function mean(values) {
  return values.reduce((sum,value) => sum+value,0)/Math.max(1,values.length);
}

export function dailyPlan(state,today,report = reportPrincipal(state,today)) {
  const start = state.settings.start && state.settings.start <= today ? state.settings.start : today;
  const elapsed = daysBetween(start,today)+1;
  const day = Math.min(90,elapsed);
  const milestone = sections.find(section => day <= section.lastDay);
  const eligible = item => item.day <= day && !report.byExercise.has(item.id)
    && item.prerequisites.every(id => report.passed.has(id));
  const competencyScore = item => mean(item.competencies.map(id => report.competencyScores.find(entry => entry.id === id).score));
  const candidates = report.selected.filter(eligible).sort((a,b) => Number(b.core)-Number(a.core)
    || competencyScore(a)-competencyScore(b) || a.day-b.day);
  return {day,milestone,core:candidates.filter(item => item.core).slice(0,2),stretch:candidates.find(item => !item.core),
    blocked:report.selected.filter(item => item.core && item.day <= day && !report.byExercise.has(item.id) && !eligible(item)).length,
    reviews:report.due.slice(0,3),
  };
}

export function availableReview(state,today,attemptId,offset,sequence) {
  return reportPrincipal(state,today).due.some(item => item.attemptId === attemptId && item.offset === offset
    && (sequence === undefined || item.sequence === sequence));
}
