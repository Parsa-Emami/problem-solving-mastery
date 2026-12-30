import test from 'node:test';
import {readFileSync,readdirSync} from 'node:fs';
import {sources} from '../site/ielts/audio-sources.mjs';
import assert from 'node:assert/strict';
import {lessons,resources} from '../site/ielts/lessons.mjs';
import {checkpoints,practice} from '../site/ielts/plan.mjs';
import {forms} from '../site/ielts/forms.mjs';
import {repairPlan,recentBands,clock,words,grade,overall,keyOf,optionValue,skills,recall,rubric} from '../site/ielts/model.mjs';

test('12 complete weeks, with a different attempt, worked answer, transfer and independent checkpoint',()=>{
  assert.equal(lessons.length,48);
  assert.equal(new Set(checkpoints).size,12);
  for(let week=1;week<=12;week++) {
    assert.deepEqual(lessons.filter(l=>l.week===week).map(l=>l.skill),Object.keys(skills));
  }
  for(const key of ['title','teach','example','task','solution','transfer']) {
    const fields=lessons.map(l=>l[key].trim());
    assert.ok(fields.every(Boolean));
    assert.equal(new Set(fields).size,48,key);
  }
  const urls=[...resources.map(r=>r.url),...practice.map(a=>a[1])];
  assert.ok(urls.length>=16);
  assert.equal(new Set(urls).size,urls.length);
  for(const url of urls) {
    assert.match(new URL(url).hostname,/(^|\.)(ielts\.org|cambridge\.org|britishcouncil\.org|idp\.com)$/);
  }
  for(const l of lessons.filter(l=>l.skill==='listening')) assert.doesNotMatch(l.example,/\p{Script=Arabic}/u);
  for(const [week,minimum] of [[3,150],[4,150],[8,250]]){
    const text=lessons.find(l=>keyOf(l)===week+'/writing').solution;
    assert.ok(words(text.split(/\p{Script=Arabic}/u)[0])>=minimum);
  }
});

test('four forms with 480 distinct keyed questions and complete productive tasks',()=>{
  assert.deepEqual(forms.map(f=>f.id),['a','b','c','d']);
  const prompts=new Set(),reasons=new Set();
  for(const category of ['academic','general','task2']){
    assert.equal(new Set(forms.map(f=>f.writing[category])).size,4);
  }
  assert.equal(new Set(forms.flatMap(f=>f.speaking)).size,12);
  for(const f of forms) {
    assert.equal(f.speaking.length,3);
    assert.ok(f.speaking.every(t=>t.length>140));
    assert.match(f.writing.general,/Dear /);
    assert.equal(f.writing.general.split('•').length,4);
    const table=f.writing.academic.split('\n').filter(row=>row.includes('|'));
    assert.ok(table.length>2 && table.every(row=>row.split('|').length===table[0].split('|').length));
    assert.match(f.writing.academic,/\|/);
    assert.match(f.writing.task2,/250/);
    assert.deepEqual(f.listening.map(p=>p.questions.length),[10,10,10,10]);
    for(const type of ['listening','academic','general']) {
      const sections=f[type];
      assert.ok(sections.every(p=>p.title&&(p.script||p.text)));
      const length=words(sections.map(p=>p.script||p.text).join(' '));
      if(type!=='listening'){
        assert.equal(sections.length,3);
        assert.ok(length>=2150 && length<=(type==='academic'?2750:2375),type+' '+length);
      } else assert.ok(length>1800);
      const questions=sections.flatMap(p=>p.questions);
      assert.equal(questions.length,40);
      for(const q of questions) {
        assert.ok(q.prompt&&q.why);
        prompts.add(q.prompt);
        reasons.add(q.why);
        assert.ok(q.answer.length && q.answer.every(a=>a.trim()));
        if(q.options){
          const labels=q.options.map(optionValue);
          assert.equal(new Set(labels).size,q.options.length);
          assert.ok(q.answer.every(a=>labels.includes(a)),q.prompt);
        }
      }
      const blanks=grade(sections,[]);
      assert.equal(blanks.empty,40);
      assert.equal(blanks.correct,0);
      assert.equal(grade(sections,questions.map(q=>'  '+q.answer.at(-1).toUpperCase()+'  ')).correct,40);
      assert.equal(grade(sections,questions.map(q=>q.answer[0]+' more')).correct,0);
      assert.equal(grade(sections,questions.map(q=>q.answer[0])).correct,40);
    }
  }
  assert.equal(prompts.size,480);
  assert.equal(reasons.size,480);
});

