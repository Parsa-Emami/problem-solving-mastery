import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {mkdtempSync,copyFileSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {pathToFileURL} from 'node:url';

// All IDs and quantities come from this closed fixture. One writer and one
// receiver, in separate local files. Nothing is sent across a network.
function initialize(db) {
  db.exec(`
    CREATE TABLE inventory(tenant TEXT PRIMARY KEY, seats INTEGER NOT NULL CHECK(seats>=0));
    INSERT INTO inventory VALUES ('A',2),('B',1);
    CREATE TABLE orders(
      tenant TEXT NOT NULL REFERENCES inventory, operation TEXT NOT NULL,
      qty INTEGER NOT NULL CHECK(qty BETWEEN 1 AND 5), PRIMARY KEY(tenant,operation)
    );
    CREATE TABLE outbox(
      tenant TEXT NOT NULL, operation TEXT NOT NULL,
      sent INTEGER NOT NULL DEFAULT 0 CHECK(sent IN (0,1)),
      PRIMARY KEY(tenant,operation), FOREIGN KEY(tenant,operation) REFERENCES orders
    );
  `);
}

function reserve(db,{tenant,operation,qty},cut) {
  if(!Number.isSafeInteger(qty)||qty<1||qty>5) return 400;
  db.exec('BEGIN IMMEDIATE');
  try {
    const prior=db.prepare('SELECT qty FROM orders WHERE tenant=? AND operation=?').get(tenant,operation);
    if(prior){
      db.exec('COMMIT');
      return prior.qty===qty?200:409;
    }
    const changed=db.prepare('UPDATE inventory SET seats=seats-? WHERE tenant=? AND seats>=?').run(qty,tenant,qty);
    if(!changed.changes){
      db.exec('ROLLBACK');
      return 409;
    }
    db.prepare('INSERT INTO orders VALUES (?,?,?)').run(tenant,operation,qty);
    if(cut==='before') throw Error('interrupted before outbox');
    db.prepare('INSERT INTO outbox(tenant,operation) VALUES (?,?)').run(tenant,operation);
    db.exec('COMMIT');
  } catch(error) {
    if(db.isTransaction) db.exec('ROLLBACK');
    throw error;
  }
  if(cut==='after') throw Error('acknowledgement lost');
  return 201;
}

function observe(db) {
  return db.prepare(`
    SELECT i.tenant,i.seats,
      (SELECT count(*) FROM orders o WHERE o.tenant=i.tenant) AS orders,
      (SELECT count(*) FROM outbox b WHERE b.tenant=i.tenant AND b.sent=0) AS pending
    FROM inventory i ORDER BY i.tenant
  `).all().map(row=>({...row}));
}

export function rehearse(){
  const dir=mkdtempSync(join(tmpdir(),'mastery-recovery-'));
  const handles=new Set();
  function connect(file){
    const db=new DatabaseSync(join(dir,file));
    handles.add(db);
    return db;
  }
  const trace=[];
  try {
    const writer=connect('primary.db'), receiver=connect('receiver.db');
    initialize(writer);
    receiver.exec('CREATE TABLE effects(tenant TEXT,operation TEXT,PRIMARY KEY(tenant,operation))');
    const a={tenant:'A',operation:'K1',qty:2},b={tenant:'B',operation:'K1',qty:1};
    const initial=observe(writer);
    assert.throws(()=>reserve(writer,a,'before'),/interrupted/);
    assert.deepEqual(observe(writer),initial);
    trace.push({step:'rollback',rows:observe(writer)});
    assert.throws(()=>reserve(writer,a,'after'),/acknowledgement lost/);
    assert.equal(reserve(writer,a),200);
    assert.equal(reserve(writer,{...a,qty:1}),409);
    assert.equal(reserve(writer,{...a,operation:'K2',qty:1}),409);
    assert.equal(reserve(writer,{...a,qty:0}),400);
    assert.deepEqual(observe(writer)[0],{tenant:'A',seats:0,orders:1,pending:1});
    trace.push({step:'committed without reply',rows:observe(writer)});
    const snapshot=join(dir,'snapshot.db');
    writer.prepare('VACUUM INTO ?').run(snapshot);

    let attempts=0;
    function deliver(source,interrupt=false){
      const row=source.prepare('SELECT tenant,operation FROM outbox WHERE sent=0 ORDER BY tenant,operation LIMIT 1').get();
      if(!row) return false;
      attempts++;
      receiver.prepare('INSERT INTO effects VALUES (?,?) ON CONFLICT(tenant,operation) DO NOTHING').run(row.tenant,row.operation);
      if(interrupt) throw Error('relay interrupted');
      source.prepare('UPDATE outbox SET sent=1 WHERE tenant=? AND operation=?').run(row.tenant,row.operation);
      return true;
    }
    const effects=()=>receiver.prepare('SELECT count(*) AS n FROM effects').get().n;
    assert.throws(()=>deliver(writer,true),/relay interrupted/);
    assert.equal(effects(),1);
    assert.equal(observe(writer)[0].pending,1);
    trace.push({step:'receiver committed before relay stopped',attempts,effects:effects(),rows:observe(writer)});
    assert.equal(deliver(writer),true);
    assert.equal(effects(),1);
    assert.equal(reserve(writer,b),201);
    assert.equal(deliver(writer),true);
    assert.equal(effects(),2);
    const committed=observe(writer);
    assert.deepEqual(committed,[{tenant:'A',seats:0,orders:1,pending:0},{tenant:'B',seats:0,orders:1,pending:0}]);
    trace.push({step:'before loss',attempts,effects:effects(),rows:committed});
    writer.close();
    handles.delete(writer);

    // Promote a different file. The original writer stays closed. The fixture
    // supplies B as a known acknowledged intent outside the snapshot.
    copyFileSync(snapshot,join(dir,'restored.db'));
    const restored=connect('restored.db');
    assert.deepEqual(observe(restored),[{tenant:'A',seats:0,orders:1,pending:1},{tenant:'B',seats:1,orders:0,pending:0}]);
    trace.push({step:'restored before reconciliation',rows:observe(restored)});
    assert.equal(reserve(restored,b),201);
    assert.equal(reserve(restored,a),200);
    assert.equal(deliver(restored),true);
    assert.equal(deliver(restored),true);
    assert.equal(deliver(restored),false);
    assert.equal(attempts,5);
    assert.equal(effects(),2);
    assert.deepEqual(observe(restored),committed);
    for(const intent of [a,b]) {
      const {tenant,operation,qty}=intent;
      assert.equal(restored.prepare('SELECT qty FROM orders WHERE tenant=? AND operation=?').get(tenant,operation).qty,qty);
      assert.ok(receiver.prepare('SELECT 1 FROM effects WHERE tenant=? AND operation=?').get(tenant,operation));
    }
    assert.equal(restored.prepare('PRAGMA integrity_check').get().integrity_check,'ok');
    assert.deepEqual(restored.prepare('PRAGMA foreign_key_check').all(),[]);
    trace.push({step:'reconciled',attempts,effects:effects(),rows:observe(restored)});
    return trace;
  } finally {
    for(const db of handles) db.close();
    rmSync(dir,{recursive:true,force:true});
  }
}

if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  for(const row of rehearse()) console.log(JSON.stringify(row));
}
