// Parse the separate examiner sample locally. Never print or publish these rows as-is.
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {join,resolve} from 'node:path';

const sources = {
  'academic-scripts.pdf': [
    'https://assets.ctfassets.net/unrdeg6se4ke/7psERw70IzWShx61vqpBM8/232a251bfe8224e45abe7e51af904f81/ieltsacademicwritingsamplescript.pdf',
    '4d3b54c16ea4664c1b0189d58d2f361c2eeba87968ab58a03c7e606952c8d9b1'
  ],
  'masterclass.pdf': [
    'https://assets.ctfassets.net/unrdeg6se4ke/1h6XtKiH9rNU3FnJsGzpKE/79ed122be2406af7d14027ee263274d2/IELTS_Masterclass_pack_2022.pdf',
    '430b1cf57724cef70a1b9d4049a91cdad98fe34a9c1866b2ec3fa37268c78e1a'
  ],
  'cars.pdf': [
    'https://assets.ctfassets.net/unrdeg6se4ke/4MiHkWZVFTwdpGDEvaDBPn/2a46211869870a9950601c93c67a9597/IELTS-Academic-Writing.pdf',
    '8bdca013fe0b5e949989fea9957945debd3e5b46adc6fd01888d4d03d2a8ae83'
  ]
};
const digest=data=>createHash('sha256').update(data).digest('hex');
const line=text=>text.trim().replace(/\s+/gu,' ');
const paragraphs=text=>text.split(/\r?\n/).map(line).filter(Boolean).join('\n');

function pages(dir,name){
  const file=resolve(dir,name);
  const data=readFileSync(file);
  if(digest(data)!==sources[name][1])throw Error('Review changed edition of '+name);
  const text=execFileSync('pdftotext',['-layout','-enc','UTF-8','-','-'],{input:data,encoding:'utf8'});
  return ['',...text.split('\f')];
}

// The essay booklet omits its questions. Check both against the corresponding task sheets.
export function extra(dir){
  const essays=pages(dir,'academic-scripts.pdf');
  const letter=pages(dir,'masterclass.pdf');
  const cars=line(pages(dir,'cars.pdf')[3]).match(/following topic\. (.+?) Give reasons/)?.[1];
  const nuclear=line(readFileSync(join(dir,'nuclear.txt'),'utf8'));
  const bus=paragraphs(letter[10].match(/minutes on this task:([\s\S]*?)Sourced from/)?.[1]||'');
  if(!cars||digest(nuclear+'\n')!=='921049a5d007d950fc5e6af903bce4673c91b8d9aefa68082068df5ec31ee083'
    ||bus.match(/^•/gm)?.length!==3)throw Error('Check external question extraction');
  const entries=[
    ['X01',6,6,'2A','A',cars],
    ['X02',7,8,'2A','B',cars],
    ['X03',9,10,'2B','A',nuclear],
    ['X04',11,12,'2B','B',nuclear],
    ['X05',13,13,'1','',bus]
  ];
  const seen=new Set();
  return entries.map(([id,start,end,code,script,prompt])=>{
    const task=Number(code[0]),academic=task===2;
    const book=academic?essays:letter;
    const name=academic?'academic-scripts.pdf':'masterclass.pdf';
    const heading=academic?'Academic Writing Sample Task '+code+' Sample Script '+script:'General Training Writing Task 1';
    if(!line(book[start]).includes(heading))throw Error('Check external page mapping for '+id);
    const bands=[...book[end].matchAll(/^\s*Band\s+(\d+(?:\.\d+)?)\s*$/gm)];
    if(bands.length!==1)throw Error('Missing or ambiguous examiner band for '+id);
    const answer=paragraphs(readFileSync(join(dir,(academic?'essay':'letter')+start+'.txt'),'utf8'));
    const key=answer.toLowerCase().replace(/[^a-z0-9]/g,'');
    if(!key||seen.has(key)||/examiner comment|sample script|sample response|\bband\s*\d/i.test(line(answer)))
      throw Error('Empty, duplicate or contaminated transcription for '+id);
    seen.add(key);
    return {id,answer,prompt,track:academic?'academic':'general',task,
      reference:Number(bands[0][1]),url:sources[name][0]+'#page='+start,approximate:false};
  });
}
