// Local, trusted code only. Never load this runner into the online judge.
import {spawnSync} from 'node:child_process';
import {closeSync, openSync, readSync} from 'node:fs';
import {extname, resolve} from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {isDeepStrictEqual, parseArgs} from 'node:util';
import {projects} from '../../site/role-projects/contracts.mjs';

const help = `Run from the project or extracted kit root with Node.js 24.
  node labs/role-projects/run.mjs PROJECT SOLUTION.mjs|SOLUTION.py [BATCH.json|-] --db FILE --id ID [--namespace NAME] [--stream]
  node labs/role-projects/run.mjs export --db FILE [--namespace NAME] [--project PROJECT] [--after SEQ]
  node labs/role-projects/run.mjs report --db FILE [--namespace NAME] [--project PROJECT]

Projects: ${Object.keys(projects).join(', ')}
Omit the batch to check the public sample. Use - to read JSON from stdin.
Use --stream with backend or stores and an explicit batch for cumulative snapshots.
Only run trusted local code with synthetic data. The default namespace is default.`;

const byteLimit = 1024 * 1024;
const streams = {
  backend: {seed: 'accounts', rows: 'transfers'},
  stores: {seed: 'sales', rows: 'requests'},
};

function fail(message, exit = 1) {
  throw Object.assign(new Error(message), {exit});
}

function options() {
  let parsed;
  try {
    parsed = parseArgs({
      allowPositionals: true,
      options: {
        db: {type: 'string'}, id: {type: 'string'}, namespace: {type: 'string', default: 'default'},
        after: {type: 'string'}, project: {type: 'string'}, help: {type: 'boolean'}, stream: {type: 'boolean'},
      },
    });
  } catch (error) {
    fail(error.message, 2);
  }
  const {db, id, namespace, after, project, stream, help: usage} = parsed.values;
  if (usage) return {usage};
  const [cmd, solution, file] = parsed.positionals;
  if (stream && (!Object.hasOwn(streams, cmd) || file === undefined)) {
    fail('--stream requires backend or stores and an explicit batch file or -.', 2);
  }
  const label = /^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/;
  if (!db || db === ':memory:' || !label.test(namespace)) fail('Supply --db FILE and a valid namespace.', 2);
  if (cmd === 'export' || cmd === 'report') {
    if (solution !== undefined || id !== undefined || (project !== undefined && !Object.hasOwn(projects, project))) {
      fail('Use --project PROJECT to filter a report or export.', 2);
    }
    if (after !== undefined && (cmd !== 'export' || !/^\d+$/.test(after) || !Number.isSafeInteger(+after))) {
      fail('Only export accepts --after SEQ, a nonnegative integer.', 2);
    }
    return {cmd, db, namespace, project: project ?? null, after: Number(after ?? 0)};
  }
  if (!Object.hasOwn(projects, cmd) || !solution || !['.mjs', '.py'].includes(extname(solution)) ||
      parsed.positionals.length > 3 || !id || !label.test(id) || after !== undefined || project !== undefined) {
    fail('Supply PROJECT, a trusted .mjs or .py solution and a valid --id. See --help.', 2);
  }
  return {cmd: 'run', db, namespace, project: cmd, id, solution, file, mode: stream ? 'stream' : 'batch'};
}

function json(text, source) {
  if (Buffer.byteLength(text) > byteLimit) fail(source + ' exceeds 1 MiB.');
  try {
    return JSON.parse(text, (_, value) => {
      if (typeof value === 'number' && (!Number.isFinite(value) || Math.abs(value) > Number.MAX_SAFE_INTEGER)) {
        throw new Error('number outside the supported range');
      }
      return Object.is(value, -0) ? 0 : value;
    });
  } catch (error) {
    fail(source + ' must contain one JSON value. ' + error.message);
  }
}

function readBatch(file) {
  const fd = file === '-' ? 0 : openSync(file, 'r');
  try {
    const bytes = Buffer.allocUnsafe(byteLimit + 1);
    let size = 0;
    while (size <= byteLimit) {
      const n = readSync(fd, bytes, size, bytes.length - size);
      if (!n) return json(new TextDecoder('utf-8', {fatal: true}).decode(bytes.subarray(0, size)), 'Batch');
      size += n;
    }
    fail('Batch exceeds 1 MiB.');
  } finally {
    if (file !== '-') closeSync(fd);
  }
}

