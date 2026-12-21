import {deepStrictEqual} from 'node:assert';
import {assignments} from '../../site/data/transfer/cases.mjs';

const [key,mode,...extra]=process.argv.slice(2);
if(key==='--list'&&!mode){
  for(const [id,task] of Object.entries(assignments)) console.log(id+' · '+task.title);
} else if(extra.length || !['--show','--mine','--reference'].includes(mode) ||
  key!=='all'&&!Object.hasOwn(assignments,key)) {
  console.error('Use --list or <area|all> <--show|--mine|--reference>.');
  process.exitCode=2;
} else {
  const keys=key==='all'?Object.keys(assignments):[key];
  const run=mode==='--mine'?(await import('./student.mjs')).student:
    mode==='--reference'?(await import('./reference.mjs')).reference:null;
  let passed=0,total=0;
  for(const id of keys){
    const task=assignments[id];
    if(!run) console.log(id+' · '+task.title+'\n'+task.contract+'\n'+task.project);
    for(const [input,expected] of task.examples){
      if(!run){
        console.log(JSON.stringify(input)+' → '+JSON.stringify(expected));
        continue;
      }
      total++;
      try {
        // Run twice with fresh inputs to catch common mutation and state leaks.
        for(let i=0;i<2;i++){
          const copy=structuredClone(input);
          const result=await run[id](copy);
          deepStrictEqual(copy,input,'Input changed');
          deepStrictEqual(result,expected);
        }
        passed++;
      } catch(error){
        console.error(id+' · '+JSON.stringify(input)+' · '+String(error.message).slice(0,450));
      }
    }
  }
  if(run){
    console.log(passed+'/'+total+' public cases passed · '+(mode==='--mine'?'student':'reference'));
    if(passed!==total) process.exitCode=1;
  }
}
