import test from 'node:test';
import assert from 'node:assert/strict';
import {cases} from '../site/data/workshop/engine/foundations.mjs';

test('archlab round-trips 14,286 prices and isolates one-cent conflicts', () => {
  const read = cases.archlab.solve;
  // A stride coprime to 100 visits every two-digit fraction, including 00.
  for (let amount = 0; amount < 100000; amount += 7) {
    const total = (amount / 100).toFixed(2);
    const cents = String(amount);
    const adjacent = String(amount + 1);
    assert.equal(read({total}),cents,total);
    assert.equal(read({total,cents}),cents,total);
    assert.equal(read({total,cents:adjacent}),'reconcile',total);
    assert.equal(read({total,cents:adjacent,reader:'old'}),cents,total);
  }
});

// Follow each second independently, including periods when capacity goes unused.
function simulate({ready,total,cap}) {
  const at = [0];
  let pending = 0, extra = 0, drain = null;
  for (let t = 0; t < 180; t++) {
    const workers = t < ready ? 2 : total;
    const service = Math.min(cap,workers * 20);
    const arrivals = t < 120 ? 100 : 20;
    if (t === 120) {
      if (!pending) drain = 0;
      else if (service > arrivals) drain = pending / (service - arrivals);
    }
    pending += arrivals;
    pending -= Math.min(pending,service);
    extra += workers - 2;
    if ([30,60,120,180].includes(t + 1)) at.push(pending);
  }
  return {at,drain,extra};
}

test('cloudlab matches 8,712 per-second simulations under different service caps', () => {
  for (let ready = 0; ready <= 120; ready++) {
    for (let total = 2; total <= 10; total++) {
      for (const cap of [0,19,20,21,39,80,100,200]) {
        const input = {ready,total,cap};
        assert.deepEqual(cases.cloudlab.solve(input),simulate(input),JSON.stringify(input));
      }
    }
  }
});

// Enumerate every labelling of the unknown silent rows. Include the all-benign
// endpoint even if that world has no relevant records and recall is undefined.
function enumerate([hits,falseAlerts,misses,,unknown]) {
  const totals = [];
  for (let mask = 0; mask < 2 ** unknown; mask++) {
    let positives = hits + misses;
    for (let i = 0; i < unknown; i++) if (mask & (1 << i)) positives++;
    totals.push(positives);
  }
  const fraction = count => count ? [hits,count] : null;
  const scores = totals.filter(n => n > 0).map(n => hits / n);
  return {
    precision:fraction(hits + falseAlerts),
    low:fraction(Math.max(...totals)),
    high:fraction(Math.min(...totals)),
    possible:scores.length ? scores.some(score => score >= 0.75) : null
  };
}

test('th200 checks all possible silent labels for 21,600 reports', () => {
  for (let hits = 0; hits < 12; hits++)
    for (let falseAlerts = 0; falseAlerts < 5; falseAlerts++)
      for (let misses = 0; misses < 10; misses++)
        for (let benign = 0; benign < 6; benign++)
          for (let unknown = 0; unknown < 6; unknown++) {
            const report = [hits,falseAlerts,misses,benign,unknown];
            assert.deepEqual(cases.th200.solve(report),enumerate(report),JSON.stringify(report));
          }
});
