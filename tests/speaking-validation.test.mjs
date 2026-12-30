import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {speakingRows} from '../site/ielts/evidence-speaking.mjs';
import {compare,optimisticCeiling,parseSnapshot,scoreExtract} from '../scripts/validation/speaking.mjs';

test('the published Speaking extracts keep unmatched audio and missing predictions visible',()=>{
  assert.equal(speakingRows.length,12);
  assert.deepEqual(speakingRows.map(r=>r.reference),[5,5,6,6,6.5,7,7,7.5,8,8,8.5,9]);
  assert.deepEqual(speakingRows.filter(r=>r.part===2).map(r=>r.id),['S01','S05']);
  assert.equal(speakingRows.filter(r=>r.part===3).length,10);
  const unique=new Set();
  for(const row of speakingRows){
    assert.equal(new URL(row.url).hostname,'ielts.org');
    assert.match(row.id,/^S\d{2}$/);
    unique.add(row.id);
    assert.equal(row.score,null);
    for(const key of ['grammar','vocabulary']){
      assert.ok(row[key]>0&&row[key]<=9&&Number.isInteger(row[key]*2));
    }
    assert.deepEqual(Object.keys(row).sort(),
      ['grammar','id','part','reference','score','source','url','vocabulary']);
  }
  assert.equal(unique.size,12);
});

test('optimistic ceilings on the archived features are bounds only, never audio observations',()=>{
  assert.equal(optimisticCeiling({grammar:null,vocabulary:7}),null);
  const failures=speakingRows.filter(r=>r.reference>optimisticCeiling(r));
  assert.deepEqual(failures.map(r=>[r.id,optimisticCeiling(r)]),[['S10',7.5],['S11',8],['S12',8]]);
  assert.ok(speakingRows.every(r=>r.score===null));
});

test('extractor carries roles across wrapped turns and refuses changed snapshots',()=>{
  const dir=mkdtempSync(join(tmpdir(),'mastery-speaking-'));
  try{
    const file=join(dir,'fixture.html');
    const html='<h3>Band 7.5 | Example, Country</h3><p>Part 3: Local parks</p>'+
      '<div class="video-player__transcript-panel"><div>'+
        '<p><strong>Examiner:</strong> Where?</p><p>And why?</p>'+
        '<p><strong>Example:</strong> Near home.</p><p>Walk &amp; cycle.</p>'+
        '<p>Examiner: Really?</p><p>Example: Yes!</p>'+
      '</div></div><p>Unrelated annotation.</p>';
    writeFileSync(file,html);
    const rows=parseSnapshot(file);
    assert.deepEqual(rows,[{reference:7.5,part:3,prompt:'Where? And why? Really?',candidate:'Near home. Walk & cycle. Yes!'}]);
    assert.throws(()=>compare(file),/Changed source/);
    const reduced=scoreExtract(rows[0],0);
    assert.equal(reduced.score,null);
    assert.equal(reduced.vocabulary,null);
    assert.equal(reduced.grammar,null);
    assert.doesNotMatch(JSON.stringify(reduced),/home|Example|Country|Really/);
  }finally{rmSync(dir,{recursive:true,force:true});}
});

if(process.env.MASTERY_SPEAKING_HTML)test('reproduces all real published extracts locally',()=>{
  const {rows,clips}=compare(process.env.MASTERY_SPEAKING_HTML);
  assert.equal(clips,0);
  assert.deepEqual(rows,speakingRows);
});
