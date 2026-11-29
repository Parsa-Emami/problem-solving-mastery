import { baseline } from './data/baseline.mjs';
import { days } from './data/practice.mjs';
import { levels, phases, reviewIntervals, rubric } from './data/curriculum.mjs';
import { addDays, daysBetween } from './data/calendar.mjs';

export const storageKey = 'problem-solving-mastery.progress.v1';
export const emptyState = () => ({version:1, attempts:{}, gates:{}, reviews:{}});
const validId = /^(?:day-\d{3}|PSM-00-Q\d{2}|transfer-\d{4}-\d{2}-\d{2})$/;
const validDate = value => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(value)) && addDays(value,0) === value;

export function score(values) {
  return rubric.reduce((total, [,max], index) => total + Math.max(0, Math.min(max, Math.trunc(Number(values?.[index]) || 0))), 0);
}

export function rank(value) {
  const index = levels.findLastIndex(([min]) => min <= value);
  return index < 0 ? 'Unrated' : 'L' + index + ' · ' + levels[index][1];
}

export function independent(attempt) {
  return attempt?.completed === true && attempt.accepted === true && attempt.help === 'none' && score(attempt.rubric) >= 85;
}

export function readState(raw) {
  if (!raw || raw.version !== 1 || typeof raw.attempts !== 'object' || !raw.attempts || Array.isArray(raw.attempts)
      || !raw.gates || typeof raw.gates !== 'object' || !raw.reviews || typeof raw.reviews !== 'object') throw Error('Invalid progress backup.');
  const state = emptyState();
  for (const [id, attempt] of Object.entries(raw.attempts)) {
    if (!validId.test(id) || !attempt || !validDate(attempt.date)) continue;
    if (id.startsWith('transfer-') && !validDate(id.slice(9))) continue;
    const help = ['none','hint1','hint2','hint3','hint4','solution'].includes(attempt.help) ? attempt.help : 'solution';
    state.attempts[id] = {
      date: attempt.date, updatedAt: Number.isFinite(attempt.updatedAt) ? attempt.updatedAt : 0,
      minutes: Math.max(0, Math.min(600, Number(attempt.minutes) || 0)),
      rubric: rubric.map(([,max], index) => Math.max(0, Math.min(max, Math.trunc(Number(attempt.rubric?.[index]) || 0)))),
      help, accepted: attempt.accepted === true, completed: attempt.completed === true,
      notes: typeof attempt.notes === 'string' ? attempt.notes.slice(0,12000) : '',
    };
  }
  for (const phase of phases) {
    const gate = raw.gates[phase.id];
    if (gate && validId.test(gate.attempt) && typeof gate.evidence === 'string') {
      state.gates[phase.id] = {
        attempt: gate.attempt, evidence: gate.evidence.slice(0,12000), updatedAt: Number.isFinite(gate.updatedAt) ? gate.updatedAt : 0,
        additional: Array.isArray(gate.additional) ? [...new Set(gate.additional.filter(id=>validId.test(id)))].slice(0,20) : [],
      };
    }
  }
  for (const id of Object.keys(state.attempts)) {
    if (!Array.isArray(raw.reviews[id])) continue;
    state.reviews[id] = [...new Set(raw.reviews[id].filter(offset => reviewIntervals.includes(offset)))];
  }
  return state;
}

export function mergeState(current, backup) {
  const result = emptyState();
  for (const group of ['attempts','gates']) {
    for (const entry of [current,backup]) {
      for (const [id,value] of Object.entries(entry[group])) {
        if (!result[group][id] || value.updatedAt >= result[group][id].updatedAt) result[group][id] = value;
      }
    }
  }
  for (const id of Object.keys(result.attempts)) {
    const attemptsMatch = current.attempts[id]?.date === backup.attempts[id]?.date;
    result.reviews[id] = attemptsMatch
      ? [...new Set([...(current.reviews[id] ?? []), ...(backup.reviews[id] ?? [])])]
      : (result.attempts[id] === current.attempts[id] ? current.reviews[id] : backup.reviews[id]) ?? [];
  }
  return result;
}

export function gateStatus(state, phase) {
  const gate = state.gates[phase.id];
  const index = phases.indexOf(phase);
  const day = days.find(item=>item.id === gate?.attempt);
  const evidence = gate?.evidence?.trim();
  if (!evidence || day?.phase !== index || day.number !== 6 || !independent(state.attempts[day.id])) return false;
  if (index === 0) return baseline.every(prompt => state.attempts[prompt.id]?.completed && state.attempts[prompt.id]?.help === 'none');
  if (index !== 15) return true;
  const panel = [day.id,...gate.additional].map(id=>days.find(item=>item.id===id)).filter(item=>item?.phase===15);
  return new Set(panel.map(item=>item.id)).size >= 3 && new Set(panel.map(item=>item.week)).size >= 2
    && panel.every(item=>independent(state.attempts[item.id]));
}

export function metrics(state, today) {
  const required = days.filter(day=>day.number !== 7);
  const completed = required.filter(item=>state.attempts[item.id]?.completed).length;
  const gradedBaseline = baseline.filter(prompt=>state.attempts[prompt.id]?.completed && state.attempts[prompt.id]?.help === 'none');
  const passed = phases.filter(phase=>gateStatus(state,phase)).length;
  const practiceDays = new Set(Object.values(state.attempts).filter(item=>item.completed).map(item=>item.date));
  let streak = 0;
  let cursor = practiceDays.has(today) ? today : addDays(today,-1);
  while (practiceDays.has(cursor)) { streak++; cursor = addDays(cursor,-1); }
  const finalGate = state.gates[phases.at(-1).id];
  const panel = finalGate && [...new Set([finalGate.attempt,...finalGate.additional])].filter(id=>days.some(item=>item.id===id && item.phase===15));
  return {
    total:required.length, completed, percent: Math.round(1000*completed/required.length)/10, passed, streak,
    baseline:gradedBaseline.length, baselineScore:gradedBaseline.length === baseline.length
      ? Math.round(gradedBaseline.reduce((total,item)=>total+score(state.attempts[item.id].rubric),0)/baseline.length) : null,
    independent: Object.values(state.attempts).filter(independent).length,
    mastery: passed === phases.length && panel?.length >= 3
      ? Math.floor(panel.reduce((total,id)=>total+score(state.attempts[id].rubric),0)/panel.length) : null,
  };
}

export function dueReviews(state, today) {
  return Object.entries(state.attempts).filter(([,attempt])=>attempt.completed).flatMap(([id,attempt])=>{
    const next = reviewIntervals.find(offset=>!state.reviews[id]?.includes(offset));
    if (!next || daysBetween(attempt.date,today)<next) return [];
    return [{id,offset:next,due:addDays(attempt.date,next)}];
  }).sort((first,second)=>first.due.localeCompare(second.due));
}
