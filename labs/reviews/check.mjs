import {deepStrictEqual} from 'node:assert/strict';
import {projects} from '../../site/data/reviews/projects.mjs';

export async function compare(run,input,expected){
  for(let trial=0;trial<2;trial++){
    const copy=structuredClone(input);
    const actual=await run(copy);
    deepStrictEqual(copy,input,'Changed input');
    deepStrictEqual(actual,expected);
  }
}

if(import.meta.main){
  const [id,mode,...rest]=process.argv.slice(2);
  if(id==='--list'&&!mode){
    for(const [key,p] of Object.entries(projects)) console.log(key+' · '+p.title);
  } else if(rest.length||id!=='all'&&!Object.hasOwn(projects,id)||!['--show','--reference','--mine'].includes(mode)){
    console.error('Use --list or <project|all> <--show|--reference|--mine>');
    process.exitCode=2;
  } else {
    const run=mode==='--mine'?(await import('./student.mjs')).student:
      mode==='--reference'?(await import('./reference.mjs')).reference:null;
    let passed=0,total=0;
    for(const key of id==='all'?Object.keys(projects):[id]){
      const project=projects[key];
      if(!run) console.log(project.title+'\n'+project.contract);
      for(const [i,[input,expected]] of project.tests.entries()){
        const label=key+' #'+(i+1);
        if(!run){console.log(label+' · '+JSON.stringify(input));continue;}
        total++;
        try{
          await compare(run[key],input,expected);
          passed++;
        }catch(error){
          console.error(label+' · '+String(error?.message??error).slice(0,450));
        }
      }
    }
    if(run){
      console.log(passed+'/'+total+' project cases passed · '+mode.slice(2));
      if(passed!==total) process.exitCode=1;
    }
  }
}
