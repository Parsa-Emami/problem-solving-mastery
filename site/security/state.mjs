import {units,roleMap,rubric} from './course.mjs';

export const storageKey='mastery.security-lab.v1';
const stamp=n=>Number.isSafeInteger(n)&&n>0&&n<=8640000000000000;
const validAnswer=n=>[0,1,2].includes(n);
const day=86400000;
const cleanText=text=>typeof text==='string'?text.slice(0,5000):'';
const empty=()=>({course:storageKey,records:{}});
const keys=[...units.keys(),...[...roleMap.keys()].map(id=>'project-'+id)];
function newer(a,b){
  return !b||a.at>b.at||a.at===b.at&&JSON.stringify(a)>JSON.stringify(b)?a:b;
}
// Quiz attempts and evidence are independent so a backup cannot overwrite a later note.
export function merge(...snapshots){
  const out=empty();
  for(const value of snapshots){
    if(value?.course!==storageKey||!value.records||Array.isArray(value.records)||typeof value.records!=='object')
      throw Error('Invalid Security Engineering backup.');
    for(const id of keys){
      const row=value.records[id];
      if(!row)continue;
      const r=out.records[id]??{};
      const {quiz,work}=row;
      if(units.has(id)&&stamp(quiz?.at)&&validAnswer(quiz.answer)&&validAnswer(quiz.first)){
        const attempt={at:quiz.at,first:quiz.first,answer:quiz.answer};
        r.quiz=newer(attempt,r.quiz);
        if(stamp(quiz.firstAt)&&quiz.firstAt<=quiz.at){
          if(!r.firstAt||quiz.firstAt<r.firstAt){
            r.firstAt=quiz.firstAt;
            r.first=quiz.first;
          }
        }
      }
      if(stamp(work?.at)&&typeof work.text==='string'){
        const text=cleanText(work.text);
        const marks=Array.from({length:units.has(id)?1:rubric.length},(_,i)=>work.marks?.[i]===true&&text.trim().length>=40);
        r.work=newer({at:work.at,text,marks},r.work);
      }
      if(r.work||r.quiz)out.records[id]=r;
    }
  }
  for(const r of Object.values(out.records))if(r.quiz){
    r.quiz.firstAt=r.firstAt??r.quiz.at;
    r.quiz.first=r.first??r.quiz.first;
    delete r.firstAt;delete r.first;
  }
  return out;
}
export function answerRecord(previous,answer,at=Date.now()){
  return {at,answer,first:previous?.first??answer,firstAt:previous?.firstAt??at};
}
export function summary(unit,row={},now=Date.now()){
  const passed=row.quiz?.answer===unit.correct;
  const recorded=row.work?.marks?.[0]===true;
  const days=!passed?1:row.quiz.first!==unit.correct&&row.quiz.at-row.quiz.firstAt<day?1:7;
  const due=row.quiz?row.quiz.at+days*day:null;
  return {passed,recorded,done:passed&&recorded,due,review:due!==null&&due<=now};
}
export function nextStep(path,state,now=Date.now()){
  const list=path.map(unit=>({unit,...summary(unit,state.records[unit.id],now)}));
  const due=list.filter(u=>u.review).sort((a,b)=>a.due-b.due);
  return {count:list.filter(u=>u.done).length,next:due[0]??list.find(u=>!u.done),due};
}
