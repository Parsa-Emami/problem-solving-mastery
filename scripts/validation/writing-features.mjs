// Training helper. Exchange inputs via pipes and never print candidate text.
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {writingFeatures} from '../../site/ielts/writing-features.mjs';
import {writingCases} from './writing-cases.mjs';
import {extra} from './writing-extra.mjs';
const hashes=(s,width)=>{
  const w=s.toLowerCase().match(/[a-z]+/g)||[];
  return [...new Set(w.slice(width-1).map((_,i)=>
    createHash('sha256').update(w.slice(i,i+width).join(' ')).digest('hex').slice(0,20)))];
};
const blocked=[];
for(const {answer,prompt} of writingCases(process.argv[2],true)){
  blocked.push({passages:hashes(answer,6),topics:hashes(prompt.split('\n')[0],3)});
}
// An independent check must fail on contamination, never quietly select
// a different training set based on the separate evaluation sample.
const heldOut=process.env.MASTERY_WRITING_EXTRA?extra(process.env.MASTERY_WRITING_EXTRA).map(({answer,prompt})=>
  ({passages:hashes(answer,6),topics:hashes(prompt,3)})):[];
const features=JSON.parse(readFileSync(0,'utf8')).map(({answer,prompt,task})=>{
  const passages=hashes(answer,6),topics=hashes(prompt,3);
  const intersection=(a,b)=>a.filter(x=>b.has(x)).length/Math.max(1,Math.min(a.length,b.size));
  const t=new Set(topics),p=new Set(passages);
  const matches=b=>intersection(b.passages,p)>.15||intersection(b.topics,t)>.45;
  if(blocked.some(matches))return null;
  if(heldOut.some(matches))throw Error('Possible overlap with independent Writing tasks');
  return writingFeatures(answer,prompt,task).values;
});
console.log(JSON.stringify(features));