test('overall uses four real half bands and rounds quarter boundaries, never raw marks',()=>{
  for(const [scores,result] of [[[6.5,6.5,5,7],6.5],[[4,3.5,4,4],4],[[6.5,6.5,5.5,6],6],
      [[9,9,8.5,8.5],9],[[9,9,8.5,8],8.5],[[0,0,0,0],0]]) assert.equal(overall(scores),result);
  for(const invalid of [[9,9,9],[9,9,9,null],[9,9,9,'8'],[9,9,9,8.1],[9,9,9,-1],[9,9,9,39]]) assert.equal(overall(invalid),null);
  assert.equal(rubric('speaking').length,4);
  assert.notEqual(rubric('writing','general')[0][1],rubric('writing','academic')[0][1]);
  assert.equal(words("Don't double-count 24-hour tickets!"),4);
  assert.equal(clock(3600),'60:00');
  assert.equal(clock(-1),'00:00');
  assert.equal(clock(1.25),'00:02');
  assert.equal(recall({stage:3},false),0);
  assert.equal(recall({stage:3},true),4);
});

test('three-result comparison is route-specific and excludes repeated forms, self-assessment and untimed practice',()=>{
  const valid={track:'academic',scores:[9,8.5,8,7],sourceType:'practice',fresh:true,timed:true};
  const records=[{...valid,label:'A'},{...valid,label:' a '},{...valid,label:'B',fresh:false},
    {...valid,label:'C',sourceType:'self'},{...valid,label:'D',timed:false},{...valid,label:'E',track:'general'},
    {...valid,label:'F'},{...valid,label:'G'},{...valid,label:'H'}];
  const {comparable,summary}=recentBands(records,'academic');
  assert.deepEqual(comparable.map(r=>r.label),['A','F','G']);
  assert.deepEqual(summary.map(r=>r.minimum),valid.scores);
  const sections=grade(forms[0].academic,[]).sections;
  assert.equal(repairPlan('reading',sections).reduce((a,[,count])=>a+count,0),40);
  assert.ok(repairPlan('reading',sections).every(([week])=>lessons.some(l=>l.week===week&&l.skill==='reading')));
});

test('eight archived human recordings match their source, speaker, duration, MPEG frames and form order',()=>{
  const directory=new URL('../site/ielts/audio/',import.meta.url);
  const readers=new Set(),accents=new Set(),transcripts=new Set();
  const recorded=forms.filter(f=>['c','d'].includes(f.id)).map(f=>({...f,listening:f.original}));
  const ids=recorded.flatMap(f=>f.listening.map((_,i)=>f.id+(i+1)));
  assert.deepEqual(Object.keys(sources).sort(),ids);
  assert.deepEqual(readdirSync(directory).filter(name=>name.endsWith('.mp3')).sort(),ids.map(id=>id+'.mp3'));
  for(const f of recorded) for(const [i,part] of f.listening.entries()) {
    const id=f.id+(i+1),audio=part.audio;
    assert.deepEqual(audio,{...sources[id],file:id+'.mp3'});
    assert.ok(audio.title.trim()&&audio.reader.trim()&&audio.accent.trim());
    assert.match(audio.source,/LibriSpeech .*\d+-\d+/);
    if(audio.evidence){
      assert.equal(new URL(audio.evidence).protocol,'https:');
      accents.add(audio.accent);
    }else assert.equal(audio.accent,'Not documented');
    readers.add(audio.reader);
    transcripts.add(part.script);
    assert.ok(words(part.script)>300,id);
    const bytes=readFileSync(new URL(audio.file,directory));
    // These exports use mono MPEG-2 Layer III at 16 kHz and 40 kb/s.
    // Each 576-sample frame occupies 180 bytes, including one initial Info frame.
    const info=bytes.indexOf('Info');
    assert.ok(info>=13&&info<1024,id);
    const start=info-13,frames=bytes.readUInt32BE(info+8);
    assert.equal(bytes.length-start,bytes.readUInt32BE(info+12),id);
    assert.equal(bytes.length-start,180*(frames+1),id);
    assert.ok(audio.seconds>120&&Math.abs(frames*576/16000-audio.seconds)<.05,id);
    for(let j=start;j<bytes.length;j+=180){
      assert.equal(bytes.readUIntBE(j,3),0xfff358,id);
      assert.equal(bytes[j+3]>>6,3,id);
    }
  }
  assert.equal(readers.size,8);
  assert.equal(transcripts.size,8);
  assert.ok(accents.size>=2);
});
