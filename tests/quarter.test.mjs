import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {lessonBook} from '../scripts/lesson-book.mjs';
import {calendar,courses,byKey} from '../site/data/quarter/index.mjs';
import {hiring} from '../site/data/quarter/sources.mjs';
import {capacity,burst,boundaries,journey,journeyStart} from '../site/data/quarter/labs.mjs';
import {quarterDefaults,quarterEnd} from '../site/quarter-state.mjs';
import {resolveCurriculumRoute} from '../site/curriculum-router.mjs';
import {readPlan,focusAreas} from '../site/plan-state.mjs';
import {planWeek,queueFor} from '../site/plan-model.mjs';
import {emptyState,mergeState,readState} from '../site/model.mjs';
import {modes,practiceReport,readEngineering,completed} from '../site/engineering-state.mjs';
import {addDays} from '../site/data/calendar.mjs';

test('Q1 rotates three independent courses, with unique questions, evidence and reviews through 31 March',()=>{
  assert.deepEqual(courses.map(c=>c.key),['architecture','design','fullstack']);
  for (const c of courses) {
    assert.equal(c.items.length,30);
    assert.deepEqual(c.items.filter(i=>i.gate).map(i=>i.n),[10,20,30]);
    const route=resolveCurriculumRoute(c.href.slice(1));
    assert.equal(route.track,'q1');
    assert.equal(route.view,'practice');
    assert.equal(route.route,'course/'+c.key);
  }
  for (const get of [i=>i.id,i=>i.title,i=>i.quiz.question,i=>i.task,i=>i.output])
    assert.equal(new Set(calendar.map(get)).size,90);
  const book=lessonBook();
  for (const [index,i] of calendar.entries()) {
    assert.equal(i.day,index+1);
    assert.equal(i.minutes,120);
    assert.equal(i.key,courses[index%3].key);
    assert.equal(i.date,addDays('2027-01-01',index));
    const route=resolveCurriculumRoute(i.href.slice(1));
    assert.equal(route.track,'q1');
    assert.equal(route.view,'practice');
    assert.equal(route.route,'day/'+i.day);
    if(i.gate) {
      assert.equal(i.review.length,3);
      for(const prompt of i.review) assert.ok(prompt && book.includes(prompt));
    }
    const {choices,correct,question,why}=i.quiz;
    assert.equal(choices.length,3);
    assert.equal(new Set(choices).size,3);
    assert.ok([0,1,2].includes(correct));
    assert.equal(new URL(i.reading[1]).protocol,'https:');
    for (const text of [i.date,i.title,i.concept,i.task,i.output,i.reading[1],question,why,...choices])
      assert.ok(text?.trim() && book.includes(text),i.id);
  }
  assert.equal(calendar.at(-1).date,quarterEnd);
  assert.equal(quarterEnd,'2027-03-31');
  for (const [name,url,skill,key,n] of hiring) {
    assert.ok(name && skill && byKey[key].items[n-1]);
    assert.equal(new URL(url).protocol,'https:');
    assert.ok(book.includes(url));
  }
  assert.equal(resolveCurriculumRoute('q1/exercise/PSM-00-Q01').exerciseTrack,undefined);
});

test('calendar and individual queues share records, protect the first answer and never double book',async()=>{
  const state=emptyState();
  const week=await planWeek(quarterDefaults,state,'2026-12-20');
  assert.equal(week.length,7);
  for(const [index,s] of week.entries()) {
    assert.equal(s.date,calendar[index].date);
    assert.equal(s.blocks.length,1);
    assert.equal(s.blocks[0].href,calendar[index].href);
    assert.equal(s.blocks[0].minutes,120);
  }
  for(const c of courses) {
    assert.equal(readPlan({main:'q1',secondary:c.key}).secondary,'');
    assert.equal(readPlan({main:c.key,secondary:'q1'}).secondary,'');
  }
  assert.equal(readPlan({main:'architecture',secondary:'design'}).secondary,'design');
  const other=emptyState(),i=calendar[0],wrong=(i.quiz.correct+1)%3;
  state.engineering[i.id]={latest:{at:1,answer:wrong}};
  const note={at:3,mode:modes[0],text:'One receipt confirmed on a synthetic booking. No load test.',saved:true,marks:[]};
  other.engineering[i.id]={latest:{at:2,answer:i.quiz.correct},note};
  const merged=mergeState(state,other);
  assert.deepEqual(merged,mergeState(other,state));
  assert.deepEqual(merged,readState(merged));
  assert.equal(merged.engineering[i.id].first.answer,wrong);
  const report=practiceReport(courses[0],merged.engineering);
  assert.equal(report.count,1);
  assert.equal(report.correct,0);
  assert.equal(report.independent,0);
  assert.equal((await queueFor('q1',merged))[0].href,'#q1/day/2');
  assert.equal((await queueFor('architecture',merged))[0].href,'#q1/day/4');
  assert.deepEqual(readEngineering({'design/31':{note},'q1/1':{note},'fullstack/00':{note}}),{});
  const gate=calendar[27];
  const graded=(mode,marks)=>readEngineering({[gate.id]:{note:{...note,mode,marks},latest:{at:4,answer:gate.quiz.correct}}})[gate.id];
  assert.ok(!completed(gate,graded(modes[0],[25,25,25,25])));
  assert.ok(!completed(gate,graded(modes[2],[25,15,15,15])));
  assert.ok(!completed(gate,graded(modes[2],[100,0,0,0])));
  assert.ok(completed(gate,graded(modes[2],[25,25,15,15])));
  merged.engineering[i.id].note.saved=false;
  assert.equal((await queueFor('q1',merged))[0].href,i.href);
});

test('phone models reject invalid parameters and run the 18 terminal cases',()=>{
  for(const patch of [{workers:1001},{perWorker:0.5},{seconds:0},{arrivals:NaN},{database:-1},{recovery:Infinity}])
    assert.throws(()=>capacity({...burst,...patch}),RangeError);
  assert.throws(()=>boundaries([['HTTP','unknown']]),RangeError);
  assert.equal(journey(journeyStart,'toString'),journeyStart);
  assert.match(execFileSync(process.execPath,['labs/quarter/check.mjs','--reference'],{encoding:'utf8'}),/18\/18 checks/);
});

test('every planner area offers reachable work with a duration and a source in the offline guide',async()=>{
  const state=emptyState(),book=lessonBook();
  assert.equal(Object.keys(focusAreas).length,24);
  for (const key in focusAreas) {
    const queue=await queueFor(key,state,'2027-01-01');
    assert.ok(queue.length,key);
    for (const row of queue) {
      const route=resolveCurriculumRoute(row.href.slice(1));
      assert.ok(route.track && route.view!=='workspace',row.href);
      if (route.id) assert.ok(route.exerciseTrack,row.href);
      assert.ok(row.minutes>0 && Number.isFinite(row.minutes),row.href);
      assert.equal(new URL(row.reading[1]).protocol,'https:');
      assert.ok(book.includes(row.title) && book.includes(row.reading[1]),row.href);
    }
  }
});
