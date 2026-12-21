import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync,spawnSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {catalog,studyLessons,byArea,extensions,report} from '../site/data/academy/index.mjs';
import {studies} from '../site/data/studies/index.mjs';
import {lengthFor,writtenId} from '../site/academy-state.mjs';
import {resolveCurriculumRoute} from '../site/curriculum-router.mjs';
import {normalizeAnswer} from '../site/transfer-state.mjs';
import {makeInput,parseSeed} from '../site/data/drills/generate.mjs';
import {reference} from '../site/data/drills/oracles.mjs';
import {emptyState,readState,mergeState} from '../site/model.mjs';
import {modes,readEngineering} from '../site/engineering-state.mjs';
import {planWeek,workshopQueue} from '../site/plan-model.mjs';
import {journal} from '../site/session-view.mjs';

test('all 40 areas have distinct, linked modules with checks, evidence and a final independent review',async()=>{
  assert.equal(catalog.length,40);
  assert.equal(extensions.length,23);
  assert.equal(studyLessons.length,316);
  assert.equal(studyLessons.filter(i=>i.gate).length,84);
  assert.equal(resolveCurriculumRoute('academy/studies').view,'practice');
  for(const field of [i=>i.title,i=>i.id,i=>i.href,i=>i.task,i=>i.concept,i=>i.transfer,i=>i.output,i=>i.quiz.question,i=>i.quiz.why])
    assert.equal(new Set(studyLessons.map(field)).size,studyLessons.length);
  const guide=readFileSync('docs/catalog-audit.md','utf8');
  for(const c of catalog){
    assert.ok(guide.includes(c.href+')'),c.key);
    assert.equal(c.items.length,lengthFor(c.key));
    const finale=c.items.at(-1);
    assert.ok(finale.gate&&JSON.parse(finale.quiz.correct).length>=2,finale.id);
    const work=c.items.filter(i=>i.module);
    if(c.extension) assert.deepEqual((await workshopQueue(c.key,emptyState())).map(r=>r.href),work.map(i=>i.href));
    assert.deepEqual(work.filter(i=>i.gate).map(i=>i.module),studies[c.key].map(([name])=>name));
    for(const i of work){
      assert.ok(writtenId(i.id));
      assert.ok(i.quiz.written&&!i.quiz.choices);
      assert.equal(normalizeAnswer(i.quiz.correct),i.quiz.correct);
      assert.equal(resolveCurriculumRoute(i.href.slice(1)).view,'practice');
      assert.equal(i.gate,c.items[i.n]?.module!==i.module);
      assert.equal(i.minutes,i.gate?120:75);
    }
  }
});

const note={mode:modes[2],at:3,saved:true,marks:[25,25,15,15],text:'One clean rerun and a changed input with a limited conclusion.'};
const record=i=>({latest:{answer:i.quiz.correct,at:2},note});
test('written outputs survive restore without aliasing original sessions, a revised answer reopens later reviews',async()=>{
  const c=byArea.get('node');
  const a=emptyState(),b=emptyState();
  const i=c.items[0];
  a.engineering['node/1']={first:{at:1,answer:0}};
  a.engineering[i.id]={first:{at:1,answer:'[ -1, -9 ]'}};
  for(const item of c.items) b.engineering[item.id]=record(item);
  const merged=mergeState(a,b);
  const state=merged.engineering;
  assert.deepEqual(merged,mergeState(b,a));
  assert.deepEqual(readState(merged),merged);
  assert.equal(state['node/1'].first.answer,0);
  assert.equal(state[i.id].first.answer,'[-1,-9]');
  assert.equal(report(c,state).count,c.items.length);
  assert.equal(report(c,state).correct,c.items.length-1);
  assert.match(journal(c,state),/First output · \[-1,-9\]/);
  state[i.id].latest={at:4,answer:'-1'};
  assert.deepEqual((await workshopQueue('node',merged)).map(x=>x.href),[i.href,c.items.at(-1).href]);
  for(const id of ['work/node/0','work/node/01','work/node/5','work/craft/17','work/__proto__/1','node/1','craft/1','work/node/1/x']){
    assert.ok(!writtenId(id));
    assert.deepEqual(readEngineering({[id]:{first:{at:1,answer:'5'}}}),{});
  }
  for(const answer of [1,'[1.2]','null','[]{}','{"fake":true}']) assert.deepEqual(readEngineering({[i.id]:{latest:{at:10,answer}}}),{});
});

test('weekly preview reaches a workshop after the dated track, and handles a combined quarter once',async()=>{
  const state=emptyState(),plan={main:'node',minutes:90,days:[1]};
  const {courses}=await import('../site/data/engineering/index.mjs');
  for(const item of courses.node.items) state.engineering[item.id]=record(item);
  const week=await planWeek(plan,state,'2026-12-21');
  assert.deepEqual(week[0].blocks.map(b=>b.href),['#academy/course/node/1','#academy/course/node/2']);
  assert.equal(week[0].blocks[1].minutes,15);
  assert.equal(new Set((await workshopQueue('q1',state)).map(r=>r.href)).size,13);
});

test('practice generators are reproducible, diverse and preserve contract shapes across the library',()=>{
  for(const {key} of catalog){
    const inputs=new Set(),outputs=new Set();
    for(const seed of [0xffffffff,...Array.from({length:100},(_,i)=>i)]){
      const x=makeInput(key,seed);
      inputs.add(JSON.stringify(x));
      const output=JSON.stringify(reference[key](x));
      outputs.add(output);
      assert.equal(normalizeAnswer(output),output,key);
      assert.deepEqual(makeInput(key,seed),x,key);
    }
    assert.ok(inputs.size>=90&&outputs.size>1,key);
  }
  for(const bad of ['','-1','02','4294967296','1.5','1e2','null',NaN]) assert.equal(parseSeed(bad),null);
  assert.throws(()=>makeInput('constructor',0));
  assert.throws(()=>makeInput('ops',4294967296));
  const cli='labs/transfer/practice.mjs';
  const show=execFileSync(process.execPath,[cli,'backend','4294967295','--show','2'],{encoding:'utf8'});
  assert.match(show,/seed 0 · /);
  assert.ok(!show.includes('→'));
  for(const args of [['craft','-1','--show'],['all','42','--show','0'],['__proto__','3','--mine']])
    assert.equal(spawnSync(process.execPath,[cli,...args]).status,2);
});

test('executable worked solutions compute all 40 final answers from separate fixtures',()=>{
  const path='labs/transfer/finals.mjs';
  const actual=JSON.parse(execFileSync(process.execPath,[path,'all']));
  const expected=Object.fromEntries(catalog.map(c=>[c.key,JSON.parse(c.items.at(-1).quiz.correct)]));
  assert.deepEqual(actual,expected);
  assert.equal(spawnSync(process.execPath,[path,'constructor']).status,2);
});
