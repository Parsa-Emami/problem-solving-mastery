import {readFileSync,writeFileSync} from 'node:fs';
import {probe} from '../../site/ielts/writing-lookup.mjs';
const base=new URL('../../site/ielts/',import.meta.url);
const {groups,license,source}=JSON.parse(readFileSync(new URL('pronunciation-dictionary.json',base)));
const bytes=Buffer.alloc(1<<17);
for(const [prefix,values] of Object.entries(groups)){
  for(const value of values.split(' ')){
    const word=prefix+value.match(/^[a-z']*/)[0];
    if(word.length>3&&!word.includes("'"))probe(word,bytes,true);
  }
}
const notice='// Derived spelling membership filter. '+source+'\n// '+license.trim().split('\n').join('\n// ')+'\n';
writeFileSync(new URL('writing-lexicon.mjs',base),notice.replace(/ +$/gm,'')+
  "export const lexicon=Uint8Array.from(atob('"+bytes.toString('base64')+"'),c=>c.charCodeAt(0));\n");
