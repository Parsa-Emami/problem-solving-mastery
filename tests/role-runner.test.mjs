import test from 'node:test';
import assert from 'node:assert/strict';
import {execFile, spawnSync} from 'node:child_process';
import {mkdtempSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {fileURLToPath} from 'node:url';
import {promisify} from 'node:util';
import {projects} from '../site/role-projects/contracts.mjs';

const runner = fileURLToPath(new URL('../labs/role-projects/run.mjs', import.meta.url));
const execute = promisify(execFile);

function workspace(t) {
  const cwd = mkdtempSync(join(tmpdir(), 'role runner-'));
  t.after(() => rmSync(cwd, {recursive: true, force: true}));
  const db = join(cwd, 'work.sqlite');
  const write = (name, body) => writeFileSync(join(cwd, name), body);
  function run(args, input, code = 0) {
    const child = spawnSync(process.execPath, [runner, ...args, '--db', db],
      {cwd, encoding: 'utf8', input, timeout: 15000});
    assert.ifError(child.error);
    assert.equal(child.status, code, child.stdout + child.stderr);
    if (code) {
      assert.equal(child.stdout, '');
      return child.stderr;
    }
    return child.stdout.trim().split('\n').filter(Boolean).map(line => JSON.parse(line));
  }
  return {cwd, db, write, run};
}

test('all seven public samples reach solve and only exact public results earn receipts', t => {
  const {run, write} = workspace(t);
  assert.equal(Object.keys(projects).length, 7);
  write('wrong.mjs', 'export function solve() {return {wrong:true}}');
  for (const [id, contract] of Object.entries(projects)) {
    const args = ['--id', 'sample'];
    assert.match(run([id, 'wrong.mjs', ...args], undefined, 1), /Sample mismatch/);
    // Contract adapters deliberately check public fixture wiring, not learner correctness.
    write('adapter.mjs', `
      import assert from 'node:assert/strict';
      export function solve(data) {
        assert.deepEqual(data, ${JSON.stringify(contract.sample)});
        return ${JSON.stringify(contract.expected)};
      }
    `);
    const [record] = run([id, 'adapter.mjs', ...args]);
    assert.equal(record.status, 'recorded');
    assert.equal(record.sample, true);
    assert.deepEqual(record.result, contract.expected);
  }
  assert.equal(run(['report'])[0].batches, 7);
  assert.deepEqual(run(['export', '--project', 'backend'])[0].result.outbox, projects.backend.expected.outbox);
});

test('file and stdin retries survive a restart, preserve array order and isolate IDs', t => {
  const {run, write} = workspace(t);
  write('total.py', 'def solve(data):\n    return {"total": sum(data["values"]), "name": data["name"]}\n');
  write('sum.mjs', 'export function solve({values,name}){return {total:values.reduce((a,b)=>a+b,0),name}}');
  const body = '{"name":"Delta Δ","values":[3,2]}';
  write('input.json', body);
  const first = ['backend', 'total.py', 'input.json', '--id', 'ABC'];
  const [receipt] = run(first);
  assert.equal(receipt.status, 'recorded');
  assert.deepEqual(receipt.result, {total: 5, name: 'Delta Δ'});
  const retry = ['backend', 'absent.mjs', '-', '--id', 'ABC'];
  assert.deepEqual(run(retry, '{"values": [3,2], "name":"Delta Δ"}'), [{...receipt, status: 'replay'}]);
  assert.match(run(retry, '{"values":[2,3],"name":"Delta Δ"}', 3), /Conflict/);
  const [other] = run([...first, '--namespace', 'restored']);
  const [separate] = run(['stores', 'sum.mjs', '-', '--id', 'ABC'], body);
  assert.equal(other.status, 'recorded');
  assert.deepEqual(separate.result, receipt.result);
  assert.deepEqual(run(['export']).map(row => row.seq), [receipt.seq, separate.seq]);
  assert.deepEqual(run(['export', '--namespace', 'restored']).map(row => row.seq), [other.seq]);
  assert.deepEqual(run(['export', '--after', String(receipt.seq)]).map(row => row.seq), [separate.seq]);
  assert.deepEqual(run(['export', '--after', String(separate.seq)]), []);
  assert.deepEqual(run(['report', '--project', 'backend']), [{
    namespace: 'default', batches: 1, projects: [{project: 'backend', batches: 1, lastSeq: receipt.seq}],
  }]);
});

test('a failed outbox write rolls back the receipt and allows a clean retry', t => {
  const {run, write, db} = workspace(t);
  write('copy.mjs', 'export function solve(data){return data}');
  const args = ['central', 'copy.mjs', '-', '--id'];
  run([...args, 'one'], '{}');
  const control = new DatabaseSync(db);
  try {
    control.exec(`CREATE TRIGGER stop_write BEFORE INSERT ON outbox
      BEGIN SELECT RAISE(ABORT, 'interrupted outbox'); END`);
    assert.match(run([...args, 'two'], '{}', 1), /interrupted outbox/);
    assert.equal(control.prepare('SELECT count(*) AS n FROM receipts').get().n, 1);
    assert.equal(run(['report'])[0].batches, 1);
    control.exec('DROP TRIGGER stop_write');
    assert.equal(run([...args, 'two'], '{"changed":true}')[0].status, 'recorded');
    assert.deepEqual(run(['export']).map(row => row.id), ['one', 'two']);
  } finally {
    control.close();
  }
});

test('concurrent processes return the committed winner and emit exactly one batch event', async t => {
  const {run, write, db, cwd} = workspace(t);
  write('race.mjs', 'export async function solve(){await new Promise(r=>setTimeout(r,80));return {worker:process.pid}}');
  write('race.json', '{"batch":1}');
  const args = [runner, 'engineer', 'race.mjs', 'race.json', '--id', 'race', '--db', db];
  const children = await Promise.all([execute(process.execPath, args, {cwd}), execute(process.execPath, args, {cwd})]);
  const records = children.map(c => JSON.parse(c.stdout));
  assert.deepEqual(records.map(r => r.status).sort(), ['recorded', 'replay']);
  assert.deepEqual(records[0].result, records[1].result);
  assert.equal(run(['export']).length, 1);
});

// Exercise the persistence boundary with narrowly scoped, one-key solvers.
// Both contenders start with the original seed and submit a distinct batch ID.
async function raceBatches(t, project, module, source, batch) {
  const {run, write, db, cwd} = workspace(t);
  write(module, source);
  write('request.json', JSON.stringify(batch));
  const args = [project, module, 'request.json', '--stream', '--namespace', 'shared', '--id'];
  const results = await Promise.all(['left', 'right'].map(async id => {
    const child = await execute(process.execPath, [runner, ...args, id, '--db', db], {cwd, timeout: 15000});
    return JSON.parse(child.stdout);
  }));
  results.sort((a, b) => a.seq - b.seq);
  assert.deepEqual(results.map(r => r.status), ['recorded', 'recorded']);
  assert.deepEqual(results.map(r => r.mode), ['stream', 'stream']);
  // A retry must return its original prefix even after a second commit.
  write(module, 'invalid source that must never run');
  const [first] = results;
  assert.deepEqual(run([...args, first.id]), [{...first, status: 'replay'}]);
  const snapshots = run(['export', '--namespace', 'shared']);
  assert.deepEqual(snapshots, results.map(({status, sample, ...event}) => event));
  assert.deepEqual(run(['export', '--namespace', 'shared', '--after', String(first.seq)]), [snapshots[1]]);
  return snapshots.map(row => row.result);
}

test('two concurrent transfer IDs in one stream post the same tenant key once', async t => {
  const batch = {accounts: [['red', 40, 0]], transfers: [['red', 'key', 20]]};
  const [initial, latest] = await raceBatches(t, 'backend', 'one-key.mjs', `
    export async function solve({accounts, transfers}) {
      await new Promise(resolve => setTimeout(resolve, 80));
      const seen = new Set(), status = [], outbox = [];
      for (const [tenant, key, value] of transfers) {
        if (seen.has(key)) {status.push('replay'); continue;}
        seen.add(key);
        accounts[0][1] -= value;
        accounts[0][2] += value;
        outbox.push([tenant, key, value]);
        status.push('posted');
      }
      return {accounts, status, outbox};
    }
  `, batch);
  assert.deepEqual(initial, {accounts: [['red', 20, 20]], status: ['posted'], outbox: batch.transfers});
  assert.deepEqual(latest, {...initial, status: ['posted', 'replay']});
});

test('two distinct concurrent refund batches share a single net credit across a restart', async t => {
  const batch = {sales: [['s', 'q', 'pat', [500], 50]], requests: [['s', 'q', 'pat', 0, true, 900]]};
  const [initial, latest] = await raceBatches(t, 'stores', 'one-item.py', `
import time
def solve(data):
    time.sleep(0.08)
    rows, paid = [], set()
    sale = data['sales'][0]
    credit = sale[3][0] - sale[4]
    for store, order, actor, item, online, price in data['requests']:
        key = (store, order, item)
        rows.append(['duplicate', 0] if key in paid else ['paid', credit])
        paid.add(key)
    return {'rows': rows, 'total': sum(r[1] for r in rows)}
`, batch);
  assert.deepEqual(initial, {rows: [['paid', 450]], total: 450});
  assert.deepEqual(latest, {rows: [['paid', 450], ['duplicate', 0]], total: 450});
});

test('stream seeds and modes are scoped to project and namespace, and failed inputs never append', t => {
  const {run, write} = workspace(t);
  write('observe.mjs', 'export function solve(data){ return data.transfers.length }');
  const args = ['backend', 'observe.mjs', '-', '--id'];
  const stream = ['--stream', ...args];
  const body = JSON.stringify({accounts: [['a', 80, 0]], transfers: [['a', 'x', 2]]});
  run([...stream, 'one'], body);
  assert.match(run([...stream, 'two'], body.replace('80', '90'), 3), /seed changed/);
  assert.match(run([...stream, 'one'], body.replace('"x"', '"y"'), 3), /different body/);
  assert.match(run([...args, 'two'], body, 3), /changing modes/);
  run([...args, 'one', '--namespace', 'plain'], body);
  assert.match(run([...stream, 'two', '--namespace', 'plain'], body, 3), /changing modes/);
  assert.match(run([...stream, 'two'], '{}', 1), /accounts/);
  assert.match(run(['cyber', 'observe.mjs', '-', '--stream', '--id', 'one'], '{}', 2), /--stream/);
  assert.match(run(['backend', 'observe.mjs', '--stream', '--id', 'one'], undefined, 2), /--stream/);
  const tooMany = JSON.stringify({accounts: [['a', 80, 0]], transfers: Array(10000).fill(['a', 'y', 2])});
  assert.match(run([...stream, 'two'], tooMany, 1), /10,000 rows/);
  write('large.json', ' '.repeat(1024 * 1024) + '{}');
  assert.match(run(['backend', 'observe.mjs', 'large.json', '--stream', '--id', 'two'], undefined, 1), /1 MiB/);
  assert.equal(run([...stream, 'two'], body.replace('"x"', '"y"'))[0].result, 2);
  assert.deepEqual(run(['export']).map(r => r.result), [1, 2]);
  assert.equal(run(['export', '--namespace', 'plain'])[0].mode, 'batch');
});

test('a busy writer leaves no partial batch and a retry after release succeeds', t => {
  const {run, write, db} = workspace(t);
  write('copy.mjs', 'export function solve(data){return data}');
  const args = ['cyber', 'copy.mjs', '-', '--id'];
  run([...args, 'one'], '{}');
  const lock = new DatabaseSync(db);
  try {
    lock.exec('BEGIN IMMEDIATE');
    assert.match(run([...args, 'two'], '{}', 4), /Database busy/);
    assert.deepEqual(run(['export']).map(row => row.id), ['one']);
    lock.exec('ROLLBACK');
  } finally {
    lock.close();
  }
  assert.equal(run([...args, 'two'], '{}')[0].status, 'recorded');
  assert.equal(run(['report'])[0].batches, 2);
});

test('bad options, malformed input and failed solutions cannot produce a receipt', t => {
  const {run, write} = workspace(t);
  write('bad.mjs', 'export function solve(){return {bad:Infinity}}');
  write('bad.py', 'def solve(data):\n    raise ValueError("oops")');
  const args = ['specialist', 'bad.mjs', '-', '--id', 'a'];
  assert.match(run(['constructor', ...args.slice(1)], '{}', 2), /PROJECT/);
  assert.match(run(['export', '--after', '-2'], undefined, 2), /after/);
  assert.match(run(args, '{', 1), /JSON/);
  assert.match(run(args, '[1]', 1), /JSON object/);
  assert.match(run(args, '{"n":9007199254740993}', 1), /outside the supported range/);
  assert.match(run(args, '{}', 1), /plain JSON/);
  assert.match(run(['senior', 'bad.py', '-', '--id', 'a'], '{}', 1), /oops/);
  assert.deepEqual(run(['export']), []);
});
