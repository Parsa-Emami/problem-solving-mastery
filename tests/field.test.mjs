import assert from 'node:assert/strict';
import test from 'node:test';
import { courses } from '../site/data/field/security.mjs';
import { drills } from '../site/data/field/operations.mjs';
import { models,simulate } from '../site/data/field/models.mjs';
import { devopsDays } from '../site/data/devops/index.mjs';
import { courseNames,fieldResult,readField,recordChoice,securityHref } from '../site/field-state.mjs';
import { emptyState,readState,mergeState } from '../site/model.mjs';
import { resolveCurriculumRoute } from '../site/curriculum-router.mjs';
import { queueFor } from '../site/plan-model.mjs';
import { lessonBook } from '../scripts/lesson-book.mjs';

const weeks = courses.flatMap(c => c.weeks);
test('ten eight-week courses, complete assignments, unique interactive cases and offline source parity',() => {
  assert.equal(courses.length,10);
  assert.deepEqual(courses.map(c => c.key),Object.keys(courseNames));
  const book = lessonBook();
  for (const c of courses) {
    assert.equal(c.weeks.length,8);
    assert.equal(c.weeks.reduce((m,w) => m+w.minutes,0),48*60);
    assert.ok(c.weeks.some(w => models.has(w.id)));
    assert.match(c.weeks[7].title,/Capstone/);
    for (const w of c.weeks) {
      const target = resolveCurriculumRoute(securityHref(c.key,w.number).slice(1));
      assert.equal(target.track,'security');
      assert.equal(target.view,'practice');
      assert.equal(new URL(w.reading[1]).protocol,'https:');
      for (const text of [w.title,w.build,w.transfer,w.deliver,w.concept,w.reading[1]]) assert.ok(text && book.includes(text));
    }
  }
  assert.equal(resolveCurriculumRoute('security/exercise/PSM-00-Q01').exerciseTrack,undefined);
  assert.deepEqual([...drills.keys()],devopsDays.map(d => d.id));
  const cases = [...weeks,...drills.values()];
  assert.equal(new Set(cases.map(c => c.question)).size,140);
  for (const item of cases) {
    assert.equal(new Set(item.rows).size,item.id.startsWith('DEVOPS-') ? 3 : 4);
    assert.ok(item.mask > 0 && item.mask < (1 << item.rows.length)-1);
    assert.ok(book.includes(item.question) && book.includes(item.why));
    if (item.sample) assert.ok(book.includes(item.sample) && book.includes(item.procedure));
  }
});

test('19 bounded phone models expose a rule boundary and validate input',() => {
  assert.equal(models.size,19);
  for (const m of models.values()) {
    assert.ok(weeks.some(w => w.id === m.id) || drills.has(m.id));
    const inputs = m.inputs.map(row => row[1]);
    assert.match(simulate(m,inputs),/^(Meets|Outside) rule/);
    assert.match(simulate(m,[NaN,...inputs.slice(1)]),/whole numbers/);
    assert.match(simulate(m,[]),/whole numbers/);
    assert.match(simulate(m,m.inputs.map(row => row[3]+1)),/whole numbers/);
    const outcomes = new Set();
    for (let n=0;n < 2**inputs.length;n++) {
      outcomes.add(m.compute(...m.inputs.map((row,i) => row[n & (1 << i) ? 3 : 2]))[0]);
    }
    outcomes.add(m.compute(...inputs)[0]);
    assert.equal(outcomes.size,2,m.id);
  }
  assert.match(simulate(models.get('DEVOPS-49'),[10000,13,999]),/Remaining · -3/);
  assert.match(simulate(models.get('DEVOPS-49'),[10000,10,999]),/Meets rule/);
  assert.match(simulate(models.get('detection/5'),[0,0,0]),/no denominator/);
});

test('legacy migration, bounded imports and deterministic retries preserve first decision',async () => {
  const a = emptyState(), b = emptyState();
  delete a.field;
  const migrated = readState(a);
  assert.deepEqual(migrated.field,{});
  const w = weeks[0];
  recordChoice(migrated,w.id,1,10);
  recordChoice(b,w.id,w.mask,20);
  const note = {text:'A local test on price and identity with one unresolved assumption.',at:12,complete:true};
  migrated.field[w.id].note = note;
  assert.equal(fieldResult(w,migrated.field[w.id]).complete,false);
  assert.equal((await queueFor('appsec',migrated))[0].href,'#security/course/appsec/1');
  const merged = mergeState(migrated,b);
  assert.deepEqual(mergeState(b,migrated),merged);
  assert.deepEqual(mergeState(merged,b),merged);
  assert.deepEqual(fieldResult(w,merged.field[w.id]),{complete:true,solved:true,first:{mask:1,at:10}});
  assert.equal((await queueFor('appsec',merged))[0].href,'#security/course/appsec/2');
  assert.deepEqual(readField({'appsec/9':{note},'constructor/1':{note},'DEVOPS-61':{answers:{1:1}},
    'DEVOPS-01':{answers:{0:1,9:1,1:-1},note},'agents/2':{answers:{1:'10',2:0,17:3}}}),{});
  assert.equal(readField({'identity/7':{note:{...note,text:'short'}}})['identity/7'].note.complete,false);
});
