// Offline only. The preparation scripts validate the source material before
// decoding. No deployment-time requests to the university or to IELTS.
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import * as current from '../../site/ielts/speaking-feedback.mjs';

const identifiers=[['S02','H57'],['P05','P06','P20','P45','P53','P62','P67','P68']];
export function pcm16(bytes){
  // The two Python preparation scripts emit a canonical mono PCM wave file.
  if(bytes.length<44||bytes.toString('ascii',0,4)!=='RIFF'||bytes.toString('ascii',8,16)!=='WAVEfmt '||
     bytes.readUInt32LE(4)!==bytes.length-8||bytes.readUInt32LE(16)!==16||
     bytes.readUInt16LE(20)!==1||bytes.readUInt16LE(22)!==1||bytes.readUInt32LE(24)!==16000||
     bytes.readUInt16LE(34)!==16||bytes.toString('ascii',36,40)!=='data'||
     bytes.readUInt32LE(40)!==bytes.length-44||bytes.length%2||bytes.length>44+300*32000)
    throw Error('Use the original mono WAV from the preparation script');
  return Float32Array.from({length:(bytes.length-44)/2},(_,i)=>bytes.readInt16LE(44+2*i)/32768);
}

export function audioReplay(part3,part2,scorer=current){
  return [part3,part2].flatMap((dir,index)=>{
    if(!dir)throw Error('Two local prepared audio directories are required');
    const rows=JSON.parse(readFileSync(join(dir,'paired.json'),'utf8'));
    if(!Array.isArray(rows)||rows.length!==identifiers[index].length||
      rows.some(({id,part},i)=>id!==identifiers[index][i]||part!==3-index))throw Error('Unexpected extracts or ordering');
    return rows.map(({id,part,candidate,prompt,reference})=>{
      const pcm=pcm16(readFileSync(join(dir,id+'.wav')));
      const audio=scorer.measureAudio(pcm);
      const r=scorer.assessSpeaking({transcript:candidate,prompt,part,audio});
      const [flow,vocabulary,grammar,pronunciation]=r.criteria.map(c=>c.score);
      return {id,part,origin:part===3?'examiner':'practice',
        reference,seconds:Math.round(pcm.length/16000),wpm:r.wpm,flow,vocabulary,grammar,pronunciation,score:r.score};
    });
  });
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)
  console.log(JSON.stringify(audioReplay(process.argv[2],process.argv[3]),null,2));
