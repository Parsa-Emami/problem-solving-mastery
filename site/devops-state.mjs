import { isDate } from './data/calendar.mjs';

export const devopsDayCount = 60;
export const validDevopsDay = id => typeof id === 'string' && /^DEVOPS-(0[1-9]|[1-5][0-9]|60)$/.test(id);
export const validNetworkLesson = id => typeof id === 'string' && /^NET-(0[1-9]|1[0-4])$/.test(id);
export const devopsPaces = ['essential','full'];
export const devopsGateCount = 9;
const validGate = id => /^phase-[1-9]$/.test(id);
const timestamp = value => Number.isSafeInteger(value) && value >= 0 ? value : 0;
const object = value => value && typeof value === 'object' && !Array.isArray(value);
const evidence = value => typeof value === 'string' ? value.trim().slice(0,3000) : '';
export const emptyDevops = () => ({settings:{start:'',pace:'full',updatedAt:0},days:{},gates:{},network:{}});

function records(input,valid) {
  const result = {};
  if (!object(input)) return result;
  for (const [id,row] of Object.entries(input)) {
    if (!valid(id) || !object(row)) continue;
    const notes = evidence(row.notes);
    result[id] = {notes,complete:row.complete === true && notes.length >= 12,updatedAt:timestamp(row.updatedAt)};
  }
  return result;
}

export function readDevops(value) {
  if (!object(value)) return emptyDevops();
  return {
    settings:{
      start:isDate(value.settings?.start) ? value.settings.start : '',
      pace:devopsPaces.includes(value.settings?.pace) ? value.settings.pace : 'full',
      updatedAt:timestamp(value.settings?.updatedAt),
    },
    days:records(value.days,validDevopsDay),
    gates:records(value.gates,validGate),
    network:records(value.network,validNetworkLesson),
  };
}

const newer = (a,b) => a.updatedAt !== b.updatedAt ? (a.updatedAt > b.updatedAt ? a : b)
  : JSON.stringify(a) >= JSON.stringify(b) ? a : b;
function mergeRecords(a,b) {
  const result = {...a};
  for (const [id,row] of Object.entries(b)) result[id] = result[id] ? newer(result[id],row) : row;
  return result;
}

export function mergeDevops(before,after) {
  const a = readDevops(before);
  const b = readDevops(after);
  return {settings:newer(a.settings,b.settings),days:mergeRecords(a.days,b.days),gates:mergeRecords(a.gates,b.gates),network:mergeRecords(a.network,b.network)};
}