// Both adapters have the same wire format. The child receives the input only.
const js = `
  import {readFileSync} from 'node:fs';
  import {pathToFileURL} from 'node:url';
  import {isDeepStrictEqual} from 'node:util';
  const {solve} = await import(pathToFileURL(process.argv[1]));
  const result = await solve(JSON.parse(readFileSync(0, 'utf8')));
  const encoded = JSON.stringify(result);
  if (encoded === undefined || !isDeepStrictEqual(JSON.parse(encoded), result)) throw Error('Return plain JSON data.');
  process.stdout.write(encoded);
`;
const py = `
import json, runpy, sys
solve = runpy.run_path(sys.argv[1])['solve']
result = solve(json.load(sys.stdin))
json.dump(result, sys.stdout, allow_nan=False, separators=(',', ':'))
`;

function runSolution(solution, input) {
  const python = extname(solution) === '.py';
  const args = python ? ['-I', '-B', '-X', 'utf8', '-c', py] : ['--input-type=module', '-e', js];
  const child = spawnSync(python ? 'python3' : process.execPath, [...args, resolve(solution)], {
    input, encoding: 'utf8', timeout: 5000, killSignal: 'SIGKILL', maxBuffer: byteLimit,
  });
  if (child.error) throw child.error;
  if (child.status !== 0) fail(child.stderr.trim() || 'The learner process failed.');
  return json(child.stdout, 'solve(data) output');
}

