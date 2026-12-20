import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync,spawnSync} from 'node:child_process';
import {courses,workbook} from '../site/data/engineering/index.mjs';
import {modes,practiceReport,readEngineering,readRoles,roleStatus} from '../site/engineering-state.mjs';
import {emptyState,readState,mergeState} from '../site/model.mjs';
import {queueFor} from '../site/plan-model.mjs';
import {resolveCurriculumRoute} from '../site/curriculum-router.mjs';

test('102 distinct English sessions have routes, sources, assignments, evidence and offline copies',()=>{
  const book=workbook().join('\n');
  const items=Object.values(courses).flatMap(c=>c.items);
  assert.equal(new Set(items.map(i=>i.title)).size,102);
  assert.equal(items.filter(i=>i.quiz).length,27);
  assert.deepEqual(courses.backend.items.filter(i=>i.gate).map(i=>i.n),[30,60,90]);
  for (const i of items) {
    const route=resolveCurriculumRoute(i.href.slice(1));
    assert.equal(route.view,'practice');
    assert.equal(route.track,i.id.split('/')[0]);
    assert.equal(new URL(i.reading[1]).protocol,'https:');
    for(const text of [i.title,i.concept,i.task,i.output,i.reading[1]]) assert.ok(text && book.includes(text),i.id);
    if(i.quiz) {
      assert.equal(new Set(i.quiz.choices).size,3);
      assert.ok(i.quiz.choices[i.quiz.correct] && book.includes(i.quiz.why));
    }
  }
});

test('first answers, reopened reviews, role tombstones and old backups survive merges',async()=>{
  const state=emptyState();
  for(const c of Object.values(courses)) {
    for(const i of c.items) {
      const pick={at:4,answer:i.quiz?.correct ?? 0};
      state.engineering[i.id]={...(i.quiz?{first:pick,latest:pick}:{}),
        note:{at:5,mode:modes[2],marks:i.gate?[25,25,15,15]:[],saved:true,text:'Fixture A demonstrated with an independent check.'}};
    }
    assert.equal((await queueFor(c.track,state)).length,0);
    const gate=state.engineering[c.items.at(-1).id];
    gate.note.mode=modes[0];
    assert.equal((await queueFor(c.track,state)).length,1);
    gate.note.mode=modes[2];
    gate.note.marks=[25,25,15,0];
    assert.equal(practiceReport(c,state.engineering).pending.length,1);
  }
  const first=emptyState();
  first.engineering['node/1']={latest:{at:1,answer:0}};
  first.roles['2/5']={at:2,fit:['Yes','Yes','Unknown'],text:'Sample role'};
  state.roles['2/5']={at:3,fit:['Unknown','Unknown','Unknown'],text:''};
  const result=mergeState(state,first);
  assert.deepEqual(result,mergeState(first,state));
  assert.deepEqual(result,readState(result));
  assert.equal(result.engineering['node/1'].first.answer,0);
  assert.equal(result.engineering['node/1'].latest.answer,1);
  assert.equal(result.roles['2/5'].text,'');
  assert.equal(roleStatus(first.roles['2/5'].fit),'Verify missing evidence');
  assert.equal(roleStatus(['Yes','No','Unknown']),'Defer');
  assert.deepEqual(readEngineering({'node/13':first.engineering['node/1'],'backend/0':{latest:{at:1,answer:0}},
    'node/2':{first:{answer:9,at:-1}},'backend/90':{note:{mode:'unchecked',saved:true}}}),{});
  assert.deepEqual(readRoles({'14/1':first.roles['2/5'],'1/2':{at:3,fit:[],text:'x'}}),{});
  assert.deepEqual(readState({...state,engineering:null,roles:null}).engineering,{});
});

test('the native runner executes all TypeScript reference sessions and detects unfinished student work',()=>{
  const script='labs/engineering/run.mjs';
  const output=execFileSync(process.execPath,[script,'all','--reference'],{encoding:'utf8'});
  for (const i of courses.node.items) assert.ok(output.includes('PASS '+i.n+' '+i.fn+' --reference'));
  assert.equal(spawnSync(process.execPath,[script,'13']).status,2);
  assert.equal(spawnSync(process.execPath,[script,'all','--other']).status,2);
});
