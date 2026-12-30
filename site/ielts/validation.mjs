// Descriptive comparisons with external labels. No parameter fitting or conversion.
// Missing scores count towards coverage only. Never pool other tasks as matches.
const valid=n=>Number.isFinite(n)&&n>=0&&n<=9&&Number.isInteger(2*n);
const mean=xs=>xs.length?xs.reduce((sum,x)=>sum+x,0)/xs.length:null;
export function agreement(rows){
  const seen=new Set();
  const errors=[];
  for(const {id,reference,score} of rows){
    if(typeof id!=='string'||!id.trim()||seen.has(id)||!valid(reference)||(score!==null&&!valid(score)))
      throw Error('Invalid or duplicate comparison');
    seen.add(id);
    if(score!==null)errors.push(score-reference);
  }
  const absolute=errors.map(Math.abs).sort((a,b)=>a-b);
  const n=errors.length;
  return {total:rows.length,scored:n,abstained:rows.length-n,
    exact:errors.filter(e=>e===0).length,withinHalf:absolute.filter(e=>e<=.5).length,
    high:errors.filter(e=>e>0).length,low:errors.filter(e=>e<0).length,
    bias:mean(errors),mae:mean(absolute),max:absolute.at(-1)??null,
    rmse:n?Math.sqrt(mean(errors.map(e=>e*e))):null};
}

// Published typical marks. Points only. No extrapolation, interpolation or
// local band assignment. Listening is shared, Reading depends on track.
const listening=[[5,16],[6,23],[7,30],[8,35]];
const reading={academic:[[5,15],[6,23],[7,30],[8,35]],general:[[4,15],[5,23],[6,30],[7,35]]};
export function benchmarks(skill,track){
  if(!Object.hasOwn(reading,track)||!['reading','listening'].includes(skill))return [];
  return (skill==='listening'?listening:reading[track]).map(([band,marks])=>({band,marks}));
}
export function gap(skill,track,target,correct){
  const point=benchmarks(skill,track).find(p=>p.band===target);
  if(!point||!Number.isInteger(correct)||correct<0||correct>40)return null;
  return correct-point.marks;
}

// The reference is a whole interview band. It is never a criterion label.
export function featureOrder(rows,key){
  let same=0,ordered=0,reversed=0;
  const observed=rows.filter(row=>valid(row.reference)&&valid(row[key]));
  for(let i=0;i<observed.length;i++){
    const a=observed[i];
    for(const b of observed.slice(i+1)){
      if(a.reference===b.reference)continue;
      const product=(a.reference-b.reference)*(a[key]-b[key]);
      if(product===0)same++;
      else if(product>0)ordered++;
      else reversed++;
    }
  }
  return {ordered,same,reversed,pairs:same+ordered+reversed};
}
