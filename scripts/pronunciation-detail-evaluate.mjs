// Frozen SpeechOcean762 split. Only aggregate results leave this process.
// Input alignments bypass ASR and use the supplied reference phone sequences.
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import assert from 'node:assert/strict';
import {predictReading,qualityIssue} from '../site/ielts/pronunciation.mjs';
import {detail} from '../site/ielts/pronunciation-detail.mjs';
import {focusIndex} from '../site/ielts/pronunciation-focus.mjs';
import {blocks} from '../site/ielts/pronunciation-weights.mjs';

const [folder,corpus]=process.argv.slice(2);
const json=(dir,file)=>JSON.parse(readFileSync(join(dir,file)));
assert.deepEqual(blocks,json(folder,'phones.json'));
const rows=json(folder,'aligned.json'),labels=json(corpus,'resource/scores.json');
const train=rows.filter(r=>r.split==='train'),test=rows.filter(r=>r.split==='test');
const speakers=rs=>new Set(rs.map(r=>r.speaker));
assert.equal(train.length,2500);
assert.equal(test.length,2500);
assert.equal(speakers(train).size,125);
assert.equal(speakers(test).size,125);
assert.equal(speakers(rows).size,250);
for(const [split,data] of [['train',train],['test',test]]){
  const keys=readFileSync(join(corpus,split,'utt2spk'),'utf8').trim().split(/\r?\n/).map(s=>s.trim().split(/\s+/));
  assert.deepEqual(new Map(data.map(r=>[r.id,r.speaker])),new Map(keys));
}

const mean=xs=>xs.reduce((s,x)=>s+x,0)/xs.length;
const decimal=x=>Number(x.toFixed(4));
const fields=['accuracy','fluency','prosodic'];
for(const key of fields)assert.equal(detail[key].mean,mean(train.map(r=>labels[r.id][key])));
for(const row of test){
  const label=labels[row.id];
  assert.equal(label.words.length,row.wordSupport.length);
  row.rating=label;
  row.total=predictReading(row.features);
  row.pred=Object.fromEntries(fields.map(k=>[k,predictReading(row.features,detail[k])]));
  const human=label.words.map(w=>w.accuracy);
  row.weakest=Math.min(...human);
  row.original=human[row.wordSupport.indexOf(Math.min(...row.wordSupport))];
  row.focus=human[focusIndex(row,row.phones,detail.focus)];
}

// Resample entire speakers, preserving dependence between their readings.
function interval(data,measure){
  const units=Object.values(Object.groupBy(data,r=>r.speaker)).map(group=>{
    const delta=group.map(measure);
    return [delta.reduce((a,b)=>a+b,0),delta.length];
  });
  let seed=762;
  const draws=Array.from({length:2000},()=>{
    let sum=0,n=0;
    for(let i=0;i<units.length;i++){
      seed=(Math.imul(1664525,seed)+1013904223)>>>0;
      const [d,count]=units[Math.floor(seed/2**32*units.length)];
      sum+=d;
      n+=count;
    }
    return sum/n;
  }).sort((a,b)=>a-b);
  return [decimal(draws[49]),decimal(draws[1949])];
}
function report(data){
  const result={n:data.length,speakers:speakers(data).size};
  for(const k of fields){
    const truth=data.map(r=>r.rating[k]),pred=data.map(r=>r.pred[k]);
    const x=mean(truth),y=mean(pred);
    const centered=values=>values.map(v=>v-mean(values));
    const dot=(a,b)=>a.reduce((s,n,i)=>s+n*b[i],0);
    const a=truth.map(t=>t-x),b=pred.map(p=>p-y);
    const groups=Object.values(Object.groupBy(data,r=>r.speaker));
    const s=groups.flatMap(g=>centered(g.map(r=>r.rating[k])));
    const t=groups.flatMap(g=>centered(g.map(r=>r.pred[k])));
    const mae=fn=>decimal(mean(data.map(r=>Math.abs(fn(r)-r.rating[k]))));
    result[k]={mae:mae(r=>r.pred[k]),constantMAE:mae(()=>detail[k].mean),totalProxyMAE:mae(r=>r.total),
      rmse:decimal(Math.sqrt(mean(data.map(r=>(r.pred[k]-r.rating[k])**2)))),
      bias:decimal(y-x),pearson:decimal(dot(a,b)/Math.sqrt(dot(a,a)*dot(b,b))),
      withinSpeakerR:decimal(dot(s,t)/Math.sqrt(dot(s,s)*dot(t,t))),
      maeChangeVsConstant:interval(data,r=>Math.abs(r.pred[k]-r.rating[k])-Math.abs(detail[k].mean-r.rating[k]))};
  }
  const multi=data.filter(r=>r.phones.length>1);
  const weak=multi.filter(r=>r.weakest<=5);
  const hits=key=>weak.filter(r=>r[key]<=5).length;
  result.replay={multi:multi.length,previousMean:decimal(mean(multi.map(r=>r.original))),
    newMean:decimal(mean(multi.map(r=>r.focus))),
    meanChange:interval(multi,r=>r.focus-r.original),
    weak:weak.length,previousHits:hits('original'),newHits:hits('focus'),
    hitRateChange:interval(weak,r=>Number(r.focus<=5)-Number(r.original<=5))};
  return result;
}
const eligible=test.filter(r=>r.phones.length>=5&&r.phones.length<=10&&!qualityIssue(r,r.phones.length));
console.log(JSON.stringify({test:report(test),eligible:report(eligible),adults:report(test.filter(r=>r.adult)),
  children:report(test.filter(r=>!r.adult))},null,2));
