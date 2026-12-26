// Three consumers share one bounded UTF-8 reader and one atomic file publisher.
import {createReadStream, createWriteStream} from 'node:fs';
import {mkdtemp, rename, rm, stat} from 'node:fs/promises';
import {dirname, join} from 'node:path';
import {pipeline} from 'node:stream/promises';
import {StringDecoder} from 'node:string_decoder';
import {parseArgs} from 'node:util';

export async function* lines(chunks, limit) {
  const decoder = new StringDecoder('utf8');
  // StringDecoder alone silently substitutes malformed text. Reject those files
  // without disallowing an intentional, correctly encoded replacement character.
  const validator = new TextDecoder('utf-8', {fatal: true});
  let pending = '';
  let bytes = 0;
  let number = 1;
  for await (const chunk of chunks) {
    for (const byte of chunk) {
      if (byte === 10) {
        bytes = 0;
        number++;
      } else {
        bytes++;
        // One extra CR is provisional until the next byte confirms CRLF.
        if (bytes > limit && !(bytes === limit + 1 && byte === 13)) {
          throw Error('record ' + number + ' exceeds byte limit');
        }
      }
    }
    validator.decode(chunk, {stream: true});
    const parts = decoder.write(chunk).split('\n');
    parts[0] = pending + parts[0];
    pending = parts.pop();
    for (const line of parts) yield line.endsWith('\r') ? line.slice(0, -1) : line;
  }
  validator.decode();
  pending += decoder.end();
  if (bytes > limit) throw Error('record ' + number + ' exceeds byte limit');
  if (pending.length) yield pending;
}

// Negative means a ranks ahead of b. The worst retained label sits at index 0.
function rank(a, b) {
  return b.count - a.count || a.first - b.first;
}

function retain(heap, entry, k) {
  if (heap.length < k) {
    let i = heap.length;
    while (i > 0) {
      const parent = Math.floor((i - 1) / 2);
      if (rank(entry, heap[parent]) <= 0) break;
      heap[i] = heap[parent];
      i = parent;
    }
    heap[i] = entry;
  } else if (k && rank(entry, heap[0]) < 0) {
    let i = 0;
    while (2 * i + 1 < k) {
      let child = 2 * i + 1;
      if (child + 1 < k && rank(heap[child + 1], heap[child]) > 0) child++;
      if (rank(entry, heap[child]) >= 0) break;
      heap[i] = heap[child];
      i = child;
    }
    heap[i] = entry;
  }
}

async function* labels(records, k) {
  const counts = new Map();
  let first = 0;
  for await (const label of records) {
    if (!counts.has(label)) counts.set(label, {label, count: 0, first});
    counts.get(label).count++;
    first++;
  }
  const heap = [];
  for (const row of counts.values()) retain(heap, row, k);
  yield* heap.sort(rank);
}

function step(dp, row, index) {
  if (!Array.isArray(row) || !row.length || (index && row.length !== dp.length)) {
    throw Error('expected nonempty rows of equal width');
  }
  for (const [col, cell] of row.entries()) {
    if (cell === null) {
      dp[col] = null;
      continue;
    }
    if (!Number.isSafeInteger(cell) || cell < 0) throw Error('invalid grid cost');
    // Read the old upper slot before overwriting it. The left slot is current.
    const above = dp[col];
    const left = dp[col - 1];
    let best;
    if (index === 0 && col === 0) best = {cost: 0n, count: 1n};
    else if (!above) best = left;
    else if (!left) best = above;
    else if (left.cost === above.cost) best = {cost: left.cost, count: left.count + above.count};
    else best = left.cost < above.cost ? left : above;
    dp[col] = best ? {cost: best.cost + BigInt(cell), count: best.count} : null;
  }
}

function finish(dp) {
  if (!dp.length) throw Error('empty grid');
  const goal = dp.at(-1);
  return goal ? {cost: String(goal.cost), count: String(goal.count)} : {cost: null, count: '0'};
}

async function* grids(records) {
  let dp = [], rows = 0;
  for await (const line of records) {
    if (line === '') {
      yield finish(dp);
      dp = [];
      rows = 0;
    } else {
      // Check the JSON token too. A decimal very near an integer may round
      // to an integer before Number.isSafeInteger gets a chance to inspect it.
      const row = JSON.parse(line, (key, value, context) => {
        if (typeof value === 'number' && !/^\d+$/.test(context.source)) throw Error('use integer digits');
        return value;
      });
      step(dp, row, rows++);
    }
  }
  yield finish(dp);
}

async function* asJSON(rows) {
  yield '[';
  let first = true;
  for await (const row of rows) {
    yield (first ? '' : ',') + JSON.stringify(row);
    first = false;
  }
  yield ']\n';
}

function integer(value, minimum, maximum) {
  const n = Number(value);
  if (!/^\d+$/.test(value) || !Number.isSafeInteger(n) || n < minimum || n > maximum) {
    throw Error('invalid numeric option');
  }
  return n;
}

export async function run(args) {
  const {positionals, values} = parseArgs({
    args, allowPositionals: true, options: {
      chunk: {type: 'string', default: '65536'},
      limit: {type: 'string', default: '1048576'},
      k: {type: 'string'}
    }
  });
  const [mode, input, output] = positionals;
  if (positionals.length !== 3 || !['lines', 'labels', 'grid'].includes(mode)) {
    throw Error('usage: node stream.mjs lines|labels|grid INPUT OUTPUT [--chunk N] [--limit N] [--k N]');
  }
  const source = await stat(input, {bigint: true});
  if (!source.isFile()) throw Error('expected a regular input file');
  try {
    const target = await stat(output, {bigint: true});
    if (!target.isFile() || (source.dev === target.dev && source.ino === target.ino)) {
      throw Error('expected a distinct output file');
    }
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
  if (mode !== 'labels' && values.k !== undefined) throw Error('only labels accepts --k');
  const highWaterMark = integer(values.chunk, 1, 2 ** 20);
  const limit = integer(values.limit, 1, 2 ** 26);
  const k = integer(values.k ?? '2', 0, Number.MAX_SAFE_INTEGER);
  const temporary = await mkdtemp(join(dirname(output), '.report-'));
  const file = join(temporary, 'data.json');
  try {
    const stream = createReadStream(input, {highWaterMark});
    const records = lines(stream, limit);
    const rows = mode === 'labels' ? labels(records, k) : mode === 'grid' ? grids(records) : records;
    await pipeline(asJSON(rows), createWriteStream(file, {flags: 'wx'}));
    await rename(file, output);
  } finally {
    await rm(temporary, {recursive: true, force: true});
  }
}

if (import.meta.main) {
  run(process.argv.slice(2)).catch(error => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
