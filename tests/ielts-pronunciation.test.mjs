import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {assessPronunciation,customReference,pronunciationPrompts,predictReading} from '../site/ielts/pronunciation.mjs';
import {extractAudio,bands} from '../site/ielts/pronunciation-features.mjs';
import {references} from '../site/ielts/pronunciation-prompts.mjs';
import {inventory,alignSpeech,unpack} from '../site/ielts/pronunciation-alignment.mjs';
import {focusIndex,wordFeatures,readingFeedback} from '../site/ielts/pronunciation-focus.mjs';
import {detail} from '../site/ielts/pronunciation-detail.mjs';
import {blocks,regression} from '../site/ielts/pronunciation-weights.mjs';

const reference=pronunciationPrompts[0];
const options={reference,transcript:reference};
// A deterministic, non-speech signal exercises the DSP, not pronunciation validity.
const tone=Float32Array.from({length:48000},(_,i)=>.2*Math.sin(i*.1));

test('each read-aloud sentence has one supported phone sequence per word and a distinct cue',()=>{
  assert.equal(pronunciationPrompts.length,12);
  assert.equal(new Set(pronunciationPrompts).size,12);
  assert.equal(new Set([...references.values()].map(r=>r.cue)).size,12);
  for(const text of pronunciationPrompts){
    const {words,cue}=references.get(text);
    assert.equal(words.length,text.split(' ').length);
    assert.ok(words.flat().every(p=>Number.isInteger(p)&&p>0&&p<=inventory.length));
    assert.match(cue,/\p{Script=Arabic}/u);
  }
});

test('missing, invalid or unrelated audio and transcripts cannot earn points',()=>{
  for(const input of [
    {},options,{...options,pcm:tone,reference:'Unknown text'},
    {...options,pcm:tone,transcript:''},{...options,pcm:tone,transcript:'A completely unrelated statement'},
    {...options,pcm:tone,rate:44100},{...options,pcm:new Float32Array(320001)},
    {...options,pcm:new Float32Array(32000)},{...options,pcm:tone},
    {...options,pcm:tone.map(v=>v*.001)},{...options,pcm:tone.map(v=>Math.sign(v))},
    {...options,pcm:tone.with(12000,NaN)}
  ]){
    const result=assessPronunciation(input);
    assert.equal(result.score,null);
    assert.ok(result.warnings.length);
    assert.equal(result.observations.length,0);
    assert.equal(result.metrics.dimensions,undefined);
    assert.equal(result.metrics.focusSecond,undefined);
  }
});

test('the transcript gate uses order and repeated words, ignoring punctuation and number formatting',()=>{
  const run=transcript=>assessPronunciation({...options,pcm:tone,transcript}).metrics.overlap;
  assert.equal(run('THE train leaves the station at 7!'),1);
  assert.ok(run('The train leaves station at seven.')>.7);
  assert.ok(run('the the the the the the the')<.7);
  assert.ok(run('seven at station the leaves train the')<.7);
});

test('16 kHz analysis isolates internal quiet and preserves features under uniform gain changes',()=>{
  const pcm=new Float32Array(64000);
  pcm.set(tone.subarray(0,16000),6400);
  pcm.set(tone.subarray(0,16000),33600);
  const before=extractAudio(pcm,7),after=extractAudio(pcm.map(v=>v*.5),7);
  assert.equal(before.gapCount,1);
  assert.ok(before.gapSecond>=1.38&&before.gapSecond<=1.42);
  assert.ok(before.longestGap>.65&&before.longestGap<.71);
  assert.ok(before.span<2.75&&before.span>2.65);
  assert.equal(before.frames[0].length,bands);
  assert.equal(before.frames.length,after.frames.length);
  assert.ok(before.features.slice(0,11).every((x,i)=>Math.abs(x-after.features[i])<1e-6));
});

