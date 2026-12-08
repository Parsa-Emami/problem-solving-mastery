import test from 'node:test';
import assert from 'node:assert/strict';
import { networkById,networkLessons,networkingRubric } from '../site/data/devops/network.mjs';
import { resolveCurriculumRoute } from '../site/curriculum-router.mjs';
import { emptyState,mergeState,readState } from '../site/model.mjs';
import { validNetworkLesson } from '../site/devops-state.mjs';

test('network tracks have contiguous IDs, traceable day mappings and a 100-point rubric',() => {
  assert.equal(networkById.size,14);
  assert.equal(networkLessons.filter(x => x.level === 'core').length,9);
  assert.equal(networkLessons.filter(x => x.level === 'extension').length,5);
  for (const [i,l] of networkLessons.entries()) {
    assert.equal(l.id,'NET-'+String(i+1).padStart(2,'0'));
    assert.ok(validNetworkLesson(l.id));
    assert.ok(l.days.length > 0 && l.days.every(day => Number.isInteger(day) && day >= 1 && day <= 60));
    assert.ok(l.procedure.length >= 3 && l.model.length >= 65 && l.evidence && l.trap && l.question && l.answer);
    assert.ok(l.reading.length && l.reading.every(ref => new URL(ref.url).protocol === 'https:'));
  }
  assert.equal(networkingRubric.reduce((sum,[,points]) => sum+points,0),100);
});

test('network routes retain the DevOps track and map to the roadmap panel',() => {
  for (const path of ['devops/network','devops/network/NET-14','devops/network/NET-99']) {
    const target = resolveCurriculumRoute(path);
    assert.equal(target.view,'roadmap');
    assert.equal(target.track,'devops-60');
    assert.equal(target.exerciseTrack,undefined);
  }
});

test('network evidence is additive, sanitized, and independently merged',() => {
  const old = emptyState();
  delete old.devops.network;
  old.devops.days['DEVOPS-01'] = {notes:'Lab environment evidence.',complete:true,updatedAt:4};
  const imported = structuredClone(old);
  imported.devops.network = JSON.parse('{"NET-01":{"notes":"Compared loopback and host bind.","complete":true,"updatedAt":8},"NET-99":{"notes":"Invalid lesson record","complete":true},"__proto__":{"notes":"Not permitted","complete":true}}');
  const baseline = readState(old);
  const candidate = readState(imported);
  const result = mergeState(baseline,candidate);
  assert.deepEqual(Object.keys(result.devops.network),['NET-01']);
  assert.equal(result.devops.network['NET-01'].complete,true);
  assert.deepEqual(result.devops.days,baseline.devops.days);
  assert.deepEqual(result.principal,baseline.principal);
});
