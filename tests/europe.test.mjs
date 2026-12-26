import {starters,firstDay,greetings} from "../site/data/europe/letters.mjs";
import {seminars} from "../site/data/europe/seminars.mjs";
import test from 'node:test';
import {prompts,models,wordCount,edits} from '../site/data/europe/writing.mjs';
import assert from 'node:assert/strict';
import {languages,flemish} from '../site/data/europe/languages.mjs';
import {probes,reading,solutions} from '../site/data/europe/probes.mjs';
import {words} from '../site/data/europe/words.mjs';
import {levels} from '../site/data/europe/units.mjs';
import {destinations,checked} from '../site/data/europe/destinations.mjs';
import {bridges} from '../site/data/europe/bridges.mjs';
import {assessment,attempt,normalize,passed,queue,readEurope} from '../site/europe-state.mjs';
import {readState,emptyState,mergeState} from '../site/model.mjs';
import {resolveCurriculumRoute} from '../site/curriculum-router.mjs';

test('five language paths contain independent language content, dated exams and stable review IDs',()=>{
  assert.deepEqual(Object.keys(languages),['nl','sv','fr','de','nb']);
  assert.equal(flemish.length,5);
  for(const [lang,c] of Object.entries(languages)){
    assert.equal(new Set(c.lessons.map(i=>i.source)).size,24);
    assert.equal(c.path.length,5);
    for(const l of levels)assert.ok(c.lessons.some(i=>i.level===l));
    for(const item of c.lessons){
      assert.equal(item.gap.replace(' ___ ',item.answer),item.source);
      for(const text of [item.answer,item.rule,item.task,item.listen,item.change,item.gloss])assert.ok(text?.trim());
      assert.ok(item.answer.length<160);
    }
    assert.equal(words[lang].length,76);
    for(const w of words[lang]){
      assert.ok(w.hint&&w.word);
      const id=lang+'/w'+w.n;
      assert.ok(readEurope({[id]:attempt(null,w.word,w.word,checked,10)})[id].last.hit);
    }
    assert.equal(probes[lang].length,5);
    assert.equal(solutions[lang].length,4);
    assert.ok(reading[lang].length>170);
    assert.ok(probes[lang][4].length>300);
    assert.equal(resolveCurriculumRoute('academy/europe/'+lang+'/1').view,'practice');
  }
});
test('screening and bridge courses expose the intended public routes and keys',()=>{
  assert.deepEqual(Object.keys(destinations),['se','nl','be','no']);
  assert.deepEqual(destinations.be.languages,['nl','fr','de']);
  for(const c of Object.values(destinations)){
    assert.ok(c.steps.length>=3&&c.key&&c.question&&c.challenge);
    for(const [,href] of c.links)assert.equal(new URL(href).protocol,'https:');
    assert.ok(c.languages.every(l=>languages[l]));
  }
  assert.equal(Object.values(bridges).flatMap(c=>c.units).length,58);
  assert.equal(bridges.docker.units.length,11);
  for(const [key,c] of Object.entries(bridges))for(const [index,unit] of c.units.entries()){
    assert.ok(unit.length===4&&unit.every(Boolean));
    const id=key+'/'+(index+1);
    assert.ok(readEurope({[id]:{note:{at:8,text:'private practice',done:true}}})[id].note.done);
  }
});
test('misses, premature practice, due dates across the year and merged backups',()=>{
  assert.equal(normalize(" M’APPELLE "),normalize("m'appelle"));
  assert.notEqual(normalize('a'),normalize('å'));
  let a=attempt(null,'het','heet','2026-12-30',1);
  assert.equal(a.last.due,'2026-12-31');
  a=attempt(a,'heet','heet','2026-12-30',2);
  a=attempt(a,'heet','heet','2026-12-30',3);
  assert.equal(a.last.step,1);
  a=attempt(a,'heet','heet','2026-12-31',4);
  assert.equal(a.last.due,'2027-01-03');
  const old=emptyState(),recent=emptyState();
  old.europe['nl/1']=a;
  recent.europe['nl/1']={note:{at:8,text:'two examples and a correction',done:true}};
  const merged=mergeState(recent,readState(JSON.parse(JSON.stringify(old))));
  assert.deepEqual(merged.europe,mergeState(old,recent).europe);
  const row=merged.europe['nl/1'];
  assert.equal(row.miss.answer,'het');
  assert.equal(row.first.answer,'het');
  assert.equal(row.last.step,2);
  assert.equal(queue(languages.nl.lessons,'nl',merged.europe,'2027-01-02').completed.length,1);
  assert.equal(queue(languages.nl.lessons,'nl',merged.europe,'2027-01-03').due.length,1);
  assert.equal(attempt(row,'bad','heet','2027-01-03',9).last.due,'2027-01-04');
  assert.deepEqual(readEurope({'nl/0':row,'de/w77':row,'toString':row,'nl/test8':row}),{});
  assert.deepEqual(readState({...old,europe:null}).europe,{});
});
test('a weak skill cannot be averaged away, and a learner can recover after a failed baseline',()=>{
  const full=[3,3,3,3,3],weak=[3,3,1,3,3];
  assert.equal(passed(weak),false);
  const exam={date:'2026-12-24',at:1,text:'Independently explained a claim',marks:full};
  const early={...exam,date:'2026-12-30',at:2};
  const one={...exam,date:'2026-12-31',at:3};
  const two={...exam,date:'2027-01-07',at:4};
  assert.equal(assessment({exam,retest:early},one.date).passed,false);
  assert.equal(assessment({exam,retest:one},one.date).passed,true);
  const start=readEurope({'fr/test5':{exam:{...exam,marks:weak},retest:one}});
  assert.equal(assessment(start['fr/test5'],one.date).open,false);
  const final=readEurope(start,{'fr/test5':{retest:two}});
  assert.equal(assessment(final['fr/test5'],two.date).passed,true);
  assert.deepEqual(final['fr/test5'].exam.marks,weak);
});

