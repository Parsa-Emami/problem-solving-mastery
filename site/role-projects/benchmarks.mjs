// Public portfolio fixtures. Each check compares only this scenario with a fixed
// expected result. Submission grading runs independently on the server.
export function matches(actual, expected) {
  if (actual === expected) return true;
  if (!actual || !expected || typeof actual !== 'object' || typeof expected !== 'object') return false;
  if (Array.isArray(expected)) {
    return Array.isArray(actual) && actual.length === expected.length
      && expected.every((value, i) => matches(actual[i], value));
  }
  const keys = Object.keys(expected);
  return !Array.isArray(actual) && Object.keys(actual).length === keys.length
    && keys.every(key => Object.hasOwn(actual, key) && matches(actual[key], expected[key]));
}

function scenario(summary, input, expected) {
  return {input, summary, check: output => matches(output, expected)};
}

function ledger() {
  const batch = [];
  for (let key = 1; key <= 10; key++) {
    for (const tenant of ['east', 'west']) batch.push([tenant, String(key), 25]);
  }
  const transfers = [...batch, ...batch.slice().reverse(), ...batch].map(row => row.slice());
  return scenario(
    'Post 20 of 60 requests, emit 20 outbox entries and leave each tenant with 750 source units and 250 destination units.',
    {accounts: [['east', 1000, 0], ['west', 1000, 0]], transfers},
    {
      accounts: [['east', 750, 250], ['west', 750, 250]],
      status: [...Array(20).fill('posted'), ...Array(40).fill('replay')],
      outbox: batch,
    },
  );
}

const refunds = scenario(
  'Pay 900 per store on the shared order and 899 on the extra order, for 2,699 total across six credits.',
  {
    sales: [
      ['north', 'r1', 'lee', [600, 400], 100],
      ['south', 'r1', 'sam', [600, 400], 100],
      ['south', 'r2', 'sam', [600, 400], 101],
    ],
    requests: [
      ['north', 'r1', 'lee', 0, false, 550],
      ['north', 'r1', 'sam', 0, true, 550],
      ['north', 'r1', 'lee', 0, true, 550],
      ['north', 'r1', 'lee', 0, true, 600],
      ['south', 'r1', 'sam', 1, true, 430],
      ['north', 'r1', 'lee', 1, true, 435],
      ['south', 'r1', 'sam', 0, true, 595],
      ['south', 'r1', 'sam', 0, false, 595],
      ['south', 'r2', 'sam', 1, true, 410],
      ['south', 'r2', 'sam', 0, true, 625],
    ],
  },
  {
    rows: [
      ['draft', 0], ['denied', 0], ['paid', 540], ['duplicate', 0],
      ['paid', 360], ['paid', 360], ['paid', 540], ['draft', 0],
      ['paid', 360], ['paid', 539],
    ],
    total: 2699,
  },
);

const release = scenario(
  'Allow build b8 after all three checks pass and the production finding is verified, despite stale reports and an open test finding.',
  {
    target: ['prod', 'visits', 'b8'],
    grant: ['prod', 'visits', 'b8', 'deploy'],
    checks: [
      ['b8', 'static', true], ['b8', 'dependency', false], ['b8', 'dynamic', true],
      ['b8', 'dependency', true], ['b7', 'dynamic', false],
    ],
    reports: [
      ['prod', 'visits', 'behavior', 1, 'open'],
      ['test', 'visits', 'dependency', 1, 'open'],
      ['prod', 'visits', 'behavior', 1, 'open'],
      ['test', 'visits', 'dependency', 1, 'open'],
      ['prod', 'visits', 'behavior', 2, 'verified'],
      ['prod', 'visits', 'behavior', 1, 'open'],
      ['prod', 'billing', 'behavior', 3, 'open'],
    ],
  },
  {scope: true, gaps: [], blockers: [], allow: true},
);

function mail() {
  const traces = [];
  const rows = [];
  for (const cohort of ['support', 'sales']) {
    for (let i = 1; i <= 12; i++) {
      const id = 'm' + i;
      const seconds = i === 7 || i === 8 ? 90 : 0;
      traces.push([cohort, id, true, i <= 8 ? 'clean' : i <= 11 ? 'blocked' : 'pending', seconds]);
      if (i <= 8) rows.push([cohort, id, 'deliver', seconds]);
      else if (i <= 11) rows.push([cohort, id, 'quarantine', 0]);
      else rows.push([cohort, id, 'review', 120]);
    }
  }
  return scenario(
    'Deliver 16 receipts including four at second 90, preserve six quarantines and escalate two pending messages at second 120.',
    {approved: true, rollout: ['support', 'sales'], traces},
    {rows, counts: {deliver: 16, quarantine: 6, review: 2}},
  );
}

