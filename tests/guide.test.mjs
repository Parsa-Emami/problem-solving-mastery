import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {names,languages} from '../site/guide/tracks.mjs';
import {courses,sections,findCourses,courseFor,securityGroups} from '../site/guide/catalog.mjs';
import {checkStatus,readChecks,priorities} from '../site/guide/retention.mjs';
import {emptyState,mergeState,readState} from '../site/model.mjs';
import {resolveCurriculumRoute} from '../site/curriculum-router.mjs';

test('directory names, groups and deep links match the workspaces and studio',async()=>{
  const studio=JSON.parse(await readFile(new URL('../site/data/workshop/studio/courses.json',import.meta.url),'utf8'));
  assert.equal(Object.keys(sections).length,7);
  assert.deepEqual(Object.fromEntries(studio.slice(0,12).map(c=>[c.id==='interview'?'interview-90':c.id,c.label])),names);
  assert.equal(new Set(courses.map(c=>c.href)).size,50);
  assert.equal(courses.length,50);
  for(const c of courses){
    assert.ok(c.scope&&c.title&&Object.hasOwn(sections,c.group),c.id);
    if(c.id==='security-lab'){assert.equal(c.href,'./security.html');continue;}
    if(c.id==='ielts'){assert.equal(c.href,'./ielts.html');continue;}
    const {track,route}=resolveCurriculumRoute(c.href.slice(1));
    assert.equal(courseFor(track,route),c.id,c.href);
  }
  assert.deepEqual(Object.values(securityGroups).map(keys=>keys.split(' ').length),[5,10,11]);
  for(const [query,id] of [['زبان هلندی','nl'],['سوئدي','sv'],['آیلتس','ielts'],['Principal 90','principal-90'],
    ['Q1 2027','q1'],['بک‌اند','backend'],['Node.js','node'],['Security 2027','security']]){
    assert.ok(findCourses(query).some(c=>c.id===id),query);
  }
  assert.deepEqual(findCourses('آیلتس','languages'),[]);
  assert.equal(findCourses('زبان','languages').length,5);
});

test('language routes keep the same lessons, starts, conversations, tests and writing records',()=>{
  for(const id of Object.keys(languages)) for(const part of [id,id+'/1',id+'/test5',id+'/write2',id+'/words','start/'+id+'/1','talk/'+id+'/12']){
    const route=resolveCurriculumRoute('languages/'+part);
    assert.deepEqual(route,resolveCurriculumRoute('academy/europe/'+part));
    assert.equal(route.view,'practice');
    assert.equal(courseFor(route.track,route.route),id);
  }
  for(const part of ['jobs','profile13','constructor','talk/toString'])assert.equal(courseFor('academy','europe/'+part),'academy');
  assert.equal(courseFor('academy','europe/field/ops'),'ops');
  for(const [day,id] of [[1,'architecture'],[2,'design'],[90,'fullstack']])assert.equal(courseFor('q1','day/'+day),id);
});

const attempt=(at,hit,date='2026-12-30',confidence='sure')=>({at,hit,date,answer:hit?0:1,confidence});
const row=latest=>({first:latest,latest});
test('a same-day correction still comes up tomorrow and later confident recall earns a week',()=>{
  const missed=row(attempt(1,false));
  assert.deepEqual(checkStatus(missed,'2026-12-30'),{kind:'repair',due:'2026-12-31'});
  const corrected={...missed,latest:attempt(2,true)};
  assert.deepEqual(checkStatus(corrected,'2026-12-30'),{kind:'apply',due:'2026-12-31'});
  assert.equal(checkStatus(corrected,'2026-12-31').kind,'review');
  const recalled={...missed,latest:attempt(3,true,'2026-12-31')};
  assert.equal(checkStatus(recalled,'2026-12-31').due,'2027-01-07');
  const confident=row(attempt(5,true)),guess=row(attempt(4,true,'2026-12-30','unsure'));
  assert.equal(checkStatus(confident,'2026-12-30').due,'2027-01-02');
  assert.equal(checkStatus(guess,'2026-12-30').due,'2026-12-31');
  const rows={nl:confident,sv:missed,fr:row(attempt(6,false,'2026-12-28')),de:{work:{text:'my notes'}},nb:{...confident,work:{checked:true}}};
  assert.deepEqual(priorities(rows,'2026-12-30').map(x=>x.id),['fr','sv','nl','de']);
});

test('merge preserves first choice and newer independent edits or deletions across old and new backups',()=>{
  const original=emptyState();
  delete original.applied;
  for(const version of [1,2])assert.deepEqual(readState({...original,version}).applied,{});
  const current=readState({...original,applied:{backend:{latest:attempt(2,true),work:{at:3,text:'x'.repeat(1900),checked:true}}}});
  const older=readState({...original,applied:{backend:{first:attempt(1,false),work:{at:2,text:'short',checked:true}}}});
  const merged=mergeState(current,older);
  assert.deepEqual(merged.applied,mergeState(older,current).applied);
  const b=merged.applied.backend;
  assert.equal(b.first.hit,false);
  assert.equal(b.latest.hit,true);
  assert.equal(b.work.text.length,1800);
  assert.equal(b.work.checked,true);
  const erased=readChecks({backend:{work:{at:4,text:'  ',checked:true}}},merged.applied);
  assert.deepEqual(erased.backend.work,{at:4,text:'',checked:false});
  assert.deepEqual(readChecks(erased,merged.applied),erased);
  const conflict={backend:row(attempt(2,false))};
  assert.deepEqual(readChecks(conflict,erased),readChecks(erased,conflict));
});

test('bad fields are dropped without poisoning unrelated learner history',()=>{
  assert.deepEqual(readChecks(null,{bad:row(attempt(1,true)),toString:row(attempt(2,false)),fr:null,
    de:row(attempt(3,true,'2026-02-29')),nb:row(attempt(-1,true)),nl:row({...attempt(4,true),answer:9}),
    sv:{latest:attempt(5,false),work:{at:6,text:'short',checked:true,html:'<img>'}}}),
    {sv:{...row(attempt(5,false)),work:{at:6,text:'short',checked:false}}});
});
