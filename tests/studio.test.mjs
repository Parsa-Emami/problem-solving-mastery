import assert from 'node:assert/strict';
import test from 'node:test';
import { lessonBook } from '../scripts/lesson-book.mjs';
import { readPlan,focusAreas } from '../site/plan-state.mjs';
import { queueFor,planWeek } from '../site/plan-model.mjs';
import { emptyState,mergeState,readState } from '../site/model.mjs';
import { baseline } from '../site/data/baseline.mjs';
import { days } from '../site/data/practice.mjs';
import { exercises } from '../site/data/interview/index.mjs';
import { exercises as principal } from '../site/data/principal/index.mjs';
import { devopsDays } from '../site/data/devops/index.mjs';
import social from '../site/data/social/course.mjs';
import { library,guideFor } from '../site/data/studio/lessons.mjs';

test('each exercise resolves to an English guide with a reading and a change of constraint',() => {
  const examples = new Set();
  for (const [track,items] of Object.entries({mastery:[...baseline,...days],principal,interview:exercises})) {
    for (const item of items) {
      const [ref,example,variant] = guideFor(track,item);
      assert.equal(new URL(library[ref][1]).protocol,'https:');
      assert.ok(example.length > 45 && variant.length > 25,item.id);
      examples.add(example);
    }
  }
  assert.ok(examples.size >= 74);
  assert.ok(devopsDays.every(d => d.model && d.lab && d.evidence));
  const book = lessonBook();
  assert.doesNotMatch(book,/[\u0600-\u06ff]|\bundefined\b/);
  assert.match(book,/Gate 3 · Defend five decisions/);
  assert.doesNotMatch(book,/### benchmark-/);
});

test('each social decision has feedback for all alternatives',() => {
  assert.equal(social.cases.length,12);
  const questions = new Set();
  for (const [scenario,options,answer] of social.cases) {
    assert.ok(scenario.length > 30);
    questions.add(scenario);
    assert.equal(options.length,3);
    assert.ok(Number.isInteger(answer) && options[answer]);
    assert.equal(new Set(options.map(([label]) => label)).size,3);
    assert.ok(options.every(([label,why]) => label && why.length > 20));
  }
  assert.equal(questions.size,12);
});

test('legacy progress and untrusted plan data remain independent from evidence',() => {
  const state = emptyState();
  delete state.plan;
  delete state.specializations['social-90'];
  const old = readState(state);
  assert.deepEqual(old.plan,readPlan());
  assert.deepEqual(old.specializations['social-90'],{});
  const other = readState({...state,plan:{main:'network',secondary:'network',mode:'online',updatedAt:7,minutes:-3,days:[1,1,'4',7]}});
  assert.deepEqual(mergeState(old,other).plan,{main:'network',secondary:'',mode:'online',minutes:90,days:[1],updatedAt:7,start:''});
  assert.deepEqual(mergeState(other,old),mergeState(old,other));
  assert.equal(readPlan({main:'__proto__',secondary:'constructor'}).main,'mastery-24');
});

test('weekly preview respects dates, prerequisites, deadlines, long labs and evidence',async () => {
  const state = emptyState();
  const today = '2026-12-14';
  for (const area of Object.keys(focusAreas)) {
    const list = await queueFor(area,state,today);
    assert.ok(list.length && list.every(item => item.href.startsWith('#') && item.minutes > 0));
    assert.ok(list.every(i => !i.href.includes('benchmark-')));
    const plan = await planWeek({main:area,days:[0,1,2,3,4,5,6],minutes:63},state,today);
    for (const row of plan) {
      assert.equal(row.blocks.reduce((sum,b) => sum+b.minutes,row.remaining),63);
      assert.ok(row.blocks.every(b => !b.timed || !b.split && !b.continued));
    }
  }
  state.specializations['social-90']['01'] = {evidence:'An independent scope decision',updatedAt:3,score:null};
  const before = structuredClone(state);
  const result = await planWeek({main:'social-90',secondary:'network',start:'2026-12-15',days:[2,3,4],minutes:90},state,today);
  assert.deepEqual(result.map(row => row.date),['2026-12-15','2026-12-16','2026-12-17']);
  assert.deepEqual(result.map(row => row.blocks[0].href),['#social/week/02','#devops/network/NET-01','#social/week/02']);
  assert.ok(result[2].blocks[0].continued);
  assert.deepEqual(state,before);
});

test('reading selections are available across every study area and alternation persists across dates',async () => {
  const state = emptyState();
  for (const area of Object.keys(focusAreas)) {
    const items = await queueFor(area,state,'2026-12-14');
    assert.ok(items.every(i => new URL(i.reading[1]).protocol === 'https:'),area);
  }
  const plan = {start:'2026-12-14',main:'network',secondary:'social-90',days:[1,2,3],minutes:45};
  const tomorrow = await planWeek(plan,state,'2026-12-15');
  assert.equal(tomorrow[0].blocks[0].area,'social-90');
});

test('only valid first decisions contribute to case accuracy, separate from evidence',async () => {
  const {caseReport} = await import('../site/case-state.mjs');
  const state = emptyState();
  state.caseDecisions = {'01':{choice:0,confidence:80,updatedAt:10},'13':{choice:1,updatedAt:10},'02':{choice:3,updatedAt:1}};
  const next = emptyState();
  next.caseDecisions = {'01':{choice:1,confidence:95,updatedAt:20},'02':{choice:0,confidence:500,updatedAt:7}};
  const merged = mergeState(readState(state),readState(next));
  assert.deepEqual(merged,mergeState(readState(next),readState(state)));
  assert.deepEqual(merged.specializations['social-90'],{});
  assert.deepEqual(caseReport(merged.caseDecisions,social.cases),{total:2,correct:1,predicted:1,gap:80,missed:['01']});
});
