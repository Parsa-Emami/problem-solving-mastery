import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync,spawnSync} from 'node:child_process';
import {audit} from '../scripts/course-audit.mjs';
import {lessonBook} from '../scripts/lesson-book.mjs';
import {reference} from '../labs/transfer/reference.mjs';
import {assignments} from '../site/data/transfer/cases.mjs';
import {exams} from '../site/data/transfer/exams.mjs';
import {focusAreas} from '../site/plan-state.mjs';
import {courses} from '../site/data/academy/index.mjs';
import {planWeek} from '../site/plan-model.mjs';
import {emptyState,mergeState,readState} from '../site/model.mjs';
import {attempt,readTransfer,normalizeAnswer,resultFor,transferHref} from '../site/transfer-state.mjs';
import {resolveCurriculumRoute} from '../site/curriculum-router.mjs';
import {origin,transferJournal} from '../site/transfer-views.mjs';

const keys=Object.keys(focusAreas).filter(k=>k!=='q1').sort();
const output=(key,stage)=>JSON.stringify(exams[key][stage][1]);
const first=Date.parse('2026-12-21T20:31:00Z'); // Tehran, Tuesday 22 December
const due=Date.parse('2026-12-28T20:30:00Z');

test('40 areas have distinct assignments and non-repeated primary instructions, with 32 reserved benchmarks',()=>{
  const rows=audit();
  assert.equal(rows.length,40);
  assert.equal(rows.reduce((n,r)=>n+r.units,0),1852);
  assert.equal(rows.reduce((n,r)=>n+r.reserved,0),32);
  for(const row of rows){
    assert.ok(row.units>0);
    assert.equal(row.missing+row.repeated,0,row.area);
    assert.equal(row.publicCases,4,row.area);
    assert.equal(row.differentInputs,6,row.area);
  }
  for(const data of [assignments,exams,reference]) assert.deepEqual(Object.keys(data).sort(),keys);
  for(const field of ['title','contract','project','why']) assert.equal(new Set(Object.values(assignments).map(t=>t[field])).size,40);
  for(const c of courses){
    const groups=c.group===0?[4,8,12,16]:c.group===1?[10,20,24,28]:[4,8];
    assert.deepEqual(c.items.filter(i=>!i.module&&i.gate).map(i=>i.n),groups,c.key);
  }
  const book=lessonBook();
  const guide=readFileSync('docs/catalog-audit.md','utf8');
  for(const key of keys){
    const a=assignments[key];
    for(const text of [a.title,a.project,a.contract,a.why]) assert.ok(book.includes(text),key);
    assert.ok(guide.includes(transferHref(key)+')'),key);
    assert.equal(resolveCurriculumRoute(transferHref(key).slice(1)).view,'practice');
    assert.ok(resolveCurriculumRoute(origin(key).slice(1)).track,key);
  }
});

test('240 literal predictions match reference functions twice without input mutation',()=>{
  let count=0;
  for(const key of keys){
    for(const [x,y] of [...assignments[key].examples,...exams[key]]){
      const copy=structuredClone(x);
      assert.deepEqual(reference[key](copy),y,key);
      assert.deepEqual(reference[key](copy),y,key);
      assert.deepEqual(copy,x,key);
      assert.equal(normalizeAnswer(JSON.stringify(y)),JSON.stringify(y));
      count++;
    }
  }
  assert.equal(count,240);
  const cmd='labs/transfer/check.mjs';
  assert.match(execFileSync(process.execPath,[cmd,'all','--reference'],{encoding:'utf8'}),/160\/160 public cases passed/);
  assert.equal(spawnSync(process.execPath,[cmd,'constructor','--mine']).status,2);
  assert.equal(spawnSync(process.execPath,[cmd,'craft','--unrecognized']).status,2);
});

test('predictions lock on success, respect Tehran dates, keep original misses and reject an early imported retest',()=>{
  const a=emptyState(),b=emptyState(),key='craft';
  for(const malformed of ['','1.2','true','null','[null]','"1"','{}','9007199254740992','['.repeat(800)]) {
    assert.equal(attempt(a,key,0,malformed,true,first),false);
  }
  assert.equal(attempt(a,'__proto__',0,'0',true,first),false);
  assert.equal(attempt(a,key,1,output(key,1),true,first),false);
  assert.equal(attempt(a,key,0,'[ 0, 0 ]',true,first-100),true);
  assert.equal(attempt(a,key,0,output(key,0),false,first),true);
  assert.equal(attempt(a,key,0,'0',true,first+1),false);
  assert.equal(resultFor(key,a.transfer.craft,'2026-12-22').due,'2026-12-29');
  assert.equal(attempt(a,key,1,output(key,1),true,due-1),false);
  const invalid=structuredClone(a);
  invalid.transfer.craft.retest={first:{at:due-1,answer:output(key,1),independent:true}};
  assert.deepEqual(readState(invalid),a);
  assert.equal(attempt(a,key,1,output(key,1),true,due),true);
  assert.equal(attempt(b,key,0,'[1,1]',true,first+900),true);
  const merged=mergeState(a,b);
  assert.deepEqual(merged,mergeState(b,a));
  assert.deepEqual(readState(merged),merged);
  assert.equal(merged.transfer.craft.initial.first.answer,'[0,0]');
  assert.deepEqual(resultFor(key,merged.transfer.craft,'2026-12-29'),
    {solved:true,due:'2026-12-29',available:true,retained:true,clean:false});
  assert.match(transferJournal(merged.transfer,'2026-12-29'),/first · .*missed/);
  assert.deepEqual(readTransfer({constructor:{},unknown:{},craft:{note:{at:1}}}),{});
  const old=emptyState();
  delete old.transfer;
  assert.deepEqual(readState(old),emptyState());
});

test('one delayed slot per week appears only on eligible days and vanishes after passing',async()=>{
  for(const [key,main] of [['architecture','q1'],['craft','craft'],['identity','identity'],['network','network']]){
    const state=emptyState();
    assert.ok(attempt(state,key,0,output(key,0),true,first));
    const list=async()=> (await planWeek({main,days:[0,1,2,3,4,5,6],minutes:60},state,'2026-12-27'))
      .filter(day=>day.blocks.some(b=>b.href===transferHref(key))).map(day=>day.date);
    assert.deepEqual(await list(),['2026-12-29']);
    assert.ok(attempt(state,key,1,output(key,1),true,due));
    assert.deepEqual(await list(),[]);
    assert.equal(resultFor(key,state.transfer[key],'2026-12-29').clean,true);
  }
});

test('an exhaustive small schedule sweep agrees with a separate per-second oracle',()=>{
  const spans=[];
  for(let i=0;i<=4;i++) for(let j=i;j<=4;j++) spans.push([i,j]);
  for(const a of spans) for(const b of spans) for(const c of spans){
    const jobs=[a,b,c];
    const counts=[0,1,2,3].map(t=>jobs.filter(([start,end])=>start<=t&&t<end).length);
    const peak=Math.max(...counts);
    assert.deepEqual(reference.craft(jobs),[peak,peak?counts.filter(n=>n===peak).length:0]);
  }
});
