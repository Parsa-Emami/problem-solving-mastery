import {readChecks} from './guide/retention.mjs';
import {readEurope} from './europe-state.mjs';
import {readReviews} from './review-state.mjs';
import { readTransfer } from './transfer-state.mjs';
import { readEngineering,readRoles } from './engineering-state.mjs';
import { readField } from './field-state.mjs';
import { readCases } from './case-state.mjs';
import { readPlan } from './plan-state.mjs';
import { baseline } from './data/baseline.mjs';
import { days } from './data/practice.mjs';
import { levels, phases, reviewIntervals, rubric } from './data/curriculum.mjs';
import { mergeCalibration,readCalibration } from './calibration-model.mjs';
import { emptySpecializations,mergeSpecializations,readSpecializations } from './specialization-state.mjs';
import { emptyDevops,mergeDevops,readDevops } from './devops-state.mjs';
import { emptyInterview,mergeInterview,readInterview } from './interview-state.mjs';
import { emptyPrincipal, mergePrincipal, readPrincipal } from './principal-state.mjs';
import { addDays, isDate, releaseFor } from './data/calendar.mjs';

export const legacyStorageKey = 'problem-solving-mastery.progress.v1';
export const storageKey = 'problem-solving-mastery.progress.v2';
export const helpOptions = ['none','hint1','hint2','hint3','hint4','reference','solution'];
export const coreDays = days.filter(day => day.number !== 7);
const exercises = new Map([...baseline, ...days].map(item => [item.id, item]));
const groups = ['attempts', 'gates', 'reviews', 'reviewEntries', 'drafts'];
const record = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const shortText = value => typeof value === 'string' ? value.slice(0,12000) : '';
const timestamp = value => Number.isFinite(value) && value >= 0 ? value : 0;
const minMax = (value,max) => Math.max(0,Math.min(max,Math.trunc(Number(value) || 0)));
const rubricValues = values => rubric.map(([,max],index) => minMax(values?.[index],max));
const helpIndex = value => Math.max(0,helpOptions.indexOf(value));

export const emptyState = () => Object.fromEntries([['version',2], ['applied',{}], ['engineering',{}], ['transfer',{}], ['professional',{}], ['europe',{}], ['roles',{}], ['field',{}], ['caseDecisions',{}], ['plan',readPlan()], ...groups.map(group => [group,{}]), ['principal',emptyPrincipal()], ['calibration',{}], ['interview',emptyInterview()], ['devops',emptyDevops()], ['specializations',emptySpecializations()]]);

export function getExercise(id) {
  if (exercises.has(id)) return exercises.get(id);
  if (typeof id !== 'string' || !id.startsWith('transfer-') || !isDate(id.slice(9))) return null;
  const item = releaseFor(id.slice(9));
  return item?.id === id ? item : null;
}

export function score(values) {
  return rubricValues(values).reduce((total,value) => total + value,0);
}

export function rank(value) {
  const index = levels.findLastIndex(([min]) => min <= value);
  return index < 0 ? 'Unrated' : 'L' + index + ' · ' + levels[index][1];
}

export function effectiveHelp(value,revealed,...knownHelp) {
  return helpOptions[Math.max(helpIndex(value),minMax(revealed,4),...knownHelp.map(helpIndex))];
}

export function independent(attempt) {
  return attempt?.completed === true && attempt.accepted === true && attempt.help === 'none'
    && !attempt.revealed && score(attempt.rubric) >= 85;
}

