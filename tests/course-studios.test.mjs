import test from 'node:test';
import assert from 'node:assert/strict';
import {studios} from '../site/guide/studios.mjs';
import {focusAreas} from '../site/plan-state.mjs';
import {supported} from '../site/guide/retention.mjs';
import {courses} from '../site/guide/catalog.mjs';

const entries=Object.entries(studios);
const answer=id=>studios[id].choices[studios[id].correct];
const numeral=value=>String(value).replace(/\d/g,d=>'۰۱۲۳۴۵۶۷۸۹'[Number(d)]);

test('every planner area, catalog course and cross-language practice has a durable exercise key',()=>{
  const expected=new Set([...Object.keys(focusAreas),'academy','security','security-lab','languages','ielts','nl','sv','fr','de','nb']);
  const keys=new Set(Object.keys(studios));
  assert.equal(keys.size,51);
  assert.deepEqual(keys,expected);
  assert.deepEqual(keys,supported);
  assert.deepEqual(keys,new Set([...courses.map(c=>c.id),'languages']));
});

test('applied units offer original evidence tasks and misconception-specific feedback for every option',()=>{
  for(const name of ['title','scenario','question','steps','evidence','explanations']){
    const strings=entries.flatMap(([,item])=>item[name]);
    assert.equal(new Set(strings).size,strings.length,'repeated '+name);
    assert.ok(strings.every(text=>text.trim().length>12&&!/[\u202a-\u202e\u2066-\u2069]/u.test(text)),name);
  }
  for(const [id,item] of entries){
    assert.match(item.question,id==='security-lab' ? /\?$/ : /؟$/,id);
    if(id==='security-lab') assert.doesNotMatch(JSON.stringify(item),/\p{Script=Arabic}/u,id);
    assert.equal(item.steps.length,2,id);
    assert.equal(item.evidence.length,2,id);
    assert.equal(item.choices.length,3,id);
    assert.equal(item.explanations.length,item.choices.length,id);
    assert.equal(new Set(item.choices.map(c=>c.trim().toLowerCase())).size,item.choices.length,id);
    assert.ok(Number.isInteger(item.correct)&&answer(id)?.trim().length,id);
    assert.ok(item.sources.length>0,id);
    for(const [label,href] of item.sources){
      const url=new URL(href);
      assert.equal(url.protocol,'https:',id);
      assert.equal(url.username+url.password,'',id);
      assert.ok(label.trim()&&url.hostname&&url.pathname!=='/',id);
    }
  }
});

test('capacity, latency, recovery and alert arithmetic agree with the displayed answers',()=>{
  const events=[2,5,5,9,9,12];
  assert.equal(answer('mastery-24'),['صفر','یک','دو','سه'][events.filter(x=>x>=5&&x<9).length]);
  assert.equal(answer('interview-90'),numeral([7,2,9,9,4].sort((a,b)=>b-a)[2]));
  assert.equal(answer('principal-90').includes(numeral((1000-860)*100/1000)+'٪'),true);
  assert.equal(answer('reverse-90'),numeral(Buffer.from([0x4d,0x4c,2,1]).readUInt16LE(2)));
  assert.equal(answer('design'),numeral(2400/(120-80)));
  assert.equal(answer('craft'),numeral(10+Math.max(40,70)+20));
  assert.equal(answer('ops'),numeral(6/100*100)+'٪');
  assert.equal(answer('cloudlab'),numeral(Math.ceil(900*1.2/(3-1))));
  assert.equal(answer('security'),numeral(9/12*100)+'٪');
  assert.ok(answer('security-lab').includes((8/10*100)+'%'));
  assert.equal(answer('patch'),numeral(92-85));
  assert.equal(answer('th200'),numeral((40-25)*4));
  const at=(h,m)=>60*h+m;
  const recovery=at(14,25)-at(14,0)<=30;
  const freshness=at(14,0)-at(13,52)<=5;
  assert.deepEqual([recovery,freshness],[true,false]);
  assert.equal(answer('ir200'),'فقط زمان بازگشت');
});

test('paired-language prompts preserve each commitment and the IELTS comparison is supported by both series',()=>{
  for(const [id,pattern] of Object.entries({
    nl:/Donderdag om 14\.30/,de:/Nur der Entwurf/,fr:/vendredi à 10 h.*le lien/,nb:/08\.05/,
    sv:/inte testad än/,languages:/چهارشنبه.*سه‌شنبه/
  })) assert.match(answer(id),pattern,id);
  const differences=[35,30,25].map((value,i)=>value-[12,18,24][i]);
  assert.deepEqual(differences,[23,12,1]);
  assert.match(answer('ielts'),/converged.*City B still slightly ahead/);
  assert.ok(studios.ielts.sources.every(([,href])=>new URL(href).hostname==='ielts.org'));
});
