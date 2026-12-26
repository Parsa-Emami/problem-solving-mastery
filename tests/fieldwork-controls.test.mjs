import test from 'node:test';
import assert from 'node:assert/strict';
import {cases} from '../site/data/workshop/engine/controls.mjs';

// Generate complete worlds, then look up which hidden counts produce identical
// visible reports. This oracle never solves the report's equations.
function* worlds(max) {
  for (let C = 0; C < 5; C++)
    for (let A = 5; A <= max; A++)
      for (let B = 5; B <= max; B++)
        yield {A,B,AC:A+C,BC:B+C,total:A+B+C,C};
}

test('privacy matches all hidden counts across every subset of five visible facts', () => {
  const fields = ['A','B','AC','BC','total'];
  for (let mask = 0; mask < 32; mask++) {
    const columns = fields.filter((_,i) => mask & (1 << i));
    const key = world => columns.map(name => world[name]).join(',');
    const possible = new Map();
    // The sample total is at most 24, so neither visible cell can exceed 19
    // with a known total. Otherwise each known partial sum is at most 14
    // and an unconstrained cell can always be represented by 5.
    for (const world of worlds(19)) {
      const visible = key(world);
      if (!possible.has(visible)) possible.set(visible,new Set());
      possible.get(visible).add(world.C);
    }
    for (const world of worlds(10)) {
      const reports = [{},{}];
      columns.forEach((name,i) => { reports[i % 2][name] = world[name]; });
      const expected = [...possible.get(key(world))];
      assert.deepEqual(cases.privacy.solve(reports),expected,JSON.stringify(reports));
    }
  }
});

test('privacy rejects incompatible releases in either publication order', () => {
  for (const {A,B,total} of worlds(10)) {
    // Holding both displayed counts fixed, the total implies either C < 0 or C >= 5.
    for (const impossible of [total-5,total+5]) {
      const reports = [{A,B},{total:impossible}];
      assert.deepEqual(cases.privacy.solve(reports),[],JSON.stringify(reports));
      assert.deepEqual(cases.privacy.solve([...reports].reverse()),[],JSON.stringify(reports));
    }
  }
});

test('patch reaches the fixed-capacity bound without violating the floor or verification time', () => {
  for (let target = 1; target <= 25; target++) {
    for (let floor = 0; floor <= target; floor++) {
      const capacity = target-floor;
      for (let window = 0; window <= 120; window++) {
        const input = {target,floor,window};
        const {rows,remaining,halt,slots} = cases.patch.solve(input);
        const label = JSON.stringify(input);
        const possible = capacity * Math.floor(window / 12);
        assert.equal(remaining,Math.max(0,target-possible),label);
        assert.equal(slots,capacity,label);
        assert.equal(halt,false,label);
        let previousEnd = 0, outstanding = target;
        for (const [start,end,size,healthy,left] of rows) {
          assert.equal(start,previousEnd,label);
          assert.equal(end,start+12,label);
          assert.ok(end <= window && size > 0 && healthy >= floor,label);
          assert.equal(healthy+size,target,label);
          outstanding -= size;
          assert.equal(left,outstanding,label);
          previousEnd = end;
        }
        assert.equal(remaining,outstanding,label);
      }
    }
  }
});

test('a returning spare adds capacity only at a new wave and failed verification stops expansion', () => {
  const window = 60;
  for (let target = 1; target <= 12; target++) {
    for (let floor = 0; floor <= target; floor++) {
      const capacity = target-floor;
      for (const returnAt of [0,1,11,12,13,23,24,25,48,49,59,60,61]) {
        const input = {target,floor,window,returnAt};
        const label = JSON.stringify(input);
        // A fleet with no initial capacity can start immediately on recovery.
        // With a wave already running, the spare waits for the next 12-minute boundary.
        const firstSlot = capacity ? Math.ceil(returnAt / 12)*12 : returnAt;
        const bonus = Math.max(0,Math.floor((window-firstSlot) / 12));
        const normal = cases.patch.solve(input);
        assert.equal(normal.remaining,Math.max(0,target-5*capacity-bonus),label);
        for (const [start,,size,healthy] of normal.rows) {
          assert.ok(healthy >= floor,label);
          assert.equal(healthy+size,target+Number(start >= returnAt),label);
        }
        const stopped = cases.patch.solve({...input,failure:true});
        const first = normal.rows[0];
        if (!first) {
          assert.deepEqual(stopped,normal,label);
          continue;
        }
        const [start,end,size,healthy,left] = first;
        assert.deepEqual(stopped,{
          rows:[[start,end,size,healthy,left+1]],
          remaining:target-size+1,
          halt:true,
          slots:capacity+Number(returnAt <= end)-1
        },label);
      }
    }
  }
});
