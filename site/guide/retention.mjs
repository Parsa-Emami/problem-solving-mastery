import {focusAreas} from '../plan-state.mjs';
import {languages} from './tracks.mjs';
import {addDays,isDate} from '../data/calendar.mjs';

export const supported=new Set([...Object.keys(focusAreas),...Object.keys(languages),'ielts','languages','academy','security','security-lab']);
const validDay=s=>isDate(s)&&s>='2000-01-01'&&s<'2200-01-01';
const stamp=n=>Number.isSafeInteger(n)&&n>0&&n<8640000000000000;
function pick(a,b,first=false){
  if(!b) return a;
  if(!a) return b;
  const earlier=a.at<b.at||a.at===b.at&&JSON.stringify(a)<JSON.stringify(b);
  return earlier===first?a:b;
}
function attempt(item){
  if(!item||!stamp(item.at)||!validDay(item.date)||![0,1,2].includes(item.answer)||
    typeof item.hit!=='boolean'||!['unsure','likely','sure'].includes(item.confidence))return;
  return {date:item.date,at:item.at,answer:item.answer,hit:item.hit,confidence:item.confidence};
}
export function readChecks(...sources){
  const rows={};
  for(const source of sources)for(const [id,row] of Object.entries(source??{})){
    if(!supported.has(id)||!row)continue;
    const current=rows[id]??{};
    for(const item of [attempt(row.first),attempt(row.latest)])if(item){
      current.first=pick(current.first,item,true);
      current.latest=pick(current.latest,item);
    }
    const entry=row.work;
    if(stamp(entry?.at)&&typeof entry.text==='string'){
      const text=entry.text.trim().slice(0,1800);
      current.work=pick(current.work,{at:entry.at,text,checked:text.length>=30&&entry.checked===true});
    }
    if(current.first||current.work)rows[id]=current;
  }
  return rows;
}

// The first choice is immutable. A same-day correction is still due tomorrow.
// The same question cannot prove mastery or independent transfer.
export function checkStatus(row,today){
  const last=row?.latest;
  if(!last)return {kind:row?.work?.text?'draft':'new'};
  const early=row.first.date===last.date;
  const wait=!last.hit||early&&!row.first.hit||last.confidence==='unsure'?1:early?3:7;
  const due=addDays(last.date,wait);
  const kind=due<=today?'review':!last.hit?'repair':!row.work?.checked?'apply':'recorded';
  return {kind,due};
}
export function priorities(rows,today){
  const rank={review:0,repair:1,apply:2,draft:3};
  return Object.entries(rows??{}).map(([id,row])=>({id,...checkStatus(row,today)}))
    .filter(item=>Object.hasOwn(rank,item.kind))
    .sort((a,b)=>rank[a.kind]-rank[b.kind]||(a.due||'').localeCompare(b.due||'')||a.id.localeCompare(b.id));
}
