import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {units,roleMap,weeks,workshops,sources,training,pathFor,roadmap,studyPlan,hostedIDE} from '../site/security/course.mjs';
import {projects} from '../site/role-projects/contracts.mjs';
import {drills} from '../site/security/drills.mjs';
import {merge,storageKey,answerRecord,summary,nextStep} from '../site/security/state.mjs';
import {names} from '../site/guide/tracks.mjs';
import {findCourses,lookup} from '../site/guide/catalog.mjs';

test('all roles lead to the searchable course and their own projects, readings and drills',()=>{
  assert.deepEqual([...roleMap.keys()],Object.keys(drills));
  for(const q of [...roleMap.values()].map(r=>r.name).concat(['امنیت مرکزی','Proofpoint','ACF2','امنیت سایبری','Stores AppSec'])){
    assert.ok(findCourses(q,'security').some(c=>c.href==='./security.html'),q);
  }
  const coverage=new Set();
  const jobs=[...roleMap.values()].filter(r=>r.url.includes('linkedin.com'));
  assert.equal(jobs.length,6);
  for(const r of roleMap.values()){
    const path=pathFor(r.id);
    assert.deepEqual(r.weeks,[...new Set(r.weeks)].sort((a,b)=>a-b));
    assert.ok(path.length>r.weeks.length);
    for(const u of path)coverage.add(u.id);
    assert.equal(r.deliverables.length,3);
    assert.equal(r.acceptance.length,3);
    for(const k of ['focus','signal','project','brief','change','interview','review'])assert.ok(r[k].length>12,r.id+k);
    assert.equal(new URL(r.url).search,'');
  }
  assert.deepEqual(coverage,new Set(units.keys()));
  assert.ok(pathFor('specialist').includes(units.get('mainframe')));
  assert.ok(pathFor('cyber').includes(units.get('trace')));
  assert.ok(pathFor('central').includes(units.get('ml')));
});

test('every week and workshop has a distinct case, explanation, source and transfer challenge',()=>{
  assert.deepEqual(weeks.map(u=>u.week),Array.from({length:24},(_,i)=>i+1));
  assert.equal(workshops.length,8);
  assert.equal(units.size,32);
  const used=new Set();
  for(const field of ['title','objective','fixture','example','transfer','question','why','evidence']){
    const text=[...units.values()].map(u=>u[field].trim());
    assert.equal(new Set(text).size,units.size,field);
    assert.ok(text.every(s=>s.length>8),field);
  }
  for(const u of units.values()){
    assert.ok(u.lesson.length>=2&&u.lesson.every(paragraph=>paragraph.length>=75),u.id);
    assert.equal(u.steps.length,3);
    assert.equal(new Set(u.options).size,3);
    assert.ok([0,1,2].includes(u.correct));
    assert.ok(u.sources.length>=2);
    u.sources.forEach(id=>used.add(id));
  }
  assert.deepEqual(used,new Set(Object.keys(sources)));
  const urls=new Set();
  for(const [title,url,focus] of [...Object.values(sources),...training]){
    assert.ok(title.length&&focus.length>=20);
    const value=new URL(url);
    assert.equal(value.protocol,'https:');
    assert.equal(value.username+value.password,'');
    assert.doesNotMatch(url,/otpToken|midToken|trackingId/i);
    urls.add(url);
  }
  assert.ok(urls.size>=90);
});

const make=records=>({course:storageKey,records});
const work={at:30,text:'Synthetic local evidence with an independent counterexample.',marks:[true]};
test('notes cannot award a correct answer, and a correction and fresh review have different due times',()=>{
  const d=86400000;
  const [a,b]=weeks;
  const first=answerRecord(null,0,100);
  const correction=answerRecord(first,a.correct,200);
  const state=merge(make({1:{work}}),make({1:{quiz:first}}),make({1:{quiz:correction}}));
  assert.equal(summary(a,{work}).done,false);
  assert.equal(summary(a,{quiz:correction}).done,false);
  assert.equal(summary(a,state.records[1]).done,true);
  assert.equal(nextStep([a,b],state,200+d-1).next.unit,b);
  assert.equal(nextStep([a,b],state,200+d).next.unit,a);
  const fresh=answerRecord(correction,a.correct,201+d);
  assert.equal(summary(a,{quiz:fresh}).due,201+8*d);
  assert.deepEqual(merge(state),state);
  const bad=merge(make({1:{quiz:{at:90,answer:9},work:{...work,text:'tiny'}},constructor:{work},'project-nope':{work}}));
  assert.deepEqual(Object.keys(bad.records),['1']);
  assert.equal(bad.records[1].work.marks[0],false);
  assert.equal(bad.records[1].quiz,undefined);
  assert.throws(()=>merge({course:'different',records:{}}));
});
test('independent logs retain earliest choice and latest edit across devices including a cleared note',()=>{
  const a=make({1:{quiz:answerRecord(null,0,10),work},'project-stores':{work:{...work,marks:Array(7).fill(true)}}});
  const b=make({1:{quiz:answerRecord(null,1,20),work:{at:40,text:'',marks:[true]}}});
  const state=merge(a,b);
  assert.deepEqual(state,merge(b,a));
  assert.equal(state.records[1].quiz.first,0);
  assert.equal(state.records[1].quiz.answer,1);
  assert.equal(state.records[1].work.marks[0],false);
  assert.equal(state.records['project-stores'].work.marks.length,5);
});
test('offline workbook is reproducible and separates answer key from all lesson prompts',()=>{
  const book=execFileSync(process.execPath,['scripts/security-book.mjs'],{encoding:'utf8'});
  const [tasks,key]=book.split('## Answer key');
  for(const u of units.values()){
    assert.ok(tasks.includes(u.fixture)&&tasks.includes(u.question));
    assert.ok(key.includes(u.why));
  }
  for(const r of roleMap.values()){
    assert.ok(tasks.includes(r.interview)&&key.includes(r.review));
    assert.ok(tasks.includes(hostedIDE(r.id)));
    const project=projects[r.id];
    assert.ok(tasks.includes(project.mission)&&tasks.includes(JSON.stringify(project.expected,null,2)));
    for(const rule of project.rules)assert.ok(tasks.includes(rule));
  }
  assert.doesNotMatch(book,/\p{Script=Arabic}/u);
});

test('the roadmap covers each role once and links to the corresponding hosted final',()=>{
  assert.deepEqual(roadmap.map(step=>step.role.id),['backend','stores','engineer','cyber','specialist','central','senior']);
  assert.deepEqual(new Set(roadmap.map(step=>step.role)),new Set(roleMap.values()));
  for(const {role,reason} of roadmap){
    assert.ok(reason.length>40);
    assert.ok(role.title?.length);
    const url=new URL(hostedIDE(role.id));
    assert.equal(url.origin,'https://mastery-lab-parsaaemm.solar-ant-6095.chatgpt.site');
    assert.equal(url.pathname,'/final.html');
    assert.equal(url.search,'?final='+role.id);
  }
});


test('the study plan links every core course once with a concrete completion task',()=>{
  assert.equal(studyPlan.length,13);
  assert.deepEqual(new Set(studyPlan.map(course=>course.id)),new Set([...Object.keys(names),'security-lab']));
  for(const {id,goal,title,href} of studyPlan){
    assert.equal(title,lookup.get(id).title);
    assert.equal(href,id==='security-lab'?'#home':'./'+lookup.get(id).href);
    assert.ok(goal.length>40);
  }
});
