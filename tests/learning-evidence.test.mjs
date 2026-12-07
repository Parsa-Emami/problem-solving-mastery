import assert from 'node:assert/strict';
import test from 'node:test';
import { calibrationTopics,forms,questionsFor } from '../site/data/calibration.mjs';
import { calibrationDue,canSubmitCalibration,readCalibration,scoreCalibration } from '../site/calibration-model.mjs';
import { addDays } from '../site/data/calendar.mjs';
import { rubric } from '../site/data/principal/catalog.mjs';
import { capstoneGate,exerciseById,exercises } from '../site/data/principal/index.mjs';
import { transferChallenge } from '../site/data/principal/transfer.mjs';
import { emptyState,getExercise,mergeState,readState } from '../site/model.mjs';
import { availableReview,meetsRubric,reportPrincipal } from '../site/principal-model.mjs';

const date = '2026-12-07';
const day = offset => addDays(date,offset);
const answers = form => Object.fromEntries(questionsFor(form).map(item => [item.id,item.correct]));
const submission = (form,date,updatedAt) => ({answers:answers(form),date,updatedAt,forecast:80});
const scores = Object.fromEntries(rubric.map(([id,,max]) => [id,max]));
const exerciseId = 'PSM90-REASONING-02';
const original = {
  exerciseId,date,submittedAt:1,updatedAt:1,minutes:20,confidenceBefore:70,confidenceAfter:90,scores,
  evidence:'A fixture confirmed the stated invariant against an independently written oracle.',
  artifactIds:[],aided:false,hint:0,verified:true,
};
const reviewId = number => 'review-01234567-89ab-4def-8123-'+String(number).padStart(12,'0');

test('forms cover both skill strands, point to exercises in both tracks and have independent questions',() => {
  assert.equal(calibrationTopics.length,12);
  for (const topic of calibrationTopics) {
    assert.ok(getExercise(topic.legacy));
    assert.ok(exerciseById.has(topic.practice));
    assert.equal(topic.worked.length,3);
  }
  for (const form of Object.keys(forms)) {
    const questions = questionsFor(form);
    assert.equal(new Set(questions.map(item => item.id)).size,12);
    assert.equal(questions.filter(item => item.band === 'foundations').length,6);
    assert.equal(questions.filter(item => item.band === 'principal').length,6);
    assert.ok(questions.every(item => item.options.length === 4 && new Set(item.options).size === 4 && item.options[item.correct]));
  }
  assert.deepEqual(questionsFor('toString'),[]);
  assert.deepEqual(questionsFor('baseline').map(item => item.id),questionsFor('transfer').map(item => item.id));
  assert.ok(questionsFor('baseline').every((item,index) => item.prompt !== questionsFor('transfer')[index].prompt));
});

test('the calibration score is computed from answers and delayed transfer requires seven days',() => {
  const baseline = submission('baseline',date,1);
  const transfer = submission('transfer',day(7),2);
  const a = readCalibration({baseline});
  assert.equal(calibrationDue(a),day(7));
  assert.equal(canSubmitCalibration(a,'baseline',day(7)),false);
  assert.equal(canSubmitCalibration(a,'transfer',day(6)),false);
  assert.equal(canSubmitCalibration(a,'transfer',day(7)),true);
  assert.throws(() => readCalibration({transfer}),/completed baseline/);
  assert.throws(() => readCalibration({baseline,transfer:{...transfer,date:day(6)}}),/elapsed days/);
  assert.throws(() => readCalibration({baseline:{...baseline,answers:{...baseline.answers,oracles:9}}}),/Invalid calibration answers/);
  a.baseline.answers.oracles = (baseline.answers.oracles+1)%4;
  const report = scoreCalibration('baseline',a.baseline);
  assert.equal(report.correct,11);
  assert.deepEqual(report.bands.map(value => value.correct),[5,6]);
  assert.equal(report.error,12);
});

test('calibration backup roundtrip retains the first submission across devices',() => {
  const a = emptyState(), b = emptyState();
  a.calibration.baseline = submission('baseline',date,1);
  b.calibration = {baseline:submission('baseline',day(2),2),transfer:submission('transfer',day(9),3)};
  const merged = mergeState(readState(a),readState(b));
  assert.equal(merged.calibration.baseline.date,date);
  assert.equal(merged.calibration.transfer.date,day(9));
  assert.deepEqual(mergeState(readState(b),readState(a)),merged);
  assert.deepEqual(readState(JSON.parse(JSON.stringify(merged))),merged);
  const old = emptyState();
  delete old.calibration;
  delete old.principal.reviewAttempts;
  delete old.principal.panelFeedback;
  assert.deepEqual(readState(old),emptyState());
});

