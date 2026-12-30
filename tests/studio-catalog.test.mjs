import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {ids} from '../site/data/workshop/engine/registry.mjs';

const read=name=>readFileSync(new URL('../site/'+name,import.meta.url),'utf8');
const tracks=JSON.parse(read('data/workshop/studio/courses.json'));
test('every original tab and five advanced tracks use five distinct coding projects each',()=>{
  const tabs=[...read('index.html').matchAll(/<button [^>]*data-curriculum="([^"]+)"[^>]*>([^<]+)<\/button>/g)]
    .map(([,id,label])=>[id==='interview-90'?'interview':id,label.replaceAll('&amp;','&')]);
  assert.equal(tabs.length,12);
  assert.deepEqual(tracks.slice(0,12).map(t=>[t.id,t.label]),tabs);
  assert.equal(new Set(tracks.map(t=>t.id)).size,17);
  const units=tracks.flatMap(t=>t.lessons);
  assert.equal(units.length,85);
  assert.deepEqual(new Set(units.map(l=>l.area)),new Set(ids));
  for(const t of tracks){
    assert.equal(t.lessons.length,5);
    assert.equal(new Set(t.lessons.map(l=>l.area)).size,5);
  }
  for(const k of ['title','teach','exercise','check']){
    assert.equal(new Set(units.map(l=>l[k])).size,85);
    assert.ok(units.every(l=>typeof l[k]==='string'&&/\p{Script=Arabic}/u.test(l[k])));
  }
});
