import assert from 'node:assert/strict';
import {createJS} from './javascript.mjs';

const run=await createJS();
for(const value of [null,true,false,'پارسا',-9007199254740991,9007199254740991,{},[{},[1,2]],1.125]){
  assert.deepEqual(run('export function solve(input){return input}',value),value);
}
for(const code of ['while(true){}','return process.env','return fetch("/")','return importScripts("x")','return "X".repeat(50000)','return solve()','throw new Error()']){
  assert.throws(()=>run('function solve(){'+code+'}',null));
}
assert.equal(run('function solve(){globalThis.t=1;return t}',1),1);
assert.equal(run('function solve(){return typeof t}',1),'undefined');
assert.deepEqual(run('function solve(d){return [...new Set(d)].sort((a,b)=>a-b)}',[10,2,2,3]),[2,3,10]);
console.log('19 JavaScript checks passed');
