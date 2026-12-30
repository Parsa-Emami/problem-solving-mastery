// Offline pilot audit. A skill band is not an observed raw mark. Mixing tracks,
// different reference papers or prior editions would change the comparison.
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {edition} from '../../site/ielts/editions.mjs';
import {forms} from '../../site/ielts/forms.mjs';

const validMark=n=>Number.isInteger(n)&&n>=0&&n<=40;
const mean=xs=>xs.length?xs.reduce((a,b)=>a+b,0)/xs.length:null;
const fields=['participant','form','skill','track','edition','mock','reference','first','timed','fresh','verified'];
const id=(form,skill,track)=>[form,skill,track].join('/');

// One cohort per reference paper. Use anonymous integer codes only within a
// cohort. Listening is shared across tracks, including repeated exposure.
export function pilot(rows){
  if(!Array.isArray(rows))throw Error('Expected an array of matched observations');
  const groups=new Map();
  for(const {id:form} of forms){
    for(const [skill,track] of [['listening','shared'],['reading','academic'],['reading','general']])
      groups.set(id(form,skill,track),new Map());
  }
  for(const [i,row] of rows.entries()){
    if(!row||Object.keys(row).length!==fields.length||!fields.every(k=>Object.hasOwn(row,k)))
      throw Error('Unexpected observation fields at row '+(i+1));
    const group=groups.get(id(row.form,row.skill,row.track));
    if(![row.form,row.skill,row.track].every(x=>typeof x==='string'&&!x.includes('/'))||
        !group||row.edition!==edition||!Number.isSafeInteger(row.participant)||row.participant<=0||
        !validMark(row.mock)||!validMark(row.reference)||!['mock','reference'].includes(row.first)||
        row.timed!==true||row.fresh!==true||row.verified!==true)throw Error('Ineligible observation at row '+(i+1));
    if(group.has(row.participant))throw Error('Repeated participant for a single comparison');
    group.set(row.participant,row);
  }
  const results=[];
  for(const [comparison,group] of groups){
    const pairs=[...group.values()];
    const delta=p=>p.mock-p.reference;
    const differences=pairs.map(delta);
    const order=['mock','reference'].map(first=>{
      const subset=pairs.filter(p=>p.first===first);
      return {first,n:subset.length,meanDifference:mean(subset.map(delta))};
    });
    const n=differences.length;
    const bias=mean(differences);
    const se=n<2?null:Math.sqrt(differences.reduce((s,d)=>s+(d-bias)**2,0)/(n*(n-1)));
    results.push({comparison,n,order,meanDifference:bias,standardError:se,
      meanAbsoluteDifference:mean(differences.map(Math.abs)),
      status:!n?'no-pairs':order.some(o=>!o.n)?'single-order':'descriptive-only'});
  }
  return {edition,results};
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  if(process.argv.length>3)throw Error('Specify a single local JSON file');
  const rows=process.argv[2]?JSON.parse(readFileSync(process.argv[2],'utf8')):[];
  console.log(JSON.stringify(pilot(rows),null,2));
}
