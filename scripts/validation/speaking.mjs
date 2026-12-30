// Offline, opt-in comparison. Only the reduced rows go to stdout.
// Usage: node scripts/validation/speaking.mjs snapshot.html [candidate-only-wav-directory]
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {existsSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {assessSpeaking,measureAudio} from '../../site/ielts/speaking-feedback.mjs';

const url='https://ielts.org/organisations/ielts-for-organisations/understanding-ielts-scoring/resources-for-setting-your-ielts-scores';
export function parseSnapshot(path){
  const parser=fileURLToPath(new URL('./speaking_extract.py',import.meta.url));
  return JSON.parse(execFileSync('python3',[parser,path],{encoding:'utf8'}));
}

function checkSnapshot(rows){
  // Keep optional clips matched to the same published samples even after a site change.
  const digest=createHash('sha256').update(JSON.stringify(rows)).digest('hex');
  if(digest!=='8b66a1574094123095d2eaea466e2ccc2162cf1c0f01da25316c2a3b96ba4285')throw Error('Changed source. Recheck all sample identities, roles and bands before comparing.');
}

export function scoreExtract({candidate,prompt,part,reference},index,pcm=null){
  const n=String(index+1).padStart(2,'0');
  const audio=pcm?measureAudio(pcm,16000):null;
  const {criteria,score}=assessSpeaking({transcript:candidate,prompt,part,audio});
  const criterion=name=>criteria.find(item=>item.title===name).score;
  return {id:'S'+n,source:'IELTS.org · Speaking '+n,url,part,reference,score,
    vocabulary:criterion('Lexical resource'),grammar:criterion('Grammatical range and accuracy')};
}

// Structural sensitivity analysis only. Even the highest pre-penalty flow
// value has a finite effect after averaging and rounding. Never feed this
// bound into the scorer as a fabricated observation.
export function optimisticCeiling({vocabulary,grammar}){
  if(![vocabulary,grammar].every(Number.isFinite))return null;
  return Math.round(((vocabulary+grammar+8.5)/3)*2)/2;
}

function readClip(file){
  const bytes=execFileSync('ffmpeg',['-nostdin','-v','error','-f','wav','-i',resolve(file),
    '-ac','1','-ar','16000','-f','f32le','pipe:1'],{maxBuffer:32*1024*1024});
  if(!bytes.length||bytes.length%4)throw Error('Empty or invalid PCM');
  const pcm=new Float32Array(bytes.length/4);
  for(let i=0;i<pcm.length;i++)pcm[i]=bytes.readFloatLE(i*4);
  return pcm;
}

export function compare(path,audioDir){
  const samples=parseSnapshot(path);
  checkSnapshot(samples);
  let clips=0;
  const rows=samples.map((sample,index)=>{
    const file=audioDir&&join(audioDir,'S'+String(index+1).padStart(2,'0')+'.wav');
    if(!file||!existsSync(file))return scoreExtract(sample,index);
    clips++;
    return scoreExtract(sample,index,readClip(file));
  });
  if(audioDir&&!clips)throw Error('No matching candidate clips in directory');
  return {clips,rows};
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  if(!process.argv[2]||process.argv.length>4)throw Error('Usage: node scripts/validation/speaking.mjs snapshot.html [candidate-only-wav-directory]');
  const {clips,rows}=compare(process.argv[2],process.argv[3]);
  const below=rows.filter(r=>optimisticCeiling(r)!==null&&optimisticCeiling(r)<r.reference);
  console.error(JSON.stringify({samples:rows.length,clips,scored:rows.filter(r=>r.score!==null).length,
    referenceAboveCeiling:below.map(r=>r.id)}));
  console.log(JSON.stringify(rows,null,2));
}
