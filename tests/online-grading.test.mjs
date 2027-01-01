import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import { createService } from '../server/api.mjs';
import { grade, validateExam } from '../server/grade.mjs';

// Entirely synthetic. The stub interpreter counts fruit in imaginary baskets.
const categories = ['baseline','boundary','conflict','recovery','transfer'];
const counts = n => Object.fromEntries(categories.map(k => [k,n]));
const full = { points:100, bands:counts(4), target:true };
const zero = { points:0, bands:counts(0), target:false };
const sample = { n:0, tag:'practice-basket' };
const answer = n => ({ label:'orchard-receipt', fruit:[n,true,null] });
const baskets = Array.from({length:20}, (_,n) =>
  [categories[Math.floor(n/4)], { n, tag:'sealed-basket' }, answer(n)]);

test('exam validation enforces size, band balance, distinct inputs and separation from the sample', () => {
  const catalog = {}, exam = {};
  for (let i=0; i<40; i++) {
    catalog['fruit'+i] = {sample};
    exam['fruit'+i] = structuredClone(baskets);
  }
  validateExam(catalog,exam);
  const invalid = change => {
    const copy = structuredClone(exam);
    change(copy);
    assert.throws(() => validateExam(catalog,copy));
  };
  invalid(e => delete e.fruit2);
  invalid(e => e.fruit2.pop());
  invalid(e => { e.fruit2[0][0] = 'boundary'; });
  invalid(e => e.fruit2[0].pop());
  invalid(e => { e.fruit2[0][1] = {tag:sample.tag,n:sample.n}; });
  invalid(e => { e.fruit2[0][1] = {tag:'sealed-basket',n:1}; });
});

test('95 requires perfect conflict and recovery bands, and 90 always falls short', () => {
  const skip = (...indices) => grade((_,{n}) => indices.includes(n) ? {} : answer(n), '', baskets);
  assert.deepEqual(skip(),full);
  for (const [i,name] of categories.entries()) {
    assert.deepEqual(skip(i*4),{
      points:95, bands:{...counts(4),[name]:3}, target:!['conflict','recovery'].includes(name)
    });
  }
  assert.deepEqual(skip(0,1),{ points:90,bands:{...counts(4),baseline:2},target:false });
});

test('every correct result is repeated and instability or an exception disqualifies a 95', () => {
  const calls = Array(20).fill(0);
  const unstable = grade((_,{n}) => ++calls[n]===2 && n===0 ? {} : answer(n), '', baskets);
  assert.deepEqual(calls,Array(20).fill(2));
  const disqualified = { points:95,bands:{...counts(4),baseline:3},target:false };
  assert.deepEqual(unstable,disqualified);
  assert.deepEqual(grade((code,{n}) => {
    if (!n) throw Error(code);
    return answer(n);
  },'private diagnostics',baskets),disqualified);
});

test('JSON comparison ignores object key order and respects array order, types and exact keys', () => {
  const score = fn => grade((_,{n}) => fn(answer(n)),'',baskets);
  assert.deepEqual(score(({fruit,label}) => ({fruit,label})),full);
  assert.deepEqual(score(x => ({...x,fruit:x.fruit.reverse()})),zero);
  assert.deepEqual(score(x => ({...x,fruit:{...x.fruit}})),zero);
  assert.deepEqual(score(x => ({...x,fruit:[x.fruit[0],1,null]})),zero);
  assert.deepEqual(score(x => ({...x,other:null})),zero);
  assert.deepEqual(score(x => ({fruit:x.fruit})),zero);
});

const origin = 'https://orchard.test';
const submission = { area:'apples',lang:'js',code:'pick 20' };
function interpreter(code,input) {
  if (code==='echo') return input;
  if (code==='error') throw Error(JSON.stringify(input));
  if (code==='large') return 'x'.repeat(32769);
  return input.n < Number(code.split(' ')[1]) ? answer(input.n) : {};
}

// Exercise the production migration and SQL using SQLite with D1's result shapes.
function setup(t) {
  const db = new DatabaseSync(':memory:');
  t.after(() => db.close());
  db.exec(readFileSync(new URL('../server/drizzle/0000_attempts.sql',import.meta.url),'utf8'));
  const DB = {
    prepare(sql) {
      const stmt = db.prepare(sql);
      return {bind: (...args) => ({
        run: () => stmt.run(...args),
        all: () => ({results:stmt.all(...args)}),
        first: () => stmt.get(...args)
      })};
    }
  };
  const service = createService({
    catalog:{ apples:{sample}, pears:{sample} }, exam:{apples:baskets,pears:baskets},
    assets:{}, references:{apples:{js:'pick 20',py:'pick 20'}}, interpreters:{js:()=>interpreter,py:()=>interpreter}
  });
  let now = 1_800_000_000_000;
  t.mock.method(Date,'now',() => now);
  const call = async (path,body,{owner='alice',status=200,headers={},raw,env={DB}}={}) => {
    const req = new Request(origin+'/api/'+path,{
      method:body===undefined ? 'GET' : 'POST',
      headers:{Origin:origin,'Content-Type':'application/json',
        ...(owner ? {'oai-authenticated-user-id':owner} : {}),...headers},
      body:raw ?? JSON.stringify(body)
    });
    const res = await service.fetch(req,env);
    assert.equal(res.status,status);
    assert.equal(res.headers.get('cache-control'),'private, no-store');
    return res.json();
  };
  return { call, db, nextMinute:() => { now+=60000; } };
}