export function readState(raw) {
  if (!record(raw) || ![1,2].includes(raw.version) || !groups.slice(0,3).every(group => record(raw[group]))
      || groups.slice(3).some(group => raw[group] !== undefined && !record(raw[group]))) throw Error('Invalid progress backup.');
  const state = emptyState();
  if (raw.version === 2) {
    state.principal = readPrincipal(raw.principal);
    state.calibration = readCalibration(raw.calibration);
    state.interview = readInterview(raw.interview);
    state.caseDecisions = readCases(raw.caseDecisions);
    state.engineering = readEngineering(raw.engineering);
    state.professional = readReviews(raw.professional);
    state.transfer = readTransfer(raw.transfer);
    state.europe = readEurope(raw.europe);
    state.applied = readChecks(raw.applied);
    state.roles = readRoles(raw.roles);
    state.field = readField(raw.field);
    state.plan = readPlan(raw.plan);
    state.devops = readDevops(raw.devops);
    state.specializations = readSpecializations(raw.specializations);
  }
  for (const [id,attempt] of Object.entries(raw.attempts)) {
    if (!getExercise(id) || !record(attempt) || !isDate(attempt.date)) throw Error('Invalid or unrecognized attempt '+id+'.');
    const revealed = minMax(attempt.revealed,4);
    state.attempts[id] = {
      date: attempt.date, updatedAt: timestamp(attempt.updatedAt),
      minutes: minMax(attempt.minutes,600), rubric: rubricValues(attempt.rubric),
      help: effectiveHelp(helpOptions.includes(attempt.help) ? attempt.help : 'solution',revealed), revealed,
      accepted: attempt.accepted === true, completed: attempt.completed === true, notes: shortText(attempt.notes),
    };
  }
  for (const phase of phases) {
    const gate = raw.gates[phase.id];
    const item = getExercise(gate?.attempt);
    if (item?.phase !== phases.indexOf(phase) || item.number !== 6 || typeof gate.evidence !== 'string') continue;
    state.gates[phase.id] = {
      attempt: item.id, evidence: shortText(gate.evidence), updatedAt: timestamp(gate.updatedAt),
      additional: Array.isArray(gate.additional) ? [...new Set(gate.additional.filter(id => getExercise(id)?.phase === 15))].slice(0,20) : [],
    };
  }
  for (const id of Object.keys(state.attempts)) {
    if (Array.isArray(raw.reviews[id])) state.reviews[id] = [...new Set(raw.reviews[id].filter(offset => reviewIntervals.includes(offset)))];
    const entries = raw.reviewEntries?.[id];
    if (!record(entries)) continue;
    const valid = {};
    for (const interval of reviewIntervals) {
      const entry = entries[interval];
      if (!record(entry) || !isDate(entry.date) || entry.date < state.attempts[id].date
          || !['again','recalled'].includes(entry.result) || typeof entry.notes !== 'string' || entry.notes.trim().length < 8) continue;
      valid[interval] = {date:entry.date, result:entry.result, notes:shortText(entry.notes), updatedAt:timestamp(entry.updatedAt)};
    }
    if (Object.keys(valid).length) state.reviewEntries[id] = valid;
  }
  for (const [id,draft] of Object.entries(raw.drafts ?? {})) {
    if (!getExercise(id) || !record(draft)) continue;
    state.drafts[id] = draft.cleared === true ? {updatedAt:timestamp(draft.updatedAt),cleared:true} : {
      updatedAt:timestamp(draft.updatedAt), notes:shortText(draft.notes), minutes:draft.minutes === '' ? '' : minMax(draft.minutes,600),
      help:effectiveHelp(draft.help,draft.revealed), revealed:minMax(draft.revealed,4), accepted:draft.accepted === true,
      rubric:rubric.map(([,max],index) => draft.rubric?.[index] === '' || draft.rubric?.[index] === undefined ? '' : minMax(draft.rubric[index],max)),
    };
  }
  return state;
}

function latest(current,backup) {
  if (!current) return backup;
  if (!backup) return current;
  if (backup.updatedAt !== current.updatedAt) return backup.updatedAt > current.updatedAt ? backup : current;
  if (backup.cleared !== current.cleared) return backup.cleared ? backup : current;
  return JSON.stringify(backup) >= JSON.stringify(current) ? backup : current;
}

export function mergeState(current, backup) {
  const result = emptyState();
  result.principal = mergePrincipal(current.principal,backup.principal);
  result.calibration = mergeCalibration(current.calibration,backup.calibration);
  result.interview = mergeInterview(current.interview,backup.interview);
  result.caseDecisions = readCases(current.caseDecisions,backup.caseDecisions);
  result.engineering = readEngineering(current.engineering,backup.engineering);
  result.professional = readReviews(current.professional,backup.professional);
  result.transfer = readTransfer(current.transfer,backup.transfer);
  result.europe = readEurope(current.europe,backup.europe);
  result.applied = readChecks(current.applied,backup.applied);
  result.roles = readRoles(current.roles,backup.roles);
  result.field = readField(current.field,backup.field);
  result.plan = latest(readPlan(current.plan),readPlan(backup.plan));
  result.devops = mergeDevops(current.devops,backup.devops);
  result.specializations = mergeSpecializations(current.specializations,backup.specializations);
  for (const group of ['attempts','gates','drafts']) {
    for (const key of new Set([...Object.keys(current[group] ?? {}), ...Object.keys(backup[group] ?? {})])) {
      const left = current[group]?.[key];
      const right = backup[group]?.[key];
      const winner = latest(left,right);
      const revealed = Math.max(left?.revealed ?? 0,right?.revealed ?? 0);
      result[group][key] = group === 'gates' || winner.cleared
        ? winner
        : {...winner,revealed,help:effectiveHelp(winner.help,revealed,left?.help,right?.help)};
    }
  }
  for (const [id,attempt] of Object.entries(result.attempts)) {
    const valid = [current,backup].filter(snapshot => snapshot.attempts[id]?.date === attempt.date);
    const legacy = [...new Set(valid.flatMap(snapshot => snapshot.reviews[id] ?? []))];
    if (legacy.length) result.reviews[id] = legacy;
    const entries = {};
    for (const interval of reviewIntervals) {
      const left = valid[0]?.reviewEntries?.[id]?.[interval];
      const right = valid[1]?.reviewEntries?.[id]?.[interval];
      if (left || right) entries[interval] = latest(left,right);
    }
    if (Object.keys(entries).length) result.reviewEntries[id] = entries;
  }
  return result;
}

