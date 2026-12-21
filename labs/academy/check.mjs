import {isDeepStrictEqual} from 'node:util';
import {models} from '../../site/data/academy/models.mjs';

const [key,mode,...extra]=process.argv.slice(2);
if(extra.length || !(key==='all'||Object.hasOwn(models,key)) || !['--show','--mine','--reference'].includes(mode)){
  console.error('Usage: node labs/academy/check.mjs <all|'+Object.keys(models).join('|')+'> <--show|--mine|--reference>');
  process.exitCode=2;
} else {
  const mine=mode==='--mine'?(await import('./student.mjs')).default:null;
  let total=0,passed=0;
  for(const [name,suite] of Object.entries(models)){
    if(key!=='all' && key!==name) continue;
    console.log(name+' · '+suite.title);
    if(mode==='--show') console.log(suite.contract);
    for(const row of suite.cases){
      if(mode==='--show'){
        console.log(row.label,JSON.stringify(row.input),'→',JSON.stringify(row.expected));
        continue;
      }
      total++;
      const input=structuredClone(row.input);
      let actual;
      try {
        actual=mine?mine[name](input):suite.run(input);
      } catch(error){
        console.error('FAIL',row.label,error.message);
        continue;
      }
      if(isDeepStrictEqual(actual,row.expected) && isDeepStrictEqual(input,row.input)){
        passed++;
      } else {
        console.error('FAIL',row.label,'expected',row.expected,'received',actual,
          isDeepStrictEqual(input,row.input)?'':'input mutated');
      }
    }
  }
  if(total){
    console.log(passed+'/'+total+' checks passed · '+mode.slice(2));
    if(passed!==total) process.exitCode=1;
  }
}
