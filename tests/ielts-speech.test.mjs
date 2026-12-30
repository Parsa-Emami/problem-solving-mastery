// The PCM fixtures test signal measurement and scoring guards, not spoken pronunciation.
import assert from 'node:assert/strict';
import test from 'node:test';
import {measureAudio,assessSpeaking} from '../site/ielts/speaking-feedback.mjs';

// One element describes an exact number of 20 ms frames at a given amplitude.
function pcm(blocks,rate=16000) {
  const width=rate/50;
  const samples=new Float32Array(blocks.reduce((n,[frames])=>n+frames,0)*width);
  let offset=0;
  for(const [frames,level] of blocks) {
    const end=offset+frames*width;
    for(let i=offset;i<end;i++) samples[i]=i%2 ? level : -level;
    offset=end;
  }
  return samples;
}
const speech='Last year I visited my grandmother by train because the roads were closed. When we arrived, my sister helped carry the suitcase up the stairs and made tea. Although I was tired, I stayed up talking about our old garden until midnight.';
const audio=(frames=1000,level=.15)=>measureAudio(pcm([[150,0],[frames,level],[150,0]]));
const scoreIsHalfBand=value=>Number.isFinite(value)&&value>=0&&value<=9&&Number.isInteger(value*2);

test('PCM measures internal gaps at the 800 ms boundary, without counting room tone before or after the answer',()=>{
  const blocks=[[100,0],[110,.15],[39,.0001],[60,.21],[40,0],[60,.14],[90,0],[70,.18],[140,0]];
  for(const rate of [8000,16000,44100,48000]) {
    const result=measureAudio(pcm(blocks,rate),rate);
    assert.equal(result.count,2);
    assert.equal(result.span,469/50);
    assert.equal(result.seconds,709/50);
    assert.equal(result.active,6);
    assert.equal(result.lowLevel,false);
    assert.equal(result.clipped,0);
    assert.equal(result.gapSeconds,2.6);
    assert.deepEqual(result.gaps,[{time:409*.02,length:1.8},{time:309*.02,length:.8}]);
  }
});

test('the longest four pause locations are exposed, while every qualifying pause counts',()=>{
  const blocks=[[90,0],[90,.16]];
  for(const frames of [45,65,40,75,55]) blocks.push([frames,0],[60,.18]);
  const result=measureAudio(pcm(blocks));
  assert.equal(result.count,5);
  assert.equal(result.gapSeconds,5.6);
  assert.deepEqual(result.gaps.map(g=>g.length),[1.5,1.3,1.1,.9]);
});

test('silence, uniform background energy, subthreshold signal and fragments cannot be scored as speech',()=>{
  for(const signal of [undefined,new Float32Array(0),new Float32Array(32000),pcm([[200,.1]]),
    pcm([[50,0],[200,.001],[60,0]]),pcm([[75,0],[99,.2],[75,0]])]) assert.equal(measureAudio(signal),null);
  assert.equal(measureAudio(pcm([[200,.2]]),0),null);
  assert.equal(audio(100).active,2);
  for(const input of [audio(1000,.007),audio(1000,1)]) {
    assert.ok(input.lowLevel||input.clipped>.02);
    const result=assessSpeaking({transcript:speech,audio:input});
    assert.equal(result.score,null);
    assert.ok(result.warnings.length);
    assert.equal(result.criteria[0].score,null);
  }
});

test('coaching uses measured speech span for pace and offers different part-specific actions',()=>{
  const tasks=new Set();
  for(const part of [1,2,3]) {
    const result=assessSpeaking({transcript:speech,audio:audio(),part,prompt:'Describe a journey by train.'});
    assert.equal(result.wpm,126);
    assert.deepEqual(result.warnings,[]);
    assert.ok(scoreIsHalfBand(result.score));
    assert.deepEqual(result.criteria.map(c=>c.title),['Fluency and coherence','Lexical resource','Grammatical range and accuracy','Pronunciation']);
    assert.ok(result.criteria.slice(0,3).every(c=>scoreIsHalfBand(c.score)));
    assert.equal(result.criteria[3].score,null);
    assert.ok(result.criteria.every(c=>c.actions.length&&c.observations.length));
    assert.match(result.criteria[0].observations.join(' '),/train/);
    tasks.add(result.criteria[0].actions.at(-1));
  }
  assert.equal(tasks.size,3);
});

test('absent, copied, repeated, short, non-English and pace-mismatched samples never receive a composite score',()=>{
  for(const sample of [
    {},{transcript:speech},{audio:audio()},{audio:audio(),transcript:'A short phrase.'},
    {audio:audio(),transcript:'پاسخ کوتاه برای تمرین '.repeat(16)},
    {audio:audio(),transcript:'train train train train '.repeat(11)},
    {audio:audio(),transcript:speech,prompt:speech},
    {audio:audio(200),transcript:speech},{audio:audio(4000),transcript:speech}
  ]){
    const result=assessSpeaking(sample);
    assert.equal(result.score,null);
    assert.ok(result.warnings.length);
    assert.equal(result.criteria[0].score,null);
    assert.equal(result.criteria[3].score,null);
  }
  const text=assessSpeaking({transcript:speech});
  assert.equal(text.wpm,null);
  assert.ok(scoreIsHalfBand(text.criteria[1].score));
});

