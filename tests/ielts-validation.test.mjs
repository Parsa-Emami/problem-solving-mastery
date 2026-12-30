import test from 'node:test';
import assert from 'node:assert/strict';
import {forms} from '../site/ielts/forms.mjs';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {grade,words} from '../site/ielts/model.mjs';
import {partsFor,edition,priorEdition} from '../site/ielts/editions.mjs';
import {writingRows,previousWriting,extraWriting} from '../site/ielts/evidence-writing.mjs';
import {speakingRows} from '../site/ielts/evidence-speaking.mjs';
import {agreement,benchmarks,featureOrder,gap} from '../site/ielts/validation.mjs';

test('a scoring change requires checking whether the published comparison still applies',()=>{
  const measured={
    writing:'93436e0b9ff2638a06e49af07b2c065b11b519c7fbace1d122cb5d57193d17a5',
    speaking:'a1ef455caf6a71f9d6177c910fb347cd5328b19d8a7cd24f79a346f4651665ec'
  };
  for(const [skill,digest] of Object.entries(measured)){
    const files=skill==='writing'
      ?['writing-rubric','writing-feedback','writing-features','writing-estimator','writing-lexicon','writing-lookup']
      :['speaking-feedback','speech-melody'];
    const source=files.map(name=>readFileSync(new URL('../site/ielts/'+name+'.mjs',import.meta.url),'utf8')
      .replaceAll('\r\n','\n')).join('\n')+(skill==='writing'?String(words):'');
    assert.equal(createHash('sha256').update(source).digest('hex'),digest,
      'Review the '+skill+' evidence and replay affected cases before updating its fingerprint.');
  }
});

test('agreement is conditional on a score and cannot convert abstentions into zero error',()=>{
  const primary=writingRows.filter(r=>!r.approximate);
  assert.deepEqual(agreement(primary),{
    total:23,scored:23,abstained:0,withinHalf:12,exact:6,high:5,low:12,
    mae:19/23,bias:-11/23,max:2,rmse:Math.sqrt(26/23)
  });
  assert.equal(agreement(writingRows).mae,22.5/27);
  assert.equal(agreement(writingRows.map((r,i)=>({...r,score:previousWriting[i]})).filter(r=>!r.approximate)).mae,37.5/23);
  assert.deepEqual(extraWriting.map(r=>r.reference),[5,6,5,7,6.5]);
  assert.equal(agreement(extraWriting).mae,.5);
  assert.equal(agreement(extraWriting.map(r=>({...r,score:r.before}))).mae,2.2);
  const total=agreement([...primary,...extraWriting]);
  assert.equal(total.scored,28);
  assert.equal(total.withinHalf,15);
  assert.equal(total.mae,21.5/28);
  const none=agreement(speakingRows);
  assert.equal(none.abstained,12);
  assert.equal(none.scored,0);
  for(const k of ['mae','bias','max','rmse'])assert.equal(none[k],null);
  const partial=agreement([primary[0],{...primary[1],score:null}]);
  assert.equal(partial.mae,Math.abs(primary[0].reference-primary[0].score));
  assert.equal(partial.scored,1);
  assert.equal(partial.total,2);
  assert.equal(agreement([]).mae,null);
  for(const bad of [undefined,NaN,4.25,-1,9.5,'6',false]){
    assert.throws(()=>agreement([{...primary[0],score:bad}]));
    assert.throws(()=>agreement([{...primary[0],reference:bad}]));
  }
  assert.throws(()=>agreement([primary[0],primary[0]]));
  assert.deepEqual(featureOrder(speakingRows,'vocabulary'),{ordered:40,same:13,reversed:9,pairs:62});
  assert.deepEqual(featureOrder(speakingRows,'grammar'),{ordered:40,same:9,reversed:13,pairs:62});
  assert.equal(featureOrder(speakingRows,'score').pairs,0);
});

test('published marks are isolated reference points with no inferred boundaries',()=>{
  const points=(skill,track)=>benchmarks(skill,track).map(r=>[r.band,r.marks]);
  assert.deepEqual(points('listening','general'),[[5,16],[6,23],[7,30],[8,35]]);
  assert.deepEqual(points('listening','general'),points('listening','academic'));
  assert.deepEqual(points('reading','academic'),[[5,15],[6,23],[7,30],[8,35]]);
  assert.deepEqual(points('reading','general'),[[4,15],[5,23],[6,30],[7,35]]);
  assert.equal(gap('reading','general',7,30),-5);
  assert.equal(gap('reading','academic',7,30),0);
  assert.equal(gap('listening','general',5,40),24);
  for(const band of [6.5,8,9,'7'])assert.equal(gap('reading','general',band,30),null);
  for(const raw of [null,-1,.5,41,'35'])assert.equal(gap('reading','general',7,raw),null);
  assert.deepEqual(points('writing','academic'),[]);
  assert.deepEqual(points('reading','toString'),[]);
});

