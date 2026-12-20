// Disposable teaching adapter. Actor, prices, ownership and cost are fixture data.
// The HTTP harness supplies the actor separately from the request body.
import { DatabaseSync } from 'node:sqlite';
import { policies } from '../../site/data/appsec/policies.mjs';
import { suites } from '../../site/data/appsec/suites.mjs';

const decide = (index,input) => policies[index](input,suites[index].reference);
const exact = (value,keys) => value && typeof value === 'object' && !Array.isArray(value)
  && Object.keys(value).length === keys.length && keys.every(k => Object.hasOwn(value,k));
const failure = status => ({status});
const validKey = key => typeof key === 'string' && /^[a-z0-9-]{1,32}$/.test(key);

export const buyer = {tenant:'A',subject:'A7',role:'buyer',active:true};
export const manager = {tenant:'A',subject:'M2',role:'manager',active:true};

export class Orders {
  constructor() {
    this.db = new DatabaseSync(':memory:');
    this.db.exec(`
      CREATE TABLE orders (
        id INTEGER PRIMARY KEY, tenant TEXT NOT NULL, owner TEXT NOT NULL,
        operation TEXT NOT NULL, qty INTEGER NOT NULL CHECK(qty BETWEEN 1 AND 5),
        cents INTEGER NOT NULL, active INTEGER NOT NULL DEFAULT 1,
        UNIQUE(tenant,owner,operation)
      );
      CREATE TABLE refunds (
        id INTEGER PRIMARY KEY, tenant TEXT NOT NULL, requester TEXT NOT NULL,
        state TEXT NOT NULL, version INTEGER NOT NULL, reviewer TEXT
      );
      INSERT INTO refunds VALUES (1,'A','M1','pending',3,NULL);
      CREATE TABLE queue (id INTEGER PRIMARY KEY, tenant TEXT, owner TEXT, work INTEGER);
    `);
    this.catalog = {cents:350,version:4};
    this.audit = [];
    this.dropped = 0;
  }

  close() { this.db.close(); }

  transaction(run) {
    this.db.exec('BEGIN IMMEDIATE');
    try {
      const result = run();
      this.db.exec(result.status < 400 ? 'COMMIT' : 'ROLLBACK');
      return result;
    } catch (error) {
      this.db.exec('ROLLBACK');
      throw error;
    }
  }

  dispatch(actor,method,path,body,opts={}) {
    if (!actor?.active || !actor.subject || !actor.tenant) return failure(401);
    const {tenant,subject} = actor;
    const {type='application/json',key,sink=true} = opts;
    if (method === 'GET' && path === '/orders') {
      const rows = this.db.prepare('SELECT id,cents FROM orders WHERE tenant=? AND owner=? AND active=1 ORDER BY id LIMIT 10').all(tenant,subject);
      const {total} = this.db.prepare('SELECT COUNT(*) total FROM orders WHERE tenant=? AND owner=? AND active=1').get(tenant,subject);
      return {status:200,total,items:rows.map(({id,cents}) => ({id,cents}))};
    }
    if (method === 'GET' && /^\/orders\/[1-9][0-9]{0,8}$/.test(path)) {
      const row = this.db.prepare('SELECT id,cents FROM orders WHERE tenant=? AND owner=? AND active=1 AND id=?')
        .get(tenant,subject,Number(path.slice(8)));
      return row ? {status:200,...row} : failure(404);
    }
    if (method === 'GET' && path === '/status-demo') {
      const {event,missingEvents,...response} = decide(5,{id:'r17',kind:'storage',internal:'DEMO-PRIVATE',sink});
      if (event) this.audit.push(event);
      this.dropped += missingEvents ?? 0;
      return response;
    }
    if (method !== 'POST') return failure(404);
    if (type !== 'application/json') return failure(415);
    if (path === '/quotes') {
      if (!exact(body,['qty','version','claimedCents'])) return failure(422);
      return decide(0,{session:actor,catalog:this.catalog,cart:body});
    }
    if (path === '/orders') {
      if (!validKey(key)) return failure(400);
      const validation = decide(2,{type,body});
      if (validation.status !== 200) return validation;
      return this.transaction(() => {
        const previous = this.db.prepare('SELECT id,qty FROM orders WHERE tenant=? AND owner=? AND operation=?')
          .get(tenant,subject,key);
        const prior = previous ? [{key,tenant,owner:subject,cart:{sku:'book',qty:previous.qty},receipt:previous.id}] : [];
        const {qty} = validation;
        const outcome = decide(4,{session:actor,key,cart:{sku:'book',qty},prior});
        if (outcome.status !== 201) return outcome;
        const insert = this.db.prepare('INSERT INTO orders(tenant,owner,operation,qty,cents) VALUES (?,?,?,?,?)')
          .run(tenant,subject,key,qty,this.catalog.cents*qty);
        return {...outcome,receipt:insert.lastInsertRowid};
      });
    }
    if (path === '/refunds/1/approve') {
      if (!exact(body,['version']) || !Number.isSafeInteger(body.version)) return failure(422);
      return this.transaction(() => {
        const refund = this.db.prepare('SELECT * FROM refunds WHERE id=1 AND tenant=?').get(tenant);
        if (!refund) return failure(404);
        const outcome = decide(3,{actor:{...actor,id:subject},refund,expectedVersion:body.version});
        if (outcome.status !== 200) return outcome;
        const update = this.db.prepare("UPDATE refunds SET state='approved', reviewer=?, version=version+1 WHERE id=1 AND tenant=? AND state='pending' AND version=?")
          .run(subject,tenant,body.version);
        return update.changes === 1 ? outcome : failure(409);
      });
    }
    if (path === '/exports') {
      if (!exact(body,['ids','destination']) || !Array.isArray(body.ids) || body.ids.length > 3 ||
        !body.ids.length || !body.ids.every(n => Number.isSafeInteger(n) && n > 0) ||
        new Set(body.ids).size !== body.ids.length) return failure(422);
      return this.transaction(() => {
        const lookup = this.db.prepare('SELECT qty FROM orders WHERE id=? AND tenant=? AND owner=? AND active=1');
        const items = body.ids.map(id => {
          const row = lookup.get(id,tenant,subject);
          return {owned:Boolean(row),cost:row?.qty ?? 0};
        });
        const outcome = decide(6,{destination:body.destination,items});
        if (outcome.status !== 200) return outcome;
        this.db.prepare('INSERT INTO queue(tenant,owner,work) VALUES (?,?,?)').run(tenant,subject,outcome.cost);
        return outcome;
      });
    }
    return failure(404);
  }
}
