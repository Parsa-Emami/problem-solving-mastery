// Run with node labs/fieldwork/check.mjs after trying the workshop independently.
// Single area example: node labs/fieldwork/check.mjs mastery-24
import assert from 'node:assert/strict';
import {StringDecoder} from 'node:string_decoder';
import {fieldwork} from '../../site/data/workshop/fieldwork.mjs';

function allocate(total, lines) {
  // BigInt keeps intermediate products exact even near MAX_SAFE_INTEGER.
  if (!Number.isSafeInteger(total) || total < 0 ||
      lines.some(([id,w]) => typeof id !== 'string' || !Number.isSafeInteger(w) || w < 0) ||
      new Set(lines.map(([id]) => id)).size !== lines.length) throw RangeError('Invalid lines');
  const divisor = lines.reduce((n,[,w]) => n + BigInt(w), 0n);
  if (!divisor) throw RangeError('Positive total weight required');
  const rows = lines.map(([id,w]) => {
    const product = BigInt(w) * BigInt(total);
    return {id, cents: Number(product / divisor), remainder: product % divisor};
  });
  rows.sort((a,b) => a.remainder === b.remainder
    ? (a.id < b.id ? -1 : a.id > b.id ? 1 : 0)
    : (a.remainder > b.remainder ? -1 : 1));
  const left = total - rows.reduce((n,r) => n + r.cents, 0);
  return Object.fromEntries(rows.map(({id,cents},i) => [id, cents + Number(i < left)]));
}

function page([hourBad,hourTotal], [shortBad,shortTotal]) {
  if (hourTotal === 0 || shortTotal === 0) return 'unknown';
  // 14 × 0.001 expressed as an integer ratio for the inclusive boundary.
  return 1000 * hourBad >= 14 * hourTotal && 1000 * shortBad >= 14 * shortTotal
    ? 'page' : 'observe';
}

function records(chunks, limit = 1024) {
  // Count all raw bytes before LF, including the optional CR.
  const decoder = new StringDecoder('utf8');
  const rows = [];
  let pending = '', bytes = 0;
  for (const chunk of chunks) {
    for (const byte of chunk) {
      if (byte === 10) bytes = 0;
      else if (++bytes > limit) throw RangeError('Record exceeds byte limit');
    }
    pending += decoder.write(chunk);
    const lines = pending.split('\n');
    pending = lines.pop();
    for (const line of lines) rows.push(line.endsWith('\r') ? line.slice(0,-1) : line);
  }
  pending += decoder.end();
  if (pending) rows.push(pending);
  return rows;
}

function cheapest(grid) {
  const unreachable = [Infinity,0];
  const row = Array(grid[0].length).fill(unreachable);
  row[0] = [0,1]; // Virtual predecessor supplies the start exactly once.
  for (const costs of grid) {
    for (const [x,price] of costs.entries()) {
      if (price === null) {
        row[x] = unreachable;
        continue;
      }
      const [up,upCount] = row[x];
      const [left,leftCount] = row[x-1] ?? unreachable;
      const best = Math.min(up,left);
      row[x] = [best + price, (up === best ? upCount : 0) + (left === best ? leftCount : 0)];
    }
  }
  return row.at(-1);
}

function enumerate(grid) {
  // Independent exponential reference for small fixtures only.
  const costs = [];
  function visit(x,y,total) {
    const value = grid[y]?.[x];
    if (value == null) return;
    if (x === grid[0].length - 1 && y === grid.length - 1) {
      costs.push(total + value);
      return;
    }
    visit(x+1,y,total+value);
    visit(x,y+1,total+value);
  }
  visit(0,0,0);
  const best = Math.min(...costs);
  return [best,costs.filter(c => c === best).length];
}

function topK(labels,k) {
  const counts = new Map();
  for (const [index,label] of labels.entries()) {
    if (!counts.has(label)) counts.set(label,{label,first:index,count:0});
    counts.get(label).count++;
  }
  return [...counts.values()].sort((a,b) => b.count-a.count || a.first-b.first)
    .slice(0,k).map(entry => entry.label);
}

function measurement(bytes) {
  if (bytes.length !== 6) throw RangeError('Wrong length');
  if (bytes[0] !== 1) throw RangeError('Unknown version');
  return [bytes[0],bytes[1],bytes.readUInt16LE(2),bytes.readInt16LE(4)];
}

