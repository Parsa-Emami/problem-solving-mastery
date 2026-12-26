import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {reviewAudit} from '../scripts/review-audit.mjs';
import {briefs,projects,readings,reviewBook,readingKeys} from '../site/data/reviews/index.mjs';
import {readReviews,reviewHref,evidenceKinds,reviewKinds,helpKinds,evidenceSummary,followDate,dueFollow} from '../site/review-state.mjs';
import {addDays} from '../site/data/calendar.mjs';
import {emptyState,mergeState,readState} from '../site/model.mjs';
import {normalizeAnswer} from '../site/transfer-state.mjs';
import {planWeek} from '../site/plan-model.mjs';
import {resolveCurriculumRoute} from '../site/curriculum-router.mjs';
import {practice} from '../labs/reviews/practice.mjs';
import {compare} from '../labs/reviews/check.mjs';
import {reference} from '../labs/reviews/reference.mjs';

test('40 distinct review assignments, worked examples and follow-ups map to eight rotating projects',()=>{
  const report=reviewAudit('2026-12-26');
  assert.deepEqual(report.totals,{areas:40,projects:8,cases:33,readings:34,books:8});
  assert.equal(report.deeperReview,'strategy');
  assert.deepEqual(Array.from({length:8},(_,n)=>reviewAudit(addDays('2026-12-26',n*7)).priorityAreas).flat().sort(),Object.keys(briefs).sort());
  const guide=readFileSync('docs/professional-reviews.md','utf8');
  const book=reviewBook().join('\n');
  for(const n of [0,2,3,4,5,6]) assert.equal(new Set(Object.values(briefs).map(row=>row[n])).size,40);
  for(const item of report.rows){
    const {key,review,project}=item;
    for(const href of [review,project]){
      assert.ok(guide.includes(href+')'),href);
      assert.equal(resolveCurriculumRoute(href.slice(1)).view,'practice');
    }
    for(const n of [0,2,3,4,5,6]) assert.ok(book.includes(briefs[key][n]));
    assert.ok(readingKeys(key).length>=2);
    for(const ref of item.refs){
      const row=readings[ref];
      assert.equal(row.length,5);
      assert.ok(row.every(s=>s.trim()&&book.includes(s)));
    }
  }
  assert.equal(reviewHref('__proto__'),'#academy/review');
  assert.throws(()=>reviewAudit('2026-02-31'));
});

test('each project checks distinct inputs and explanations, rejects mutated inputs and detects a nonrepeatable answer',async()=>{
  for(const [id,p] of Object.entries(projects)){
    assert.equal(p.keys.length,5);
    assert.equal(new Set(p.tests.map(t=>JSON.stringify(t[0]))).size,id==='strategy'?5:4);
    assert.equal(new Set(p.tests.map(t=>t[2])).size,p.tests.length);
    for(const [input,expected] of p.tests){
      assert.equal(normalizeAnswer(JSON.stringify(expected)),JSON.stringify(expected));
      await compare(reference[id],input,expected);
    }
  }
  await assert.rejects(compare(a=>{a.pop();return [1];},[1],[1]),/Changed input/);
  let i=0;
  await assert.rejects(compare(()=>[++i],[],[1]));
  const run=(...args)=>spawnSync(process.execPath,['labs/reviews/check.mjs',...args],{encoding:'utf8'});
  assert.equal(run('constructor','--show').status,2);
  assert.equal(run('strategy','--show').status,0);
  assert.equal(run('all','--reference').status,0);
  assert.equal(run('product','--show','extra').status,2);
});

test('beyond the fixtures, edge cases preserve the documented business invariants',()=>{
  assert.deepEqual(reference.strategy([0,[[1,8,0]]]),[0,0,[]]);
  assert.deepEqual(reference.migration([4,4,[],[[1,9]]]),[4,[],[],1]);
  assert.deepEqual(reference.product([7,2,[[7,3,0,5],[7,3,2,5],[7,3,2,5]]]),[1,[5],[0,2]]);
  assert.deepEqual(reference.platform([5,[4,4],2,1,[[0,8],[-1,1]]]),[7,0,3,0]);
  for(let n=0;n<65;n++){
    const [out,queue,lost]=reference.platform([5,[4,4],2,1,[[0,n],[-1,1]]]);
    assert.equal(out+queue+lost,n+2);
  }
  assert.deepEqual(reference.assurance([3,[],[3],[3],[]]),[[],[],[],0]);
  assert.deepEqual(reference.incident([7,[5],[5],[[5,8]],7]),[0,[5],[],1]);
  assert.deepEqual(reference.continuity([255,[1,2],[[1,[0,255],1],[1,[0,256],1],[2,[0,255],0]]]),[[],[2],[1]]);
  assert.deepEqual(reference.evaluation([2,4,[[1,0,1,1,1],[1,1,1,1,1]]]),[[],4,2,-1,0]);
});

