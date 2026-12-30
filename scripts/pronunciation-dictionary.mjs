// Generate an offline lexicon from the two pinned CMUdict files. See docs/ielts-pronunciation.md.
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
import assert from 'node:assert/strict';
import {inventory} from '../site/ielts/pronunciation-alignment.mjs';

const source='https://github.com/cmusphinx/cmudict/tree/74790861f652b15e4ac49015a90074ad62a27690';
const input=process.argv[2];
if(!input) throw Error('Pass the directory containing cmudict.dict and LICENSE.');
function load(name,digest){
  const bytes=readFileSync(join(input,name));
  assert.equal(createHash('sha256').update(bytes).digest('hex'),digest,name+' differs from the pinned CMUdict release');
  return bytes.toString('utf8');
}
const license=load('LICENSE','bd4ce8e44170a5f9f481310ca85c51de3c4f851a65e679b40e603b143bd3542a');
const raw=load('cmudict.dict','81917843c7f44ce2b094ac63873c2c7a4cf802040792c455ba3ca406891c3d22');
const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#';
assert.equal(inventory.length,alphabet.length);
const buckets=new Map(),seen=new Set();
for(const line of raw.split(/\r?\n/)){
  const [word,...phones]=line.split('#')[0].trim().split(/\s+/);
  // Skip numbered alternate readings, non-words, leading apostrophes and punctuation.
  if(!/^[a-z]+(?:'[a-z]+)?$/.test(word)||seen.has(word)) continue;
  assert(phones.length,word);
  const code=phones.map(p=>{
    const index=inventory.indexOf(p.replace(/[012]$/,''));
    assert(index>=0,p);
    return alphabet[index];
  }).join('');
  const key=word.slice(0,3);
  if(!buckets.has(key)) buckets.set(key,[]);
  buckets.get(key).push(word.slice(3)+code);
  seen.add(word);
}
const groups=Object.fromEntries([...buckets].map(([key,items])=>[key,items.join(' ')]));
const output=JSON.stringify({source,license,count:seen.size,groups})+'\n';
writeFileSync(new URL('../site/ielts/pronunciation-dictionary.json',import.meta.url),output);
console.log(seen.size,'words in',Buffer.byteLength(output),'bytes');

// Optional, offline comparison with the same held-out partition. Supply reference
// text for the transcript guard so this measures the acoustic model in isolation.
if(process.argv[3]){
  const root=process.argv[3];
  const dictionary=JSON.parse(output);
  const {customReference,assessPronunciation}=await import('../site/ielts/pronunciation.mjs');
  const labels=JSON.parse(readFileSync(join(root,'resource/scores.json')));
  let inRange=0,known=0,scored=0,mae=0,near=0;
  for(const line of readFileSync(join(root,'test/wav.scp'),'utf8').trim().split('\n')){
    const [id,path]=line.trim().split(/\s+/),row=labels[id];
    if(row.text.split(/\s+/).length<5||row.text.split(/\s+/).length>10) continue;
    inRange++;
    if(!customReference(row.text,dictionary)) continue;
    known++;
    const wav=readFileSync(join(root,path));
    const start=wav.indexOf('data',36)+8;
    const pcm=Float32Array.from(new Int16Array(wav.buffer,wav.byteOffset+start,wav.readUInt32LE(start-4)/2),x=>x/32768);
    const result=assessPronunciation({reference:row.text,transcript:row.text,dictionary,pcm});
    if(result.score===null) continue;
    const err=Math.abs(result.score-row.total);
    mae+=err;
    if(err<=1) near++;
    scored++;
  }
  assert(scored>0);
  console.log({inRange,known,scored,mae:mae/scored,withinOne:near/scored});
}
