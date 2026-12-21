import {normalizeAnswer} from './transfer-state.mjs';
import {validAcademyId,writtenId} from './academy-state.mjs';
export const engineeringTracks = {node:'Node.js Crash Course',backend:'Backend 90'};
export const engineeringTrack = key => key==='q1' || key==='academy' || Object.hasOwn(engineeringTracks,key);
export const sessionHref = (track,n) => '#'+track+'/'+(track === 'node' ? 'session' : 'day')+'/'+n;
export const modes = ['Phone walkthrough','Assisted implementation','Independent implementation'];
const time = at => Number.isSafeInteger(at) && at>0 && at<=8640000000000000;
const newer = (a,b) => !a || b.at>a.at || b.at===a.at && JSON.stringify(b)>JSON.stringify(a) ? b : a;
const validId = key => validAcademyId(key) || writtenId(key) || /^(?:(?:architecture|design|fullstack)\/(?:[1-9]|[12]\d|30)|node\/(?:[1-9]|1[0-2])|backend\/(?:[1-9]|[1-8]\d|90))$/.test(key);
export function readEngineering(...snapshots) {
  const result = {};
  for (const snapshot of snapshots) {
    for (const [key,value] of Object.entries(snapshot ?? {})) {
      if (!validId(key)) continue;
      const row = result[key] ?? {};
      for (const pick of [value?.first,value?.latest]) {
        if (!time(pick?.at)) continue;
        const answer=writtenId(key)?normalizeAnswer(pick.answer):[0,1,2].includes(pick.answer)?pick.answer:null;
        if(answer===null) continue;
        const next = {at:pick.at,answer};
        if (!row.first || next.at < row.first.at || next.at===row.first.at && next.answer<row.first.answer) row.first=next;
        row.latest=newer(row.latest,next);
      }
      const note=value?.note;
      if (time(note?.at) && modes.includes(note.mode) && typeof note.text==='string') {
        const text=note.text.trim().slice(0,3000);
        const marks=Array.isArray(note.marks) && note.marks.length===4 &&
          [0,1,2,3].every(i=>[0,15,25].includes(note.marks[i])) ? [...note.marks] : [];
        row.note=newer(row.note,{at:note.at,text,mode:note.mode,marks,saved:note.saved===true && text.length>=30});
      }
      if (row.note || row.latest) result[key]=row;
    }
  }
  return result;
}
export function readRoles(...snapshots) {
  const roles={};
  for (const snapshot of snapshots) for (const [key,row] of Object.entries(snapshot ?? {})) {
    if (!/^([1-9]|1[0-3])\/[1-5]$/.test(key) || !time(row?.at) || typeof row.text!=='string'
        || !Array.isArray(row.fit) || row.fit.length!==3 || ![0,1,2].every(i=>['Yes','No','Unknown'].includes(row.fit[i]))) continue;
    roles[key]=newer(roles[key],{at:row.at,text:row.text.trim().slice(0,280),fit:[...row.fit]});
  }
  return roles;
}
export const roleStatus = fit => fit.includes('No') ? 'Defer' : fit.includes('Unknown') ? 'Verify missing evidence' : 'Ready to review';
export const score = note => note?.marks?.reduce((a,b)=>a+b,0) ?? 0;
export const completed = (item,row) => Boolean(row?.note?.saved && (!item.quiz || row.latest?.answer===item.quiz.correct)
  && (!item.gate || (row.note.mode===modes[2] && score(row.note)>=80)));
export function practiceReport(course,state) {
  const rows=course.items.filter(i=>completed(i,state[i.id]));
  const attempted=course.items.filter(i=>i.quiz && state[i.id]?.first);
  const pending=course.items.filter(i=>!completed(i,state[i.id]));
  return {count:rows.length,pending,attempts:attempted.length,
    correct:attempted.filter(i=>state[i.id].first.answer===i.quiz.correct).length,
    independent:rows.filter(i=>state[i.id].note.mode===modes[2]).length};
}

export const rubric=[
  ['Correctness','Show the invariant and a changed input that could falsify it.'],
  ['Reproduction','Name a revision, environment, command and observed result.'],
  ['Failure handling','Demonstrate a rejected case and the recovery or safe fallback.'],
  ['Communication','Explain a trade-off in English unaided and name an untested limit.'],
];