test('writing workshops have a worked response in each level band and reversible word changes',()=>{
  assert.deepEqual(Object.keys(models),Object.keys(languages));
  assert.equal(prompts.length,levels.length);
  for(const [key,examples] of Object.entries(models)){
    assert.equal(examples.length,levels.length);
    for(const [k,text] of examples.entries()){
      const {min,max,task,check,change}=prompts[k];
      const count=wordCount(text);
      assert.ok(count>=min&&count<=max&&task&&check&&change,key+' '+k+' '+count);
      assert.equal(resolveCurriculumRoute('academy/europe/'+key+'/write'+(k+1)).view,'practice');
    }
  }
  assert.equal(wordCount('  l’école  quatre-vingts  ?  28  '),3);
  for(const [before,after] of [['a b a','b a b'],['','un mot'],['Hej du',''],['a','a'],[models.fr[4],models.nl[4]]]){
    const changes=edits(before,after);
    const keep=skip=>changes.filter(row=>row.op!==skip).map(row=>row.text).join(' ');
    assert.equal(keep('ins'),before.replace(/\s+/g,' '));
    assert.equal(keep('del'),after.replace(/\s+/g,' '));
  }
  assert.equal(edits('a '.repeat(1000),'b '.repeat(1000)),null);
});

test('long writing samples and reviewer notes restore separately without changing exam records',()=>{
  const one=emptyState(),two=emptyState();
  const note=(at,text)=>({note:{at,text}});
  one.europe={'fr/draft5':note(10,'x'.repeat(2700)),'fr/feedback5':note(12,'new')};
  two.europe={'fr/revision5':note(14,'rewritten'),'fr/feedback5':note(9,'old')};
  const result=mergeState(one,readState(JSON.parse(JSON.stringify(two))));
  assert.deepEqual(result.europe,mergeState(two,one).europe);
  assert.equal(result.europe['fr/feedback5'].note.text,'new');
  assert.equal(result.europe['fr/draft5'].note.text.length,2700);
  assert.equal(result.europe['fr/revision5'].note.text,'rewritten');
  assert.deepEqual(readEurope({'nl/draft0':note(10,'a'),'en/draft1':note(3,'b'),'nl/revision3':note(5,{})}),{});
  assert.equal(readEurope(result.europe,{'fr/draft5':note(20,'')})['fr/draft5'].note.text,'');
});

test('alphabet primers and project series use distinct validated journal IDs',()=>{
  for(const [id,start] of Object.entries(starters)){
    assert.ok(languages[id]&&start.spelling&&start.ask&&start.names&&start.meaning&&start.hint);
    assert.equal(new URL(start.source).protocol,'https:');
    assert.equal(start.audio.split(', ').length,['sv','nb'].includes(id)?29:26);
  }
  assert.equal(Object.keys(starters).length,5);
  assert.equal(new Set(firstDay.indexes).size,10);
  for(const lang of Object.keys(languages)){
    assert.equal(greetings[lang].length,5);
    assert.ok(firstDay.indexes.every(n=>n<=20&&words[lang][n-1]?.word));
  }
  for(const [id,count] of Object.entries({db16:16,design24:24,career48:8})){
    const series=seminars[id];
    assert.equal(series.units.length,count);
    assert.equal(new Set(series.units.map(u=>u[0])).size,count);
    assert.ok(series.units.every(row=>row.length===4&&row.every(s=>s.trim().length>0)));
    assert.ok(series.sources.every(([,url])=>new URL(url).protocol==='https:'));
    const note={at:12,text:'a trace and a changed constraint',done:true};
    const key=id+'/'+count;
    assert.deepEqual(readEurope({[key]:{note},[id+'/'+(count+1)]:{note},[id+'/0']:{note}}),{[key]:{note}});
  }
});