test('quantised network, alignment and regression stay finite for all reference sequences',()=>{
  let inputs=bands;
  const network=unpack(blocks);
  assert.equal(network.length,5);
  for(const block of network){
    assert.equal(block.weights.length,block.width*inputs*block.bias.length);
    assert.ok(block.weights.every(Number.isFinite));
    inputs=block.bias.length;
  }
  assert.equal(inputs,inventory.length+1);
  assert.equal(regression.trees.length,120);
  assert.equal(regression.mean,7.1812);
  const audio=extractAudio(tone,7);
  for(const {words} of references.values()){
    const result=alignSpeech(audio,words,network);
    assert.equal(result.wordSupport.length,words.length);
    assert.equal(result.wordSeconds.length,words.length);
    assert.ok(result.wordSeconds.every((x,i,a)=>x>=0&&x<3&&(!i||x>a[i-1])));
    assert.ok(result.features.every(Number.isFinite));
    assert.ok(result.wordSupport.every(x=>x<=0));
    const value=predictReading(result.features);
    assert.ok(value>=0&&value<=10);
  }
  const twoSteps={...audio,frames:audio.frames.slice(0,8)};
  assert.ok(alignSpeech(twoSteps,[[1,2]],network));
  assert.equal(alignSpeech(twoSteps,[[1,1]],network),null);
  assert.ok(alignSpeech({...audio,frames:audio.frames.slice(0,12)},[[1,1]],network));
});

