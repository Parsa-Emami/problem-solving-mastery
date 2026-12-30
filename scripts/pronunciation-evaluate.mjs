// The reference comes from the corpus. This evaluates the deployed acoustic
// model, not the optional ASR guard or any browser recording environment.
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {join} from 'node:path';
import {assessPronunciation,pronunciationPrompts,predictReading,qualityIssue} from '../site/ielts/pronunciation.mjs';
import {focusIndex} from '../site/ielts/pronunciation-focus.mjs';
import {detail} from '../site/ielts/pronunciation-detail.mjs';
import {blocks,regression} from '../site/ielts/pronunciation-weights.mjs';
const [folder,corpus]=process.argv.slice(2);
assert.deepEqual(blocks,JSON.parse(readFileSync(join(folder,'phones.json'))));
const timing=JSON.parse(readFileSync(join(folder,'timing.json')));
const data=JSON.parse(readFileSync(join(folder,'aligned.json')));
const labels=JSON.parse(readFileSync(join(corpus,'resource/scores.json')));
const mean=xs=>xs.reduce((s,x)=>s+x,0)/xs.length;
const train=data.filter(r=>r.split==='train'),test=data.filter(r=>r.split==='test');
const speakers=rows=>new Set(rows.map(r=>r.speaker));
assert.equal(train.length,2500);
assert.equal(test.length,2500);
assert.equal(speakers(data).size,speakers(train).size+speakers(test).size);
assert.equal(regression.mean,mean(train.map(r=>r.target)));
for(const row of test) {
  assert.equal(row.target,labels[row.id].total);
  row.prediction=predictReading(row.features);
  row.timing=predictReading(row.features,timing);
  const accuracy=labels[row.id].words.map(w=>w.accuracy);
  row.previousFocus=accuracy[row.wordSupport.indexOf(Math.min(...row.wordSupport))];
  row.focus=accuracy[focusIndex(row,row.phones,detail.focus)];
  row.wordMean=mean(accuracy);
}
// Exercise the complete app API on the two credited recording/reading pairs.
for(const [index,id] of [[10,'001570212'],[11,'004570256']]){
  const row=test.find(r=>r.id===id);
  const wav=readFileSync(join(corpus,'WAVE','SPEAKER'+row.speaker,id+'.WAV'));
  const start=wav.indexOf('data',36)+8;
  const pcm=Float32Array.from(new Int16Array(wav.buffer,wav.byteOffset+start,wav.readUInt32LE(start-4)/2),x=>x/32768);
  const reference=pronunciationPrompts[index];
  const result=assessPronunciation({pcm,reference,transcript:row.text});
  assert.equal(result.score,row.prediction);
  assert.ok(result.actions.length>=2);
  assert.equal(result.metrics.focusIndex,focusIndex(row,row.phones,detail.focus));
  assert.ok(result.metrics.focusSecond>0&&result.metrics.focusSecond<result.metrics.seconds);
  for(const k of ['accuracy','fluency','prosodic']){
    assert.equal(result.metrics.dimensions[k],predictReading(row.features,detail[k]));
  }
  assert.equal(assessPronunciation({pcm,reference,transcript:'The other task'}).score,null);
}
function evaluate(rows){
  const truth=rows.map(r=>r.target);
  const pred=rows.map(r=>r.prediction);
  const errors=rows.map(r=>r.prediction-r.target);
  const center=values=>{const m=mean(values);return values.map(x=>x-m);};
  const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
  const a=center(truth),b=center(pred);
  const groups=Object.values(Object.groupBy(rows,r=>r.speaker));
  const x=groups.flatMap(group=>center(group.map(r=>r.target)));
  const y=groups.flatMap(group=>center(group.map(r=>r.prediction)));
  const stats={
    n:rows.length,speakers:speakers(rows).size,
    mae:mean(errors.map(Math.abs)),rmse:Math.sqrt(mean(errors.map(e=>e*e))),
    r:dot(a,b)/Math.sqrt(dot(a,a)*dot(b,b)),bias:mean(errors),
    withinSpeakerR:dot(x,y)/Math.sqrt(dot(x,x)*dot(y,y)),
    withinOne:mean(errors.map(e=>Number(Math.abs(e)<=1))),
    timingMAE:mean(rows.map(r=>Math.abs(r.timing-r.target))),
    timingRMSE:Math.sqrt(mean(rows.map(r=>(r.timing-r.target)**2))),
    baselineMAE:mean(truth.map(y=>Math.abs(y-regression.mean))),
    baselineRMSE:Math.sqrt(mean(truth.map(y=>(y-regression.mean)**2))),
    previousFocusAccuracy:mean(rows.map(r=>r.previousFocus)),
    focusAccuracy:mean(rows.map(r=>r.focus)),meanWordAccuracy:mean(rows.map(r=>r.wordMean))
  };
  return Object.fromEntries(Object.entries(stats).map(([k,v])=>[k,Number(v.toFixed(4))]));
}
const eligible=test.filter(r=>!qualityIssue(r,r.phones.length));
const nearPrompts=eligible.filter(r=>r.phones.length>=7&&r.phones.length<=8);
console.log(JSON.stringify({
  all:evaluate(test),adults:evaluate(test.filter(r=>r.adult)),
  targetAtMostFive:evaluate(test.filter(r=>r.target<=5)),
  targetAtLeastNine:evaluate(test.filter(r=>r.target>=9)),
  below18:evaluate(test.filter(r=>!r.adult)),audioGate:evaluate(eligible),
  sevenOrEightWords:evaluate(nearPrompts),
  sevenOrEightWordsAdult:evaluate(nearPrompts.filter(r=>r.adult))
},null,2));
