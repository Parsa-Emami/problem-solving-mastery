import assert from 'node:assert/strict';
import test from 'node:test';
import {emptyState} from '../site/model.mjs';
import {scope,recommend} from '../site/guide/coach-model.mjs';
import {mountCoach} from '../site/guide/coach.mjs';
import {names} from '../site/guide/tracks.mjs';
import {curriculumRoute} from '../site/curriculum-ui.mjs';
import {byArea} from '../site/data/academy/index.mjs';
import {byCourse} from '../site/data/field/security.mjs';
import {exams} from '../site/data/transfer/exams.mjs';
import {courses} from '../site/data/engineering/index.mjs';
import {calendar} from '../site/data/quarter/index.mjs';
import {drills} from '../site/data/field/operations.mjs';
import {devopsDays,devopsPhases} from '../site/data/devops/index.mjs';
import {modes} from '../site/engineering-state.mjs';
import {rubric} from '../site/data/principal/catalog.mjs';
import {attempt} from '../site/transfer-state.mjs';

const today='2026-12-30',at=Date.parse('2026-12-30T08:30:00Z');
const pick=(state,track,route='workspace',date=today)=>recommend({state,track,route,today:date});
const saved=item=>({
  latest:item.quiz?{at,answer:item.quiz.correct}:undefined,
  note:{at,saved:true,mode:modes[2],marks:[25,25,25,25],text:'Local validation completed on a new sample.'}
});

