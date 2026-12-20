// A short-lived loopback exercise, with no remote target or configurable host.
import { createServer } from 'node:http';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { pathToFileURL } from 'node:url';
import { strict as assert } from 'node:assert';
import { Orders,buyer,manager } from './orders.mjs';

async function receive(request,orders,actors) {
  const actor = actors.get(request.headers['x-lab-context']);
  if (!actor) return {status:401};
  const chunks = [];
  let bytes = 0;
  for await (const chunk of request) {
    bytes += chunk.length;
    if (bytes > 2048) return {status:413};
    chunks.push(chunk);
  }
  const type = (request.headers['content-type'] ?? '').split(';')[0].trim().toLowerCase();
  if (request.method === 'POST' && type !== 'application/json') return {status:415};
  let body;
  if (bytes) {
    try { body = JSON.parse(Buffer.concat(chunks).toString('utf8')); }
    catch { return {status:400}; }
  }
  return orders.dispatch(actor,request.method,request.url,body,{type,key:request.headers['idempotency-key']});
}

export async function rehearse() {
  const orders = new Orders();
  const actors = new Map();
  const profiles = [buyer,{...buyer,subject:'A8'},manager,{...manager,subject:'M1'}].map(actor => {
    const id = randomUUID();
    actors.set(id,actor);
    return id;
  });
  const server = createServer(async (request,response) => {
    let result;
    try { result = await receive(request,orders,actors); }
    catch { result = {status:500}; }
    const {status,...data} = result;
    response.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'});
    response.end(JSON.stringify(data));
  });
  const report = [];
  try {
    server.listen(0,'127.0.0.1');
    await once(server,'listening');
    const base = 'http://127.0.0.1:'+server.address().port;
    async function call(profile,path,body,key='k9',type='application/json') {
      const response = await fetch(base+path,{
        method:body === undefined ? 'GET' : 'POST',
        headers:{'X-Lab-Context':profiles[profile] ?? 'none','Content-Type':type,'Idempotency-Key':key},
        body:typeof body === 'string' ? body : JSON.stringify(body),
        redirect:'error',signal:AbortSignal.timeout(4000),
      });
      assert.equal(response.headers.get('cache-control'),'no-store');
      return {status:response.status,...await response.json()};
    }
    async function check(label,expected,request) {
      const outcome = await request;
      assert.deepEqual(outcome,expected,label);
      report.push({label,...outcome});
    }
    await check('No session',{status:401},call(-1,'/orders'));
    await check('Server pricing',{status:200,tenant:'A',owner:'A7',cents:700},call(0,'/quotes',{qty:2,version:4,claimedCents:15}));
    await check('Stale quote',{status:409},call(0,'/quotes',{qty:2,version:3,claimedCents:700}));
    await check('Media type',{status:415},call(0,'/orders',{qty:1},'k9','text/plain'));
    await check('Malformed body',{status:400},call(0,'/orders','{'));
    await check('Oversized body',{status:413},call(0,'/orders',{note:'x'.repeat(2200)}));
    await check('Unexpected field',{status:422},call(0,'/orders',{qty:2,paid:true}));
    await check('No partial write',{status:200,total:0,items:[]},call(0,'/orders'));
    const concurrent = await Promise.all([call(0,'/orders',{qty:2}),call(0,'/orders',{qty:2})]);
    assert.deepEqual(concurrent.map(r => r.status).sort(),[200,201]);
    assert.deepEqual(concurrent.map(r => r.receipt),[1,1]);
    assert.equal(concurrent.reduce((n,r) => n+r.writes,0),1);
    report.push({label:'Concurrent deliveries',statuses:[200,201],receipt:1,writes:1});
    await check('Changed payload',{status:409},call(0,'/orders',{qty:3}));
    await check('Owner view',{status:200,id:1,cents:700},call(0,'/orders/1'));
    await check('Different owner',{status:404},call(1,'/orders/1'));
    await check('Private count',{status:200,total:0,items:[]},call(1,'/orders'));
    await check('Independent key scope',{status:201,writes:1,receipt:2},call(1,'/orders',{qty:1}));
    await check('Requester cannot approve',{status:403},call(3,'/refunds/1/approve',{version:3}));
    await check('Independent review',{status:200,state:'approved',version:4,reviewer:'M2'},call(2,'/refunds/1/approve',{version:3}));
    await check('Already approved',{status:409},call(2,'/refunds/1/approve',{version:3}));
    await check('Public error',{status:503,code:'ORDER_UNAVAILABLE',id:'r17'},call(0,'/status-demo'));
    assert.deepEqual(orders.audit,[{kind:'storage',id:'r17'}]);
    await check('Mixed export',{status:403},call(0,'/exports',{ids:[1,2],destination:'reports'}));
    await check('Owner export',{status:200,queued:1,cost:2},call(0,'/exports',{ids:[1],destination:'reports'}));
    assert.equal(orders.db.prepare('SELECT count(*) n FROM queue').get().n,1);
    return report;
  } finally {
    server.close();
    server.closeAllConnections();
    orders.close();
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  console.log(JSON.stringify(await rehearse(),null,2));
}
