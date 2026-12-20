import test from 'node:test';
import assert from 'node:assert/strict';
import { Orders,buyer,manager } from '../labs/appsec/orders.mjs';
import { rehearse } from '../labs/appsec/rehearse.mjs';
import { grade,suites } from '../site/data/appsec/suites.mjs';

function fresh(t) {
  const orders = new Orders();
  t.after(() => orders.close());
  return orders;
}

test('all 50 reference contracts pass and distinguish every alternative policy',() => {
  assert.equal(suites.length,8);
  assert.equal(suites.reduce((sum,s) => sum+s.cases.length,0),50);
  for (const [i,s] of suites.entries()) {
    const accepted = [];
    for (let n=0;n<27;n++) {
      const settings = [n%3,Math.floor(n/3)%3,Math.floor(n/9)];
      if (grade(i,settings).complete) accepted.push(settings);
    }
    assert.deepEqual(accepted,[s.reference],s.name);
    assert.throws(() => grade(i,[0,1,3]));
    assert.throws(() => grade(i,[1,1]));
  }
});

test('loopback HTTP supports scoped receipts, conditional approval and export checks',async () => {
  const log = await rehearse();
  assert.equal(log.length,20);
  assert.deepEqual(log.find(r => r.label === 'Concurrent deliveries').statuses,[200,201]);
  assert.ok(log.every(r => !JSON.stringify(r).includes('DEMO-PRIVATE')));
});

test('quantity schema rejects wrong types, unknown properties and invalid bounds before a write',t => {
  const orders = fresh(t);
  for (const body of [null,[],true,{}, {qty:0},{qty:6},{qty:-1},{qty:1.5},{qty:'1'},{qty:true},{qty:1,price:1}]) {
    assert.equal(orders.dispatch(buyer,'POST','/orders',body,{key:'k'}).status,422);
  }
  assert.equal(orders.dispatch(buyer,'POST','/orders',{qty:1},{}).status,400);
  assert.equal(orders.dispatch({...buyer,active:false},'POST','/orders',{qty:1},{key:'k'}).status,401);
  assert.equal(orders.dispatch(buyer,'GET','/orders').total,0);
});

test('tenant isolation, lifecycle and filtering apply to page, total, item and export',t => {
  const orders = fresh(t);
  const other = {...buyer,tenant:'B'};
  for (const actor of [other,buyer]) for (let n=0;n<12;n++) {
    assert.equal(orders.dispatch(actor,'POST','/orders',{qty:1},{key:'k'+n}).status,201);
  }
  const page = orders.dispatch(buyer,'GET','/orders');
  assert.equal(page.total,12);
  assert.equal(page.items.length,10);
  assert.deepEqual(page.items[0],{id:13,cents:350});
  assert.equal(orders.dispatch(buyer,'GET','/orders/1').status,404);
  orders.db.exec('UPDATE orders SET active=0 WHERE id=13');
  assert.equal(orders.dispatch(buyer,'GET','/orders/13').status,404);
  assert.equal(orders.dispatch(buyer,'GET','/orders').total,11);
  assert.equal(orders.dispatch(buyer,'POST','/exports',{ids:[13,14],destination:'reports'}).status,403);
});

test('refund needs a current independent reviewer and a matching version',t => {
  const orders = fresh(t);
  const approve = (actor,version=3) => orders.dispatch(actor,'POST','/refunds/1/approve',{version});
  assert.equal(approve({...manager,tenant:'B'}).status,404);
  assert.equal(approve({...manager,active:false}).status,401);
  assert.equal(approve(buyer).status,403);
  assert.equal(approve({...manager,subject:'M1'}).status,403);
  assert.equal(approve(manager,2).status,409);
  assert.equal(approve(manager).version,4);
  assert.equal(approve({...manager,subject:'M3'},4).status,409);
  assert.equal(orders.db.prepare('SELECT reviewer FROM refunds').get().reviewer,'M2');
});

test('a replay after a catalog change keeps the original stored amount and scope',t => {
  const orders = fresh(t);
  const create = (qty,actor=buyer) => orders.dispatch(actor,'POST','/orders',{qty},{key:'once'});
  assert.equal(create(2).status,201);
  orders.catalog = {cents:400,version:5};
  assert.deepEqual(create(2),{status:200,receipt:1,writes:0});
  assert.equal(create(3).status,409);
  assert.equal(create(2,{...buyer,active:false}).status,401);
  assert.equal(orders.dispatch(buyer,'GET','/orders/1').cents,700);
  assert.equal(create(2,{...buyer,tenant:'B'}).status,201);
  assert.equal(orders.db.prepare('SELECT COUNT(*) n FROM orders').get().n,2);
});

test('a failed operation rolls back every SQLite mutation',t => {
  const orders = fresh(t);
  assert.throws(() => orders.transaction(() => {
    orders.db.exec("INSERT INTO queue(tenant,owner,work) VALUES ('A','A7',3)");
    throw Error('synthetic cancellation');
  }),/synthetic cancellation/);
  assert.equal(orders.db.prepare('SELECT COUNT(*) n FROM queue').get().n,0);
});

test('fault response remains stable when the audit sink is unavailable',t => {
  const orders = fresh(t);
  const outcome = orders.dispatch(buyer,'GET','/status-demo',null,{sink:false});
  assert.deepEqual(outcome,{status:503,code:'ORDER_UNAVAILABLE',id:'r17'});
  assert.equal(orders.dropped,1);
  assert.equal(orders.audit.length,0);
});

test('export checks stored quantities, uniqueness and recipient before queuing',t => {
  const orders = fresh(t);
  for (const [i,qty] of [5,3,4].entries()) orders.dispatch(buyer,'POST','/orders',{qty},{key:'k'+i});
  const submit = (ids,destination='reports') => orders.dispatch(buyer,'POST','/exports',{ids,destination});
  for (const ids of [[],[1,1],[1,3],[1,2,3,4],[1,'2']]) assert.equal(submit(ids).status,422);
  assert.equal(submit([1],'unregistered').status,403);
  assert.equal(submit([1,4]).status,403);
  assert.deepEqual(submit([1,2]),{status:200,queued:2,cost:8});
  assert.equal(orders.db.prepare('SELECT COUNT(*) n FROM queue').get().n,1);
});
