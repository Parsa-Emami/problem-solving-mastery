import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {audit} from '../scripts/course-audit.mjs';
import {reviewAudit} from '../scripts/review-audit.mjs';
import {cases} from '../site/transfer-cases.mjs';
import {origin} from '../site/study-links.mjs';
import {resolveCurriculumRoute} from '../site/curriculum-router.mjs';
import {ids, getSuite} from '../site/data/workshop/engine/registry.mjs';
import {projects,projectHref} from '../site/data/reviews/index.mjs';
import {languages} from '../site/data/europe/languages.mjs';
import {bridges} from '../site/data/europe/bridges.mjs';
import {seminars} from '../site/data/europe/seminars.mjs';
import {profile13} from '../site/data/workshop/profile.mjs';
import {destinations} from '../site/data/europe/destinations.mjs';
import {exercises} from '../site/data/interview/index.mjs';

const json = path => JSON.parse(readFileSync(new URL('../site/data/workshop/'+path, import.meta.url)));
const tracks = json('studio/courses.json');
const byId = new Map(cases.map(c => [c.id, c]));
const courses = audit();
const companion = {...languages, ...bridges, ...seminars, profile13};

test('each domain has a separate transfer case tied to its live course and final project', () => {
  const finals = ['assurance', 'delivery', 'platform'].flatMap(name => Object.keys(json('finals/'+name+'.json')));
  const actual = courses.map(c => c.area).sort();
  assert.deepEqual(actual, [...ids].sort());
  assert.deepEqual(actual, finals.sort());
  assert.deepEqual(actual, Object.keys(json('projects.json')).sort());
  assert.deepEqual(actual, reviewAudit('2026-12-30').rows.map(r => r.key).sort());
  for (const row of courses) {
    assert.deepEqual([row.missing, row.repeated, row.publicCases, row.differentInputs], [0, 0, 4, 6], row.area);
    assert.equal(byId.get(row.area)?.href, './'+origin(row.area), row.area);
  }
});

test('every row in the Persian report matches a measured domain count and opens its own challenge', () => {
  const report = readFileSync(new URL('../docs/course-audit-fa.md',import.meta.url),'utf8');
  const links = [...report.matchAll(/challenges\.html#([a-z0-9-]+)\)/g)].map(m=>m[1]);
  for (const id of links) assert.ok(byId.has(id),id);
  for (const {area, units} of courses) {
    const samples = getSuite(area).fixtures.length;
    const row = 'challenges.html#'+area+') | '+units.toLocaleString('fa-IR')+' | '+samples.toLocaleString('fa-IR')+' | ';
    assert.ok(report.includes(row), area);
  }
});

test('all Studio paths, reviews and European workshops have independent and consistent entry links', () => {
  const expected = new Map(courses.map(c => [c.area, './'+origin(c.area)]));
  for (const {id,label} of tracks) {
    expected.set('studio-'+id, './studio.html?track='+id);
    assert.equal(byId.get('studio-'+id)?.title, label+' · Studio');
  }
  for (const id of Object.keys(projects)) expected.set('review-'+id, './'+projectHref(id));
  for (const id of Object.keys(companion)) expected.set('europe-'+id, './#academy/europe/'+id);
  for (const id of Object.keys(destinations)) expected.set('jobs-'+id, './#academy/europe/jobs/'+id);
  assert.equal(expected.size, 86);
  assert.equal(cases.length, expected.size);
  assert.deepEqual(new Map(cases.map(c => [c.id, c.href])), expected);
  for (const {href} of cases.filter(c => c.href.startsWith('./#'))) {
    const target = resolveCurriculumRoute(href.slice(3));
    assert.ok(target.track && target.view !== 'workspace', href);
  }
});

test('public challenges avoid reserved prompts and require distinct evidence and a changed condition', () => {
  for (const field of ['id','title','href','gap','task','evidence','retest'])
    assert.equal(new Set(cases.map(c => c[field])).size, cases.length, field);
  for (const item of cases) {
    assert.match(item.id, /^[a-z][a-z0-9-]+$/);
    for (const field of ['group','gap','task','evidence','retest'])
      assert.match(item[field], /\p{Script=Arabic}/u, item.id+' '+field);
  }
  const published = JSON.stringify(cases);
  for (const e of exercises.filter(e => e.kind === 'benchmark')) assert.ok(!published.includes(e.prompt), e.id);
});

test('independent small examples agree with the Persian evidence checks', () => {
  // Enumerate instead of copying the counts from the lesson text.
  const persian = n => n.toLocaleString('fa-IR', {useGrouping:false});
  const verify = (id, n, unit) => assert.ok(byId.get(id).evidence.includes(persian(n)+' '+unit), id);
  let count = 0;
  function grow(depth) {
    count++;
    if (depth < 6) for (const _ of [-1,0,1]) grow(depth+1);
  }
  grow(0);
  verify('mastery-24', count, 'ورودی');

  const orders = new Set();
  function permute(prefix, tail) {
    if (!tail.length) orders.add(prefix);
    for (let i=0; i<tail.length; i++) permute(prefix+tail[i],tail.slice(0,i)+tail.slice(i+1));
  }
  permute('', '55546');
  verify('studio-mastery-24', orders.size, 'ترتیب');

  let additional = 0;
  while (100*(980 + additional) < 99*(1000 + additional)) additional++;
  verify('studio-reliability', additional, 'موفقیت');

  const zoneRates = [40,60,80];
  for (const restricted of [30,50]) {
    const feasible = zoneRates.map((_,i) => {
      const [a,b,c] = zoneRates.map((rate,j) => j===i ? 0 : rate);
      return a+b+c>=90 && a+b>=restricted;
    });
    assert.deepEqual(feasible, [true, restricted===30, true]);
  }
});
