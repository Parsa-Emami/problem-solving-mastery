import assert from 'node:assert/strict';
import test from 'node:test';
import {benchmarks} from '../site/role-projects/benchmarks.mjs';
import {projects} from '../site/role-projects/contracts.mjs';

const copy = value => JSON.parse(JSON.stringify(value));
const bytes = value => Buffer.byteLength(JSON.stringify(value));

test('all seven public benchmark inputs use the IDE contract and fit the interpreter limits', () => {
  assert.deepEqual(Object.keys(benchmarks), Object.keys(projects));
  for (const [id, {input, summary, check}] of Object.entries(benchmarks)) {
    const {sample, expected} = projects[id];
    assert.deepEqual(Object.keys(input).sort(), Object.keys(sample).sort(), id);
    assert.deepEqual(copy(input), input);
    assert.notDeepEqual(input, sample);
    assert.ok(bytes(input) < 12 * 1024, id);
    assert.match(summary, /^[A-Z].+\.$/);
    for (const [key, template] of Object.entries(sample)) {
      if (Array.isArray(template) && Array.isArray(template[0])) {
        assert.ok(input[key].length > 0, id + '.' + key);
        for (const row of input[key]) assert.equal(row.length, template[0].length, id + '.' + key);
      } else {
        assert.equal(Array.isArray(input[key]), Array.isArray(template), id + '.' + key);
        assert.equal(typeof input[key], typeof template, id + '.' + key);
      }
    }
    for (const wrong of [undefined, null, true, 0, '', {}, [], expected]) {
      assert.equal(check(wrong), false, id);
    }
  }
});

function verify(id, answer, mutation) {
  const {check} = benchmarks[id];
  assert.ok(bytes(answer) < 25 * 1024);
  assert.equal(check(answer), true, id);
  assert.equal(check(Object.fromEntries(Object.entries(answer).reverse())), true, id);
  assert.equal(check({...answer, extra: 1}), false, id);
  for (const key of Object.keys(answer)) {
    const incomplete = {...answer};
    delete incomplete[key];
    assert.equal(check(incomplete), false, id + '.' + key);
  }
  const changed = copy(answer);
  mutation(changed);
  assert.equal(check(changed), false, id);
  assert.equal(check(answer), true, id);
}

test('ledger checks tenant-scoped outbox entries alongside final balances and all 60 statuses', () => {
  const {transfers} = benchmarks.backend.input;
  assert.equal(transfers.length, 60);
  const outbox = transfers.slice(0, 20);
  assert.equal(new Set(outbox.map(row => JSON.stringify(row))).size, 20);
  for (const row of outbox) {
    assert.equal(transfers.filter(item => JSON.stringify(item) === JSON.stringify(row)).length, 3);
  }
  verify('backend', {
    accounts: [['east', 750, 250], ['west', 750, 250]],
    status: Array(20).fill('posted').concat(Array(40).fill('replay')),
    outbox,
  }, result => { result.outbox[1] = result.outbox[0]; });
});

test('refunds check rounding on each item even when the total is unchanged', () => {
  verify('stores', {
    total: 2699,
    rows: [
      ['draft', 0], ['denied', 0], ['paid', 540], ['duplicate', 0], ['paid', 360],
      ['paid', 360], ['paid', 540], ['draft', 0], ['paid', 360], ['paid', 539],
    ],
  }, result => {
    result.rows[8][1]--;
    result.rows[9][1]++;
  });
});

test('release requires current production evidence and ignores a stale open copy', () => {
  verify('engineer', {scope: true, allow: true, gaps: [], blockers: []},
    result => { result.blockers.push('behavior'); });
});

test('both mail cohorts enforce the 120-second deadline for unresolved receipts', () => {
  const receipts = [
    ...Array(6).fill(['deliver', 0]), ...Array(2).fill(['deliver', 90]),
    ...Array(3).fill(['quarantine', 0]), ['review', 120],
  ];
  const rows = ['support', 'sales'].flatMap(name =>
    receipts.map((entry, index) => [name, 'm' + (index + 1), ...entry]));
  assert.equal(benchmarks.cyber.input.traces.length, rows.length);
  verify('cyber', {rows, counts: {deliver: 16, quarantine: 6, review: 2}},
    result => { result.rows[11][3] = 121; });
});

test('payroll recertification checks 24 decisions and identifies all eight stale grants', () => {
  const {grants} = benchmarks.specialist.input;
  assert.equal(grants.length, 24);
  const decisions = Array(24).fill('keep');
  const departed = [0, 1, 2, 3, 16, 17, 18, 19];
  for (const i of [...departed, 5, 20]) decisions[i] = 'revoke';
  for (const i of [10, 15]) decisions[i] = 'suspend';
  const rows = grants.map((grant, i) => [...grant.slice(0, 3), decisions[i]]);
  const drift = departed.map(index => grants[index].slice(0, 3)).sort();
  verify('specialist', {rows, drift}, result => { result.drift[0][0] = 'RACF'; });
});

test('central security checks 300 decisions, 36 ranked reviews and per-service counts', () => {
  const {events} = benchmarks.central.input;
  const services = ['pay', 'api', 'ops'];
  const ids = new Set(events.map(([service, key]) => service + '/' + key));
  assert.equal(ids.size, 300);
  assert.ok(events.length > ids.size);
  const decisions = [
    ...Array(8).fill('review'), ...Array(2).fill('clear'), ...Array(4).fill('review'),
    ...Array(76).fill('clear'), ...Array(10).fill('deny'),
  ];
  const rows = services.flatMap(name => decisions.map((decision, i) => [name, String(i + 1), decision]));
  const queue = [
    ...rows.filter(([, id]) => Number(id) >= 11 && Number(id) <= 14),
    ...rows.filter(([, id]) => Number(id) <= 8),
  ].map(row => row.slice(0, 2));
  const metrics = ['api', 'ops', 'pay'].map(name => [name, 8, 4, 2, 76]);
  verify('central', {rows, queue, metrics, rollout: true},
    result => { [result.queue[0], result.queue[1]] = [result.queue[1], result.queue[0]]; });
});

test('review audit keeps assistant denials separate from correct human decisions', () => {
  assert.equal(benchmarks.senior.input.changes.length, 12);
  verify('senior', {
    denied: [2, 4, 6], missing: [], matrix: [5, 3, 1, 3], precision: [5, 8], recall: [5, 6],
  }, result => { result.denied[2] = 7; });
});
