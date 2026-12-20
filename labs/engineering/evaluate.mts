import {triage} from './reference.mts';
import assert from 'node:assert/strict';

// Frozen synthetic predictions. The expected labels stay outside the adapter.
type Fixture = [expected:string, response:unknown, estimatedCost:number];
const fixtures: Fixture[] = [
  ['billing',{label:'billing'},1],
  ['delivery',{label:'delivery'},1],
  ['billing',{label:'delivery'},1],
  ['delivery',{label:'delivery',extra:'omit'},1],
  ['billing',{label:'billing'},2],
  ['delivery',null,1],
  ['billing',{label:'billing'},1],
  ['delivery',{label:'delivery'},1],
  ['billing',{label:'billing'},1],
  ['delivery',{label:'delivery'},1],
  ['unknown',{label:'unknown'},1],
];

export function evaluate(budget:number) {
  let spent=0,correct=0,wrong=0,manual=0,skipped=0;
  for(const [expected,response,cost] of fixtures) {
    if (spent+cost>budget) { manual++; skipped++; continue; }
    const result=triage(response,cost,budget-spent);
    spent+=cost;
    if (result==='manual') manual++;
    else if (result===expected) correct++;
    else wrong++;
  }
  return {correct,wrong,manual,skipped,spent};
}

const full=evaluate(12),limited=evaluate(4);
assert.deepEqual(full,{correct:7,wrong:1,manual:3,skipped:0,spent:12});
assert.deepEqual(limited,{correct:2,wrong:1,manual:8,skipped:7,spent:4});
console.log(JSON.stringify({full,limited},null,2));