export function exerciseComplete(state,item) {
  return state.attempts[item.id]?.completed === true
    && (item.questions ?? []).every(id => state.attempts[id]?.completed === true);
}

export function exerciseStatus(state,item) {
  if (exerciseComplete(state,item)) return 'complete';
  if (activeDraft(state,item.id) || state.attempts[item.id]) return 'draft';
  return 'todo';
}

export function activeDraft(state,id) {
  const draft = state.drafts?.[id];
  return draft && !draft.cleared && draft.updatedAt >= (state.attempts[id]?.updatedAt ?? 0) ? draft : null;
}

export function nextExercise(state) {
  for (const day of coreDays) {
    const pending = day.questions.find(id => !state.attempts[id]?.completed);
    if (pending) return getExercise(pending);
    if (!exerciseComplete(state,day)) return day;
  }
  return null;
}

function baselineIndependent(state,id) {
  const attempt = state.attempts[id];
  return attempt?.completed && attempt.help === 'none' && !attempt.revealed;
}

export function gateStatus(state,phase) {
  const index = phases.indexOf(phase);
  const gate = state.gates[phase.id];
  const day = getExercise(gate?.attempt);
  if (index < 0 || !gate?.evidence.trim() || day?.phase !== index || day.number !== 6
      || !exerciseComplete(state,day) || !independent(state.attempts[day.id])) return false;
  if (index === 0) return baseline.every(prompt => baselineIndependent(state,prompt.id));
  if (index !== 15) return true;
  const panel = panelItems(gate);
  return panel.length >= 3 && new Set(panel.map(item => item.week)).size >= 2
    && panel.every(item => item.number !== 7 && independent(state.attempts[item.id]));
}

function panelItems(gate) {
  return [...new Set([gate.attempt,...(gate.additional ?? [])])].map(getExercise).filter(item => item?.phase === 15);
}

export function baselineProfile(state) {
  const categories = new Map();
  for (const item of baseline) {
    const group = categories.get(item.category) ?? {name:item.category,total:0,completed:0,independent:0,points:0};
    group.total++;
    if (state.attempts[item.id]?.completed) group.completed++;
    if (baselineIndependent(state,item.id)) {
      group.independent++;
      group.points += score(state.attempts[item.id].rubric);
    }
    categories.set(item.category,group);
  }
  return [...categories.values()];
}

export function metrics(state,today) {
  const completed = coreDays.filter(item => exerciseComplete(state,item)).length;
  const profile = baselineProfile(state);
  const baselineCount = profile.reduce((total,group) => total+group.independent,0);
  const passed = phases.filter(phase => gateStatus(state,phase)).length;
  const practiceDays = new Set(Object.entries(state.attempts).filter(([id,attempt]) => {
    const item = getExercise(id);
    return item && exerciseComplete(state,item) && attempt.date <= today;
  }).map(([,attempt]) => attempt.date));
  for (const entries of Object.values(state.reviewEntries ?? {})) {
    for (const entry of Object.values(entries)) if (entry.date <= today) practiceDays.add(entry.date);
  }
  let streak = 0;
  let cursor = practiceDays.has(today) ? today : addDays(today,-1);
  while (practiceDays.has(cursor)) { streak++; cursor = addDays(cursor,-1); }
  const panel = passed === phases.length ? panelItems(state.gates[phases.at(-1).id]) : [];
  return {
    total:coreDays.length, completed, percent:Math.round(1000*completed/coreDays.length)/10, passed, streak, profile,
    baseline:baselineCount, baselineScore:baselineCount === baseline.length
      ? Math.round(profile.reduce((total,group) => total+group.points,0)/baseline.length) : null,
    independent:Object.entries(state.attempts).filter(([id,attempt]) => {
      const item = getExercise(id);
      return item && exerciseComplete(state,item) && independent(attempt);
    }).length,
    mastery:panel.length ? Math.floor(panel.reduce((total,item) => total+score(state.attempts[item.id].rubric),0)/panel.length) : null,
  };
}

export function dueReviews(state,today) {
  const due = [];
  for (const [id,attempt] of Object.entries(state.attempts)) {
    const item = getExercise(id);
    if (!item || !exerciseComplete(state,item) || item.number === 7) continue;
    const entries = state.reviewEntries?.[id] ?? {};
    const next = reviewIntervals.find(offset => entries[offset]?.result !== 'recalled' && !state.reviews[id]?.includes(offset));
    if (!next) continue;
    const latestReview = Object.values(entries).reduce((last,entry) => entry.date > last ? entry.date : last,'');
    const target = addDays(attempt.date,next);
    const available = latestReview ? addDays(latestReview,1) : target;
    const date = available > target ? available : target;
    if (date <= today) due.push({id,offset:next,due:date});
  }
  return due.sort((first,second) => first.due.localeCompare(second.due) || first.id.localeCompare(second.id));
}
