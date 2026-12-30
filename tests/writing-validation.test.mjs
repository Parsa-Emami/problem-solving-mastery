import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {compare,digitalResponse,scoreTask,sources} from '../scripts/validation/writing.mjs';
import {checkExtra} from '../scripts/validation/extra-check.mjs';
import {writingCases} from '../scripts/validation/writing-cases.mjs';
import {reviewWriting} from '../site/ielts/writing-rubric.mjs';
import {writingRows,previousWriting,extraWriting} from '../site/ielts/evidence-writing.mjs';
import {assessWriting} from '../site/ielts/writing-feedback.mjs';

test('all distinct Writing samples retain their bands, provenance and prompt quality',()=>{
  assert.deepEqual(writingRows.map(r=>r.reference),[
    6,4,5.5,7.5,5.5,5,
    5,6,6,7,5,7,8.5,4,6.5,8.5,5.5,7.5,
    7,3,5.5,6,7,8,4,6,8.5
  ]);
  assert.equal(new Set(writingRows.map(r=>r.url)).size,27);
  assert.deepEqual(writingRows.filter(r=>r.approximate).map(r=>r.id),['W01','W02','W03','W04']);
  assert.equal(writingRows.filter(r=>r.manual).length,21);
  assert.equal(writingRows.filter(r=>r.score===null).length,0);
  const matched=writingRows.filter(r=>!r.approximate);
  for(const [track,n1,n2] of [['academic',7,5],['general',6,5]]){
    const rows=matched.filter(r=>r.track===track);
    assert.equal(rows.filter(r=>r.task===1).length,n1);
    assert.equal(rows.filter(r=>r.task===2).length,n2);
  }
  for(const [i,r] of writingRows.entries()){
    const key=i<4?'acd':i<6?'gtd':i<18?'ac':'gt';
    const fields=['id','source','task','track','reference','url','score'];
    if(i<4)fields.push('approximate');
    if(i>=6)fields.push('manual');
    assert.deepEqual(Object.keys(r).sort(),fields.sort());
    assert.equal(r.id,'W'+String(i+1).padStart(2,'0'));
    const start=r.source.match(/ p\.(\d+)/)[1];
    assert.equal(r.url,sources[key].url+'#page='+start);
    assert.match(r.source,/^IELTS\.org · (Academic|GT) [12][A-C]? · (paper|digital) p\.\d+(–\d+)? · (script|response) [A-D12]$/);
    assert.ok(r.score>=0&&r.score<=9&&Number.isInteger(r.score*2));
  }
  for(const page of [8,16])assert.ok(!writingRows.some(r=>r.url===sources.gt.url+'#page='+page));
});

test('PDF extraction separates the candidate from the examiner and fails on layout drift',()=>{
  const content='Sample Script A\n\nHello,\n\nFirst line\nwrap.\n\nB\n\nC\n\nD\n\nE\n\nAlias';
  const boundary='\nExaminer comment\nBand 4\nEvaluator';
  const extracted=digitalResponse('gtd',2,content+boundary);
  assert.equal(extracted,'Hello,\nFirst line wrap.\nB\nC\nD\nE\nCandidate');
  assert.throws(()=>digitalResponse('gtd',2,content),/boundary/);
  assert.throws(()=>digitalResponse('gtd',2,content+boundary+boundary),/boundary/);
  const academic='Candidate Response 2\nA\nB\nC\nD\nE\nF\nG\nH';
  assert.equal(digitalResponse('acd',3,academic+boundary),'A B\nC D E F\nG H');
  assert.throws(()=>digitalResponse('acd',3,academic+'\nI'+boundary),/boundaries/);
  const dir=mkdtempSync(join(tmpdir(),'mastery-writing-'));
  try{
    writeFileSync(join(dir,'acd.pdf'),'wrong file');
    assert.throws(()=>compare(dir),/changed PDF/);
  }finally{rmSync(dir,{recursive:true,force:true});}
});

test('per-task replay keeps abstentions, rejects label leakage and calls the production scorer',()=>{
  const prompt='Should residents plant more trees in local parks?';
  const answer=[
    'I believe residents should plant more trees in local parks because neighbourhoods need shade. In the summer people often stay away when the sun is strong.',
    'For example, two parks in our town host a weekly market. Families take the bus across town to visit the one where they can rest under a tree.',
    'Residents can share the costs and organise groups to water new plants. That way a small investment could benefit everyone in the neighbourhood.'
  ].join('\n');
  assert.equal(scoreTask('Too short.',prompt,'academic',2),null);
  assert.throws(()=>scoreTask('Examiner comment\nBand 8',prompt,'general',1),/non-candidate/);
  assert.throws(()=>scoreTask(answer,'','general',2),/invalid/);
  const expected=assessWriting({track:'general',task2:answer,prompts:['',prompt]});
  assert.equal(expected.score,null);
  assert.ok(Number.isFinite(expected.tasks[1].score));
  assert.equal(scoreTask(answer,prompt,'general',2),expected.tasks[1].score);
});

if(process.env.MASTERY_WRITING_DIR)test('replay local IELTS PDFs and compare each published observation',()=>{
  const manual=process.env.MASTERY_WRITING_MANUAL==='1';
  const rows=compare(process.env.MASTERY_WRITING_DIR,manual);
  assert.deepEqual(rows,writingRows.filter(r=>manual||!r.manual));
  for(const {answer,prompt,track,task,id} of writingCases(process.env.MASTERY_WRITING_DIR,manual)){
    const input={track,['task'+task]:answer,prompts:task===1?[prompt,'']:['',prompt]};
    assert.equal(reviewWriting(input).tasks[task-1].score,previousWriting[Number(id.slice(1))-1]);
  }
});

if(process.env.MASTERY_WRITING_EXTRA)test('five separate examiner-marked tasks use the same trained model',()=>{
  assert.deepEqual(checkExtra(process.env.MASTERY_WRITING_EXTRA),extraWriting);
});