const dictionaryFile=readFileSync(new URL('../site/ielts/pronunciation-dictionary.json',import.meta.url));
const dictionary=JSON.parse(dictionaryFile);
test('compact offline lexicon retains CMUdict attribution and has unique decodable phone entries',()=>{
  assert.ok(dictionaryFile.length<1_700_000);
  assert.equal(dictionary.count,124082);
  assert.match(dictionary.source,/cmusphinx\/cmudict\/tree\/[0-9a-f]{40}$/);
  assert.match(dictionary.license,/Copyright \(C\) 1993-2015 Carnegie Mellon University/);
  assert.match(dictionary.license,/Redistributions in binary form/);
  assert.match(dictionary.license,/THIS SOFTWARE IS PROVIDED/);
  const seen=new Set();
  for(const [prefix,group] of Object.entries(dictionary.groups)){
    for(const entry of group.split(' ')){
      const [,suffix]=entry.match(/^([a-z']*)[A-Z0-9!@#]+$/);
      const word=prefix+suffix;
      assert.equal(word.slice(0,3),prefix);
      assert.match(word,/^[a-z]+(?:'[a-z]+)?$/);
      seen.add(word);
    }
  }
  assert.equal(seen.size,dictionary.count);
});

test('custom references handle contractions, word boundaries, punctuation and the two length limits',()=>{
  const read=text=>customReference(text,dictionary);
  assert.deepEqual(read("I don't know if it's raining."),read('I DON’T know if it’s raining!'));
  assert.equal(read('Today, I will study English.').words.length,5);
  assert.equal(read('We have to finish the entire project before lunch tomorrow.').words.length,10);
  assert.match(read('I bought three books yesterday.').cue,/three/);
  const target=read('I want to buy a new computer!');
  assert.deepEqual(target.words.map(word=>word.map(p=>inventory[p-1]).join(' ')),
    ['AY','W AA N T','T UW','B AY','AH','N UW','K AH M P Y UW T ER']);
  assert.match(target.cue,/computer/);
  const books=read('I book books and flights today.').words;
  assert.notDeepEqual(books[1],books[2]);
  const result=assessPronunciation({pcm:tone,reference:"I don't know if it's raining.",transcript:'I DON’T know if it’s raining!',dictionary});
  assert.equal(result.metrics.overlap,1);
  assert.equal(result.score,null); // The audio checks still reject this tone.
});

test('unknown vocabulary, unsupported characters, missing data and unrelated transcripts fail closed',()=>{
  for(const text of [null,{},'I study English today.','We have to finish the entire project before lunch tomorrow morning.',
    'I want to buy 3 computers.','این جمله به زبان فارسی است.',"I will read a well-known book.",
    'We found the zxqfuzzyxq last night.',"I'm going to 'read' this book.",'I study English. So do you.',
    'We study English every day?!','I study English every day\n','I will buy a book 🐈']){
    assert.equal(customReference(text,dictionary),null);
  }
  const text='I bought a new computer!';
  assert.equal(customReference(text),null);
  assert.equal(customReference(text,{groups:{i:'Z%'}}),null);
  assert.equal(assessPronunciation({pcm:tone,reference:text,transcript:text}).metrics.overlap,0);
  assert.equal(assessPronunciation({pcm:tone,reference:text,transcript:'No match here',dictionary}).score,null);
  assert.equal(assessPronunciation({...options,pcm:tone,dictionary:{}}).metrics.overlap,1);
});

test('read-aloud detail trees take only available acoustic inputs and finite leaves',()=>{
  const check=(node,width)=>{
    if(!Array.isArray(node))return assert.ok(Number.isFinite(node));
    assert.equal(node.length,4);
    assert.ok(Number.isInteger(node[0])&&node[0]>=0&&node[0]<width);
    assert.ok(Number.isFinite(node[1]));
    check(node[2],width);
    check(node[3],width);
  };
  for(const key of ['accuracy','fluency','prosodic','focus']){
    const {trees,mean}=detail[key];
    assert.ok(Number.isFinite(mean));
    assert.equal(trees.length,120);
    for(const tree of trees)check(tree,key==='focus'?22:30);
  }
});

test('weakness ranking is invariant to a constant time offset and lexical identity',()=>{
  const phones=[[2,4],[8],[23,25,27]];
  const alignment={features:Array(30).fill(.8),wordSupport:[-1.5,-1,-2],wordSeconds:[.5,1,1.5]};
  const relocated={...alignment,wordSeconds:[1,1.5,2],speaker:'unseen',target:0};
  const vectors=wordFeatures(alignment,phones);
  assert.equal(vectors.length,3);
  assert.ok(vectors.every(row=>row.length===22&&row.every(Number.isFinite)));
  assert.deepEqual(wordFeatures(relocated,[[1,1],[1],[1,1,1]]),vectors);
  const index=focusIndex(alignment,phones,detail.focus);
  assert.equal(focusIndex(relocated,phones,detail.focus),index);
  assert.ok(index>=0&&index<3);
  assert.equal(focusIndex(alignment,phones,{trees:[0]}),2);
  const single={features:alignment.features,wordSupport:[-2],wordSeconds:[.5]};
  assert.ok(wordFeatures(single,[[1]])[0].every(Number.isFinite));
  assert.equal(focusIndex(single,[[1]],detail.focus),0);
});

test('replay follows the aligned position and a long quiet interval gets its own cue',()=>{
  const target=references.get(reference);
  const positions=[.3,.7,1.1,1.5,2.5,2.9,3.3];
  const words=reference.slice(0,-1).toLowerCase().split(' ');
  const aligned={features:Array(30).fill(.5),wordSupport:[-.1,-1,-3,-2,-1,-.1,-1],wordSeconds:positions};
  const run=audio=>readingFeedback({aligned,audio,words,target,models:detail,predict:predictReading});
  const feedback=run({span:3.4,longestGap:.6,gapSecond:1.7});
  const {dimensions,focusIndex:index,focusSecond:second,gapSecond}=feedback.metrics;
  assert.deepEqual(Object.keys(dimensions),['accuracy','fluency','prosodic']);
  assert.ok(Object.values(dimensions).every(x=>Number.isFinite(x)&&x>=0&&x<=10));
  assert.equal(positions[index],second);
  assert.equal(gapSecond,1.7);
  assert.ok(feedback.observations.some(s=>s.includes('«'+words[index]+'»')));
  const without=run({span:3.4,longestGap:.1,gapSecond:.1});
  assert.equal(without.metrics.gapSecond,undefined);
  assert.equal(without.actions.length+1,feedback.actions.length);
  assert.deepEqual(without.metrics.dimensions,dimensions);
});

if(process.env.MASTERY_SPEECHOCEAN)test('official held-out readings preserve the total and return acoustic detail without changing it',async()=>{
  const {join}=await import('node:path');
  for(const [i,file,total,subscores,focus] of [
    [10,'SPEAKER0157/001570212.WAV',8.2,[8.4,8.8,8.2],4],
    [11,'SPEAKER0457/004570256.WAV',8,[8.5,8.6,8.3],6]
  ]){
    const wav=readFileSync(join(process.env.MASTERY_SPEECHOCEAN,'WAVE',file));
    const start=wav.indexOf('data',36)+8;
    const pcm=Float32Array.from(new Int16Array(wav.buffer,wav.byteOffset+start,wav.readUInt32LE(start-4)/2),x=>x/32768);
    const reference=pronunciationPrompts[i];
    const before=assessPronunciation({pcm,reference,transcript:reference});
    assert.equal(before.score,total);
    assert.deepEqual(Object.values(before.metrics.dimensions),subscores);
    assert.equal(before.metrics.focusIndex,focus);
    const padded=new Float32Array(pcm.length+8000);
    padded.set(pcm,8000);
    const after=assessPronunciation({pcm:padded,reference,transcript:reference});
    assert.equal(after.score,total);
    assert.deepEqual(after.metrics.dimensions,before.metrics.dimensions);
    assert.ok(Math.abs(after.metrics.focusSecond-before.metrics.focusSecond-.5)<.05);
  }
});
