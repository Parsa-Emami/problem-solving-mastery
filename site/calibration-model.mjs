import { addDays,isDate } from './data/calendar.mjs';
import { forms,questionsFor,strands,transferDelay } from './data/calibration.mjs';

const object = value => value !== null && typeof value === 'object' && !Array.isArray(value);

export function readCalibration(raw = {}) {
  if (!object(raw) || Object.keys(raw).some(key => !Object.hasOwn(forms,key))) throw Error('Invalid calibration backup.');
  const entries = {};
  for (const form of Object.keys(forms)) {
    if (!Object.hasOwn(raw,form)) continue;
    const value = raw[form];
    const questions = questionsFor(form);
    if (!object(value) || !isDate(value.date) || !Number.isSafeInteger(value.updatedAt) || value.updatedAt < 0
      || !Number.isInteger(value.forecast) || value.forecast < 0 || value.forecast > 100
      || !object(value.answers) || Object.keys(value.answers).length !== questions.length
      || questions.some(item => !Object.hasOwn(value.answers,item.id) || !Number.isInteger(value.answers[item.id])
        || value.answers[item.id] < 0 || value.answers[item.id] >= item.options.length)) throw Error('Invalid calibration answers.');
    const answers = Object.fromEntries(questions.map(item => [item.id,value.answers[item.id]]));
    entries[form] = {date:value.date,updatedAt:value.updatedAt,forecast:value.forecast,answers};
  }
  if (entries.transfer && (!entries.baseline || entries.transfer.date < calibrationDue(entries))) {
    throw Error('Calibration transfer requires a completed baseline and seven elapsed days.');
  }
  return entries;
}

export function calibrationDue(entries) {
  return entries.baseline ? addDays(entries.baseline.date,transferDelay) : null;
}

export function canSubmitCalibration(entries,form,date) {
  if (!Object.hasOwn(forms,form) || Object.hasOwn(entries,form) || !isDate(date)) return false;
  const due = calibrationDue(entries);
  return form === 'baseline' || Boolean(due && due <= date);
}

export function mergeCalibration(current = {},incoming = {}) {
  const result = {};
  for (const form of Object.keys(forms)) {
    const first = [current[form],incoming[form]].filter(Boolean).sort((a,b) =>
      a.date.localeCompare(b.date) || a.updatedAt-b.updatedAt || JSON.stringify(a).localeCompare(JSON.stringify(b)),
    )[0];
    if (first) result[form] = first;
  }
  return result;
}

export function scoreCalibration(form,submission) {
  const questions = questionsFor(form);
  if (!submission || !questions.length) return null;
  const results = questions.map(item => ({...item,chosen:submission.answers[item.id],passed:submission.answers[item.id] === item.correct}));
  const correct = results.filter(item => item.passed).length;
  const percent = Math.round(100*correct/results.length);
  const bands = Object.entries(strands).map(([id,label]) => {
    const items = results.filter(item => item.band === id);
    return {id,label,correct:items.filter(item => item.passed).length,total:items.length};
  });
  return {results,correct,total:results.length,percent,bands,forecast:submission.forecast,error:Math.abs(percent-submission.forecast)};
}
