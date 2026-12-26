import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync,spawnSync} from 'node:child_process';
import {ids,getSuite,matches,runSuite,audit} from '../site/data/workshop/engine/registry.mjs';
import {stretch} from '../site/data/workshop/engine/stretch.mjs';
import {fieldwork} from '../site/data/workshop/fieldwork.mjs';

function freeze(value){
  if(value && typeof value==='object'){
    Object.freeze(value);
    Object.values(value).forEach(freeze);
  }
  return value;
}

test('each workshop has a distinct follow-up, contract and executable input set',()=>{
  assert.deepEqual(ids,fieldwork.map(c=>c.id));
  assert.deepEqual(Object.keys(stretch),ids);
  assert.equal(new Set(Object.values(stretch)).size,40);
  assert.equal(new Set(ids.map(id=>getSuite(id).contract)).size,40);
  assert.ok(ids.every(id=>stretch[id].length>150));
  const report=JSON.parse(execFileSync(process.execPath,['labs/fieldwork/check.mjs','--json']));
  assert.equal(report.mode,'reference');
  assert.deepEqual(report.rows.map(r=>r.id),ids);
  assert.ok(report.rows.every(row=>row.ok));
  assert.equal(report.rows.filter(row=>row.regression).length,6);
  assert.ok(report.rows.reduce((sum,r)=>sum+r.correct.total,0)>=307);
});

for(const id of ids)test('fieldwork '+id+' · replay, isolation and defect detection',()=>{
  const {fixtures,solve,broken}=getSuite(id);
  const {ok,correct,faulty}=audit(id);
  assert.equal(correct.errors,0);
  assert.equal(faulty.errors,0);
  assert.equal(correct.passed,fixtures.length);
  assert.ok(fixtures.length>=5&&faulty.failed&&faulty.passed);
  assert.equal(ok,true);
  assert.notDeepEqual(faulty.first.expected,faulty.first.actual);
  for(const {input,expected,label} of fixtures.reverse()){
    freeze(input);
    assert.deepEqual(solve(input),expected,label);
    assert.deepEqual(broken(input),broken(structuredClone(input)),label);
  }
  assert.equal(runSuite(id,()=>undefined).errors,fixtures.length);
  fixtures[0].expected='corrupted client copy';
  assert.ok(audit(id).ok);
});

test('JSON comparison rejects lossy representations and respects exact labels and order',()=>{
  assert.ok(matches({a:1,b:[false,null]},{b:[false,null],a:1}));
  assert.ok(!matches([1,2],[2,1]));
  assert.ok(!matches('1',1));
  assert.ok(!matches(JSON.parse('{"__proto__":4}'),{}));
  for(const result of [NaN,Infinity,undefined,Promise.resolve(),new Set(),Array(1),{x:undefined},1n])
    assert.throws(()=>matches(result,null),TypeError);
  for(const key of ['constructor','__proto__','missing','--unknown']){
    assert.throws(()=>getSuite(key));
    assert.equal(spawnSync(process.execPath,['labs/fieldwork/check.mjs',key]).status,1);
  }
  assert.equal(spawnSync(process.execPath,['labs/fieldwork/check.mjs','craft','craft']).status,1);
  assert.deepEqual(JSON.parse(execFileSync(process.execPath,['labs/fieldwork/check.mjs','--contract','stacklab'])).examples,getSuite('stacklab').fixtures);
});
