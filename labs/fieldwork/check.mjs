import {readFileSync} from 'node:fs';
import {ids,getSuite,runSuite,audit} from '../../site/data/workshop/engine/registry.mjs';
import {checks} from './regressions.mjs';

function parse(args){
  const files=args.filter(x=>x.startsWith('--extra='));
  const options=args.filter(x=>x.startsWith('-')&&!files.includes(x));
  const chosen=args.filter(x=>!x.startsWith('-'));
  if(files.length>1||files.length&&(chosen.length!==1||options.includes('--contract'))||
     options.some(x=>!['--mine','--contract','--json'].includes(x))||
     chosen.some(id=>!ids.includes(id))||new Set(chosen).size!==chosen.length||
     (options.includes('--contract')&&(chosen.length!==1||options.includes('--mine'))))
    throw Error('Usage: node labs/fieldwork/check.mjs [--json] [--mine] [area ...] [--extra=cases.json] or --contract area\nAreas: '+ids.join(', '));
  const extra=files.length?JSON.parse(readFileSync(files[0].slice(8),'utf8')):[];
  if(!Array.isArray(extra)||files.length&&!extra.length)throw Error('Expected a nonempty array of additional cases');
  return {extra,mine:options.includes('--mine'),contract:options.includes('--contract'),
    json:options.includes('--json'),areas:chosen.length?chosen:ids};
}

async function main(){
  const {extra,mine,contract,json,areas}=parse(process.argv.slice(2));
  if(contract){
    const id=areas[0],suite=getSuite(id);
    console.log(JSON.stringify({id,contract:suite.contract,examples:suite.fixtures},null,2));
    return;
  }
  const solutions=mine?(await import('./student.mjs')).solutions:null;
  const rows=[];
  for(const id of areas){
    let report;
    if(mine){
      if(!Object.hasOwn(solutions,id)||typeof solutions[id]!=='function')
        report={id,ok:false,error:'Missing function in labs/fieldwork/student.mjs'};
      else {
        const result=runSuite(id,solutions[id],extra);
        report={id,ok:result.failed===0,result};
      }
    }else{
      report=audit(id);
      if(extra.length){
        report.correct=runSuite(id,getSuite(id).solve,extra);
        report.ok=report.ok&&!report.correct.failed;
      }
      if(Object.hasOwn(checks,id)){
        try{checks[id]();report.regression=true;}
        catch(error){report.regression=false;report.ok=false;report.error=String(error);}
      }
    }
    rows.push(report);
    if(!report.ok)process.exitCode=1;
    if(!json){
      const r=mine?report.result:report.correct;
      console.log(report.ok?'PASS':'FAIL',id,r?r.passed+'/'+r.total:'missing',
        mine?'learner':'reference · '+report.faulty.failed+' differences exposed');
      if(!report.ok)console.error(JSON.stringify(report.error??r.first??report.faulty));
    }
  }
  if(json)console.log(JSON.stringify({mode:mine?'learner':'reference',rows},null,2));
}
main().catch(error=>{console.error(error.message);process.exitCode=1;});
