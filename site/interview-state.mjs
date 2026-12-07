import { addDays,isDate } from './data/calendar.mjs';
import { interviewExerciseRefs } from './data/curriculum-refs.mjs';
import { budgets } from './data/study-budgets.mjs';

export const reviewOffsets = [1,3,7,14,30];
export const rubric = [
  ['Framing','State the goal, assumptions, invariants and constraints.'],
  ['Correctness','Deliver a correct implementation or coherent decision. Account for failure and boundary cases.'],
  ['Verification','Show relevant tests, measurements, examples or observations.'],
  ['Communication','Explain the approach in English, identify a trade-off and answer a follow-up.'],
];

export const helpOptions = {
  none:'Independent', reference:'Reference or external documentation', hint:'Hint or peer guidance',
  solution:'Saw a solution', ai:'Used AI',
};

export const emptyInterview = () => ({
  settings:{start:'',budget:25,updatedAt:0},attempts:{},reviews:{},gates:{},
});

const uuid = /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/;
const object = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const integer = (value,min,max) => Number.isSafeInteger(value) && value >= min && value <= max;
const text = (value,min,max) => typeof value === 'string' && value.length <= max && value.trim().length >= min;
const when = value => integer(value,1,Number.MAX_SAFE_INTEGER);
const validIds = (values,max) => Array.isArray(values) && values.length <= max
  && new Set(values).size === values.length && values.every(value => typeof value === 'string' && uuid.test(value));

export const score = attempt => attempt.scores.reduce((sum,value) => sum+value*5,0);
export const qualifies = attempt => attempt.help === 'none' && attempt.outcome === 'met' && score(attempt) >= 70;

function readEvidence(value) {
  if (!isDate(value.date) || !when(value.updatedAt) || !integer(value.minutes,1,600)
    || !Object.hasOwn(helpOptions,value.help) || !['met','partial','blocked'].includes(value.outcome)
    || !Array.isArray(value.scores) || value.scores.length !== rubric.length || !value.scores.every(value => integer(value,0,5))
    || !text(value.evidence,12,1800) || !text(value.errorType,0,160) || !text(value.rootCause,0,500)
    || !text(value.knowledgeGap,0,500) || !text(value.repair,0,500) || !text(value.peer,0,700)) {
    throw Error('Invalid interview evidence.');
  }
  if (value.outcome !== 'met' && (!text(value.rootCause,5,500) || !text(value.repair,5,500))) {
    throw Error('Record a cause or hypothesis and a next step for an incomplete result.');
  }
  const {date,updatedAt,minutes,help,outcome,scores,evidence,errorType,rootCause,knowledgeGap,repair,peer} = value;
  return {date,updatedAt,minutes,help,outcome,scores,evidence,errorType,rootCause,knowledgeGap,repair,peer};
}

function readGroup(raw,validate,max = 8000) {
  if (!object(raw) || Object.keys(raw).length > max) throw Error('Invalid Interview Mastery records.');
  return Object.fromEntries(Object.entries(raw).map(([id,value]) => {
    if (!object(value)) throw Error('Invalid Interview Mastery record.');
    return [id,validate(value,id)];
  }));
}

