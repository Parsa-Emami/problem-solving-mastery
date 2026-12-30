import test from 'node:test';
import assert from 'node:assert/strict';
import {forms} from '../site/ielts/forms.mjs';
import {deepen} from '../site/ielts/reading-depth.mjs';
import {formProfile,passageMetrics,sampleProfiles,additionalReading,referenceListening} from '../site/ielts/form-profile.mjs';
import {grade,words} from '../site/ielts/model.mjs';
import {programme} from '../site/ielts/listening-session.mjs';

const sum=values=>values.reduce((a,b)=>a+b,0);

test('profiles measure each current booklet, share listening and exclude archived questions',()=>{
  assert.equal(forms.length,4);
  for(const form of forms){
    const academic=formProfile(form,'academic');
    const general=formProfile(form,'general');
    assert.deepEqual(academic.listening,general.listening);
    assert.deepEqual(academic.speaking,general.speaking);
    for(const {reading,track,id,writing,speaking,checks,aligned} of [academic,general]){
      assert.equal(id,form.id);
      assert.equal(aligned,true,JSON.stringify(checks));
      assert.equal(reading.words,words(form[track].map(p=>p.title+'\n'+p.text).join('\n')));
      assert.equal(reading.words,sum(reading.sectionWords));
      assert.equal(reading.deltaWords,reading.words-sampleProfiles[track].words);
      assert.equal(reading.sections,3);
      assert.equal(reading.questions,40);
      assert.equal(sum(Object.values(reading.types)),40);
      assert.deepEqual(writing.minimumWords,[150,250]);
      assert.equal(writing.task1,track==='general'?'letter':id==='d'?'plan':'table');
      assert.equal(speaking.questions.length,3);
      assert.ok(speaking.questions.every(n=>n>0));
    }
    const {listening:l}=academic;
    const intervals=programme(form.listening);
    assert.equal(l.seconds,intervals.at(-1).end);
    assert.equal(l.audioSeconds,Math.round(sum(intervals.filter(p=>p.type==='speech').map(p=>p.end-p.start))));
    assert.deepEqual(l.counts,[10,10,10,10]);
    assert.equal(sum(Object.values(l.types)),40);
    assert.equal(l.types.selection,form.listening.flatMap(p=>p.questions).filter(q=>q.options?.length||/ONE LETTER/.test(q.prompt)).length);
    assert.equal(l.deltaSelections,l.types.selection-sampleProfiles.listening.types.selection);
    assert.equal(l.partWpm.length,4);
    assert.equal(sum(l.selection),l.types.selection);
    assert.equal(l.selection[0],0);
    assert.equal(l.types.selection,16);
    assert.equal(l.types.response,24);
    assert.ok(l.partWpm.every(n=>n>0));
  }
});

test('foil edits change measured diagnostics without grading an exam or rewriting the form',()=>{
  const source=forms[0];
  const f=structuredClone(source);
  f.listening[0].script='[00:09] A  Short answer.\n[00:14] B  An answer.';
  f.listening[0].audio.seconds=60;
  f.listening[0].questions.pop();
  f.academic[0].text='';
  f.writing.task2='Discuss.';
  f.speaking.pop();
  const p=formProfile(f,'academic');
  assert.equal(p.listening.partWpm[0],4);
  assert.equal(p.reading.withinRange,false);
  assert.equal(p.aligned,false);
  assert.deepEqual(p.checks,{reading:false,listening:false,writing:false,speaking:false});
  assert.equal(formProfile(source,'academic').aligned,true);
  assert.throws(()=>formProfile(source,'invalid'),RangeError);
  f.listening[0].audio.seconds=0;
  assert.throws(()=>formProfile(f,'academic'),RangeError);
});

