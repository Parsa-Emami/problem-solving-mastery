import { validSettings } from './data/appsec/settings.mjs';
import { validDevopsDay } from './devops-state.mjs';

// Small index for routing, plan validation and backups. Lessons load on demand.
export const courseNames = {
  appsec:'Application & API Security',
  identity:'Identity, Passkeys & OAuth',
  cloud:'Cloud Security Architecture',
  containers:'Kubernetes & Container Security',
  supply:'Software Supply Chain Security',
  detection:'Detection Engineering',
  response:'Incident Response & Recovery',
  patch:'Vulnerability & Patch Management',
  privacy:'Data Protection & Privacy Engineering',
  agents:'AI Agent Security',
};
export const isCourse = key => Object.hasOwn(courseNames,key);
export const securityHref = (key,week) => '#security/course/'+key+(week ? '/'+week : '');
const timestamp = n => Number.isSafeInteger(n) && n > 0 && n <= 8640000000000000;
const earlier = (a,b) => !a || b.at < a.at || (b.at === a.at && b.mask < a.mask) ? b : a;
const latest = (a,b) => !a || b.at > a.at || (b.at === a.at && JSON.stringify(b) > JSON.stringify(a)) ? b : a;

// First and latest settings merge separately so later corrections remain auditable.
function mergePolicy(row,run) {
  if (!timestamp(run?.at) || !validSettings(run.values)) return;
  const value = {at:run.at,values:[...run.values]};
  const first = row.firstRun;
  if (!first || first.at > value.at || (first.at === value.at && first.values.join() > value.values.join())) {
    row.firstRun = value;
  }
  row.lastRun = latest(row.lastRun,value);
}

export function recordRun(state,id,values,at=Date.now()) {
  if (!/^appsec\/[1-8]$/.test(id) || !validSettings(values) || !timestamp(at)) throw Error('Invalid policy submission.');
  const row = state.field[id] ??= {};
  mergePolicy(row,{at,values});
}

export const validMarks = marks => Array.isArray(marks) && marks.length === 4 &&
  [0,1,2,3].every(i => [0,15,25].includes(marks[i]));

// A solved retry cannot erase a missed first prediction. Notes merge independently.
export function readField(...snapshots) {
  const result = {};
  for (const input of snapshots) {
    for (const [id,item] of Object.entries(input ?? {})) {
      const security = isCourse(id.split('/')[0]) && /^[a-z]+\/[1-8]$/.test(id);
      if (!security && !validDevopsDay(id)) continue;
      const row = result[id] ?? {};
      for (const [mask,at] of Object.entries(item?.answers ?? {})) {
        if (!/^(?:[1-9]|1[0-5])$/.test(mask) || (!security && Number(mask)>7) || !timestamp(at)) continue;
        row.answers ??= {};
        row.answers[mask] = Math.min(row.answers[mask] ?? at,at);
      }
      const note = item?.note;
      if (security && timestamp(note?.at) && typeof note.text === 'string') {
        const text = note.text.trim().slice(0,2000);
        row.note = latest(row.note,{text,at:note.at,complete:note.complete === true && text.length >= 30});
      }
      if (id.startsWith('appsec/')) {
        mergePolicy(row,item?.firstRun);
        mergePolicy(row,item?.lastRun);
        if (id === 'appsec/8' && timestamp(item?.review?.at) && validMarks(item.review.marks)) {
          row.review = latest(row.review,{at:item.review.at,marks:[...item.review.marks]});
        }
      }
      if (row.answers || row.note || row.lastRun || row.review) result[id] = row;
    }
  }
  return result;
}

export function fieldResult(item,record) {
  const first = Object.entries(record?.answers ?? {}).reduce((prev,[mask,at]) => earlier(prev,{mask:Number(mask),at}),null);
  const solved = Boolean(record?.answers?.[item.mask]);
  return {first,solved,complete:solved && Boolean(record?.note?.complete)};
}

export function recordChoice(state,id,mask,now = Date.now()) {
  const item = state.field[id] ??= {};
  item.answers ??= {};
  item.answers[mask] ??= now;
}