test('all editions retain their own keys on resumption, scoring and review',()=>{
  const keys=parts=>parts.flatMap(p=>p.questions.map(q=>q.answer[0]));
  let variants=0;
  for(const [index,f] of forms.entries()){
    const old={skill:'listening',track:'academic',id:'1'};
    const recorded={...old,programme:2};
    const current={...recorded,edition};
    assert.equal(partsFor(f,old),f.original);
    assert.equal(partsFor(f,recorded),f.firstRelease);
    assert.equal(partsFor(f,current),f.listening);
    assert.equal(partsFor(f,{skill:'listening'}),f.listening);
    assert.equal(priorEdition(current),false);
    assert.equal(priorEdition(recorded),true);
    assert.equal(partsFor(f,{...old,skill:'reading'}),f.firstAcademic);
    assert.equal(partsFor(f,{...current,skill:'reading'}),f.academic);
    assert.equal(partsFor(f,{...old,skill:'reading',track:'general'}),f.general);
    for(const parts of [f.original,f.firstRelease,f.listening,f.firstAcademic,f.academic,f.general]){
      assert.equal(grade(parts,keys(parts)).correct,40);
    }
    const toRecall=[11,8,10,11][index], toSelection=[3,2,3,3][index];
    const revised=toRecall+toSelection;
    assert.equal(grade(f.listening,keys(f.firstRelease)).correct,40-revised);
    assert.equal(grade(f.firstRelease,keys(f.listening)).correct,40-revised);
    let recall=0,selection=0;
    for(const [i,p] of f.listening.entries()){
      const before=f.firstRelease[i];
      assert.deepEqual(p.audio,before.audio);
      assert.equal(p.script,before.script);
      for(const [j,q] of p.questions.entries()){
        const prior=before.questions[j];
        if(q.prompt===prior.prompt){assert.deepEqual(q,prior);continue;}
        for(const value of q.answer){
          const answers=keys(f.listening);
          answers[10*i+j]=value;
          assert.equal(grade(f.listening,answers).correct,40,q.prompt);
          variants++;
        }
        if(q.options){
          selection++;
          assert.equal(prior.options,undefined);
          assert.equal(q.options.length,3);
          assert.ok(q.options.some(o=>o.startsWith(q.answer[0]+' ')));
        }else{
          recall++;
          assert.ok(prior.options||/ONE LETTER/.test(prior.prompt));
          const spoken=p.script.toLowerCase().replaceAll(' dot ','.');
          assert.ok(q.answer.some(a=>spoken.includes(a.toLowerCase())),q.prompt);
        }
        assert.match(q.why,/^\[\d\d:\d\d\] /);
      }
    }
    assert.deepEqual([recall,selection],[toRecall,toSelection]);
  }
  assert.equal(variants,55);
});

test('matched pilot refuses band substitutions, mixed editions, repeats and identifying fields',async()=>{
  const {pilot}=await import('../scripts/validation/paired.mjs');
  const empty=pilot([]).results;
  assert.equal(empty.length,12);
  assert.ok(empty.every(g=>!g.n&&g.status==='no-pairs'&&g.meanDifference===null&&g.standardError===null));
  // Arithmetic fixtures only. These never enter the public report.
  const row={participant:1,form:'a',skill:'listening',track:'shared',edition,
    mock:32,reference:30,first:'mock',timed:true,fresh:true,verified:true};
  assert.throws(()=>pilot([row,row]));
  for(const bad of [{edition:null},{fresh:false},{timed:false},{verified:false},{participant:'name'},
    {track:'general'},{skill:'speaking'},{reference:7.5},{officialBand:8},{mock:-1},{mock:41},{email:''}])
    assert.throws(()=>pilot([{...row,...bad}]));
  const {results}=pilot([row,{...row,participant:2,first:'reference',mock:26},
    {...row,skill:'reading',track:'general'}]);
  const [listening,academic,general]=results;
  assert.equal(listening.status,'descriptive-only');
  assert.equal(listening.meanDifference,-1);
  assert.equal(listening.meanAbsoluteDifference,3);
  assert.equal(listening.standardError,3);
  assert.deepEqual(listening.order.map(o=>o.meanDifference),[2,-4]);
  assert.equal(academic.n,0);
  assert.equal(general.status,'single-order');
  assert.equal(general.standardError,null);
});
