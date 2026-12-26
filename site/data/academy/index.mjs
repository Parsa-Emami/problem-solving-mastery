import {reviewBook,readings} from '../reviews/index.mjs';
import {areas,lengthFor,isAcademy,studyHref} from '../../academy-state.mjs';
import {practiceReport,completed} from '../../engineering-state.mjs';
import {models} from './models.mjs';
import {sources,reviewed} from './sources.mjs';
import {baseRows,groupFor} from './base.mjs';
import {studies} from '../studies/index.mjs';
import {focusAreas} from '../../plan-state.mjs';
import {origin} from '../../study-links.mjs';

export const groups=['Engineering','CEH','OffSec 200','OffSec 300'];
export const scope='Original defensive companions to public topic lists. Use only the supplied fictional records. Official training, paid labs, exam questions and certification are separate. The 1% name describes a practice goal. Scores are self-reported and do not establish a percentile.';
export const rhythm='Plan 120 minutes for each core lesson. Recall for 10 minutes, read and trace the example for 20, build for 55, change one assumption for 20 and defend the result for 15. Repeat without notes after seven days.';
export const vendorNotes='OffSec calls the 200 series foundational and the 300 series advanced. These companions assume intermediate programming and networking skills. EXP-312 was removed in January 2026. The 400 series is a separate expert tier. CEH lessons 1–20 follow the training modules, not exam weights. Lessons 21–28 integrate multiple controls. Subsequent workshops extend these decisions to new scenarios. EC-Council publishes a separate 2027 exam outline. For OSCP+ exams starting at or after 08:00 GMT on 1 December 2026, OffSec applies equated scaled scoring. Consult the provider for exam-specific details.';
export const vendorSources=['ceh','handbook','catalog','levels','retired','oscpScoring'].map(k=>sources[k]);
export const routes=[
  ['Build a reliable product',['craft','archlab','stacklab'],'Deliver a receipt once under retry. Explain the business invariant, show the browser journey and defend a migration.'],
  ['Operate a platform',['ops','cloudlab','devsecops'],'Model losing a zone, reject a mismatched artifact, decide a canary and prove recovery.'],
  ['Review controls',['ceh','pen200','pen210','web200'],'Use written scope and an approved inventory. Link each finding to a control, a retest and a limit.'],
  ['Respond to an incident',['soc200','th200','ir200'],'Reconcile a missing event, measure a detection rule and recover the ledger. Keep unknowns explicit.'],
  ['Defend complex systems',['pen300','web300','exp301','ai300'],'Combine independent authority, storage safety, memory ownership and a reversible stop decision.'],
];
// Link each CEH topic to a runnable policy, case or tabletop in the wider library.
const cehPractice=[
  '#academy/course/pen200/1','#security/course/privacy/3','#security/course/patch/1','#security/course/cloud/2',
  '#security/course/patch/7','#security/course/identity/6','#security/course/response/3','#security/course/cloud/4',
  '#social/week/01','#security/course/appsec/7','#security/course/identity/8','#security/course/detection/7',
  '#security/course/appsec/6','#security/course/appsec/2','#security/course/appsec/3','#academy/course/pen210/2',
  '#security/course/privacy/5','#security/course/response/4','#security/course/cloud/1','#security/course/identity/3',
];

