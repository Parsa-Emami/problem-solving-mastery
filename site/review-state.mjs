import {isStudyArea} from './academy-state.mjs';
import {addDays,localDate} from './data/calendar.mjs';

export const reviewHref=key=>'#academy/review'+(isStudyArea(key)?'/'+key:'');
export const evidenceKinds=['Local exercise','Open-source contribution','Workplace observation'];
export const helpKinds=['Assisted or used a solution','Independent attempt'];
export const reviewKinds=['Solo rehearsal','Peer feedback','Peer reproduced the result'];
const validAt=n=>Number.isSafeInteger(n)&&n>0&&n<253398000000000;
const sort=(a,b)=>a.at-b.at||(JSON.stringify(a)<JSON.stringify(b)?-1:JSON.stringify(a)>JSON.stringify(b)?1:0);
export const followDate=base=>addDays(localDate(new Date(base.at)),30);
export const dueFollow=(row,today)=>Boolean(row?.base&&!row.follow&&followDate(row.base)<=today);

function sanitize(value,names){
  if(!validAt(value?.at)) return;
  const entry={at:value.at};
  for(const name of names){
    if(typeof value[name]!=='string') return;
    const text=value[name].trim();
    if(text.length<8||text.length>700) return;
    entry[name]=text;
  }
  return entry;
}

// Replacing an experiment starts a fresh window. Never carry a review onto a different baseline.
export function readReviews(...snapshots){
  const result={};
  const keys=new Set(snapshots.flatMap(s=>Object.keys(s??{})));
  for(const key of keys){
    if(!isStudyArea(key)) continue;
    const entries=[];
    for(const source of snapshots){
      const row=source?.[key],input=row?.base;
      const base=sanitize(input,['artifact','measure','decision','limit']);
      if(!base||!evidenceKinds.includes(input.kind)||!helpKinds.includes(input.help)) continue;
      base.kind=input.kind;
      base.help=input.help;
      const entry={base};
      const peer=sanitize(row.peer,['challenge','response']);
      if(peer&&peer.at>=base.at&&row.peer.parent===base.at&&reviewKinds.includes(row.peer.kind)){
        entry.peer={...peer,parent:base.at,kind:row.peer.kind};
      }
      const follow=sanitize(row.follow,['observation','impact']);
      if(follow&&row.follow.parent===base.at&&localDate(new Date(follow.at))>=followDate(base)){
        entry.follow={...follow,parent:base.at};
      }
      entries.push(entry);
    }
    if(!entries.length) continue;
    const base=entries.map(e=>e.base).sort(sort).at(-1);
    const same=entries.filter(e=>JSON.stringify(e.base)===JSON.stringify(base));
    const record={base};
    for(const field of ['peer','follow']){
      const last=same.map(e=>e[field]).filter(Boolean).sort(sort).at(-1);
      if(last) record[field]=last;
    }
    result[key]=record;
  }
  return result;
}

export function evidenceSummary(row,today){
  if(!row?.base) return 'No baseline recorded';
  const review=row.peer?.kind??'Review open';
  const follow=row.follow?'Follow-up recorded':dueFollow(row,today)?'Follow-up due':'Follow-up opens '+followDate(row.base);
  return [row.base.kind,row.base.help,review,follow].join(' · ');
}