test('custom sample input is accepted only in sample mode and samples never change progress', async t => {
  const {call} = setup(t);
  const echo = {...submission,code:'echo'};
  assert.deepEqual(await call('sample',echo),{output:sample});
  for (const input of [null,0,false,{n:5}]) {
    assert.deepEqual(await call('sample',{...echo,input}),{output:input});
  }
  assert.deepEqual(await call('progress'),{attempts:[]});
  const forged = { ...submission,code:'pick 1',input:sample,exam:[],expected:{},owner:'bob',
    bands:counts(4),target:true,points:100,created:0 };
  assert.deepEqual(await call('grade',forged),{points:5,bands:{...counts(0),baseline:1},target:false});
  assert.deepEqual(await call('progress',undefined,{owner:'bob'}),{attempts:[]});
  assert.equal((await call('progress')).attempts.length,1);
});

test('errors and echoed inputs cannot appear in grade, history or persisted attempts', async t => {
  const {call,db} = setup(t);
  for (const code of ['echo','error']) {
    assert.deepEqual(await call('grade',{...submission,code}),zero);
  }
  assert.deepEqual(await call('sample',{...submission,code:'error'},{status:422}),{error:'execution'});
  const row = {...zero,area:'apples',lang:'js',created:Date.now(),total:2,best:0,passed:false};
  assert.deepEqual(await call('progress'),{attempts:[row,row]});
  const persisted = db.prepare('SELECT * FROM attempts').all();
  assert.equal(persisted.length,2);
  assert.doesNotMatch(JSON.stringify(persisted),/echo|error|sealed-basket|orchard-receipt/);
});

test('history keeps the newest five per project with lifetime best, pass and totals per owner', async t => {
  const {call} = setup(t);
  await call('grade',submission);
  for (let i=1; i<=6; i++) await call('grade',{...submission,code:'pick '+i});
  await call('grade',{...submission,area:'pears',lang:'py',code:'pick 0'});
  await call('grade',{...submission,code:'pick 0'},{owner:'bob'});
  const history = (await call('progress')).attempts;
  assert.deepEqual(history.map(r => [r.area,r.lang,r.points,r.best,r.total,r.passed,r.target]),[
    ['pears','py',0,0,1,false,false],
    ...[30,25,20,15,10].map(points => ['apples','js',points,100,7,true,false])
  ]);
  const other = { ...zero,area:'apples',lang:'js',created:Date.now(),total:1,best:0,passed:false };
  assert.deepEqual(await call('progress?owner=alice',undefined,{owner:'bob'}),{attempts:[other]});
});

test('sample and grade share a 12-request quota per account per minute', async t => {
  const {call,nextMinute} = setup(t);
  for (let i=0; i<11; i++) await call('sample',submission);
  assert.deepEqual(await call('grade',submission),full);
  for (const endpoint of ['sample','grade']) {
    assert.deepEqual(await call(endpoint,submission,{status:429}),{error:'quota'});
  }
  assert.equal((await call('progress')).attempts.length,1);
  assert.deepEqual(await call('grade',submission,{owner:'bob'}),full);
  nextMinute();
  assert.deepEqual(await call('grade',submission),full);
});

test('authentication, same-origin writes, content type and input schema are enforced', async t => {
  const {call} = setup(t);
  for (const [path,body] of [['progress',undefined],['grade',submission],['sample',submission]]) {
    assert.deepEqual(await call(path,body,{owner:null,status:401}),{error:'signin'});
  }
  const rejected = async (body,status,error,options={}) =>
    assert.deepEqual(await call('grade',body,{status,...options}),{error});
  await rejected(undefined,405,'method');
  await rejected(submission,403,'origin',{headers:{Origin:'https://other.test'}});
  await rejected(submission,415,'format',{headers:{'Content-Type':'text/plain'}});
  await rejected(submission,400,'format',{raw:'{'});
  for (const change of [{area:'constructor'},{area:'__proto__'},{area:['apples']},{lang:'x'},
    {code:[]},{code:' '},{code:'a\0'},{code:'é'.repeat(12289)}]) {
    await rejected({...submission,...change},400,'submission');
  }
  await rejected(submission,503,'unavailable',{env:{DB:{prepare(){throw Error('private SQL detail');}}}});
  assert.deepEqual(await call('progress'),{attempts:[]});
});

test('byte limits cover declared and streamed bodies, UTF-8 source and sample I/O', async t => {
  const {call} = setup(t);
  const body = {...submission,code:'echo'};
  assert.deepEqual(await call('grade',body,{status:413,headers:{'Content-Length':'65537'}}),{error:'size'});
  assert.deepEqual(await call('grade',{...body,padding:'x'.repeat(65537)},{status:400}),{error:'format'});
  assert.deepEqual(await call('sample',{...body,input:'é'.repeat(8192)},{status:413}),{error:'size'});
  assert.deepEqual(await call('sample',{...body,code:'large'},{status:413}),{error:'size'});
  assert.deepEqual(await call('grade',{...body,code:'é'.repeat(12288)}),zero);
});

test('reference executions cannot earn credit and source unlocks only for a passed owner and project', async t => {
  const {call}=setup(t);
  const request={area:'apples',lang:'js'};
  assert.deepEqual(await call('demo',{...request,input:{n:9},code:'echo'}),{output:answer(9)});
  assert.deepEqual(await call('progress'),{attempts:[]});
  assert.deepEqual(await call('reference',{...request,target:true},{status:403}),{error:'locked'});
  assert.deepEqual(await call('demo',{...request,area:'pears'},{status:400}),{error:'submission'});
  await call('grade',{...submission,code:'pick 0'});
  await call('reference',request,{status:403});
  await call('grade',submission);
  assert.deepEqual(await call('reference',request),{code:submission.code});
  await call('reference',request,{owner:'another',status:403});
  await call('reference',{...request,area:'pears'},{status:400});
  await call('demo',request,{owner:null,status:401});
  await call('reference',request,{headers:{Origin:'https://elsewhere.test'},status:403});
});