export function readInterview(raw) {
  if (raw === undefined) return emptyInterview();
  if (!object(raw) || !object(raw.settings)) throw Error('Invalid Interview Mastery backup.');
  const {start,budget,updatedAt} = raw.settings;
  if (start !== '' && !isDate(start) || !budgets.includes(budget) || !(updatedAt === 0 || when(updatedAt))) {
    throw Error('Invalid Interview Mastery settings.');
  }
  const attempts = readGroup(raw.attempts,(value,id) => {
    if (!uuid.test(id) || !interviewExerciseRefs.has(value.exerciseId) || typeof value.unfamiliar !== 'boolean') throw Error('Invalid interview attempt.');
    return {...readEvidence(value),exerciseId:value.exerciseId,unfamiliar:value.unfamiliar};
  });
  const reviews = readGroup(raw.reviews,(value,id) => {
    const original = Object.hasOwn(attempts,value.attemptId) ? attempts[value.attemptId] : null;
    if (!uuid.test(id) || !original || !isReviewableKind(interviewExerciseRefs.get(original.exerciseId))
      || !reviewOffsets.includes(value.offset) || value.date < addDays(original.date,value.offset)) throw Error('Invalid interview retest.');
    return {...readEvidence(value),attemptId:value.attemptId,offset:value.offset};
  });
  const gates = readGroup(raw.gates,(value,id) => {
    if (!gateDefinitions.some(gate => gate.id === id) || !when(value.updatedAt) || !text(value.evidence,12,1500)
      || !validIds(value.attemptIds,30) || value.attemptIds.some(id => !Object.hasOwn(attempts,id))) throw Error('Invalid interview gate evidence.');
    return {updatedAt:value.updatedAt,evidence:value.evidence,attemptIds:value.attemptIds};
  },gateDefinitions.length);
  return {settings:{start,budget,updatedAt},attempts,reviews,gates};
}

function latest(current,backup) {
  if (!current || backup.updatedAt > current.updatedAt) return backup;
  if (backup.updatedAt < current.updatedAt) return current;
  return JSON.stringify(backup) > JSON.stringify(current) ? backup : current;
}

export function mergeInterview(current = emptyInterview(),backup = emptyInterview()) {
  const result = emptyInterview();
  result.settings = latest(current.settings,backup.settings);
  for (const group of ['attempts','reviews','gates']) {
    result[group] = {...current[group]};
    for (const [id,value] of Object.entries(backup[group])) result[group][id] = latest(result[group][id],value);
  }
  return result;
}

export const isReviewableKind = kind => !['benchmark','english','mock','capstone'].includes(kind);
const isCoreProject = item => item.kind === 'portfolio' && ['Attestara','KeyHelix','PolicyHelix'].includes(item.title);
const isPeerLoop = (item,attempt) => item.fullLoop && attempt.peer.trim().length >= 12;
const matches = (...kinds) => item => kinds.includes(item.kind);
export const gateDefinitions = [
  {id:'easy',title:'Solve at least 80% of unfamiliar Easy prompts on time',need:5,match:item => item.difficulty === 'Easy',rate:'Easy',threshold:80},
  {id:'medium',title:'Solve at least 70% of unfamiliar Medium prompts on time',need:7,match:item => item.difficulty === 'Medium',rate:'Medium',threshold:70},
  {id:'complexity',title:'Explain time and space complexity from memory',need:1,match:matches('algorithm','coding')},
  {id:'design',title:'Defend a complete system design within 60 minutes',need:1,match:(item,attempt) => (item.kind === 'design' || item.kind === 'mock' && item.topic === 'System design') && attempt.minutes <= 60},
  {id:'backend',title:'Build and verify the independent backend capstone',need:6,match:matches('capstone')},
  {id:'security',title:'Analyze a security control and verify the remediation',need:1,match:matches('security')},
  {id:'review',title:'Complete an independent code review',need:1,match:matches('review')},
  {id:'debugging',title:'Debug unfamiliar code within the assigned time',need:1,match:(item,attempt) => item.kind === 'debugging' && attempt.unfamiliar && attempt.minutes <= item.minutes},
  {id:'portfolio',title:'Defend Attestara, KeyHelix and PolicyHelix in English',need:3,match:isCoreProject},
  {id:'behavioral',title:'Answer naturally with real behavioral examples',need:1,match:matches('behavioral')},
  {id:'change',title:'Handle a changed requirement and explain the response',need:1,match:matches('mock')},
  {id:'loops',title:'Pass three full mock interviews with peer observations',need:3,match:isPeerLoop},
  {id:'limits',title:'Explain the limits of your knowledge and decisions',need:1,match:matches('portfolio','leadership','mock')},
  {id:'pressure',title:'Sustain independent performance under pressure',need:1,match:isPeerLoop},
];
