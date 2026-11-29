import { days } from './practice.mjs';

export const timeZone = 'Asia/Tehran';
export const releaseStart = '2026-11-29';

export function localDate(date = new Date()) {
  const parts = new Intl.DateTimeFormat('en', {timeZone, year:'numeric', month:'2-digit', day:'2-digit'}).formatToParts(date);
  const get = type => parts.find(part => part.type === type).value;
  return `${get('year')}-${get('month')}-${get('day')}`;
}

export function daysBetween(start, end) {
  return Math.round((Date.parse(end) - Date.parse(start)) / 86_400_000);
}

export function addDays(day, count) {
  return new Date(Date.parse(day) + count * 86_400_000).toISOString().slice(0,10);
}

export function isDate(date) {
  return typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date) && Number.isFinite(Date.parse(date)) && addDays(date,0) === date;
}

export function releaseFor(date) {
  if (!isDate(date)) throw Error('Use a valid YYYY-MM-DD date.');
  const offset = daysBetween(releaseStart, date);
  if (offset < 0) return null;
  const day = days[offset];
  if (day) return { ...day, date, originalId: day.id };
  const extension = offset - days.length;
  const core = days.filter(item => item.week > 1 && item.number < 7);
  const index = extension % core.length;
  const round = Math.floor(extension / core.length) + 1;
  const base = core[index];
  const scope = [
    'Apply the problem to a synthetic library system with an incomplete snapshot.',
    'Apply the problem to a fictional transport service with out-of-order events.',
    'Apply the problem to a simulated reporting pipeline with missing observations.',
    'Apply the problem to a community scheduling tool where two decisions share a timestamp.',
    'Apply the problem to a synthetic inventory service with a strict memory budget.',
    'Apply the problem to a document service with delayed acknowledgements.',
  ][index % 6];
  const multiplier = round + 1;
  return {
    ...base, id: 'transfer-' + date, date, originalId: base.id, questions: [], number: null, week: null,
    title: base.title + ' · transfer drill',
    prompt: `${base.prompt} ${scope} Compare the baseline to a ${multiplier}× increase in peak load, input size or logical state count, whichever applies. State any assumptions required to make the transfer meaningful.`,
    evidence: base.evidence + ' Include a separate argument or measurement under the changed constraint.',
    mode: 'Independent transfer', assessment: null, interview: false,
  };
}
