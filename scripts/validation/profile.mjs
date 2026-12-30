// No network requests. Use the public sample text booklets on your own device.
import {readFile} from 'node:fs/promises';
import {formProfile,passageMetrics,sampleProfiles,additionalReading} from '../../site/ielts/form-profile.mjs';
import {forms} from '../../site/ielts/forms.mjs';

const [track,...paths]=process.argv.slice(2);
if(!track){
  const profiles=forms.flatMap(form=>['academic','general'].map(t=>formProfile(form,t)));
  console.log(JSON.stringify(profiles,null,2));
}else{
  const reference=track==='academic-idp'?additionalReading.academic:sampleProfiles[track];
  if(!['academic','general','academic-idp'].includes(track)||paths.length!==3)
    throw Error('Usage: node scripts/validation/profile.mjs [academic|general|academic-idp section1.txt section2.txt section3.txt]');
  const sections=await Promise.all(paths.map(path=>readFile(path,'utf8')));
  const clean=sections.map(t=>t.replace(/^[ \t]+/gm,'').replace(/-\r?\n(?=\p{L})/gu,'-'));
  const sectionWords=clean.map(t=>passageMetrics(t).words);
  const {words,longWords}=passageMetrics(clean.join('\n'));
  const match=words===reference.words&&longWords===reference.longWords&&
    sectionWords.every((n,i)=>n===reference.sectionWords[i]);
  console.log(JSON.stringify({track,words,longWords,sectionWords,match}));
  if(!match)process.exitCode=1;
}
