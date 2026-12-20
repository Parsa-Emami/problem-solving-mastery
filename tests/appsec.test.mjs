import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync,spawnSync } from 'node:child_process';
import { mkdtemp,rm,writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { lessonBook } from '../scripts/lesson-book.mjs';
import { emptyState,readState,mergeState } from '../site/model.mjs';
import { byCourse } from '../site/data/field/security.mjs';
import { units,reading,studyPlan } from '../site/data/appsec/lessons.mjs';
import { suites } from '../site/data/appsec/suites.mjs';
import { queueFor } from '../site/plan-model.mjs';
import { readField,recordChoice,recordRun } from '../site/field-state.mjs';
import { submissionIssue,report,projectRecord,policyFile } from '../site/appsec-model.mjs';

const course = byCourse.get('appsec');
const note = {complete:true,text:'Recorded order API evidence, synthetic fixtures only.',at:12};

test('all guided lessons, worked examples and primary sources are in the offline book',() => {
  const book = lessonBook();
  assert.equal(studyPlan.reduce((n,row) => n+row[1],0),360);
  assert.equal(units.length,8);
  assert.equal(new Set(units.flatMap(u => u.lessons.map(l => l[0]))).size,32);
  for (const [i,unit] of units.entries()) {
    assert.equal(unit.lessons.length,4);
    for (const [name,text] of unit.lessons) {
      assert.ok(book.includes(name) && book.includes(text) && text.length > 180);
    }
    for (const key of unit.sources) {
      assert.equal(new URL(reading[key][1]).protocol,'https:');
      assert.ok(book.includes(reading[key][1]));
    }
    for (const part of [...unit.recall,...unit.example,...unit.build,unit.evidence]) assert.ok(book.includes(part));
    for (const row of suites[i].cases) assert.ok(book.includes(row.why));
  }
});

test('policy snapshots preserve first and latest after correction and untrusted imports are bounded',() => {
  const first = emptyState(),last = emptyState();
  recordRun(first,'appsec/1',[0,0,0],7);
  recordRun(last,'appsec/1',suites[0].reference,12);
  const merged = mergeState(first,last);
  assert.deepEqual(merged,mergeState(last,first));
  assert.deepEqual(merged,readState(merged));
  assert.deepEqual(merged.field['appsec/1'].firstRun,{at:7,values:[0,0,0]});
  assert.equal(report(course,merged.field).weeks[0].latest,5);
  const run = {at:10,values:[1,1,1]};
  assert.deepEqual(readField({'identity/1':{firstRun:run},'appsec/0':{firstRun:run},
    'appsec/2':{lastRun:{...run,values:[0,0,3]}},'appsec/3':{firstRun:{...run,at:-1}},
    'appsec/4':{lastRun:{...run,values:['0',0,1]}},'appsec/8':{review:{at:10,marks:[100,0,0,0]}}}),{});
  assert.throws(() => recordRun(merged,'cloud/1',[0,0,0]));
  const legacy = readState({...first,field:{'appsec/1':{note,answers:{9:12}}}});
  assert.equal(report(course,legacy.field).weeks[0].recorded,false);
  assert.equal(legacy.field['appsec/1'].note.text,note.text);
});

test('current evidence, self-review and every lab determine completion and re-entry',async () => {
  const state = emptyState();
  for (const [i,w] of course.weeks.entries()) {
    recordChoice(state,w.id,w.mask,8);
    recordRun(state,w.id,suites[i].reference,10);
    state.field[w.id].note = note;
  }
  assert.match(submissionIssue(course,7,state.field),/80/);
  state.field['appsec/8'].review = {marks:[25,25,15,15],at:13};
  assert.equal(submissionIssue(course,7,state.field),'');
  assert.equal(report(course,state.field).complete,true);
  assert.equal((await queueFor('appsec',state)).length,0);
  assert.match(projectRecord(course,state.field),/50\/50/);
  recordRun(state,'appsec/2',[0,0,0],16);
  assert.equal(report(course,state.field).complete,false);
  assert.equal(report(course,state.field).midpoint,false);
  assert.match(submissionIssue(course,7,state.field),/weeks 2/);
  assert.deepEqual((await queueFor('appsec',state)).map(row => row.href),['#security/course/appsec/2']);
  assert.equal(readState(state).field['appsec/2'].firstRun.at,10);
});

test('browser settings replay locally with missing and invalid weeks failing closed',async () => {
  const dir = await mkdtemp(join(tmpdir(),'orders-'));
  try {
    const state = emptyState();
    const file = join(dir,'orders-v1.json');
    const args = ['labs/appsec/check.mjs','all','--config',file];
    const save = () => writeFile(file,JSON.stringify(policyFile(course,state.field)));
    await save();
    assert.equal(spawnSync(process.execPath,args).status,1);
    for (const [i,w] of course.weeks.entries()) recordRun(state,w.id,suites[i].reference);
    await save();
    assert.match(execFileSync(process.execPath,args,{encoding:'utf8'}),/50\/50/);
    await writeFile(file,'{}');
    assert.notEqual(spawnSync(process.execPath,args).status,0);
    assert.equal(spawnSync(process.execPath,['labs/appsec/check.mjs','0']).status,2);
  } finally {
    await rm(dir,{recursive:true,force:true});
  }
});