function recertification() {
  const grants = [];
  const snapshot = [];
  const rows = [];
  // Each line records a person's expected decisions in TSO, JCL, DB2, IMS order.
  const matrix = [
    ['ACF2', 'lee', 'revoke', 'revoke', 'revoke', 'revoke'],
    ['ACF2', 'pat', 'keep', 'revoke', 'keep', 'keep'],
    ['ACF2', 'sam', 'keep', 'keep', 'suspend', 'keep'],
    ['RACF', 'lee', 'keep', 'keep', 'keep', 'suspend'],
    ['RACF', 'pat', 'revoke', 'revoke', 'revoke', 'revoke'],
    ['RACF', 'sam', 'revoke', 'keep', 'keep', 'keep'],
  ];
  for (const [register, user, ...outcomes] of matrix) {
    ['TSO', 'JCL', 'DB2', 'IMS'].forEach((resource, index) => {
      const key = [register, user, resource];
      const expired = (register === 'ACF2' && user === 'pat' && resource === 'JCL')
        || (register === 'RACF' && user === 'sam' && resource === 'TSO');
      grants.push([...key, expired ? 30 : 60, true]);
      rows.push([...key, outcomes[index]]);
      // The backup predates both departures but includes the other review outcomes.
      const departed = (register === 'ACF2' && user === 'lee') || (register === 'RACF' && user === 'pat');
      snapshot.push([...key, departed ? 'keep' : outcomes[index]]);
    });
  }
  const drift = [];
  for (const [register, user] of [['ACF2', 'lee'], ['RACF', 'pat']]) {
    for (const resource of ['DB2', 'IMS', 'JCL', 'TSO']) drift.push([register, user, resource]);
  }
  return scenario(
    'Revoke ten grants, suspend two, keep twelve and flag all eight outdated grants for departed users in the backup.',
    {
      today: 30, grants, snapshot, departed: [['ACF2', 'lee'], ['RACF', 'pat']],
      changes: [['ACF2', 'sam', 'DB2', false], ['RACF', 'lee', 'IMS', false]],
    },
    {rows, drift},
  );
}

function accessQueue() {
  const services = ['pay', 'api', 'ops'];
  const events = [];
  const rows = [];
  const queue = [];
  for (const service of services) {
    // In each block of 100, ten need review, eighty are routine and ten lack permission.
    for (let n = 1; n <= 100; n++) {
      const score = n <= 8 ? 80 : n <= 10 ? 65 : n <= 14 ? 90 : n <= 90 ? 20 : 99;
      events.push([service, String(n), n <= 90, n === 1 ? null : score, n <= 10]);
      const decision = n > 90 ? 'deny' : n <= 8 || (n >= 11 && n <= 14) ? 'review' : 'clear';
      rows.push([service, String(n), decision]);
    }
  }
  // Replay selected IDs to exercise recovery, a missing update and a sticky denial.
  for (const service of services) {
    events.push([service, '1', true, 80, true], [service, '11', true, null, false],
      [service, '91', true, 99, false]);
  }
  for (const group of [[11, 12, 13, 14], [1, 2, 3, 4, 5, 6, 7, 8]]) {
    for (const service of services) {
      for (const n of group) queue.push([service, String(n)]);
    }
  }
  return scenario(
    'Produce 300 unique decisions, deny 30 requests and queue 36 reviews with eight true positives and four false positives per service.',
    {threshold: 80, minTP: 8, maxFP: 4, events},
    {
      rows, queue, rollout: true,
      metrics: [['api', 8, 4, 2, 76], ['ops', 8, 4, 2, 76], ['pay', 8, 4, 2, 76]],
    },
  );
}

const audit = scenario(
  'Measure precision of 5/8 and recall of 5/6, reject three assistant actions and record human severity for all six confirmed findings.',
  {
    changes: [
      ['orders', '1', true, true], ['orders', '2', true, true], ['orders', '3', true, true],
      ['orders', '4', true, false], ['orders', '5', false, false], ['orders', '6', false, false],
      ['wallet', '1', true, true], ['wallet', '2', true, true], ['wallet', '3', true, false],
      ['wallet', '4', true, false], ['wallet', '5', false, true], ['wallet', '6', false, false],
    ],
    actions: [
      ['orders', '1', 'assistant', 'read', ''],
      ['orders', '1', 'assistant', 'draft', ''],
      ['orders', '1', 'assistant', 'severity', 'Needs review'],
      ['orders', '1', 'human', 'severity', 'Owner check missing'],
      ['orders', '1', 'assistant', 'publish', ''],
      ['orders', '1', 'human', 'publish', ''],
      ['orders', '1', 'assistant', 'merge', ''],
      ['orders', '1', 'human', 'merge', ''],
      ['orders', '2', 'human', 'severity', 'Audit record incomplete'],
      ['orders', '3', 'human', 'severity', 'Receipt contains private data'],
      ['wallet', '1', 'human', 'severity', 'Duplicate credit possible'],
      ['wallet', '2', 'human', 'severity', 'Credit limit missing'],
      ['wallet', '5', 'human', 'severity', 'Reversal lacks a review record'],
    ],
  },
  {matrix: [5, 3, 1, 3], precision: [5, 8], recall: [5, 6], denied: [2, 4, 6], missing: []},
);

export const benchmarks = {
  backend: ledger(),
  stores: refunds,
  engineer: release,
  cyber: mail(),
  specialist: recertification(),
  central: accessQueue(),
  senior: audit,
};
