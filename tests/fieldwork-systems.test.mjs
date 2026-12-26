import assert from 'node:assert/strict';
import test from 'node:test';
import {cases} from '../site/data/workshop/engine/systems.mjs';

test('pen300 selects the best legal allocation for 4,608 small queues', () => {
  for (let capacity = 0; capacity <= 35; capacity++) {
    for (let essential = 0; essential <= 7; essential++) {
      for (let routine = 0; routine <= 7; routine++) {
        // Enumerate every allocation in ascending priority order. The last
        // feasible pair maximizes essential completions, then routine ones.
        let best = [0, 0, essential, routine, capacity];
        for (let e = 0; e <= essential; e++) {
          for (let r = 0; r <= routine; r++) {
            const cost = e * 3 + r * 2;
            if (cost <= capacity) best = [e, r, essential - e, routine - r, capacity - cost];
          }
        }
        for (const recording of [true, false]) {
          const input = [[capacity, essential, routine, recording]];
          const expected = recording ? best : [0, 0, essential, routine, capacity];
          assert.deepEqual(cases.pen300.solve(input), [expected], JSON.stringify(input));
        }
      }
    }
  }
});

test('fullstack round-trips all 2,880 wall minutes across the two fictional clock changes', () => {
  const midnight = Date.UTC(2027, 9, 31);
  const stamp = minute => new Date(midnight + minute * 60_000).toISOString().slice(0, 16);
  const zone = 'Demo/Desk';
  for (const [transition, before, after] of [['back', 120, 60], ['forward', 60, 120]]) {
    // Project each UTC instant onto the local clock. The offset changes at
    // 01h00 UTC. A wall minute can have multiple preimages or none at all.
    const byWallTime = new Map();
    for (let minute = -before; minute < 1440 - after; minute++) {
      const offset = minute < 60 ? before : after;
      const local = stamp(minute + offset);
      if (!byWallTime.has(local)) byWallTime.set(local, []);
      byWallTime.get(local).push([offset, stamp(minute) + 'Z']);
    }
    for (let minute = 0; minute < 1440; minute++) {
      const local = stamp(minute);
      const input = {local, zone, transition};
      const candidates = byWallTime.get(local) ?? [];
      const state = ['gap', 'scheduled', 'choose'][candidates.length];
      const booking = candidates.length === 1 ? [local, zone, ...candidates[0]] : null;
      assert.deepEqual(cases.fullstack.solve(input), {state, candidates, booking}, JSON.stringify(input));
    }
  }
});

test('network respects both SOA limits across 4,352 observations without extending cache hits', () => {
  for (let ttl = 0; ttl <= 15; ttl++) {
    for (let minimum = 0; minimum <= 15; minimum++) {
      // The name appears before the first follow-up. All later negatives must
      // come from the one original cache entry, even under continuous polling.
      const asks = Array.from({length: 18}, (_, second) => [second, 'A']);
      const input = {ttl, minimum, created: 1, asks};
      const expected = [['NXDOMAIN', Math.min(ttl, minimum), true]];
      for (let time = 1; time <= 17; time++) {
        expected.push(time < ttl && time < minimum
          ? ['NXDOMAIN', Math.min(ttl - time, minimum - time), false]
          : ['present', 0, true]);
      }
      assert.deepEqual(cases.network.solve(input), expected, JSON.stringify({ttl, minimum}));
    }
  }
});
