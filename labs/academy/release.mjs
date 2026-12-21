import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {models} from '../../site/data/academy/models.mjs';
import {rehearse} from './recover.mjs';

// Small fictional inputs, never cloud credentials. A real promotion service
// would obtain authenticated evidence from outside the artifact's trust domain.
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
export function decide({bytes,receipt,traffic,zones,compatible,restored}){
  const blockers=models.devsecops.run({...receipt,digest:hash(bytes)});
  const canary=models.ops.run(traffic);
  const {surviving,deficit}=models.cloudlab.run(zones);
  if(!compatible) blockers.push('compatibility');
  if(!restored) blockers.push('restore');
  if(deficit) blockers.push('capacity');
  if(canary!=='promote') blockers.push('canary-'+canary);
  return {decision:blockers.length?'hold':'promote',blockers,surviving,deficit,canary};
}

export function drill(){
  const bytes=readFileSync(new URL('./recover.mjs',import.meta.url));
  const receipt={subject:hash(bytes),revision:'r2',tested:'r2',trusted:true,green:true};
  const trace=rehearse();
  const last=trace.at(-1);
  const restored=last.effects===2&&last.rows.every(t=>t.orders===1&&!t.pending);
  const zones={a:60,b:60,c:60,demand:90,database:100};
  const traffic={base:1000,errors:5,canary:200,bad:2};
  const base={bytes,receipt,traffic,zones,compatible:true,restored};
  const changes={
    baseline:{},
    replaced:{bytes:Buffer.concat([bytes,Buffer.from(' ')])},
    oldTests:{receipt:{...receipt,tested:'r1'}},
    surge:{zones:{...zones,demand:130}},
    shortSample:{traffic:{...traffic,canary:80}},
    regression:{traffic:{...traffic,bad:5}},
    schemaChange:{compatible:false},
    combined:{restored:false,traffic:{...traffic,errors:20},zones:{...zones,database:80}},
  };
  return Object.entries(changes).map(([scenario,patch])=>({scenario,...decide({...base,...patch})}));
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
  for(const row of drill()) console.log(JSON.stringify(row));
}