// Each companion points back to a working prerequisite or a parallel project.
const descriptions={
  craft:['Basic programming, SQL and Git','Find a causal explanation, test it and defend a reversible decision.','Principal 90','#principal/practice'],
  archlab:['Transactions, HTTP and a context diagram','Migrate a booking boundary while preserving writer authority and old readers.','Q1 architecture','#q1/course/architecture'],
  stacklab:['JavaScript, SQL and HTTP','Deliver an accessible receipt flow that survives stale replies and duplicate submissions.','Q1 full stack','#q1/course/fullstack'],
  ops:['A shell, Git and basic networking','Keep a workload available during a change and reverse a failed canary.','DevOps 60','#devops/practice'],
  cloudlab:['IP prefixes, SQL and a service diagram','Size a multi-zone service, compare three providers and rehearse data recovery.','Q1 system design','#q1/course/design'],
  devsecops:['CI, identity and artifact basics','Bind promotion to tested bytes and verified origin, then rehearse a hold.','Supply chain security','#security/course/supply'],
  ceh:['Basic networking, HTTP and identity concepts','Build a twenty-control assurance report with a midpoint and final defense.','Networking Lab','#devops/network'],
  pen200:['Scope and evidence basics','Document an authorized assessment and close findings on the tested revision.','Red Team Readiness','#red-readiness/practice'],
  pen210:['Network zones, identity and inventory','Model segmentation and restore managed access during a policy change.','Networking Lab','#devops/network'],
  web200:['HTTP, SQL and data validation','Verify scoped responses, cache separation and side effects in the Order API.','Order API','#security/course/appsec'],
  soc200:['Basic logs and timestamps','Reconcile synthetic telemetry and brief the next shift on missing evidence.','Detection Engineering','#security/course/detection'],
  th200:['Event normalization and simple ratios','Test a hypothesis on labeled batches and estimate analyst workload.','SOC-200 companion','#academy/course/soc200'],
  ir200:['Triage, transactions and service objectives','Plan containment and verify recovery time and missing history separately.','Response and recovery','#security/course/response'],
  pen300:['Policy decisions and incident response','Identify correlated dependencies and rehearse degraded access with a safe stop.','IR-200 companion','#academy/course/ir200'],
  web300:['Web controls, transactions and a local SQL runtime','Review authority across queues, concurrent approvals and rollback boundaries.','WEB-200 companion','#academy/course/web200'],
  exp301:['Basic integers, arrays and resource ownership','Specify safe length and lifetime contracts and test bounded state transitions.','Engineering judgment','#academy/course/craft'],
  ai300:['Policy decisions, risk and evaluation metrics','Bind authority to a proposal and test suspension with pending work.','AI agent security','#security/course/agents'],
};

// Module ends carry an independent review. Workshop IDs never alias dated material.
function projectLessons(key){
  const items=[];
  const prior=baseRows[key]?.length??0;
  for(const [module,entries] of studies[key]){
    for(const [k,row] of entries.entries()){
      const [source,title,concept,task,transfer,output,question,answer,why]=row;
      const n=prior+items.length+1,gate=k===entries.length-1;
      const id=(isAcademy(key)?'':'work/')+key+'/'+n;
      if(row.length!==9||!sources[source]||!module||!row.every((v,i)=>i===7||v?.trim()))
        throw Error('Invalid project lesson '+id);
      items.push({id,n,key,module,title,concept,task,transfer,output,reading:sources[source],gate,final:n===lengthFor(key),
        related:'#academy/transfer/'+key,href:studyHref(key)+'/'+n,minutes:gate?120:75,
        quiz:{question,correct:JSON.stringify(answer),why,written:true}});
    }
  }
  if(items.length+prior!==lengthFor(key)) throw Error('Project index mismatch '+key);
  return items;
}
export const courses=Object.entries(areas).map(([key,title])=>{
  const [needs,outcome,bridge,destination]=descriptions[key];
  const group=groupFor(key);
  const href='#academy/course/'+key;
  const items=baseRows[key].map((row,index)=>{
    if(row.length!==11 || row.some(s=>!s?.trim()) || !sources[row[1]]) throw Error('Invalid lesson '+key+' '+index);
    const [name,source,concept,task,transfer,output,question,answer,b,c,why]=row;
    const n=index+1, id=key+'/'+n;
    // Stable IDs preserve answer indexes across edits and unrelated course additions.
    const order=[...id].reduce((sum,char)=>Math.imul(sum^char.charCodeAt(0),16777619),2166136261);
    const correct=((order^(order>>>16))>>>0)%3;
    const choices=[b,c];
    choices.splice(correct,0,answer);
    return {id,n,key,title:name,related:key==='ceh'&&index<20?cehPractice[index]:destination,concept,task,transfer,output,reading:sources[source],
      minutes:120,href:href+'/'+n,gate:n%(key==='ceh'&&n<=20?10:4)===0,quiz:{question,choices,correct,why}};
  });
  items.push(...projectLessons(key));
  if(items.length!==lengthFor(key) || !models[key]) throw Error('Incomplete course '+key);
  return {key,title,group,needs,outcome,bridge,destination,href,items,unit:'Lesson',model:models[key]};
});
export const byKey=new Map(courses.map(c=>[c.key,c]));
export const lessons=courses.flatMap(c=>c.items);
export const extensions=Object.keys(studies).filter(key=>!isAcademy(key)).map(key=>({
  key,title:focusAreas[key]+' · Project workshop',unit:'Lesson',href:studyHref(key),
  bridge:'Original course',destination:origin(key),items:projectLessons(key),extension:true,
  needs:'Finish the corresponding course or reproduce the starting artifact independently.',
  outcome:studies[key].map(([name])=>name).join(' · '),
}));
export const catalog=[...courses,...extensions];
export const byArea=new Map(catalog.map(c=>[c.key,c]));
export const studyLessons=catalog.flatMap(c=>c.items.filter(i=>i.module));
export const courseMinutes=c=>c.items.reduce((n,i)=>n+i.minutes,0);
export const projectRhythm='For a 75-minute workshop, predict for 10 minutes, implement for 35, change one assumption for 15 and record evidence for 15. For a 120-minute review, spend the extra 45 minutes on a clean rerun, another case and a defense. Use integers or arrays in the output check. The project itself needs separate evidence.';
export const sourceList=[...Object.values(sources),...Object.values(readings).map(([,name,url])=>[name,url])];
export const version=reviewed;

