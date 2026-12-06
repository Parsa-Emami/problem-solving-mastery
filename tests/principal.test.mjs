import assert from 'node:assert/strict';
import test from 'node:test';
import { emptyState,mergeState,readState } from '../site/model.mjs';
import { budgets,capstoneDeliverables,competencies,domains,rubric } from '../site/data/principal/catalog.mjs';
import { days,exerciseById,exercises,sections,validateCurriculum,weeks } from '../site/data/principal/index.mjs';
import { availableReview,dailyPlan,qualifies,reportPrincipal } from '../site/principal-model.mjs';

const date = '2026-12-06';
const next = '2026-12-07';
const full = Object.fromEntries(rubric.map(([id,,max]) => [id,max]));
const example = 'PSM90-DIAG-CODING';
const evidence = 'The smaller fixture reproduced the observed ordering.';
const attempt = (overrides = {}) => ({
  exerciseId:example,date,updatedAt:1,minutes:25,scores:{...full},evidence,
  confidenceBefore:70,confidenceAfter:95,hint:0,aided:false,verified:true,artifactIds:[],...overrides,
});

test('the 90-day calendar, competencies, domains and three budgets validate with fixed core',() => {
  assert.doesNotThrow(validateCurriculum);
  assert.equal(days.length,90);
  assert.equal(weeks.length,12);
  assert.equal(competencies.length,18);
  assert.deepEqual(new Set(exercises.map(item => item.domain)),new Set(domains));
  assert.deepEqual(budgets.map(budget => exercises.filter(item => item.stretch <= budget).length),[96,108,120]);
  assert.equal(days[84].exercises[0].domain,'capstone');
  assert.equal(exercises.filter(item => /cumulative gate/i.test(item.assessment)).length,3);
  const baseIds = Object.keys(emptyState().attempts);
  assert.ok(exercises.every(item => !baseIds.includes(item.id)));
});

test('v1 backups preserve attempts, drafts and reviews after v2 roundtrip',() => {
  const legacy = {version:1,attempts:{'PSM-00-Q01':{
    date,updatedAt:1,notes:'Keep <p> in the note.',minutes:15,rubric:[10,15,20,20,10,10,10,5],
    completed:true,accepted:true,help:'none',
  }},gates:{},reviews:{'PSM-00-Q01':[1]},drafts:{'PSM-00-Q02':{updatedAt:2,notes:'In progress'}}};
  const state = readState(legacy);
  assert.equal(state.version,2);
  assert.equal(state.attempts['PSM-00-Q01'].notes,legacy.attempts['PSM-00-Q01'].notes);
  assert.equal(state.drafts['PSM-00-Q02'].notes,'In progress');
  assert.deepEqual(state.reviews,legacy.reviews);
  assert.deepEqual(readState(JSON.parse(JSON.stringify(state))),state);
  assert.equal(legacy.version,1);
  assert.throws(() => readState({...legacy,attempts:{future:legacy.attempts['PSM-00-Q01']}}),/unrecognized attempt/);
});

test('v2 merges append-only attempts and preserves the highest revealed hint',() => {
  const a = emptyState(), b = emptyState();
  a.principal.attempts['attempt-a'] = attempt();
  b.principal.attempts['attempt-b'] = attempt({aided:true,hint:1,updatedAt:2});
  a.principal.drafts[example] = {cleared:true,updatedAt:5,hint:0};
  b.principal.drafts[example] = {cleared:true,updatedAt:1,hint:3};
  const merged = mergeState(readState(a),readState(b));
  assert.deepEqual(merged,mergeState(readState(b),readState(a)));
  assert.deepEqual(Object.keys(merged.principal.attempts),['attempt-a','attempt-b']);
  assert.equal(merged.principal.drafts[example].hint,3);
  assert.deepEqual(readState(JSON.parse(JSON.stringify(merged))),merged);
  b.principal.attempts['attempt-b'].artifactIds = ['unknown'];
  assert.throws(() => readState(b),/missing artifact/);
});

test('only independent, verified evidence can satisfy mastery and delayed reviews',() => {
  const {principal} = emptyState();
  assert.equal(qualifies(attempt()),true);
  assert.equal(qualifies(attempt({scores:{...full,design:13}})),false);
  assert.equal(qualifies(attempt({aided:true})),false);
  assert.equal(qualifies(attempt({verified:false})),false);
  principal.attempts.original = attempt();
  assert.equal(reportPrincipal(principal,date).mastery,1);
  assert.equal(reportPrincipal(principal,date).calibration,30);
  assert.equal(availableReview(principal,date,'original',1),false);
  assert.equal(availableReview(principal,next,'original',1),true);
  principal.reviews['original-1'] = {...attempt({date:next}),attemptId:'original',offset:1};
  assert.equal(reportPrincipal(principal,next).retention,1);
  assert.equal(availableReview(principal,next,'original',3),false);
  assert.equal(availableReview(principal,'2026-12-09','original',3),true);
  principal.reviews['original-3'] = {...attempt({date:'2026-12-09',aided:true}),attemptId:'original',offset:3};
  assert.equal(availableReview(principal,'2026-12-09','original',3),false);
  assert.equal(availableReview(principal,'2026-12-10','original',3),true);
});

test('recovery keeps missed core work and needs prior gates before recommending advanced work',() => {
  const {principal} = emptyState();
  principal.settings.start = date;
  principal.settings.budget = 15;
  let plan = dailyPlan(principal,'2026-12-24');
  assert.equal(plan.day,19);
  assert.ok(plan.core.every(item => item.week <= 1));
  assert.ok(plan.blocked > 0);
  const gate = weeks[0].gate;
  principal.attempts.gate = attempt({exerciseId:gate});
  principal.reviews['gate-1'] = {...attempt({date:next}),attemptId:'gate',offset:1};
  assert.equal(reportPrincipal(principal,next).passed.size,0);
  principal.artifacts.benchmark = {type:'benchmark',title:'Fixture benchmark',body:evidence,exerciseId:gate,deliverables:[],verified:true,updatedAt:3};
  assert.equal(reportPrincipal(principal,next).passed.size,1);
  plan = dailyPlan(principal,'2026-12-24');
  assert.ok(plan.reviews.some(item => item.item.id === gate));
});

test('capstone readiness requires each portfolio deliverable, prior gates, core evidence and delayed defense',() => {
  const {principal} = emptyState();
  const gates = [...weeks.map(week => week.gate),sections.at(-2).gate];
  const capstone = exercises.filter(item => item.domain === 'capstone').map(item => item.id);
  for (const [index,id] of [...gates,...capstone].entries()) {
    const key = 'attempt-'+index;
    principal.attempts[key] = attempt({exerciseId:id});
    principal.reviews[key+'-1'] = {...attempt({date:next}),attemptId:key,offset:1};
    const type = exerciseById.get(id).artifact;
    if (type) principal.artifacts['gate-'+index] = {type,exerciseId:id,verified:true,deliverables:[]};
  }
  for (const {type,id,minimum} of capstoneDeliverables) {
    for (let i = 0; i < minimum; i++) {
      principal.artifacts[id+'-'+i] = {type:type ?? 'adr',deliverables:[id],verified:true};
    }
  }
  assert.equal(reportPrincipal(principal,next).ready,true);
  delete principal.artifacts['decisions-4'];
  assert.equal(reportPrincipal(principal,next).ready,false);
});
