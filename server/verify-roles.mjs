// Run only on a trusted machine. The published Pages project never reads this build.
import assert from 'node:assert/strict';
import {readFileSync,realpathSync} from 'node:fs';
import {resolve,relative} from 'node:path';
import {pathToFileURL} from 'node:url';
import {DatabaseSync} from 'node:sqlite';
import {projects,areaFor} from '../site/role-projects/contracts.mjs';
import {benchmarks} from '../site/role-projects/benchmarks.mjs';

function external(path){
  const file=realpathSync(path||'.');
  assert.ok(relative(realpathSync('..'),file).startsWith('../'),'Use a private path outside the checkout');
  return file;
}
const target=external(process.env.JUDGE_OUTPUT);
const refs=JSON.parse(readFileSync(external(process.env.ROLE_SOLUTIONS)));
const {default:worker}=await import(pathToFileURL(resolve(target,'worker/index.js')));
const origin='https://private.test';
const db=new DatabaseSync(':memory:');
db.exec(readFileSync('drizzle/0000_attempts.sql','utf8'));
const DB={prepare(sql){
  const s=db.prepare(sql);
  return {bind:(...args)=>({first:()=>s.get(...args),run:()=>s.run(...args),all:()=>({results:s.all(...args)})})};
}};
async function request(path,owner,body,status=200){
  const headers={Origin:origin,'Content-Type':'application/json'};
  if(owner)headers['oai-authenticated-user-id']=owner;
  const response=await worker.fetch(new Request(origin+path,{
    headers,method:body?'POST':'GET',body:body?JSON.stringify(body):undefined,
  }),{DB});
  assert.equal(response.status,status,path);
  return response;
}
const html=await (await request('/final.html')).text();
assert.ok(html.includes('data-hosted')&&html.includes('role-projects/editor.mjs'));
assert.equal(Object.keys(await (await request('/practice40.json')).json()).length,40);
await request('/api/progress',undefined,null,401);
for(const file of ['contracts.mjs','editor.mjs','bridge.mjs','benchmarks.mjs','editor.css']){
  const asset=await (await request('/role-projects/'+file)).text();
  assert.ok(asset===readFileSync('../site/role-projects/'+file,'utf8'),'Unexpected public asset');
}
for(const [id,p] of Object.entries(projects)){
  for(const lang of ['js','py']){
    const area=areaFor(id),owner=area+'-'+lang;
    const call=async (path,args,status)=> (await request('/api/'+path,owner,args,status)).json();
    const data={area,lang};
    const source=refs[area][lang];
    const sample=await call('sample',{...data,code:source});
    assert.ok(JSON.stringify(sample.output)&&Object.keys(sample.output).length===Object.keys(p.expected).length);
    assert.deepEqual(sample.output,p.expected);
    const benchmark=benchmarks[id];
    const demo=await call('demo',{...data,input:benchmark.input});
    assert.ok(benchmark.check(demo.output),'Public workload mismatch for '+owner);
    assert.equal((await call('progress')).attempts.length,0);
    const failed=await call('grade',{...data,code:lang==='js'?'function solve(){return {}}':'def solve(data): return {}'});
    assert.equal(failed.points,0);
    await call('reference',data,403);
    const result=await call('grade',{...data,code:source});
    assert.deepEqual(Object.keys(result).sort(),['bands','points','target']);
    assert.ok(result.target&&result.points===100,'Reference failed for '+owner);
    assert.ok((await call('reference',data)).code===source);
    const {attempts}=await call('progress');
    assert.ok(attempts.length===2&&attempts[0].passed&&attempts[0].best===100&&attempts[1].points===0);
    assert.ok(attempts.every(a=>a.area===area&&a.lang===lang));
    console.log(owner,'sample, workload, rejected, passed, scoped history and reference verified');
  }
}
db.close();
