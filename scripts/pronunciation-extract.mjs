// Run offline only. No raw voice or speaker attributes are exported with the site.
import {closeSync,mkdirSync,openSync,readFileSync,writeFileSync,writeSync} from 'node:fs';
import {join} from 'node:path';
import assert from 'node:assert/strict';
import {inventory} from '../site/ielts/pronunciation-alignment.mjs';
import {extractAudio,bands} from '../site/ielts/pronunciation-features.mjs';

const [root,out]=process.argv.slice(2);
mkdirSync(out,{recursive:true});
const text=path=>readFileSync(join(root,path),'utf8');
const dictionary=path=>Object.fromEntries(text(path).trim().split(/\r?\n/).map(row=>row.trim().split(/\s+/)));
const scores=JSON.parse(text('resource/scores.json'));
const phoneIndex=phone=>{
  const i=inventory.indexOf(phone.replace(/\d/g,''));
  assert(i>=0,phone);
  return i+1; // zero is reserved for the CTC blank
};
const frames=openSync(join(out,'frames.bin'),'w');
const rows=[];
let offset=0;
const trainSpeakers=new Set();
for(const split of ['train','test']){
  const ages=dictionary(split+'/spk2age');
  const speakers=dictionary(split+'/utt2spk');
  const paths=dictionary(split+'/wav.scp');
  assert.equal(Object.keys(paths).length,2500);
  for(const [id,path] of Object.entries(paths)){
    const speaker=speakers[id];
    if(split==='train') trainSpeakers.add(speaker);
    else assert(!trainSpeakers.has(speaker));
    const record=scores[id], age=Number(ages[speaker]);
    assert(Number.isFinite(age),speaker);
    const wav=readFileSync(join(root,path));
    assert.equal(wav.readUInt16LE(20),1);
    assert.equal(wav.readUInt16LE(22),1);
    assert.equal(wav.readUInt32LE(24),16000);
    assert.equal(wav.readUInt16LE(34),16);
    const start=wav.indexOf('data',36)+8;
    assert(start>=44);
    const samples=new Int16Array(wav.buffer,wav.byteOffset+start,wav.readUInt32LE(start-4)/2);
    const audio=extractAudio(Float32Array.from(samples,v=>v/32768),record.words.length);
    assert(audio,id);
    const {frames:data,...metrics}=audio;
    const matrix=new Float32Array(data.length*bands);
    data.forEach((frame,i)=>matrix.set(frame,i*bands));
    writeSync(frames,matrix);
    rows.push({split,id,speaker,adult:age>=18,offset,count:data.length,...metrics,
      text:record.text,phones:record.words.map(word=>word.phones.map(phoneIndex)),
      target:record.total});
    offset+=data.length;
    if(rows.length%500===0) console.log(rows.length,'samples');
  }
}
closeSync(frames);
writeFileSync(join(out,'utterances.json'),JSON.stringify(rows));
