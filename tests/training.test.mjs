import assert from 'node:assert/strict';
import test from 'node:test';
import { baseline } from '../site/data/baseline.mjs';
import { days } from '../site/data/practice.mjs';
import { addDays, localDate, releaseFor, releaseStart } from '../site/data/calendar.mjs';
import { patternTargets, phases, rubric } from '../site/data/curriculum.mjs';
import { activeDraft, dueReviews, effectiveHelp, emptyState, exerciseComplete, gateStatus, mergeState, metrics, nextExercise, rank, readState, score } from '../site/model.mjs';

const attempt = (help='none', date='2026-11-29')=>({
  date,updatedAt:1,minutes:15,rubric:rubric.map(([,max])=>max),help,accepted:true,completed:true,notes:'Independent evidence',
});

test('the course contains 24 weeks, 16 assessment phases and all baseline categories',()=>{
  assert.equal(days.length,168);
  assert.equal(new Set(days.map(item=>item.id)).size,168);
  assert.equal(days.filter(item=>item.number!==7).length,144);
  assert.equal(days.filter(item=>item.assessment).length,24);
  assert.equal(days.filter(item=>item.assessment==='Weekly + monthly').length,6);
  assert.equal(days.filter(item=>item.interview).length,12);
  assert.equal(phases.length,16);
  phases.forEach((phase,index)=>assert.ok(days.some(item=>item.phase===index && item.number===6),phase.id));
  const expected = {Logic:5,Analysis:5,Mathematics:5,Algorithm:5,Debugging:3,Architecture:3,Security:2,Decisions:2};
  assert.deepEqual(Object.fromEntries([...Map.groupBy(baseline,item=>item.category)].map(([key,value])=>[key,value.length])),expected);
  assert.deepEqual(days.flatMap(day=>day.questions),baseline.map(question=>question.id));
  assert.equal(patternTargets.reduce((sum,[,quota])=>sum+quota,0),200);
});

test('the calendar respects Tehran boundaries and continues after the last week',()=>{
  assert.equal(localDate(new Date('2026-11-28T20:30:00Z')),releaseStart);
  assert.equal(releaseFor(addDays(releaseStart,-1)),null);
  assert.equal(releaseFor(releaseStart).questions[0],baseline[0].id);
  assert.equal(releaseFor(addDays(releaseStart,167)).id,'day-168');
  assert.equal(releaseFor(addDays(releaseStart,168)).mode,'Independent transfer');
  assert.notEqual(releaseFor(addDays(releaseStart,168)).prompt,releaseFor(addDays(releaseStart,169)).prompt);
  assert.throws(()=>releaseFor('2027-02-31'));
});

test('baseline score and phase pass require independent evidence',()=>{
  const state=emptyState();
  baseline.forEach(item=>{state.attempts[item.id]=attempt();});
  const later=days.find(item=>item.phase===0 && item.number===6);
  state.attempts[later.id]=attempt();
  state.gates[phases[0].id]={attempt:later.id,evidence:'Required evidence'};
  assert.equal(metrics(state,releaseStart).baselineScore,100);
  assert.equal(gateStatus(state,phases[0]),true);
  state.attempts[baseline[0].id]=attempt('hint1');
  assert.equal(metrics(state,releaseStart).baselineScore,null);
  assert.equal(gateStatus(state,phases[0]),false);
  assert.equal(rank(95),'L6 · Master');
  assert.equal(rank(96),'L7 · Elite');
  assert.equal(score([100,-5,15]),25);
});

test('final panel checks three unique accepted attempts across two weeks',()=>{
  const state=emptyState();
  const final=phases.at(-1);
  const assessments=days.filter(item=>item.phase===15 && item.number===6);
  const last=assessments.at(-1);
  const second=days.find(item=>item.phase===15 && item.number===1);
  state.attempts[last.id]=attempt();
  state.attempts[second.id]=attempt();
  state.gates[final.id]={attempt:last.id,evidence:'Reviewed evidence',additional:[last.id,second.id]};
  assert.equal(gateStatus(state,final),false);
  state.attempts[assessments[0].id]=attempt();
  state.gates[final.id].additional.push(assessments[0].id);
  assert.equal(gateStatus(state,final),true);
  assert.equal(metrics(state,releaseStart).mastery,null);
});

test('review queue advances one interval at a time and backups preserve verified results',()=>{
  const state=emptyState();
  const first=baseline[0].id;
  const third=addDays(releaseStart,3);
  state.attempts[first]=attempt();
  assert.equal(dueReviews(state,releaseStart).length,0);
  assert.equal(dueReviews(state,third)[0].offset,1);
  const backup=readState({...state,reviews:{[first]:[1,1,99]}});
  const merged=mergeState(state,backup);
  assert.equal(dueReviews(merged,third)[0].offset,3);
  assert.deepEqual(merged.reviews[first],[1]);
  assert.throws(()=>readState({version:9}));
});

test('baseline recommendations require prompt evidence before crediting a diagnostic session',() => {
  const state = emptyState();
  const first = days[0];
  state.attempts[first.id] = attempt();
  assert.equal(exerciseComplete(state,first),false);
  assert.equal(metrics(state,releaseStart).completed,0);
  assert.equal(nextExercise(state).id,baseline[0].id);
  first.questions.forEach(id => { state.attempts[id] = attempt(); });
  assert.equal(exerciseComplete(state,first),true);
  assert.equal(metrics(state,releaseStart).completed,1);
  assert.equal(nextExercise(state).id,baseline[5].id);
});

test('v1 backups still load, shown hints are retained and cleared drafts stay cleared on merge',() => {
  const item = days[8].id;
  const state = readState({version:1,attempts:{[item]:{...attempt(),revealed:2}},gates:{},reviews:{}});
  assert.equal(state.attempts[item].help,'hint2');
  assert.equal(effectiveHelp('solution',2),'solution');
  const previous = readState({...state,drafts:{[item]:{updatedAt:2,notes:'Long prior note'}}});
  const current = readState({...state,drafts:{[item]:{updatedAt:3,cleared:true}}});
  assert.equal(activeDraft(mergeState(current,previous),item),null);
  assert.throws(() => readState({...state,attempts:[]}));
});

test('a missed or unsuccessful review stays schedulable across tabs and never advances twice in one day',() => {
  const first = baseline[0].id;
  const state = emptyState();
  state.attempts[first] = attempt();
  const delayed = readState({...state,reviewEntries:{[first]:{1:{
    date:'2026-12-04',result:'again',notes:'The invariant still failed under load.',updatedAt:2,
  }}}});
  const merged = mergeState(state,delayed);
  assert.equal(dueReviews(merged,'2026-12-04').length,0);
  assert.equal(dueReviews(merged,'2026-12-05')[0].offset,1);
  merged.reviewEntries[first][1].result = 'recalled';
  assert.equal(dueReviews(merged,'2026-12-04').length,0);
  assert.equal(dueReviews(merged,'2026-12-05')[0].offset,3);
});
