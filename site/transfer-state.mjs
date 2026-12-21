import {exams} from './data/transfer/exams.mjs';
import {addDays,localDate} from './data/calendar.mjs';

export const transferHref=key=>'#academy/transfer'+(Object.hasOwn(exams,key)?'/'+key:'');
const timestamp=at=>Number.isSafeInteger(at)&&at>0&&at<253402214400000;
const fields=['artifact','failure','limit','review'];
const order=(a,b)=>a.at-b.at || (JSON.stringify(a)<JSON.stringify(b)?-1:JSON.stringify(a)>JSON.stringify(b)?1:0);

// Store the prediction, never a trusted pass flag. Every result is an integer or a short tree of integers.
export function normalizeAnswer(value){
  if(typeof value!=='string'||value.length>512) return null;
  const valid=(x,depth=0)=>Number.isSafeInteger(x)||
    (depth<3&&Array.isArray(x)&&x.length<=64&&x.every(v=>valid(v,depth+1)));
  try{
    const parsed=JSON.parse(value);
    return valid(parsed)?JSON.stringify(parsed):null;
  }catch{return null;}
}

export const matches=(key,stage,pick)=>Boolean(pick)&&Object.hasOwn(exams,key)&&
  pick.answer===JSON.stringify(exams[key][stage][1]);

export function resultFor(key,row,today){
  const solved=matches(key,0,row?.initial?.latest);
  const due=solved?addDays(localDate(new Date(row.initial.latest.at)),7):'';
  const available=solved&&today>=due;
  const retained=available&&matches(key,1,row?.retest?.latest);
  const clean=retained&&['initial','retest'].every((name,i)=>
    row[name].first.independent&&matches(key,i,row[name].first));
  return {solved,due,available,retained,clean};
}

function mergeAttempts(key,stage,rows,earliest){
  const picks=[];
  for(const row of rows){
    for(const pick of [row?.first,row?.latest]){
      if(!timestamp(pick?.at)||earliest&&localDate(new Date(pick.at))<earliest) continue;
      const answer=normalizeAnswer(pick.answer);
      if(answer!==null) picks.push({at:pick.at,answer,independent:pick.independent===true});
    }
  }
  if(!picks.length) return;
  picks.sort(order);
  // A solved task locks. Concurrent copies may contain a later miss, but may not delay a valid review.
  return {first:picks[0],latest:picks.find(p=>matches(key,stage,p))??picks.at(-1)};
}
export function readTransfer(...snapshots){
  const output={};
  for(const key of Object.keys(exams)){
    const entries=snapshots.map(s=>s?.[key]).filter(Boolean);
    if(!entries.length) continue;
    const row={};
    const initial=mergeAttempts(key,0,entries.map(r=>r.initial));
    if(initial){
      row.initial=initial;
      const {due}=resultFor(key,row,'');
      if(due){
        const retest=mergeAttempts(key,1,entries.map(r=>r.retest),due);
        if(retest) row.retest=retest;
      }
    }
    const notes=[];
    for(const {note} of entries){
      if(!timestamp(note?.at)||!fields.every(k=>typeof note[k]==='string')) continue;
      const normalized={at:note.at,independent:note.independent===true};
      for(const k of fields) normalized[k]=note[k].trim().slice(0,700);
      if(['artifact','failure','limit'].every(k=>normalized[k].length>=8)) notes.push(normalized);
    }
    if(notes.length) row.note=notes.sort(order).at(-1);
    if(row.note||initial) output[key]=row;
  }
  return output;
}

export function attempt(state,key,stage,text,independent,at=Date.now()){
  const answer=normalizeAnswer(text);
  if(!timestamp(at)||!Object.hasOwn(exams,key)||![0,1].includes(stage)||answer===null) return false;
  const report=resultFor(key,state.transfer[key],localDate(new Date(at)));
  if(stage===0?report.solved:!report.available||report.retained) return false;
  const pick={at,answer,independent:independent===true};
  const update={ [key]:{[stage?'retest':'initial']:{latest:pick}} };
  state.transfer=readTransfer(state.transfer,update);
  return true;
}
