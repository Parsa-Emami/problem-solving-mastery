import { test } from 'node:test';
import assert from 'node:assert/strict';
import security from '../site/data/specializations/security.mjs';
import social from '../site/data/social/course.mjs';
import reverse from '../site/data/specializations/reverse.mjs';
import { resolveCurriculumRoute } from '../site/curriculum-router.mjs';
import { trackHref } from '../site/curriculum-ui.mjs';
import { emptyState,readState,mergeState } from '../site/model.mjs';
import { specializationTracks } from '../site/specialization-state.mjs';

for (const [i,course] of [security,reverse,social].entries()) {
  const track = specializationTracks[i];
  test(track+' has a complete curriculum with HTTPS references',() => {
    assert.equal(course.weeks.length,12);
    assert.equal(course.stages.length,3);
    assert.equal(course.rubric.reduce((sum,[,n]) => sum+n,0),100);
    assert.equal(new Set(course.weeks.map(w => w[0])).size,12);
    for (const week of course.weeks) {
      assert.equal(week.length,8);
      assert.ok(week.slice(0,7).every(item => typeof item === 'string' && item.length > 10));
      assert.ok(week[7].length > 0);
      for (const ref of week[7]) assert.equal(new URL(course.resources[ref][1]).protocol,'https:');
    }
    for (const week of [4,8,12]) assert.match(course.weeks[week-1][4],/Gate [1-3]/);
  });
  test(track+' deep links preserve curriculum and route to practice',() => {
    for (const segment of ['01','08','12','13','garbage']) {
      const target = resolveCurriculumRoute(trackHref(track,'week/'+segment).slice(1));
      assert.equal(target.track,track);
      assert.equal(target.view,'practice');
      assert.equal(target.exerciseTrack,undefined);
    }
    assert.equal(resolveCurriculumRoute(trackHref(track,'exercise/PSM-00-Q01').slice(1)).track,track);
  });
}

test('specialization state is bounded, migrates and merges independently',() => {
  const previous = emptyState();
  delete previous.specializations;
  assert.deepEqual(readState(previous).specializations,emptyState().specializations);
  const [red,rev] = specializationTracks;
  const first = emptyState(), second = emptyState();
  first.specializations[red]['01'] = {evidence:'old',updatedAt:1,score:31};
  second.specializations[red]['01'] = {evidence:'new',updatedAt:10,score:97};
  second.specializations[red]['13'] = {evidence:'invalid',updatedAt:10,score:101};
  second.specializations[rev]['01'] = {evidence:'x'.repeat(2010),updatedAt:2,score:102};
  const combined = mergeState(first,readState(second));
  assert.equal(combined.specializations[red]['01'].score,97);
  assert.equal(combined.specializations[red]['13'],undefined);
  assert.equal(combined.specializations[rev]['01'].score,null);
  assert.equal(combined.specializations[rev]['01'].evidence.length,2000);
});
