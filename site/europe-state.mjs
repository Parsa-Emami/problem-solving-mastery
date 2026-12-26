import {isStudyArea} from './academy-state.mjs';
import {isDate,addDays} from './data/calendar.mjs';

export const intervals=[1,3,7,14,30];
const valid = id => /^(?:(?:nl|sv|fr|de|nb)\/(?:[1-9]|1\d|2[0-4]|test[1-5]|w(?:[1-9]|[1-6]\d|7[0-6]))|fullstack\/(?:[1-9]|1[0-5])|(?:java|database|docker)\/[1-8]|(?:growth|principal|solving|architecture)\/[1-4]|jobs\/(?:nl|be|se|no))$/.test(id);
const stamp=t=>Number.isSafeInteger(t)&&t>0&&t<=8640000000000000;
const writingId=/^(nl|sv|fr|de|nb)\/(?:(draft|revision|feedback)[1-5]|(talk|retry)([1-9]|1\d|2[0-4]))$/;
const seriesId=/^(profile13\/([1-9]|1[0-3])|(nl|sv|fr|de|nb)\/start([1-9]|1[0-2])|db16\/([1-9]|1[0-6])|design24\/([1-9]|1\d|2[0-4])|career48\/[1-8]|docker\/(9|10|11))$/;
const day=d=>isDate(d)&&d>='2000-01-01'&&d<'2200-01-01';
const clean=(s,n=160)=>typeof s==='string'?s.trim().slice(0,n):'';
const pick=(a,b,first=false)=>{
  const earlier=a&&(a.at<b.at||a.at===b.at&&JSON.stringify(a)<JSON.stringify(b));
  return !a?b:earlier===first?a:b;
};
export function normalize(s){
  return s.normalize('NFC').toLowerCase().trim().replace(/[’‘]/g,"'").replace(/\s+/g,' ');
}
export function attempt(prev,answer,expected,date,at){
  const hit=normalize(answer)===normalize(expected);
  const last=prev?.last;
  const step=!hit?0:!last||!last.hit?1:date<last.due?last.step:Math.min(intervals.length,last.step+1);
  const due=hit&&last?.hit&&date<last.due?last.due:addDays(date,intervals[Math.max(0,step-1)]);
  const event={answer:clean(answer),hit,step,due,at};
  return {...prev,first:prev?.first??event,last:event,miss:hit?prev?.miss:event};
}
export const passed=marks=>Array.isArray(marks)&&marks.length===5&&
  [0,1,2,3,4].every(i=>[2,3].includes(marks[i]))&&marks.reduce((a,b)=>a+b,0)>=12;
export function readEurope(...snapshots){
  const rows={};
  for(const snapshot of snapshots) for(const [id,data] of Object.entries(snapshot??{})){
    if(!data||typeof data!=='object') continue;
    if(writingId.test(id)){
      if(stamp(data.note?.at)&&typeof data.note.text==='string'){
        const next={at:data.note.at,text:clean(data.note.text,4000)};
        rows[id]={note:pick(rows[id]?.note,next)};
      }
      continue;
    }
    if(!valid(id)&&!seriesId.test(id)&&!(id.startsWith('field/')&&isStudyArea(id.slice(6))))continue;
    const row=rows[id]??{};
    for(const kind of ['first','last','miss']){
      const e=data[kind];
      if(!stamp(e?.at)||!clean(e.answer)||typeof e.hit!=='boolean'||!day(e.due)
        ||!Number.isInteger(e.step)||e.step<0||e.step>5||e.hit!==(e.step>0)||kind==='miss'&&e.hit)continue;
      const entry={answer:clean(e.answer),hit:e.hit,step:e.step,due:e.due,at:e.at};
      row.first=pick(row.first,entry,true);
      row.last=pick(row.last,entry);
      if(!e.hit) row.miss=pick(row.miss,entry);
    }
    if(stamp(data.note?.at)) row.note=pick(row.note,{at:data.note.at,text:clean(data.note.text,1800),done:data.note.done===true&&clean(data.note.text).length>=12});
    for(const kind of ['exam','retest','firstPass']){
      const e=data[kind];
      if(!stamp(e?.at)||!day(e.date)||!Array.isArray(e.marks)||e.marks.length!==5||
        ![0,1,2,3,4].every(i=>[0,1,2,3].includes(e.marks[i]))||clean(e.text).length<12)continue;
      const event={at:e.at,date:e.date,marks:[...e.marks],text:clean(e.text,1500),peer:e.peer===true};
      if(kind!=='firstPass')row[kind]=pick(row[kind],event,kind==='exam');
      if(passed(event.marks)&&kind!=='exam'&&row.exam&&event.date>=addDays(row.exam.date,7))
        row.firstPass=pick(row.firstPass,event,true);
    }
    if(Object.keys(row).length) rows[id]=row;
  }
  return rows;
}

export function assessment(row,today){
  if(!row?.exam) return {};
  const base=passed(row.exam.marks)?row.exam:
    row.firstPass?.date>=addDays(row.exam.date,7)&&passed(row.firstPass.marks)?row.firstPass:null;
  const due=addDays(base?.date??row.exam.date,7);
  const done=row.retest?.date>=due&&row.retest.date<=today;
  return {due,open:today>=due,done,passed:!!(done&&base&&passed(row.retest.marks))};
}
export function queue(lessons,lang,rows,today){
  const list=lessons.map(item=>({...item,row:rows[lang+'/'+item.n]}));
  const due=list.filter(i=>i.row?.last?.due<=today)
    .sort((a,b)=>a.row.last.due.localeCompare(b.row.last.due)||a.n-b.n);
  const completed=list.filter(i=>i.row?.last?.hit&&i.row.note?.done);
  return {due,completed,next:list.find(i=>!completed.includes(i)),list};
}