test('the eight generated case families agree with independent calculations across seeds and wraparound',async()=>{
  for(const id of Object.keys(projects)){
    const seen=new Set();
    for(const n of [...Array.from({length:100},(_,i)=>i),0xffffffff]){
      const [input,expected]=practice(id,n);
      assert.deepEqual(practice(id,n),[input,expected]);
      await compare(reference[id],input,expected);
      seen.add(JSON.stringify(input));
    }
    assert.ok(seen.size>80,id);
  }
  assert.throws(()=>practice('__proto__',1));
  assert.throws(()=>practice('product',-1));
  const run=(...args)=>spawnSync(process.execPath,['labs/reviews/practice.mjs',...args],{encoding:'utf8'});
  assert.equal(run('constructor','2','--show').status,2);
  assert.equal(run('all','0','--mine','1001').status,2);
  assert.match(run('migration','4294967295','--show','2').stdout,/seed 0 /);
});

const at=Date.parse('2026-12-21T20:31:00Z');
const base={at,kind:evidenceKinds[0],help:helpKinds[0],artifact:'Run locally',measure:'Tested 300 rows',decision:'Retain the old reader',limit:'Synthetic inputs'};
const peer={at:at+10,parent:at,kind:reviewKinds[1],challenge:'Another replay',response:'New test added'};
const follow={at:Date.parse('2027-01-20T20:30:00Z'),parent:at,observation:'Two more sample runs',impact:'No external adoption'};

test('professional evidence round trips, rejects premature follow-ups and preserves sibling edits from the same experiment',()=>{
  assert.equal(followDate(base),'2027-01-21');
  assert.equal(dueFollow({base},'2027-01-20'),false);
  assert.equal(dueFollow({base},'2027-01-21'),true);
  assert.equal(dueFollow({base,follow},'2027-01-21'),false);
  assert.match(evidenceSummary({base},'2027-01-21'),/Assisted.*Review open.*due/);
  const a=emptyState(),b=emptyState();
  a.professional={craft:{base,peer}};
  b.professional={craft:{base,follow}};
  const merged=mergeState(a,b);
  assert.deepEqual(merged.professional,{craft:{base,peer,follow}});
  assert.deepEqual(readState(JSON.parse(JSON.stringify(merged))).professional,merged.professional);
  assert.deepEqual(mergeState(b,a).professional,merged.professional);
  assert.deepEqual(readReviews({craft:{base,peer:{...peer,parent:1},follow:{...follow,at:follow.at-1}}}),{craft:{base}});
  const later={...base,at:at+50,help:helpKinds[1]};
  assert.deepEqual(readReviews(merged.professional,{craft:{base:later,peer,follow}}),{craft:{base:later}});
  assert.deepEqual(readReviews({unknown:{base},node:{base:{...base,limit:'x'.repeat(701)}},ops:{base:{...base,help:'verified'}}}),{});
  assert.deepEqual(readState({...a,professional:undefined}).professional,{});
  assert.deepEqual(merged.engineering,{});
});

test('weekly plan offers one 15-minute observation per due area, including the combined quarter',async()=>{
  const state=emptyState();
  state.professional={craft:{base},architecture:{base},fullstack:{base,follow}};
  for(const [main,key] of [['craft','craft'],['q1','architecture']]){
    const week=await planWeek({main,minutes:60,days:[0,1,2,3,4,5,6]},state,'2027-01-19');
    const due=week.flatMap(d=>d.blocks.filter(b=>b.href.startsWith('#academy/review/')).map(b=>[d.date,b.href,b.minutes]));
    assert.deepEqual(due,[['2027-01-21',reviewHref(key),15]]);
  }
});
