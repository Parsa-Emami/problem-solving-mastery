import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync,spawnSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {courses,lessons,byKey,routes,report,academyBook} from '../site/data/academy/index.mjs';
import {validAcademyId} from '../site/academy-state.mjs';
import {models} from '../site/data/academy/models.mjs';
import {resolveCurriculumRoute} from '../site/curriculum-router.mjs';
import {emptyState,mergeState,readState} from '../site/model.mjs';
import {modes} from '../site/engineering-state.mjs';
import {queueFor,planWeek} from '../site/plan-model.mjs';
import {rehearse} from '../labs/academy/recover.mjs';
import {drill} from '../labs/academy/release.mjs';

test('every course has a project path, original lesson cases, a model and a mapped reading',async()=>{
  assert.equal(courses.length,17);
  assert.deepEqual(routes.flatMap(([,keys])=>keys).sort(),[...byKey.keys()].sort());
  assert.deepEqual(courses.filter(c=>c.group>=2).map(c=>c.key),
    ['pen200','pen210','web200','soc200','th200','ir200','pen300','web300','exp301','ai300']);
  assert.equal(lessons.length,439);
  assert.equal(lessons.filter(i=>i.gate).length,109);
  assert.equal(lessons.reduce((n,i)=>n+i.minutes,0),44850);
  for(const get of [i=>i.id,i=>i.title,i=>i.task,i=>i.transfer,i=>i.output,i=>i.quiz.question,i=>i.quiz.why]){
    assert.equal(new Set(lessons.map(get)).size,439);
  }
  const book=academyBook().join('\n');
  for(const c of courses){
    const queue=await queueFor(c.key,emptyState(),'2026-12-21');
    assert.deepEqual(queue.map(row=>row.href),c.items.map(i=>i.href));
    assert.equal(resolveCurriculumRoute(c.href.slice(1)).view,'practice');
    assert.ok(resolveCurriculumRoute(c.destination.slice(1)).track);
    assert.ok(c.items.at(-1).gate);
    assert.ok(book.includes(c.model.contract));
    for(const i of c.items){
      assert.equal(validAcademyId(i.id),true);
      assert.ok(resolveCurriculumRoute(i.related.slice(1)).track);
      assert.equal(resolveCurriculumRoute(i.href.slice(1)).track,'academy');
      assert.equal(resolveCurriculumRoute(i.href.slice(1)).view,'practice');
      if(i.quiz.written){
        assert.ok(book.includes(i.quiz.correct+' · '+i.quiz.why));
        continue;
      }
      assert.equal(new Set(i.quiz.choices).size,3);
      assert.ok(i.quiz.choices[i.quiz.correct]);
      assert.ok(i.quiz.choices.every(answer=>book.includes(answer)));
    }
  }
  const {inventory}=JSON.parse(execFileSync(process.execPath,['scripts/academy-sources.mjs']));
  assert.equal(new Set(inventory.map(s=>s.url)).size,145);
  for(const s of inventory) assert.ok(s.ids.length&&book.includes(s.url));
  for(const id of ['ceh/0','ceh/01','ceh/45','craft/33','pen200/19','ir200/1/2','constructor/1','__proto__/1']){
    assert.equal(validAcademyId(id),false,id);
  }
});

test('a merged retake preserves the first choice and a reopened prerequisite reopens its review in the planner',async()=>{
  const a=emptyState(),b=emptyState(),c=byKey.get('pen210');
  const i=c.items[0],wrong=(i.quiz.correct+1)%3;
  a.engineering[i.id]={first:{at:1,answer:wrong}};
  for(const item of c.items){
    b.engineering[item.id]={latest:{at:2,answer:item.quiz.correct},
      note:{mode:modes[2],text:'An independent matrix with managed devices and a refused case.',saved:true,at:3,marks:[25,25,15,15]}};
  }
  const merged=mergeState(a,b);
  assert.deepEqual(merged,mergeState(b,a));
  assert.deepEqual(readState(merged),merged);
  assert.equal(merged.engineering[i.id].first.answer,wrong);
  assert.equal(report(c,merged.engineering).correct,18);
  assert.deepEqual(await queueFor(c.key,merged),[]);
  merged.engineering[i.id].note.saved=false;
  const queue=await queueFor(c.key,merged);
  assert.deepEqual(queue.map(row=>row.href),[i.href,...c.items.filter(l=>l.gate).map(l=>l.href)]);
  assert.equal(report(c,merged.engineering).independent,13);
  const week=await planWeek({main:'pen210',secondary:'ceh',minutes:60,days:[0,1,2,3,4,5,6]},merged,'2026-12-21');
  assert.equal(week[0].blocks[0].href,i.href);
  assert.equal(week[1].blocks[0].href,'#academy/course/ceh/1');
  assert.equal(week[2].blocks[0].continued,true);
});

test('102 literal model expectations pass without changing any inputs and reject malformed shapes',()=>{
  assert.deepEqual(Object.keys(models).sort(),[...byKey.keys()].sort());
  for(const model of Object.values(models)){
    assert.equal(model.cases.length,6);
    for(const row of model.cases){
      const before=structuredClone(row.input);
      assert.deepEqual(model.run(row.input),row.expected,row.label);
      assert.deepEqual(row.input,before);
      for(const bad of [null,[],{},1,{...row.input,extra:true}]) assert.throws(()=>model.run(bad));
    }
  }
  const base=models.cloudlab.cases[0].input;
  for(const a of ['40',NaN,-1,1.5,1_000_001]) assert.throws(()=>models.cloudlab.run({...base,a}));
  assert.throws(()=>models.soc200.run({expected:[],received:Array(101).fill('x')}));
  assert.equal(models.ops.run({base:100,errors:1,canary:100,bad:2}),'promote');
  assert.equal(models.ops.run({base:100,errors:1,canary:100,bad:3}),'rollback');
  const show=execFileSync(process.execPath,['labs/academy/check.mjs','ir200','--show'],{encoding:'utf8'});
  assert.match(show,/Both boundaries/);
  // Student files are deliberately editable. Only check the runner's argument handling here.
  assert.equal(spawnSync(process.execPath,['labs/academy/check.mjs','constructor','--mine']).status,2);
});

test('an interrupted relay and a restored writer retain two effects and expose a missing intent',()=>{
  const trace=rehearse();
  assert.deepEqual(rehearse(),trace);
  assert.equal(trace.length,6);
  assert.equal(trace[0].rows[0].seats,2);
  assert.equal(trace[1].rows[0].seats,0);
  assert.equal(trace[2].effects,1);
  assert.equal(trace[2].rows[0].pending,1);
  assert.equal(trace[4].rows[1].orders,0);
  assert.deepEqual(trace.at(-1).rows,trace[3].rows);
  assert.equal(trace.at(-1).attempts,5);
  assert.equal(trace.at(-1).effects,2);
});

test('release rehearsal rejects changed bytes, stale tests, capacity, health and recovery failures',()=>{
  const rows=drill();
  assert.deepEqual(rows.filter(r=>r.decision==='promote').map(r=>r.scenario),['baseline']);
  assert.deepEqual(rows.map(r=>r.blockers),[[],['digest'],['revision'],['capacity'],['canary-wait'],
    ['canary-rollback'],['compatibility'],['restore','capacity','canary-incident']]);
});

test('all Academy courses are listed in the project index and catalog audit',()=>{
  for(const file of ['README.md','docs/catalog-audit.md']){
    const text=readFileSync(file,'utf8');
    for(const c of courses) assert.ok(text.includes(c.href+')'),c.href);
  }
});
