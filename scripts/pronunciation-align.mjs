// Use the deployed quantised network and Viterbi implementation for both splits.
import {closeSync,openSync,readFileSync,readSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {isMainThread,parentPort,Worker,workerData} from 'node:worker_threads';
import {alignSpeech,unpack} from '../site/ielts/pronunciation-alignment.mjs';
import {bands} from '../site/ielts/pronunciation-features.mjs';

if(isMainThread){
  const root=process.argv[2];
  const read=name=>JSON.parse(readFileSync(join(root,name)));
  const blocks=read('phones.json'),utterances=read('utterances.json');
  const jobs=[];
  for(let i=0;i<utterances.length;i+=1250){
    const data={root,blocks,rows:utterances.slice(i,i+1250)};
    jobs.push(new Promise((resolve,reject)=>{
      const task=new Worker(new URL(import.meta.url),{workerData:data});
      task.once('message',resolve);
      task.once('error',reject);
    }));
  }
  const rows=(await Promise.all(jobs)).flat();
  writeFileSync(join(root,'aligned.json'),JSON.stringify(rows));
}else{
  const {root,blocks,rows}=workerData;
  const network=unpack(blocks);
  const file=openSync(join(root,'frames.bin'),'r');
  for(const [i,row] of rows.entries()){
    if(i%500===0) console.log('Aligning',row.id);
    const raw=new Float32Array(row.count*bands);
    if(readSync(file,raw,0,raw.byteLength,row.offset*bands*4)!==raw.byteLength)
      throw Error('Short read for '+row.id);
    const frames=Array.from({length:row.count},(_,j)=>raw.subarray(j*bands,(j+1)*bands));
    const result=alignSpeech({...row,frames},row.phones,network);
    if(!result) throw Error('Unalignable recording '+row.id);
    Object.assign(row,result);
  }
  closeSync(file);
  parentPort.postMessage(rows);
}
