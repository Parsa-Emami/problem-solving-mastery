import {deepStrictEqual} from 'node:assert/strict';
import {makeInput,parseSeed} from '../../site/data/drills/generate.mjs';
import {assignments} from '../../site/data/transfer/cases.mjs';

const [key,raw,mode,count='1',...extra]=process.argv.slice(2);
const seed=parseSeed(raw),rounds=parseSeed(count);
if(extra.length||seed===null||!rounds||rounds>1000||
  key!=='all'&&!Object.hasOwn(assignments,key)||!['--show','--mine','--reference'].includes(mode)){
  console.error('Use <area|all> <seed 0–4294967295> <--show|--mine|--reference> [rounds 1–1000].');
  process.exitCode=2;
} else {
  const keys=key==='all'?Object.keys(assignments):[key];
  const student=mode==='--mine'?(await import('./student.mjs')).student:null;
  const oracle=mode==='--show'?null:(await import('./reference.mjs')).reference;
  let passed=0,total=0;
  for(const id of keys){
    if(!oracle) console.log(id+' · '+assignments[id].contract);
    for(let i=0;i<rounds;i++){
      const n=(seed+i)>>>0,input=makeInput(id,n),name=id+' · seed '+n+' · '+JSON.stringify(input);
      if(!oracle){console.log(name);continue;}
      total++;
      try{
        const copy=structuredClone(input);
        const expected=oracle[id](copy);
        deepStrictEqual(copy,input,'Reference mutated its argument');
        if(student){
          for(let trial=0;trial<2;trial++){
            const data=structuredClone(input);
            const output=await student[id](data);
            deepStrictEqual(data,input,'Input changed');
            deepStrictEqual(output,expected);
          }
        } else {
          deepStrictEqual(oracle[id](makeInput(id,n)),expected,'Reference is not reproducible');
          if(rounds===1) console.log(name+' → '+JSON.stringify(expected));
        }
        passed++;
      } catch(error){
        if(total-passed<=10) console.error(name+' · '+String(error?.message??error).slice(0,480));
      }
    }
  }
  if(oracle){
    console.log(passed+'/'+total+(student?' student comparisons passed':' reference replays passed'));
    if(passed!==total) process.exitCode=1;
  }
}