test('repeating an original prompt does not count as blind; attaching evidence preserves chronology',() => {
  const {principal} = emptyState();
  principal.attempts.first = {...original,updatedAt:30};
  principal.attempts.second = {...original,submittedAt:2,updatedAt:2};
  let report = reportPrincipal(principal,date);
  assert.equal(report.evidenceByExercise.get(exerciseId).original.id,'first');
  assert.equal(report.attempts.find(item => item.id === 'second').repeated,true);
  principal.attempts.first.aided = true;
  report = reportPrincipal(principal,date);
  assert.equal(report.evidenceByExercise.get(exerciseId).original,undefined);
  assert.equal(report.independent,0);
  assert.equal(reportPrincipal(principal,day(1)).due[0].attemptId,'first');
  principal.attempts.first.aided = false;
  principal.attempts['a-saved-repetition'] = {...original,repeated:true};
  assert.equal(reportPrincipal(principal,date).evidenceByExercise.get(exerciseId).original.id,'first');
});

test('retest retries retain prior evidence, use a new facet, and do not revoke an earlier pass',() => {
  for (const item of exercises) {
    assert.ok(item.reviewIntervals.every(offset => transferChallenge(item,offset,1).scenario));
    assert.notEqual(transferChallenge(item,1,1).scenario,transferChallenge(item,1,2).scenario);
  }
  const state = emptyState();
  const p = state.principal;
  p.attempts.original = original;
  const retry = (offset,index,verified) => ({...original,date:day(offset),attemptId:'original',offset:1,verified,updatedAt:index});
  p.reviewAttempts[reviewId(1)] = retry(1,1,false);
  assert.equal(availableReview(p,day(1),'original',1),false);
  assert.equal(availableReview(p,day(2),'original',1,1),false);
  assert.equal(availableReview(p,day(2),'original',1,2),true);
  p.reviewAttempts[reviewId(2)] = retry(2,2,true);
  const anotherDevice = emptyState();
  anotherDevice.principal.attempts.original = original;
  anotherDevice.principal.reviewAttempts[reviewId(3)] = retry(3,3,false);
  const merged = mergeState(readState(state),readState(anotherDevice));
  const report = reportPrincipal(merged.principal,day(3));
  assert.equal(report.reviewHistory.length,3);
  assert.equal(report.evidenceByExercise.get(exerciseId).verified[0].id,reviewId(2));
  assert.equal(report.due[0].offset,3);
  assert.equal(report.minutes,80);
  assert.deepEqual(readState(JSON.parse(JSON.stringify(merged))),merged);
});

test('panel feedback references a submitted defense and never changes its self-assessed grade',() => {
  const state = emptyState();
  state.principal.attempts.defense = {...original,exerciseId:capstoneGate};
  const feedback = {attemptId:'defense',role:'engineering',date:day(1),updatedAt:2,scores:{...scores,design:12},
    observation:'The candidate outlined a reversible rollout.',nextAction:'Add a measured rollback threshold for the next panel.'};
  state.principal.panelFeedback.reviewer = feedback;
  const read = readState(state);
  assert.equal(meetsRubric(feedback.scores),false);
  assert.equal(reportPrincipal(read.principal,day(1)).panelFeedback.length,1);
  assert.equal(reportPrincipal(read.principal,day(1)).defenses[0].scores.design,20);
  state.principal.attempts.defense.exerciseId = exerciseId;
  assert.throws(() => readState(state),/Invalid capstone reviewer feedback/);
});

test('legacy merges retain evidence that a previously completed prompt used help',() => {
  const a = emptyState(), b = emptyState();
  const key = 'PSM-00-Q01';
  a.attempts[key] = {date,updatedAt:1,notes:'Solved with a reference',minutes:10,rubric:[10,15,20,20,10,10,10,5],
    completed:true,accepted:true,help:'reference',revealed:0};
  b.attempts[key] = {...a.attempts[key],updatedAt:2,help:'none',notes:'Revised the same answer.'};
  const merged = mergeState(readState(a),readState(b));
  assert.equal(merged.attempts[key].help,'reference');
  assert.equal(merged.attempts[key].notes,b.attempts[key].notes);
  assert.deepEqual(mergeState(readState(b),readState(a)),merged);
});

test('a measured miss guides practice and two delayed passes earn independent transfer credit',() => {
  const {principal} = emptyState();
  principal.attempts.original = {...original,scores:{...scores,design:10,theory:7}};
  const first = reportPrincipal(principal,date);
  assert.equal(first.independent,0);
  const thinking = first.competencyScores.find(value => value.id === 'algorithms');
  assert.equal(thinking.average,82);
  assert.equal(thinking.count,0);
  principal.reviewAttempts[reviewId(1)] = {...original,date:day(1),attemptId:'original',offset:1};
  assert.equal(reportPrincipal(principal,day(1)).independent,0);
  principal.reviewAttempts[reviewId(2)] = {...original,date:day(3),attemptId:'original',offset:3};
  const after = reportPrincipal(principal,day(3));
  assert.equal(after.evidenceByExercise.get(exerciseId).independent.id,reviewId(1));
  assert.equal(after.independent,1);
});