test('all technical workspaces, project workshops and security subcourses have usable first steps',async()=>{
  const state=emptyState(), original=structuredClone(state);
  const check=async(track,route,expected)=>{
    const step=await pick(state,track,route);
    assert.ok(step);
    if(expected) assert.equal(step.area,expected);
    assert.ok(step.why.length>15&&step.method.length>28);
    assert.ok(step.block>0&&step.minutes>=step.block);
    assert.match(step.href,/^#[a-z0-9-]+(?:\/[A-Za-z0-9-]+)*$/);
    assert.equal(curriculumRoute(step.href.slice(1)).track,track);
    return step;
  };
  assert.equal(Object.keys(names).length,12);
  for(const track of Object.keys(names)) await check(track);
  for(const [key,course] of byArea){
    const step=await check('academy','course/'+key,key);
    assert.equal(step.href,course.items[0].href);
  }
  for(const key of byCourse.keys()) await check('security','course/'+key,key);
  for(const item of calendar){
    const step=await check('q1','day/'+item.day,item.key);
    assert.equal(step.href,calendar.find(i=>i.key===item.key).href);
  }
  assert.deepEqual(state,original);
  assert.equal(await pick(state,'academy','europe/nl/2'),null);
  assert.equal(await pick(state,'constructor'),null);
  assert.equal(await pick(state,'q1','day/4','2026-02-29'),null);
});

test('explicit subject wins over planner, which wins over recency on overview screens',async()=>{
  const state=emptyState();
  state.engineering['cloudlab/1']={note:{at}};
  assert.equal((await pick(state,'academy')).area,'cloudlab');
  state.plan.secondary='craft';
  state.plan.main='stacklab';
  assert.equal((await pick(state,'academy')).area,'stacklab');
  assert.equal((await pick(state,'academy','course/archlab/5')).area,'archlab');
  assert.equal((await pick(state,'academy','project/strategy')).area,'mastery-24');
  assert.equal((await pick(state,'q1','course/fullstack')).href,'#q1/day/3');
  assert.equal((await pick(state,'devops-60','network')).href,'#devops/network/NET-01');
  assert.ok(!scope('academy','course/__proto__',state).includes('__proto__'));
  assert.ok(!scope('security','course/https://example.test',state).includes('https:'));
});

test('transfer and professional evidence appear on their own Tehran dates and never leak to another course',async()=>{
  const state=emptyState();
  const start=Date.parse('2026-12-23T21:15:00Z'); // Thursday in Tehran
  attempt(state,'craft',0,JSON.stringify(exams.craft[0][1]),true,start);
  assert.equal((await pick(state,'academy','course/craft')).kind,'next');
  const due=await pick(state,'academy','course/craft','2026-12-31');
  assert.equal(due.href,'#academy/transfer/craft');
  assert.equal((await pick(state,'academy','course/stacklab','2026-12-31')).kind,'next');
  state.professional.craft={base:{at:Date.parse('2026-11-30T09:00:00Z')}};
  assert.equal((await pick(state,'academy','course/craft','2026-12-31')).href,'#academy/review/craft');
  state.professional.craft.follow={at};
  attempt(state,'craft',1,JSON.stringify(exams.craft[1][1]),true,start+7*86400000);
  assert.equal((await pick(state,'academy','course/craft','2026-12-31')).kind,'next');
});

test('a corrected prediction still needs evidence, and an independent checkpoint still needs its rubric',async()=>{
  const state=emptyState();
  const items=byArea.get('craft').items;
  const first=items[0];
  state.engineering[first.id]={latest:{answer:(first.quiz.correct+1)%3,at}};
  const craft=()=>pick(state,'academy','course/craft');
  assert.equal((await craft()).kind,'retry');
  state.engineering[first.id].latest.answer=first.quiz.correct;
  assert.equal((await craft()).kind,'resume');
  for(const item of items.slice(0,4)) state.engineering[item.id]=saved(item);
  state.engineering['craft/4'].note.mode=modes[1];
  assert.equal((await craft()).kind,'checkpoint');
  state.engineering['craft/4'].note.mode=modes[2];
  assert.equal((await craft()).href,items[4].href);
  state.engineering[first.id].note.saved=false;
  assert.equal((await craft()).href,first.href);
  for(const item of courses.node.items) state.engineering[item.id]=saved(item);
  assert.equal((await pick(state,'node')).href,'#academy/transfer/node');
  state.engineering['node/12'].note.marks=[15,15,15,15];
  assert.equal((await pick(state,'node')).kind,'checkpoint');
});

test('short budgets split practice, never a timed assessment or a future interview benchmark',async()=>{
  const state=emptyState();
  state.plan.minutes=15;
  const day=await pick(state,'backend');
  assert.equal(day.block,15);
  assert.equal(day.minutes,90);
  assert.match(day.timing,/Continue later/);
  const diagnostic=await pick(state,'principal-90');
  assert.equal(diagnostic.reserve,true);
  assert.equal(diagnostic.block,45);
  assert.equal((await pick(state,'interview-90')).kind,'setup');
  state.interview.settings.start='2027-01-01';
  assert.equal((await pick(state,'interview-90')).kind,'setup');
  const first=await pick(state,'interview-90','workspace','2027-01-01');
  assert.equal(first.href,'#interview/exercise/benchmark-1-1');
  assert.equal(first.reserve,true);
});

test('drafts and scheduled reviews use the native learning models without replaying private notes',async()=>{
  const state=emptyState();
  const id='PSM-00-Q01';
  state.drafts[id]={updatedAt:at,notes:'private'};
  assert.equal((await pick(state,'mastery-24')).kind,'resume');
  state.attempts[id]={date:'2026-12-25',completed:true,updatedAt:at};
  const review=await pick(state,'mastery-24');
  assert.equal(review.href,'#mastery/reviews');
  assert.doesNotMatch(JSON.stringify(review),/private/);
  state.principal.attempts.example={
    exerciseId:'PSM90-DIAG-CODING',date:'2026-12-25',updatedAt:at,minutes:22,
    verified:true,artifactIds:[],scores:Object.fromEntries(rubric.map(([key,,max])=>[key,max])),evidence:'Evidence given'
  };
  assert.equal((await pick(state,'principal-90')).href,'#principal/reviews');
  state.interview.attempts.test={exerciseId:'algorithm-1-1',date:'2026-12-25',updatedAt:at};
  assert.equal((await pick(state,'interview-90')).href,'#interview/reviews');
});

test('platform review waits for daily evidence and responds to a reopened day or failed check',async()=>{
  const state=emptyState();
  const first=devopsDays[0];
  const mask=drills.get(first.id).mask;
  state.field[first.id]={answers:{[mask===1?2:1]:at}};
  assert.equal((await pick(state,'devops-60')).kind,'retry');
  const phase=devopsPhases[0];
  for(const day of devopsDays.slice(0,phase.last)) state.devops.days[day.id]={complete:true};
  assert.equal((await pick(state,'devops-60')).href,'#devops/roadmap');
  state.devops.gates[phase.id]={complete:true};
  assert.equal((await pick(state,'devops-60')).href,'#devops/exercise/'+devopsDays[phase.last].id);
  state.devops.days[first.id].complete=false;
  assert.equal((await pick(state,'devops-60')).href,'#devops/exercise/'+first.id);
});

test('a correct selection without policy results remains open, low self-ratings invite a voluntary repeat',async()=>{
  const state=emptyState();
  const app=byCourse.get('appsec').weeks[0];
  state.field[app.id]={answers:{[app.mask]:at},note:{complete:true}};
  assert.equal((await pick(state,'security')).kind,'retry');
  for(const key of ['social-90','reverse-90','red-readiness-90']){
    state.specializations[key]['01']={score:69,evidence:'Observation',updatedAt:at};
    const repeat=await pick(state,key);
    assert.equal(repeat.kind,'retry');
    assert.match(repeat.href,/week\/01$/);
    state.specializations[key]['01'].score=null;
    assert.match((await pick(state,key)).href,/week\/02$/);
  }
});

test('clearing a host cancels a pending recommendation, even if its module resolves later',async()=>{
  const host={classList:{add(){}},replaceChildren(...children){this.children=children;}};
  const previous=mountCoach(host,{state:emptyState(),track:'principal-90',today});
  await mountCoach(host,null);
  await previous;
  assert.equal(host.hidden,true);
  assert.deepEqual(host.children,[]);
});
test('applied feedback respects confidence, timing, parent scope and first-choice history',async()=>{
  const state=emptyState();
  const miss={hit:false,answer:1,date:today,at,confidence:'sure'};
  state.applied.design={first:miss,latest:miss};
  const reaction=await pick(state,'q1');
  assert.equal(reaction.href,'#applied/design');
  assert.match(reaction.why,/confident/);
  assert.equal((await pick(state,'q1','course/architecture')).href,'#q1/day/1');
  state.applied.design.latest={...miss,at:at+1,hit:true};
  state.applied.design.work={checked:true,text:'a complete explanation of the result',at:at+2};
  assert.equal((await pick(state,'q1','day/2')).href,'#q1/day/2');
  const reminder=await pick(state,'q1','day/2','2026-12-31');
  assert.equal(reminder.kind,'review');
  assert.equal(reminder.href,'#applied/design');
  assert.equal(state.applied.design.first.hit,false);
  state.applied.security={first:miss,latest:miss};
  assert.equal((await pick(state,'security')).href,'#applied/security');
  assert.equal((await pick(state,'security','course/privacy')).href,'#security/course/privacy/1');
  state.applied['mastery-24']={first:miss,latest:miss};
  state.attempts['PSM-00-Q01']={date:'2026-12-25',completed:true,updatedAt:at};
  assert.equal((await pick(state,'mastery-24')).href,'#mastery/reviews');
});
test('a review identifies weak recorded criteria using proportions within that rubric only',async()=>{
  const state=emptyState();
  const date='2026-12-25';
  state.attempts['PSM-00-Q01']={date,completed:true,rubric:[10,15,20,9,10,10,10,5]};
  const basic=await pick(state,'mastery-24');
  assert.match(basic.method,/Correctness \(9\/20\)/);
  state.interview.attempts.example={date,exerciseId:'algorithm-1-1',scores:[4,4,1,5]};
  assert.match((await pick(state,'interview-90')).method,/Verification \(1\/5\)/);
  state.principal.attempts.example={
    exerciseId:'PSM90-DIAG-CODING',date,updatedAt:at,minutes:22,
    verified:true,artifactIds:[],scores:{...Object.fromEntries(rubric.map(([key,,max])=>[key,max])),measurement:3},
    evidence:'Evidence given'
  };
  assert.match((await pick(state,'principal-90')).method,/Measurement and evidence \(3\/10\)/);
  state.attempts['PSM-00-Q01'].rubric=[0,0,0,0,0,0,0,0];
  assert.doesNotMatch((await pick(state,'mastery-24')).method,/low rating/);
});
test('a newer active course wins even if a prior recommendation resolves after rendering',async()=>{
  const doc=globalThis.document;
  class Node {
    children=[];
    classList={add(){}};
    append(...nodes){this.children.push(...nodes);}
    replaceChildren(...nodes){this.children=nodes;}
    addEventListener(){}
  }
  globalThis.document={createElement:()=>new Node()};
  try {
    const host=new Node();
    const state=emptyState();
    const previous=mountCoach(host,{state,track:'security',today});
    const next=mountCoach(host,{state,track:'mastery-24',today});
    await Promise.all([previous,next]);
    const [copy,actions]=host.children;
    assert.equal(host.hidden,false);
    assert.match(copy.children[0].textContent,/15 min/);
    assert.equal(actions.children[0].href,'#mastery/exercise/PSM-00-Q01');
    assert.equal(actions.children[1].children[0].textContent,'How to practise');
    await mountCoach(host,null);
    assert.equal(host.hidden,true);
  } finally {
    if(doc===undefined) delete globalThis.document;
    else globalThis.document=doc;
  }
});
