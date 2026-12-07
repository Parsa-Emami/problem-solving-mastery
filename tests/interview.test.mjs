import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import test from 'node:test';
import { algorithmTopics,benchmarks,byId,exercises,firstDayRehearsal,schedules } from '../site/data/interview/index.mjs';
import { checkpointAvailable,dueReviews,emptyInterview,interviewReport,mergeInterview,readInterview } from '../site/interview-model.mjs';
import { emptyState,mergeState,readState } from '../site/model.mjs';

const date = '2026-12-07';
const evidence = {
  date,updatedAt:10,minutes:12,help:'none',outcome:'met',scores:[4,4,4,4],
  evidence:'Verified the result using expected and actual output.',errorType:'',rootCause:'',knowledgeGap:'',repair:'',peer:'',
};

function add(state,exerciseId,patch = {}) {
  const id = randomUUID();
  state.attempts[id] = {...evidence,exerciseId,unfamiliar:true,...patch};
  return id;
}

test('the catalog has 24 algorithm topics and exact practice-bank targets',() => {
  const bank = Object.groupBy(exercises,item => item.kind);
  assert.equal(exercises.length,byId.size);
  assert.equal(exercises.every(item => Boolean(item.title && item.prompt && item.minutes)),true);
  assert.equal(algorithmTopics.length,24);
  assert.deepEqual(Object.fromEntries(['Easy','Medium','Hard'].map(name =>
    [name,bank.algorithm.filter(item => item.difficulty === name).length])),{Easy:45,Medium:90,Hard:15});
  const expected = {design:20,debugging:50,sql:40,recovery:3,security:30,behavioral:20,review:15,portfolio:10,english:90,mock:95};
  for (const [name,count] of Object.entries(expected)) assert.equal(bank[name].length,count,name);
  assert.equal(new Set(bank.mock.map(item => item.topic)).size,17);
  assert.equal(bank.mock.filter(item => item.fullLoop).length,3);
  assert.equal(firstDayRehearsal.reduce((sum,[,minutes]) => sum+minutes,0),240);
});

test('all budgets fit 90 consecutive days with one rest day per week and full benchmark timeboxes',() => {
  for (const [budget,days] of schedules) {
    assert.deepEqual(days.map(day => day.day),Array.from({length:90},(_,i) => i+1));
    assert.equal(days.filter(day => day.rest).length,13);
    const planned = days.flatMap(day => day.items);
    assert.equal(new Set(planned.map(item => item.id)).size,planned.length);
    assert.equal(planned.filter(item => item.kind === 'capstone').length,6);
    for (const plan of days) {
      const minutes = plan.items.reduce((sum,item) => sum+item.minutes,0)+plan.reviewMinutes+plan.remaining;
      assert.equal(minutes,plan.rest ? 0 : budget*10);
      assert.ok(plan.remaining >= 0);
    }
    for (const form of benchmarks) {
      const matching = planned.filter(item => item.checkpoint === form[0].checkpoint);
      assert.equal(matching.length,8);
      assert.equal(matching.reduce((sum,item) => sum+item.minutes,0),390);
    }
    assert.equal(planned.filter(item => item.fullLoop).length,budget === 15 ? 0 : 3);
  }
  const state = emptyInterview();
  const [prompt] = benchmarks[1];
  assert.equal(checkpointAvailable(state,prompt,date),false);
  state.settings.start = date;
  assert.equal(checkpointAvailable(state,prompt,'2027-01-03'),false);
  assert.equal(checkpointAvailable(state,prompt,'2027-01-04'),true);
});

test('readiness uses first unfamiliar independent attempts and exposes checkpoint delta only for complete forms',() => {
  const state = emptyInterview();
  const [first,...rest] = benchmarks[0];
  add(state,first.id,{help:'ai',scores:[5,5,5,5]});
  add(state,first.id,{updatedAt:20,scores:[5,5,5,5]});
  for (const item of rest) add(state,item.id);
  for (const item of benchmarks[1]) add(state,item.id,{scores:[4,4,5,5]});
  const sample = exercises.filter(item => item.difficulty === 'Easy').slice(0,6);
  for (const item of sample.slice(0,4)) add(state,item.id);
  add(state,sample[4].id,{minutes:16});
  add(state,sample[5].id,{unfamiliar:false});
  const report = interviewReport(state);
  assert.equal(report.benchmarks[0].rated,7);
  assert.equal(report.benchmarks[0].score,null);
  assert.equal(report.benchmarks[1].score,90);
  assert.deepEqual(report.rate.Easy,{passed:4,total:5,percent:80});
  assert.equal(report.ai,1);
  assert.equal(report.aided,1);
});

test('acceptance requires distinct qualifying work and peer observations for full loops',() => {
  const state = emptyInterview();
  const title = 'The peer observed a well-tested change after the original approach.';
  const [first,second,third] = [1,2,3].map(index => add(state,'mock-17-'+index,{peer:index === 3 ? '' : title}));
  const repeated = add(state,'mock-17-1',{peer:title});
  state.gates.loops = {updatedAt:20,evidence:title,attemptIds:[first,second,third,repeated]};
  assert.equal(interviewReport(state).gates.find(gate => gate.id === 'loops').passed,false);
  state.attempts[third].peer = title;
  assert.equal(interviewReport(state).gates.find(gate => gate.id === 'loops').passed,true);
});

test('failed retests retain history and can be retried the following day, with earlier attempts kept on merge',() => {
  const state = emptyInterview();
  const attemptId = add(state,'algorithm-1-1');
  const firstDue = '2026-12-08';
  assert.equal(dueReviews(state,date).length,0);
  assert.equal(dueReviews(state,firstDue)[0].offset,1);
  const reviewId = randomUUID();
  state.reviews[reviewId] = {...evidence,attemptId,date:firstDue,offset:1,outcome:'partial',
    rootCause:'The input contained several zeroes.',repair:'Check adjacent runs.'};
  assert.equal(dueReviews(state,firstDue).length,0);
  assert.equal(dueReviews(state,'2026-12-09')[0].offset,1);
  const backup = readInterview(structuredClone(state));
  delete backup.reviews[reviewId];
  backup.reviews[randomUUID()] = {...evidence,attemptId,date:'2026-12-09',offset:1};
  const merged = mergeInterview(state,backup);
  assert.equal(Object.keys(merged.reviews).length,2);
  assert.equal(dueReviews(merged,'2026-12-10')[0].offset,3);
  const passed = Object.values(merged.reviews).find(review => review.outcome === 'met');
  passed.date = '2026-12-12';
  assert.equal(dueReviews(merged,'2026-12-12').length,0);
  assert.equal(dueReviews(merged,'2026-12-13')[0].offset,3);
});

test('additive interview backups survive the shared reader and reject invalid or orphaned evidence',() => {
  const old = emptyState();
  delete old.interview;
  assert.deepEqual(readState(old).interview,emptyInterview());
  const v1 = {version:1,attempts:{},gates:{},reviews:{}};
  const next = emptyState();
  const id = add(next.interview,'sql-1');
  assert.deepEqual(mergeState(readState(v1),readState(next)).interview.attempts[id],next.interview.attempts[id]);
  next.interview.reviews[randomUUID()] = {...evidence,attemptId:randomUUID(),offset:1};
  assert.throws(() => readState(next),/Invalid interview retest/);
});