// A draft or a failed retry reopens later reviews even after a backup merge.
export function report(c,state){
  const raw=practiceReport(c,state);
  const firstGap=raw.pending[0]?.n??Infinity;
  const openReviews=c.items.filter(i=>i.gate&&i.n>firstGap&&completed(i,state[i.id]));
  const pending=c.items.filter(i=>raw.pending.includes(i)||openReviews.includes(i));
  return {...raw,pending,count:c.items.length-pending.length,independent:raw.independent-openReviews.length};
}
export function commands(key) {
  return ['node labs/academy/check.mjs '+key+' --show','node labs/academy/check.mjs '+key+' --mine',
    'node labs/academy/check.mjs '+key+' --reference','node labs/academy/recover.mjs','node labs/academy/release.mjs'];
}
export function academyBook() {
  const cite=([label,url])=>'['+label+']('+url+')';
  const lines=['## Academy · Engineering and security',scope,rhythm,vendorNotes,'Sources reviewed '+reviewed,
    ...vendorSources.map(cite),'Start in labs/academy/README.md. Review the integrated project and role paths in docs/academy.md.',
    ...routes.map(([title,keys,goal])=>title+' · '+keys.map(k=>areas[k]).join(' → ')+' · '+goal)];
  lines.push(projectRhythm,'For additional inputs use labs/transfer/README.md and the seeded practice command for your area.');
  for(const c of catalog) {
    lines.push('### '+c.title,c.needs,c.outcome,'Bridge · '+c.bridge);
    if(c.model){
      lines.push(c.model.title,c.model.contract,'~~~sh\n'+commands(c.key).join('\n')+'\n~~~');
      for(const t of c.model.cases) lines.push(t.label+' · `'+JSON.stringify(t.input)+'`',
        '<details><summary>Expected</summary>\n\n`'+JSON.stringify(t.expected)+'`\n\n</details>');
    }
    lines.push('~~~sh\nnode labs/transfer/practice.mjs '+c.key+' 42 --show\n~~~');
    for(const i of c.items) {
      const q=i.quiz;
      const choices=q.written?[]:q.choices.map(text=>'- '+text);
      const answer=q.written?q.correct:q.choices[q.correct];
      lines.push('#### '+i.id+' · '+i.title,...(i.module?[i.module+' · '+i.minutes+' minutes']:[]),i.concept,cite(i.reading),i.task,'Change · '+i.transfer,'Keep · '+i.output,
        '[Related practice](https://parsa-emami.github.io/problem-solving-mastery/'+i.related+')',
        q.question,...choices,
        '<details><summary>Check after answering</summary>\n\n'+answer+' · '+q.why+'\n\n</details>');
      if(i===c.items.at(-1)) lines.push('After your attempt, run the worked calculation with `node labs/transfer/finals.mjs '+c.key+'`. Try a different input in a local copy.');
      if(i.gate) lines.push('Independent review · Finish prior lessons, pass this check and score at least 80/100 against the four criteria in the lab guide.');
    }
  }
  lines.push(...reviewBook());
  return lines;
}
