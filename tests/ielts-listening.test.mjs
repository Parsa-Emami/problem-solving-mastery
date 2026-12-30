import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {forms} from '../site/ielts/forms.mjs';
import {currentEvent,programme,scheduleFrom} from '../site/ielts/listening-session.mjs';

const base=new URL('../site/ielts/audio/',import.meta.url);
test('sixteen intact, independent tracks alternate two-person conversation and solo speech',()=>{
  const files=new Set(),scripts=new Set();
  for(const form of forms){
    const accents=new Set();
    for(const [i,{script,audio,questions}] of form.listening.entries()){
      const {file,reader,accent,source,seconds}=audio;
      assert.equal(file,'full/'+form.id+(i+1)+'.mp3');
      assert.ok(reader&&source&&accent);
      assert.ok(seconds>=290&&seconds<390,file);
      assert.equal(questions.length,10);
      assert.ok(script.length>1400);
      if(i%2===0){
        assert.match(source,/^Open Yap 1K/);
        for(const who of ['A','B']) assert.match(script,new RegExp('\\] '+who+'  '));
      } else assert.doesNotMatch(source,/Open Yap/);
      const marks=questions.map(q=>{
        const [,m,s]=q.why.match(/^\[(\d+):(\d+)\]/);
        return Number(m)*60+Number(s);
      });
      assert.ok(marks.every((v,k)=>v>=0&&v<seconds&&(!k||v>marks[k-1])));
      if(accent!=='Not documented') accents.add(accent);
      files.add(file);
      scripts.add(script);
      const bytes=readFileSync(new URL(file,base));
      const info=bytes.indexOf('Info');
      assert.ok(info>=13&&info<1024,file);
      const start=info-13,frames=bytes.readUInt32BE(info+8);
      assert.equal(bytes.length-start,bytes.readUInt32BE(info+12),file);
      // 180-byte Info header followed by 32 kb/s CBR mono MPEG-2 Layer III, 16 kHz, 576 samples per frame.
      assert.equal(bytes.length-start,180+144*frames,file);
      // All four Info fields are present. The encoder tag packs delay and
      // end padding into two 12-bit counts, excluded by gapless decoders.
      assert.equal(bytes.readUInt32BE(info+4),15,file);
      const trim=bytes.readUIntBE(info+141,3);
      const samples=frames*576-(trim>>>12)-(trim&4095);
      assert.equal(samples/16000,seconds,file);
      for(let pos=start+180;pos<bytes.length;pos+=144){
        assert.equal(bytes.readUIntBE(pos,3),0xfff348,file);
        assert.equal(bytes[pos+3]>>6,3,file);
      }
    }
    assert.ok(accents.size>=2,form.id);
  }
  assert.equal(files.size,16);
  assert.equal(scripts.size,16);
  assert.deepEqual(readdirSync(new URL('full/',base)).sort(),[...files].map(s=>s.slice(5)).sort());
});

test('a timed form is one continuous 30-minute programme with four once-only clips and final checking',()=>{
  for(const {listening} of forms){
    const events=programme(listening);
    assert.equal(events[0].start,0);
    assert.equal(events.length,13);
    assert.equal(events.at(-1).start,1680);
    assert.equal(events.at(-1).end,1800);
    assert.equal(currentEvent(events,1800),undefined);
    for(const [i,e] of events.entries()){
      assert.equal(currentEvent(events,e.start),e);
      assert.ok(e.end-e.start>10);
      if(i>0) assert.equal(events[i-1].end,e.start);
    }
    assert.equal(scheduleFrom(events,0).length,4);
    for(const e of events.filter(e=>e.type==='speech')){
      assert.ok(Math.abs(e.end-e.start-listening[e.index].audio.seconds)<.001);
      const now=scheduleFrom(events,e.start+85);
      assert.equal(now[0].delay,0);
      assert.ok(Math.abs(now[0].offset-85)<.001);
      assert.equal(now[0].index,e.index);
      assert.ok(scheduleFrom(events,e.end).every(c=>c.index>e.index));
    }
    assert.deepEqual(scheduleFrom(events,1680),[]);
  }
  assert.throws(()=>programme(forms[0].original.slice(0,2)));
});