const checks = {
  craft() {
    assert.deepEqual(allocate(101,[['A',5],['B',3],['C',2]]),{A:51,B:30,C:20});
    assert.deepEqual(allocate(2,[['C',1],['A',1],['B',1],['D',0]]),{A:1,B:1,C:0,D:0});
    assert.throws(() => allocate(1,[['A',1],['A',1]]),RangeError);
    assert.throws(() => allocate(1,[['A',0]]),RangeError);
    for (let cents=0; cents<=100; cents++) {
      for (let a=0; a<=5; a++) {
        const lines = [['A',a],['B',3],['C',2]];
        const result = allocate(cents,lines);
        assert.deepEqual(result,allocate(cents,[...lines].reverse()));
        assert.equal(Object.values(result).reduce((n,v) => n+v,0),cents);
        for (const [id,w] of lines) assert(Math.abs(result[id]*(a+5)-cents*w) < a+5);
      }
    }
  },
  ops() {
    const hour = [900,60000];
    for (const [short,expected] of [
      [[100,5000],'page'],[[10,5000],'observe'],[[0,0],'unknown'],
      [[70,5000],'page'],[[69,5000],'observe']
    ]) assert.equal(page(hour,short),expected);
    assert.equal(page([800,60000],[100,5000]),'observe');
  },
  node() {
    for (const [input,expected] of [
      ['blå\r\n水\nend',['blå','水','end']],
      ['blå\r\n\n水\nend\n',['blå','','水','end']],
      ['',[]],['\n',['']],['💡\r',['💡\r']]
    ]) {
      const bytes = Buffer.from(input);
      assert.deepEqual(records([bytes]),expected);
      for (let cut=0; cut<=bytes.length; cut++) {
        assert.deepEqual(records([bytes.subarray(0,cut),bytes.subarray(cut)]),expected);
      }
      assert.deepEqual(records(Array.from(bytes,b => Buffer.from([b]))),expected);
    }
    assert.throws(() => records([Buffer.from('水')],2),RangeError);
    assert.deepEqual(records([Buffer.from('水')],3),['水']);
  },
  'mastery-24'() {
    const grid = [[1,1,1],[1,9,1],[1,1,1]];
    assert.deepEqual(cheapest(grid),[5,2]);
    grid[1][1] = 1;
    assert.deepEqual(cheapest(grid),[5,6]);
    grid[0][1] = null;
    assert.deepEqual(cheapest(grid),[5,3]);
    for (const center of [1,9]) {
      for (let mask=0; mask<512; mask++) {
        const sample = Array.from({length:3},(_,y) => Array.from({length:3},(_,x) =>
          mask & (1 << (3*y+x)) ? null : (x === 1 && y === 1 ? center : 1)));
        assert.deepEqual(cheapest(sample),enumerate(sample),JSON.stringify(sample));
      }
    }
  },
  'interview-90'() {
    const labels = ['b','a','c','b','c','a','d'];
    assert.deepEqual(topK(labels,2),['b','a']);
    assert.deepEqual(topK([...labels,'d','d'],2),['d','b']);
    assert.deepEqual(topK(labels,20),['b','a','c','d']);
    assert.deepEqual(topK(labels,0),[]);
    assert.deepEqual(topK([],2),[]);
  },
  'reverse-90'() {
    // Independent reproduction of the supplied toy worksheet using Node buffers.
    for (const [hex,expected] of [
      ['01023412feff',[1,2,4660,-2]],['010300010080',[1,3,256,-32768]]
    ]) {
      const bytes = Buffer.from(hex,'hex');
      const values = measurement(bytes);
      assert.deepEqual(values,expected);
      const encoded = Buffer.alloc(6);
      encoded[0] = values[0];
      encoded[1] = values[1];
      encoded.writeUInt16LE(values[2],2);
      encoded.writeInt16LE(values[3],4);
      assert.deepEqual(encoded,bytes);
    }
    assert.throws(() => measurement(Buffer.alloc(5)),/length/);
    assert.throws(() => measurement(Buffer.from([2,0,0,0,0,0])),/version/);
  }
};

const chosen = process.argv.slice(2);
for (const id of chosen.length ? chosen : Object.keys(checks)) {
  assert(Object.hasOwn(checks,id),'Available examples include ' + Object.keys(checks).join(', '));
  const lesson = fieldwork.find(item => item.id === id);
  assert(lesson,'Missing fieldwork entry for ' + id);
  checks[id]();
  console.log('PASS',id,'·',lesson.title);
}