test('targeted correction and pause coaching respond to changed evidence',()=>{
  const clean=assessSpeaking({transcript:speech,audio:audio()});
  const transcript=speech+' He don’t discuss about the ticket. They was asking for informations.';
  const flagged=assessSpeaking({transcript,audio:audio()});
  const revision=flagged.criteria[2].observations.join(' ');
  for(const original of ["He don't",'They was','informations','discuss about']) assert.ok(revision.includes(original),original);
  assert.ok(flagged.criteria[2].score<clean.criteria[2].score);
  const paused=assessSpeaking({transcript:speech,audio:measureAudio(pcm([[400,.2],[200,0],[400,.2]]))});
  assert.equal(paused.wpm,clean.wpm);
  assert.ok(paused.criteria[0].score<clean.criteria[0].score);
  assert.notEqual(paused.criteria[0].actions[0],clean.criteria[0].actions[0]);
});

test('incomplete or inconsistent audio metrics fall back to transcript-only feedback',()=>{
  const valid=audio();
  for(const input of [{},{span:10},{...valid,span:0},{...valid,count:NaN},{...valid,count:-1},
    {...valid,clipped:1.1},{...valid,clipped:-.1},{...valid,gapSeconds:Infinity},{...valid,gapSeconds:valid.span+1}]) {
    const result=assessSpeaking({transcript:speech,audio:input});
    assert.equal(result.wpm,null);
    assert.equal(result.score,null);
    assert.ok(result.warnings.length);
    assert.ok(scoreIsHalfBand(result.criteria[1].score));
  }
});

test('a fluent unrelated recording cannot produce a composite score',()=>{
  const prompt='Describe an object you kept for a long time. Explain your decision.';
  const result=assessSpeaking({transcript:speech,audio:audio(),prompt});
  assert.equal(result.score,null);
  assert.match(result.warnings.join(' '),/ارتباط/);
  assert.ok(assessSpeaking({transcript:speech+' I kept the ticket.',audio:audio(),prompt}).score>0);
});

test('pitch replay detects a change of register without rewarding pitch or storing a contour',()=>{
  // Signal controls only. The university and SpeechOcean replays exercise actual speakers.
  const signal=Float32Array.from({length:16000*6},(_,i)=>{
    const frequency=i<48000?120:180;
    return (i<8000||i>88000?0:.15)*Math.sin(i/16000*frequency*2*Math.PI);
  });
  const measured=measureAudio(signal);
  assert.ok(measured.melody.semitones>6&&measured.melody.semitones<8);
  assert.ok(measured.melody.lower<3&&measured.melody.upper>3);
  assert.deepEqual(Object.keys(measured.melody).sort(),['lower','semitones','upper']);
  const withPitch=assessSpeaking({transcript:speech,audio:{...audio(),melody:measured.melody}});
  assert.equal(withPitch.score,assessSpeaking({transcript:speech,audio:audio()}).score);
  assert.equal(withPitch.criteria[3].score,null);
  assert.match(withPitch.criteria[3].observations[0],/نیم‌پرده/);
  assert.equal(measureAudio(signal.with(45,NaN)),null);
  assert.equal(measureAudio(signal,1),null);
});

test('paired evidence never treats university labels as official pronunciation results',async()=>{
  const {pairedAudio}=await import('../site/ielts/evidence-audio.mjs');
  const {agreement}=await import('../site/ielts/validation.mjs');
  const official=pairedAudio.filter(r=>r.origin==='examiner');
  assert.deepEqual(official.map(r=>[r.id,r.reference,r.score]),[['S02',5,6.5],['H57',7,7.5]]);
  assert.equal(agreement(official).mae,1);
  const practice=pairedAudio.filter(r=>r.origin==='practice');
  assert.equal(practice.length,8);
  assert.equal(agreement(practice).mae,.5625);
  assert.equal(agreement(practice.map(r=>({...r,score:r.before}))).mae,.8125);
  assert.ok(pairedAudio.every(r=>r.pronunciation===null&&r.seconds>60&&!('candidate' in r)));
  const {pcm16}=await import('../scripts/validation/audio.mjs');
  assert.throws(()=>pcm16(Buffer.alloc(46)));
});

if(process.env.MASTERY_EDUHK)test('all ten public recordings match the deployed scorer',async()=>{
  const {pairedAudio}=await import('../site/ielts/evidence-audio.mjs');
  const {audioReplay}=await import('../scripts/validation/audio.mjs');
  assert.deepEqual(audioReplay(process.env.MASTERY_EDUHK,process.env.MASTERY_EDUHK_PRACTICE),
    pairedAudio.map(({before,...record})=>record));
});