test('reference aggregates conserve 40 keyed positions and independently counted reading sections',()=>{
  for(const sample of Object.values(sampleProfiles))assert.equal(sum(Object.values(sample.types)),40);
  assert.deepEqual(referenceListening.map(r=>sum(r.selection)),[16,14,20]);
  assert.ok(referenceListening.every(r=>r.selection[0]===0));
  const second=additionalReading.academic;
  assert.equal(sum(Object.values(second.types)),40);
  assert.equal(sum(second.sectionWords),second.words);
  assert.equal(second.words,2343);
  for(const f of forms){
    const n=formProfile(f,'academic').reading.words;
    assert.ok(second.words<n&&n<sampleProfiles.academic.words);
  }
  for(const key of ['academic','general']){
    const sample=sampleProfiles[key];
    assert.equal(sum(sample.sectionWords),sample.words);
    assert.ok(sample.longWords>0&&sample.longWords<sample.words);
  }
  assert.deepEqual(passageMetrics("a long-term project, engineer’s fieldwork 12345678"),{words:6,longWords:3});
  assert.deepEqual(passageMetrics(''),{words:0,longWords:0});
});

test('Academic revision increases workload across twelve passages, retains labels and isolates historical keys',()=>{
  const expected={
    a:[2216,2523,463,9,'B','transparent sheet','opposite directions'],
    b:[2215,2535,506,8,'D','circuit closed','unbroken'],
    c:[2256,2548,410,12,'A','unchanging relief','lighting'],
    d:[2220,2537,459,9,'C','areas revealed','viewing strategy']
  };
  for(const f of forms){
    const [oldCount,newCount,longWords,changed,key,clue,inference]=expected[f.id];
    const backup=structuredClone(f.firstAcademic);
    const revised=deepen(f.id,f.firstAcademic);
    assert.deepEqual(f.academic,revised);
    assert.deepEqual(f.firstAcademic,backup);
    const prior=formProfile({...f,academic:backup,listening:f.firstRelease},'academic');
    const after=formProfile({...f,academic:revised},'academic');
    assert.equal(prior.reading.words,oldCount);
    assert.equal(after.reading.words,newCount);
    assert.equal(after.reading.longWords,longWords);
    assert.ok(newCount>=2500&&newCount<=2600);
    assert.ok(Math.abs(after.reading.deltaWords)<Math.abs(prior.reading.deltaWords));
    assert.ok(prior.listening.deltaSelections>0);
    assert.equal(after.listening.deltaSelections,0);
    for(const [section,part] of revised.entries()){
      const old=backup[section];
      assert.equal(part.title,old.title);
      assert.ok(words(part.text)>words(old.text));
      assert.deepEqual(part.text.match(/^[A-Z]$/gm),old.text.match(/^[A-Z]$/gm));
      assert.equal(part.questions.length,old.questions.length);
      for(const [index,q] of part.questions.entries()){
        if(section===1&&index===changed){
          assert.ok(part.text.includes(clue)&&!old.text.includes(clue));
          assert.notEqual(q.prompt,old.questions[index].prompt);
          assert.notEqual(q.why,old.questions[index].why);
          assert.deepEqual(q.answer,[key]);
          assert.ok(q.options.find(option=>option.startsWith(key+' ')).includes(inference));
        }else assert.deepEqual(q,old.questions[index]);
      }
    }
    const solve=parts=>parts.flatMap(p=>p.questions.map(q=>q.answer[0]));
    assert.equal(grade(backup,solve(backup)).correct,40);
    assert.equal(grade(revised,solve(revised)).correct,40);
    assert.equal(grade(revised,solve(backup)).correct,39);
    assert.throws(()=>deepen(f.id,revised),/anchor/);
    revised[1].questions[changed].options[0]='mutated';
    revised[0].questions[0].answer[0]='mutated';
    assert.deepEqual(f.firstAcademic,backup);
    assert.notEqual(deepen(f.id,backup)[1].questions[changed].options[0],'mutated');
  }
  assert.throws(()=>deepen('other',[]),/Unknown/);
});
