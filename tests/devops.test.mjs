import test from 'node:test';
import assert from 'node:assert/strict';
import { devopsById,devopsDays,devopsPhases } from '../site/data/devops/index.mjs';
import { devopsTrack,trackHref } from '../site/curriculum-ui.mjs';
import { resolveCurriculumRoute } from '../site/curriculum-router.mjs';
import { emptyDevops,mergeDevops,readDevops } from '../site/devops-state.mjs';
import { emptyState,mergeState,readState } from '../site/model.mjs';

test('DevOps curriculum covers exactly 60 unique sequential days and nine complete phase windows',() => {
  assert.equal(devopsById.size,60);
  assert.equal(devopsPhases.length,9);
  assert.deepEqual(devopsDays.map(({day}) => day),Array.from({length:60},(_,i) => i+1));
  for (const phase of devopsPhases) {
    assert.ok(phase.gate && phase.docs.every(ref => new URL(ref.url).protocol === 'https:'));
    assert.deepEqual(devopsDays.filter(day => day.phase === phase.id).map(day => day.day),
      Array.from({length:phase.last-phase.first+1},(_,i) => phase.first+i));
  }
  assert.ok(devopsDays.every(({title,evidence}) => title.length > 3 && evidence.length > 5));
});

test('DevOps deep links and invalid IDs do not route into other curricula',() => {
  assert.equal(trackHref(devopsTrack,'roadmap'),'#devops/roadmap');
  assert.equal(resolveCurriculumRoute('devops/exercise/DEVOPS-60').exerciseTrack,devopsTrack);
  for (const id of ['DEVOPS-00','DEVOPS-61','__proto__','algorithm-1-1']) {
    const route = resolveCurriculumRoute('devops/exercise/'+id);
    assert.equal(route.track,devopsTrack);
    assert.equal(route.exerciseTrack,undefined);
  }
});

test('backup state validates evidence, merges newer records, and preserves other tracks',() => {
  const old = emptyState();
  delete old.devops;
  assert.deepEqual(readState(old).devops,emptyDevops());
  const incoming = {settings:{start:'2026-12-08',pace:'essential',updatedAt:20},days:{
    'DEVOPS-01':{notes:'Verified the lab environment.',complete:true,updatedAt:20},
    'DEVOPS-02':{notes:' ',complete:true,updatedAt:20},
    'DEVOPS-99':{notes:'not a day',complete:true,updatedAt:20},
  },gates:{'phase-1':{notes:'Documented the phase evidence.',complete:true,updatedAt:20}}};
  const a = readDevops(incoming);
  assert.equal(a.days['DEVOPS-01'].complete,true);
  assert.equal(a.days['DEVOPS-02'].complete,false);
  assert.equal(a.days['DEVOPS-99'],undefined);
  assert.equal(a.gates['phase-1'].complete,true);
  const b = readDevops({days:{'DEVOPS-01':{notes:'Restored draft only.',complete:false,updatedAt:23}}});
  assert.equal(mergeDevops(a,b).days['DEVOPS-01'].complete,false);
  assert.deepEqual(mergeDevops(a,b),mergeDevops(b,a));
  const withDevops = mergeState(readState(old),readState({...old,devops:incoming}));
  assert.deepEqual(withDevops.devops,a);
  assert.deepEqual(withDevops.interview,readState(old).interview);
  assert.deepEqual(withDevops.principal,readState(old).principal);
});
