import test from 'node:test';
import assert from 'node:assert/strict';
import {assessWriting} from '../site/ielts/writing-feedback.mjs';
import {lessons} from '../site/ielts/lessons.mjs';
import {forms} from '../site/ielts/forms.mjs';

const example=week=>lessons.find(l=>l.skill==='writing'&&l.week===week);
const model=week=>example(week).solution.split(/\p{Script=Arabic}/u)[0].trim();
const request={
  track:'academic',task1:model(3),task2:model(8),
  prompts:[example(3).example,example(8).example]
};
const first=(task1,prompt,track='academic')=>assessWriting({task1,track,prompts:[prompt,'']}).tasks[0];
const prompt=(id,task)=>forms.find(f=>f.id===id).writing[task];
const allNotes=criterion=>[...criterion.observations,...criterion.actions].join(' ');

test('each local Writing result exposes four evidence-based criteria and uses double weight for the essay',()=>{
  const result=assessWriting(request);
  assert.deepEqual(result,assessWriting({...request}));
  assert.equal(result.tasks.length,2);
  for(const [i,t] of result.tasks.entries()){
    assert.deepEqual(t.criteria.map(c=>c.title),[i?'Task response':'Task achievement',
      'Coherence and cohesion','Lexical resource','Grammatical range and accuracy']);
    for(const c of t.criteria){
      assert.ok(c.score>=0&&c.score<=9&&Number.isInteger(c.score*2));
      assert.ok(c.observations.length&&c.actions.length);
      assert.ok([...c.observations,...c.actions].every(s=>typeof s==='string' && !s.includes('undefined')));
    }
    assert.equal(t.evidenceScore,Math.round(t.criteria.reduce((n,c)=>n+c.score,0)/2)/2);
    assert.ok(t.score>0&&t.score<=9&&Number.isInteger(2*t.score));
  }
  assert.match(result.limitations.join(' '),/تمرینی/);
  assert.match(result.limitations.join(' '),/بازبین انسانی/);

  const changed=assessWriting({...request,prompts:[request.prompts[0],prompt('b','task2')]});
  const [a,b]=changed.tasks.map(t=>t.score);
  assert.ok(a>b&&b<=4.5);
  assert.equal(changed.score,Math.round((a+2*b)*2/3)/2);
  assert.ok(changed.score<result.score);
  assert.match(allNotes(changed.tasks[1].criteria[0]),/shops/);
});

test('a blank, very short, repeated, prompt-only, or non-English response cannot produce a combined index',()=>{
  for(const task1 of ['',null,undefined,'The report shows some values.',request.prompts[0],
    'Overall the average share of trips made by bicycle was low. '.repeat(20),
    'این یک متن آزمایشی به زبان فارسی است. '.repeat(20),
    Array(50).fill('orange green purple ').join('')]){
    const x=assessWriting({...request,task1});
    assert.equal(x.score,null);
    assert.equal(x.tasks[0].score,null);
    assert.ok(x.tasks[0].criteria.every(c=>c.score===null));
    assert.ok(x.tasks[1].score>0);
  }
  assert.equal(assessWriting().score,null);
  assert.equal(assessWriting({...request,prompts:[]}).score,null);
  assert.equal(assessWriting({...request,task2:''}).score,null);
  assert.equal(assessWriting({...request,track:'missing'}).score,null);
  const partial=first(request.task1.split('\n\n').slice(0,2).join('\n\n'),request.prompts[0]);
  assert.ok(partial.score>0&&partial.score<assessWriting(request).tasks[0].score);
  assert.match(allNotes(partial.criteria[0]),/۱۵۰/);
});

