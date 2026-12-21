// Summarize the actual study units without printing any protected interview prompts.
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
import {focusAreas} from '../site/plan-state.mjs';
import {baseline} from '../site/data/baseline.mjs';
import {days} from '../site/data/practice.mjs';
import {exercises as principal} from '../site/data/principal/index.mjs';
import {exercises as interview} from '../site/data/interview/index.mjs';
import {devopsDays} from '../site/data/devops/index.mjs';
import {networkLessons} from '../site/data/devops/network.mjs';
import {courses as security} from '../site/data/field/security.mjs';
import readiness from '../site/data/specializations/security.mjs';
import reverse from '../site/data/specializations/reverse.mjs';
import social from '../site/data/social/course.mjs';
import {courses as engineering} from '../site/data/engineering/index.mjs';
import {courses as academy,extensions} from '../site/data/academy/index.mjs';
import {calendar} from '../site/data/quarter/index.mjs';
import {assignments} from '../site/data/transfer/cases.mjs';
import {exams} from '../site/data/transfer/exams.mjs';

export function audit(){
  const rows=new Map();
  const workshops=new Map(extensions.map(c=>[c.key,c.items]));
  function add(key,units,task){
    if(rows.has(key)||!Object.hasOwn(focusAreas,key)) throw Error('Unexpected inventory key '+key);
    const tasks=[...units.map(task),...(workshops.get(key)??[]).map(i=>i.task)].map(s=>s?.trim().replace(/\s+/g,' ').toLowerCase());
    const reserved=units.filter(i=>i.kind==='benchmark').length;
    const lab=assignments[key];
    const samples=[...(lab?.examples??[]),...(exams[key]??[])];
    rows.set(key,{area:key,units:tasks.length,reserved,missing:tasks.filter(t=>!t).length,
      repeated:tasks.length-new Set(tasks).size,publicCases:lab?.examples.length??0,
      differentInputs:new Set(samples.map(([input])=>JSON.stringify(input))).size});
  }
  for(const c of academy) add(c.key,c.items,i=>i.task);
  for(const key of new Set(calendar.map(i=>i.key))) add(key,calendar.filter(i=>i.key===key),i=>i.task);
  for(const [key,c] of Object.entries(engineering)) add(key,c.items,i=>i.task);
  add('mastery-24',[...baseline,...days],i=>i.prompt);
  add('principal-90',principal,i=>i.prompt);
  add('interview-90',interview,i=>i.prompt);
  add('devops-60',devopsDays,i=>i.lab);
  add('network',networkLessons,i=>i.procedure.join(' '));
  for(const c of security) add(c.key,c.weeks,w=>w.build);
  for(const [key,c] of [['red-readiness-90',readiness],['reverse-90',reverse],['social-90',social]])
    add(key,c.weeks,row=>row[2]);
  for(const key of Object.keys(focusAreas)) if(key!=='q1'&&!rows.has(key)) throw Error('Missing area '+key);
  return [...rows.values()];
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const rows=audit();
  console.table(rows);
  console.log(rows.length+' areas · '+rows.reduce((n,r)=>n+r.units,0)+' primary entries · '+
    rows.reduce((n,r)=>n+r.units-r.reserved,0)+' workbook entries plus '+rows.length+' transfer projects');
  if(rows.some(r=>r.missing||r.repeated||r.publicCases!==4||r.differentInputs!==6)) process.exitCode=1;
}
