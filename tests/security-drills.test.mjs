import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {drills} from '../site/security/drills.mjs';
import {grade} from '../labs/security-lab/check.mjs';

const roles = ['cyber','engineer','senior','backend','central','specialist','stores'];
const copy = value => JSON.parse(JSON.stringify(value));

test('every published contract is portable JSON and matches its reference without mutation', () => {
  assert.deepEqual(Object.keys(drills), roles);
  for (const [id, drill] of Object.entries(drills)) {
    assert.match(drill.title, /[A-Za-z]/);
    assert.doesNotMatch(JSON.stringify(drill), /\p{Script=Arabic}/u);
    assert.match(drill.task, /invalid/);
    assert.equal(drill.cases.length, 12);
    assert.equal(new Set(drill.cases.map(x => JSON.stringify(x.input))).size, 12);
    assert.deepEqual(copy(drill.cases), drill.cases);
    assert.deepEqual(drill.sample, drill.cases[0].input);
    const original = copy(drill.cases);
    for (const {input, expected, reason} of drill.cases) {
      assert.match(reason, /[A-Za-z]/);
      assert.equal(typeof expected, 'string');
      assert.equal(drill.run(copy(input)), expected, id + ' ' + reason);
      assert.equal(drill.run(input), expected, id + ' ' + reason);
    }
    assert.deepEqual(drill.cases, original);
    assert.ok(grade(drill, drill.run).every(row => row.pass));
  }
});

test('untrusted shapes, missing keys and confusing types never grant a decision', () => {
  for (const [id, {sample, run}] of Object.entries(drills)) {
    const inputs = [null, false, 1, 'ok', [], {}, [sample], {extra:true, ...sample},
      JSON.parse('{"__proto__":{},"constructor":true}'), Object.create(sample)];
    for (const key of Object.keys(sample)) {
      const incomplete = {...sample};
      delete incomplete[key];
      inputs.push(incomplete, {...sample,[key]:{}}, {...sample,[key]:Number.MAX_SAFE_INTEGER+1});
    }
    for (const input of inputs) assert.equal(run(input), 'invalid', id + ' ' + JSON.stringify(input));
  }
});

test('the public fixtures catch a plausible policy regression per role', () => {
  const mutants = {
    cyber: x => x.seconds === 120 ? 'review' : drills.cyber.run(x),
    engineer: x => drills.engineer.run({...x, dast:x.version}),
    senior: x => drills.senior.run({...x, signed:x.head}),
    backend: x => drills.backend.run({...x, ledger:Array.isArray(x.ledger) ? x.ledger.slice(0,1) : x.ledger}),
    central: x => drills.central.run({...x, score:x.score ?? 0}),
    specialist: x => drills.specialist.run({...x, approved:x.approved ?? false}),
    stores: x => x.refunded ? 'duplicate' : drills.stores.run(x),
  };
  for (const id of roles) {
    const results = grade(drills[id], mutants[id]);
    assert.ok(results.some(row => !row.pass && !row.error && row.expected !== 'invalid'), id);
    assert.ok(results.some(row => row.pass), id);
  }
});

test('grader rejects mutation, wrong types and exceptions without corrupting fixtures', () => {
  const drill = drills.backend;
  const original = copy(drill.cases);
  const results = grade(drill, data => {
    const answer = drill.run(data);
    data.request.amount = 111;
    return answer;
  });
  assert.ok(results.every(row => !row.pass && row.changed));
  assert.ok(grade(drill, () => { throw Error('unfinished'); }).every(row => !row.pass && /unfinished/.test(row.error)));
  assert.ok(grade(drill, data => [drill.run(data)]).every(row => !row.pass));
  assert.deepEqual(drill.cases, original);
});

test('ledger size, tenant scope and malformed nested records have independent checks', () => {
  const {sample:{request}, run} = drills.backend;
  const ledger = Array.from({length:100}, (_, i) => ({...request,tenant:i+2}));
  assert.equal(run({request,ledger}), 'create');
  assert.equal(run({request,ledger:[...ledger, request]}), 'invalid');
  assert.equal(run({request,ledger:[{...request,other:true}]}), 'invalid');
  assert.equal(run({request:{...request,amount:2 ** 53}, ledger:[]}), 'invalid');
});

test('for each valid two-item order, full refunds always equal the net payment', () => {
  const {sample, run} = drills.stores;
  for (const [first, second] of [[1,7],[9,1],[15,16],[600,400],[999999,1000000]]) {
    const total = first + second;
    const coupons = total < 2000 ? Array.from({length:total+1}, (_, i) => i) : [0, 1, 234567, total-1, total];
    for (const coupon of coupons) {
      const paid = [1,2].map(item => {
        const result = run({...sample, first, second, item, coupon});
        assert.match(result, /^refund:[0-9]+$/);
        return Number(result.slice(7));
      });
      assert.equal(paid[0]+paid[1], total-coupon);
      assert.ok(paid[0] <= first && paid[1] <= second);
    }
  }
});

test('offline checker prints an auditable score, supports inspection and rejects unknown roles', () => {
  const checker = fileURLToPath(new URL('../labs/security-lab/check.mjs',import.meta.url));
  const cli = (...args) => spawnSync(process.execPath, [checker, ...args], {encoding:'utf8'});
  const all = cli('all','--reference');
  assert.equal(all.status,0,all.stderr);
  assert.match(all.stdout,/--reference 84\/84/);
  const show = cli('central','--show');
  assert.equal(show.status,0);
  assert.ok(show.stdout.includes(drills.central.task));
  assert.equal(cli('constructor','--reference').status,2);
  assert.equal(cli('cyber','--other').status,2);
});