function initialize(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS receipts (
      project TEXT NOT NULL, namespace TEXT NOT NULL, id TEXT NOT NULL,
      body TEXT NOT NULL, result TEXT NOT NULL, created TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (project, namespace, id)
    ) STRICT;
    CREATE TABLE IF NOT EXISTS outbox (
      seq INTEGER PRIMARY KEY AUTOINCREMENT,
      project TEXT NOT NULL, namespace TEXT NOT NULL, id TEXT NOT NULL,
      mode TEXT NOT NULL CHECK (mode IN ('stream', 'batch')),
      UNIQUE (project, namespace, id),
      FOREIGN KEY (project, namespace, id) REFERENCES receipts (project, namespace, id)
    ) STRICT;
    CREATE INDEX IF NOT EXISTS outbox_namespace ON outbox(namespace, seq);
    CREATE INDEX IF NOT EXISTS outbox_scope ON outbox(project, namespace, seq);
  `);
}

const events = `SELECT seq, project, namespace, id, mode, created, result
  FROM outbox JOIN receipts USING (project, namespace, id)`;

// Only the new batch is persisted as input. The outbox sequence supplies the
// replay order, even when several commits have identical timestamps.
function streamInput(db, project, namespace, through, data, body) {
  const {seed, rows} = streams[project];
  if (Object.keys(data).length !== 2 || !Array.isArray(data[seed]) || !Array.isArray(data[rows]) ||
      !data[rows].length || !data[rows].every(Array.isArray) || !data[seed].every(Array.isArray)) {
    fail(`Expected ${seed} and a nonempty ${rows} array of rows.`);
  }
  const prior = db.prepare(`SELECT body FROM outbox JOIN receipts USING (project, namespace, id)
    WHERE project=? AND namespace=? AND seq<=? ORDER BY seq`);
  let batches = 1, bytes = Buffer.byteLength(body);
  let count = data[rows].length;
  if (count > 10000) fail('Stream exceeds 10,000 rows.');
  const history = [];
  for (const row of prior.iterate(project, namespace, through)) {
    batches++;
    bytes += Buffer.byteLength(row.body);
    if (batches > 128 || bytes > byteLimit) fail('Stream exceeds 128 batches or 1 MiB of input history.');
    const earlier = JSON.parse(row.body);
    if (!isDeepStrictEqual(earlier[seed], data[seed])) fail('Conflict. Stream seed changed.', 3);
    count += earlier[rows].length;
    if (count > 10000) fail('Stream exceeds 10,000 rows.');
    history.push(...earlier[rows]);
  }
  return JSON.stringify({[seed]: data[seed], [rows]: history.concat(data[rows])});
}

function record(db, {project, namespace, id, solution, file, mode}) {
  const sample = file === undefined;
  const contract = projects[project];
  const data = sample ? contract.sample : readBatch(file);
  if (!data || typeof data !== 'object' || Array.isArray(data)) fail('The batch must be a JSON object.');
  const key = [project, namespace, id];
  const lookup = db.prepare(`SELECT body, result, mode FROM receipts JOIN outbox USING (project, namespace, id)
    WHERE project=? AND namespace=? AND id=?`);
  const head = db.prepare('SELECT seq, mode FROM outbox WHERE project=? AND namespace=? ORDER BY seq DESC LIMIT 1');
  const body = JSON.stringify(data);
  if (Buffer.byteLength(body) > byteLimit) fail('Normalized input exceeds 1 MiB.');
  function ensureMode(row) {
    if (row && row.mode !== mode) fail('Conflict. Choose a fresh namespace before changing modes.', 3);
    return row?.seq ?? 0;
  }
  function check(result) {
    if (sample && !isDeepStrictEqual(contract.expected, result)) {
      fail('Sample mismatch. Expected ' + JSON.stringify(contract.expected) + ', received ' + JSON.stringify(result));
    }
  }
  function replay(row) {
    ensureMode(row);
    if (!isDeepStrictEqual(JSON.parse(row.body), data)) fail('Conflict. This batch ID has a different body.', 3);
    check(JSON.parse(row.result));
  }

  // Compute outside the write lock. A different ID can advance a stream while
  // solve runs. Compare the sequence under the lock before publishing anything.
  function commit() {
    for (let attempt = 0; attempt < 5; attempt++) {
      const through = ensureMode(head.get(project, namespace));
      const existing = lookup.get(...key);
      if (existing) {
        replay(existing);
        return 'replay';
      }
      const input = mode === 'stream' ? streamInput(db, project, namespace, through, data, body) : body;
      const result = runSolution(solution, input);
      check(result);
      db.exec('BEGIN IMMEDIATE');
      try {
        const latest = ensureMode(head.get(project, namespace));
        const winner = lookup.get(...key);
        if (winner) {
          replay(winner);
        } else if (mode === 'stream' && latest !== through) {
          db.exec('ROLLBACK');
          continue;
        } else {
          db.prepare('INSERT INTO receipts(project, namespace, id, body, result) VALUES (?,?,?,?,?)')
            .run(...key, body, JSON.stringify(result));
          db.prepare('INSERT INTO outbox(project, namespace, id, mode) VALUES (?,?,?,?)').run(...key, mode);
        }
        db.exec('COMMIT');
        return winner ? 'replay' : 'recorded';
      } catch (error) {
        db.exec('ROLLBACK');
        throw error;
      }
    }
    fail('Stream changed during five attempts. Retry the same ID and body.', 4);
  }
  const status = commit();
  const row = db.prepare(events + ' WHERE project=? AND namespace=? AND id=?').get(...key);
  console.log(JSON.stringify({status, sample, ...row, result: JSON.parse(row.result)}));
}

function inspect(db, {cmd, namespace, project, after}) {
  const filter = ' WHERE namespace=? AND (? IS NULL OR project=?)';
  if (cmd === 'report') {
    const rows = db.prepare('SELECT project, count(*) AS batches, max(seq) AS lastSeq FROM outbox' +
      filter + ' GROUP BY project ORDER BY project').all(namespace, project, project);
    console.log(JSON.stringify({namespace, batches: rows.reduce((n, row) => n + row.batches, 0), projects: rows}));
    return;
  }
  const query = db.prepare(events + filter + ' AND seq > ? ORDER BY seq');
  for (const row of query.iterate(namespace, project, project, after)) {
    console.log(JSON.stringify({...row, result: JSON.parse(row.result)}));
  }
}

function main(args) {
  if (args.usage) return console.log(help);
  const db = new DatabaseSync(args.db, {readOnly: args.cmd !== 'run', timeout: 2000});
  try {
    if (args.cmd === 'run') {
      initialize(db);
      record(db, args);
    } else {
      inspect(db, args);
    }
  } finally {
    db.close();
  }
}

try {
  main(options());
} catch (error) {
  const busy = error.errcode === 5 || error.errcode === 6;
  console.error(busy ? 'Database busy. Retry with the same namespace, batch ID and body.' : error.message);
  process.exitCode = busy ? 4 : error.exit ?? 1;
}
