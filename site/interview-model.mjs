import { addDays,daysBetween } from './data/calendar.mjs';
import { benchmarks,byId,exercises,schedules } from './data/interview/index.mjs';
import { gateDefinitions,isReviewableKind,qualifies,reviewOffsets,score } from './interview-state.mjs';

export { emptyInterview,gateDefinitions,helpOptions,mergeInterview,qualifies,readInterview,reviewOffsets,rubric,score } from './interview-state.mjs';

export const isReviewable = item => isReviewableKind(item.kind);

export const reviewPrompts = [
  'Explain the approach from memory. Give two boundary cases and why they matter.',
  'Redo the core work from a blank file with a different example and state the invariant.',
  'Change one major constraint or input shape and solve the variant from scratch. Explain the choice.',
  'Run a timed retest on a fresh example with at least one changed assumption.',
  'Rehearse this aloud as an interview. Ask for a changed requirement or choose one before starting.',
];

export const dayOf = (state,today) => state.settings.start ? Math.max(1,Math.min(90,daysBetween(state.settings.start,today)+1)) : 1;

export function checkpointAvailable(state,item,today) {
  if (!state.settings.start) return false;
  const day = schedules.get(state.settings.budget).find(day => day.items.some(task => task.id === item.id));
  return today >= addDays(state.settings.start,day.day-1);
}

const chronology = (a,b) => a[1].date.localeCompare(b[1].date) || a[1].updatedAt-b[1].updatedAt || a[0].localeCompare(b[0]);

export function firstAttempts(state) {
  const first = new Map();
  for (const entry of Object.entries(state.attempts).sort(chronology)) {
    const [,attempt] = entry;
    if (!first.has(attempt.exerciseId)) first.set(attempt.exerciseId,entry);
  }
  return first;
}

export function dueReviews(state,today,first = firstAttempts(state)) {
  const history = Map.groupBy(Object.values(state.reviews),review => review.attemptId);
  const due = [];
  for (const [exerciseId,[attemptId,attempt]] of first) {
    const exercise = byId.get(exerciseId);
    if (!isReviewable(exercise)) continue;
    const entries = history.get(attemptId) ?? [];
    if (entries.some(review => review.date >= today)) continue;
    for (const [index,offset] of reviewOffsets.entries()) {
      const date = addDays(attempt.date,offset);
      if (date > today) break;
      if (entries.some(review => review.offset === offset && qualifies(review))) continue;
      due.push({exercise,attemptId,offset,date,prompt:reviewPrompts[index]});
      break;
    }
  }
  return due.sort((a,b) => a.date.localeCompare(b.date) || a.exercise.id.localeCompare(b.exercise.id));
}

export function benchmarksReport(first) {
  return benchmarks.map(form => {
    const independent = form.map(item => first.get(item.id)?.[1]).map(attempt =>
      attempt?.unfamiliar && attempt.help === 'none' ? score(attempt) : null);
    const recorded = form.filter(item => first.has(item.id)).length;
    const rated = independent.filter(value => value !== null);
    return {
      day:form[0].checkpoint,recorded,rated:rated.length,skills:independent,
      score:rated.length === form.length ? Math.round(rated.reduce((sum,value) => sum+value,0)/form.length) : null,
    };
  });
}

const onTime = (attempt,item) => qualifies(attempt) && attempt.minutes <= item.minutes;
const counts = (first,difficulty) => {
  const sample = [...first.values()].map(([,attempt]) => [attempt,byId.get(attempt.exerciseId)])
    .filter(([attempt,item]) => item.kind === 'algorithm' && item.difficulty === difficulty && attempt.unfamiliar);
  const passed = sample.filter(([attempt,item]) => onTime(attempt,item)).length;
  return {passed,total:sample.length,percent:sample.length ? Math.round(100*passed/sample.length) : null};
};

export function interviewReport(state) {
  const first = firstAttempts(state);
  const attempts = Object.values(state.attempts);
  const eligible = [...Object.entries(state.attempts).filter(([,attempt]) => qualifies(attempt))]
    .map(([id,attempt]) => ({id,attempt,item:byId.get(attempt.exerciseId)})).reverse();
  const rate = {Easy:counts(first,'Easy'),Medium:counts(first,'Medium')};
  const gates = gateDefinitions.map(gate => {
    const evidence = state.gates[gate.id];
    const available = eligible.filter(({item,attempt}) => gate.match(item,attempt));
    const linked = new Set(available.filter(({id}) => evidence?.attemptIds.includes(id)).map(({item}) => item.id)).size;
    const sample = rate[gate.rate];
    const passesRate = !sample || sample.total >= gate.need && sample.passed*100 >= sample.total*gate.threshold;
    return {...gate,evidence,available,passed:Boolean(evidence && passesRate && linked >= (gate.rate ? 1 : gate.need))};
  });
  const totals = Object.fromEntries(Object.entries(Object.groupBy(eligible,entry => entry.item.kind)).map(([kind,items]) =>
    [kind,new Set(items.map(entry => entry.item.id)).size]));
  totals.mock = new Set(eligible.filter(({item}) => item.fullLoop).map(({item}) => item.id)).size;
  totals.capstone = totals.capstone === exercises.filter(item => item.kind === 'capstone').length ? 1 : 0;
  return {
    first,eligible,totals,rate,gates,benchmarks:benchmarksReport(first),
    aided:attempts.filter(attempt => attempt.help !== 'none').length,
    ai:attempts.filter(attempt => attempt.help === 'ai').length,
    reviewPasses:Object.values(state.reviews).filter(qualifies).length,
  };
}