test('academic reports distinguish table values from derived figures and detect a report on another subject',()=>{
  const report=first(request.task1,request.prompts[0]);
  const unrelated=first(request.task1,prompt('b','academic'));
  assert.ok(unrelated.score<=4.5&&report.score>unrelated.score);
  const sample='Overall, the automated line packed 1,800 boxes while manual packing produced 960. Electricity used rose to 153 kWh. The cost was probably 904 because a machine needed maintenance. The assisted line packed 1,400 boxes with seven workers on shift.';
  const feedback=first(sample,prompt('b','academic')).criteria[0];
  assert.match(allNotes(feedback),/۴ مقدار/);
  assert.match(allNotes(feedback),/904/);
  assert.match(allNotes(feedback),/probably/);
  assert.ok(!feedback.observations.some(s=>s.includes('در جدول نیستند')&&s.includes('1400')));
  const map='Two floor plans show the visitor centre.\nNorth | Office | Café\nSouth | Entrance | Shop';
  const answer='Overall, the office became a café in the north while the shop remained in the south. The entrance stayed next to the shop.';
  assert.doesNotMatch(allNotes(first(answer,map).criteria[0]),/عدد|درصد|محاسبه کن/);
  assert.match(allNotes(first(answer,map).criteria[0]),/north/);
});

test('letters use the requested opening and isolate missing bullet points and register warnings',()=>{
  const letter='Dear Sir or Madam,\n\nI am writing about our community study group. We booked a private room every Wednesday afternoon last term. Our members cannot leave work in time to attend at noon.\n\nCould we keep our original time? Alternatively, please move us to the smaller room upstairs.\n\nYours faithfully,\nRobin';
  const evidence=first(letter,prompt('a','general'),'general').criteria[0];
  assert.match(allNotes(evidence),/۳ از ۳/);
  assert.match(allNotes(evidence),/Alternatively/);
  const short=letter.split('Could we')[0].replace('Dear Sir or Madam,','Hey dude,');
  const change=first(short,prompt('a','general'),'general').criteria[0];
  assert.match(allNotes(change),/Dear Sir or Madam/);
  assert.match(allNotes(change),/Suggest two ways/);
  assert.match(allNotes(change),/لحن/);
  const personal=first('Dear Alex,\nI hereby recommend the youth hostel because it is quiet.\nBest wishes,\nJo',prompt('b','general'),'general').criteria[0];
  assert.match(allNotes(personal),/صمیمی/);
});

test('error corrections and evidence excerpts are grounded in the submitted draft',()=>{
  const error=' People is convinced that they should to discuss about these informations.';
  const changed=assessWriting({...request,task2:request.task2+error}).tasks[1];
  const clean=assessWriting(request).tasks[1];
  const [, ,vocab,grammar]=changed.criteria;
  assert.match(allNotes(vocab),/discuss about/);
  assert.match(allNotes(vocab),/pieces of information/);
  assert.match(allNotes(grammar),/People is/);
  assert.match(allNotes(grammar),/should to discuss/);
  assert.ok(grammar.score<clean.criteria[3].score&&vocab.score<clean.criteria[2].score);
  const oneBlock=assessWriting({...request,task2:request.task2.replaceAll('\n',' ')}).tasks[1];
  assert.ok(oneBlock.criteria[1].score<clean.criteria[1].score);
});

test('distinguishes cause and remedy, precise opinion, and missing parts of a personal request',()=>{
  const cause='Why are household items thrown away instead of repaired? What could be done to encourage repairs?';
  const score=(task2,prompt)=>assessWriting({...request,task2,prompts:[request.prompts[0],prompt]}).tasks[1].criteria[0];
  const withCause='Faulty household items often end up in bins because repairs cost more than new products. For instance, renting even a basic tool is expensive.';
  assert.match(allNotes(score(withCause,cause)),/برای راهکار/);
  const withRemedy=withCause+' A town could introduce a tool library that lends equipment free of charge.';
  assert.doesNotMatch(allNotes(score(withRemedy,cause)),/برای راهکار|شفافیت موضع/);
  const agreement=score('Students work in a local organisation. They learn in different ways.','Should students work in a local organisation? To what extent do you agree?');
  assert.match(allNotes(agreement),/میزان موافقت/);
  const requestLetter='Write to your neighbour.\n• Apologise and say what you will do about the loss.\nBegin “Dear Robin,”.';
  const response='Dear Robin,\nThank you for the tent. I am very sorry that the bag is missing.\nBest wishes,\nKai';
  const result=answer=>allNotes(first(answer,requestLetter,'general').criteria[0]);
  assert.match(result(response),/جبران خسارت/);
  assert.doesNotMatch(result(response.replace('Best wishes','I will replace it tomorrow.\nBest wishes')),/جبران خسارت/);
});
