import assert from 'node:assert/strict';
import {once} from 'node:events';
import {Writable} from 'node:stream';
import {setTimeout as wait} from 'node:timers/promises';

const [number='all',mode='--reference',...more] = process.argv.slice(2);
if (!/^(all|[1-9]|1[0-2])$/.test(number) || !['--mine','--reference'].includes(mode) || more.length) {
  console.error('node labs/engineering/run.mjs [1..12|all] [--mine|--reference]');
  process.exit(2);
}
const lab = mode==='--mine' ? await import('./student.mts') : await import('./reference.mts');

async function exercise(server,run) {
  server.listen(0,'127.0.0.1');
  await once(server,'listening');
  try {
    await run(async(body,media='application/json')=>{
      const response = await fetch('http://127.0.0.1:'+server.address().port+'/reserve',{
        method:body===undefined?'GET':'POST',headers:{'Content-Type':media},body,redirect:'error',
        signal:AbortSignal.timeout(3000),
      });
      assert.equal(response.headers.get('cache-control'),'no-store');
      return [response.status,await response.json()];
    });
  } finally {
    const stopped = once(server,'close');
    server.close();
    server.closeAllConnections();
    await stopped;
  }
}
const labs = {
  quantity(){
    assert.equal(lab.quantity('5'),5);
    for (const v of ['0','6',' 2','2.2','01','',undefined]) assert.throws(()=>lab.quantity(v),RangeError);
  },
  parse(){
    assert.deepEqual(lab.parse({units:3}),{units:3});
    for (const v of [null,[],{units:'2'},{units:true},{units:3.2},{units:0},{units:6},{units:1,id:1}]) assert.equal(lab.parse(v),null);
  },
  async trace(){ assert.deepEqual(await lab.trace(),['enter','leave','microtask','immediate']); },
  async pool(){
    let active=0,peak=0;
    const jobs = [15,1,4,7].map((ms,i)=>async()=>{peak=Math.max(++active,peak);await wait(ms);active--;return i;});
    assert.deepEqual(await lab.pool(jobs,2),[0,1,2,3]);
    assert.equal(peak,2);
    await assert.rejects(lab.pool(jobs,0),RangeError);
    await assert.rejects(lab.pool([async()=>{throw Error('Stopped');}],1),/Stopped/);
  },
  async publish(){
    const data=[];
    const sink=()=>new Writable({highWaterMark:1,write(chunk,encoding,next){data.push(chunk.toString());setImmediate(next);}});
    async function* rows(n){yield {units:1};yield {units:n};}
    await lab.publish(rows(5),sink());
    assert.equal(data.join(''),'{"units":1}\n{"units":5}\n');
    await assert.rejects(lab.publish(rows(6),sink()),/Invalid/);
  },
  async delayed(){
    const source=new AbortController();
    const job=lab.delayed(source.signal);
    source.abort();
    await assert.rejects(job,{name:'AbortError'});
    await assert.rejects(lab.delayed(source.signal),{name:'AbortError'});
    assert.equal(await lab.delayed(new AbortController().signal),'ready');
  },
  async server(){
    let writes=0;
    await exercise(lab.server(n=>{if(n===4)throw Error('private');return ++writes;}),async call=>{
      for(const [body,type,status] of [[undefined,undefined,405],['{}','text/plain',415],['{',undefined,400],
        ['a'.repeat(1025),undefined,413],['{"units":0}',undefined,422],['{"units":4}',undefined,503]]) {
        assert.deepEqual(await call(body,type),[status,{}]);
      }
      assert.deepEqual(await call('{"units":2}'),[201,{id:1}]);
      assert.equal(writes,1);
    });
  },
  counter(){
    const db=lab.counter();
    try {
      assert.equal(db.add(7),107);
      assert.throws(()=>db.add(-1),RangeError);
      assert.equal(db.add(11),118);
    } finally { db.close(); }
  },
  async retry(){
    const keys=[];
    const fail=()=>Object.assign(new Error('Busy'),{name:'Transient'});
    assert.equal(await lab.retry(async k=>{keys.push(k);if(keys.length<3)throw fail();return 42;},'r7'),42);
    assert.deepEqual(keys,['r7','r7','r7']);
    let n=0;
    await assert.rejects(lab.retry(async()=>{n++;throw Error('Invalid');},'k'),/Invalid/);
    assert.equal(n,1);
    n=0;
    await assert.rejects(lab.retry(async()=>{if(++n>3)throw Error('Over budget');throw fail();},'k'),/Busy/);
    assert.equal(n,3);
  },
  event(){
    for (const status of [201,409,500]) assert.deepEqual(lab.event({id:'r',status,body:'private'}),
      {id:'r',status,category:status>=500?'failure':'response'});
  },
  triage(){
    for(const label of ['billing','delivery']) assert.equal(lab.triage({label},2,2),label);
    for(const v of [null,'billing',{label:'unknown'},{label:'billing',email:'private'}]) assert.equal(lab.triage(v,2,2),'manual');
    for(const n of [-1,3,NaN]) assert.equal(lab.triage({label:'billing'},n,2),'manual');
  },
  async service(){
    const server=lab.service();
    await exercise(server,async call=>{
      assert.deepEqual(await call('{"units":3}'),[201,{id:103}]);
      assert.deepEqual(await call('{"units":0}'),[422,{}]);
      assert.deepEqual(await call('{"units":2}'),[201,{id:105}]);
    });
    assert.equal(server.listening,false);
  },
};
for (const [i,[name,fn]] of Object.entries(labs).entries()) {
  if(number!=='all' && Number(number)!==i+1) continue;
  try { await fn(); console.log('PASS',i+1,name,mode); }
  catch(e) { console.error('REVIEW',i+1,name,mode,e.message);process.exitCode=1; }
}
