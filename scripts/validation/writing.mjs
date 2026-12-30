// Offline replay of the published sample responses. Only score rows leave this process.
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {assessWriting} from '../../site/ielts/writing-feedback.mjs';

export const sources = {
  acd: {
    url: 'https://ielts.org/cdn/computer-delivered-sample-tests-academic-writing/ielts-academic-writing-example-responses-to-parts-1-and-2-with-band-scores-and-examiner-comments.pdf',
    digest: 'cb320fda1d1eb3311900747a856c6c01520203357b1951be466dcac7f2ee9e72'
  },
  gtd: {
    url: 'https://cdn.ielts.org/computer-delivered-sample-tests-general-training-writing/ielts-general-training-writing-example-responses-to-parts-1-and-2-with-band-scores-and-examiner-comments.pdf',
    digest: 'ee8cd63e1f5639752845a7900a30abd3284e016f24608de26495268e52b1f68a'
  },
  ac: {
    url: 'https://ielts.org/cdn/Sample-tests/ielts-academic-writing-sample-tasks-2023.pdf',
    digest: 'f9b5b43fbb3f070741f970ecf2adbfaaef8b2f520eb5e2d350bae39557b1c7af'
  },
  gt: {
    url: 'https://ielts.org/cdn/Sample-tests/ielts-general-training-writing-sample-tasks-2023.pdf',
    digest: 'd560b68b935a93f5caccfa053da956ccae3791d3b06c717bbf7297b16569a4bb'
  }
};

// PDF page of each response, page with examiner band, task identifier, response.
// Keep the text-layer versions of GT 1A/A and 2A/A instead of counting GT pp. 8,16–17 twice.
const pages = {
  acd: [[2,2,'1','1'],[3,3,'1','2'],[4,4,'2','1'],[5,5,'2','2']],
  gtd: [[2,2,'1A','A'],[3,3,'2A','A']],
  ac: [
    [9,9,'1A','A'],[10,10,'1A','B'],[11,11,'1B','A'],[12,12,'1B','B'],
    [13,13,'1C','A'],[14,15,'1C','B'],[16,17,'1C','C'],
    [18,18,'2A','A'],[19,20,'2A','B'],[21,22,'2A','C'],[23,24,'2B','A'],[25,26,'2B','B']
  ],
  gt: [
    [9,9,'1A','B'],[10,10,'1B','A'],[11,11,'1B','B'],[12,13,'1B','C'],[14,15,'1B','D'],
    [18,19,'2A','B'],[20,20,'2B','A'],[21,22,'2B','B'],[23,24,'2B','C']
  ]
};

function pdfPages(dir,key){
  const path=resolve(dir,key+'.pdf');
  const digest=createHash('sha256').update(readFileSync(path)).digest('hex');
  if(digest!==sources[key].digest)throw Error('Review the changed PDF before scoring '+key);
  return ['',...execFileSync('pdftotext',['-layout','-enc','UTF-8',path,'-'],{encoding:'utf8'}).split('\f')];
}

const line=s=>s.trim().replace(/\s+/gu,' ');
const paragraphs=s=>s.split(/\r?\n/).map(line).filter(Boolean).join('\n');

export function digitalResponse(key,page,pdfPage){
  const parts=pdfPage.split(/Examiner\s+comment/i);
  if(parts.length!==2)throw Error('Missing or ambiguous examiner boundary');
  if(key==='gtd'){
    const body=parts[0].split(/Sample Script A\s*/)[1];
    const blocks=body?.trim().split(/\n\s*\n/).map(line);
    if(blocks?.length!==({2:7,3:9})[page])throw Error('Check GT response boundaries');
    // Last block in both GT responses is a signature.
    blocks[blocks.length-1]='Candidate';
    return blocks.join('\n');
  }
  // The layout text has soft line wraps. Restore the PDF's paragraph breaks.
  const counts=({2:[3,8,4],3:[2,4,2],4:[3,4,5,3],5:[3,12,10,2]})[page];
  const body=parts[0].split(/Candidate Response [12]\s*/)[1]?.replace(/^WRITING TASK 2\s*/,'');
  const lines=body&&paragraphs(body).split('\n');
  if(key!=='acd'||!counts||lines?.length!==counts.reduce((n,m)=>n+m,0))
    throw Error('Check Academic response boundaries');
  return counts.map(n=>lines.splice(0,n).join(' ')).join('\n');
}

// Independent visual readings of the PAPER figures for the scorer's table format.
// Rounded bar heights and selected curve points, not an exact numerical answer key.
const figure = {
  '1A': [
    ['Period (thousands)','Male full-time','Male part-time','Female full-time','Female part-time'],
    ['1970/71',100,1000,50,750],['1980/81',150,870,200,830],['1990/91',225,900,225,1100]
  ],
  '1B': [
    ['Time (UK population over 4, %)','Television','Radio'],
    ['06:00',0,6],['08:00',6,21],['08:30',6,27],['12:00',4,18],['13:00',14,15],
    ['16:00',20,14],['18:00',42,8],['19:30',47,7],['22:00',45,7],['00:00',23,5],
    ['02:00',2,1],['04:00',2,2]
  ],
  '1C': [
    ['Stage','Inputs or conditions'],['Digging','Clay'],['Screening','Metal grid and roller'],
    ['Shaping','Sand, water, wire cutter or mould'],['Drying oven','24–48 hours'],
    ['Kiln','200–980°C then 870–1300°C'],['Cooling chamber','48–72 hours'],
    ['Packaging','Bricks'],['Delivery','Truck']
  ]
};

function getPrompt(docs,key,code){
  // No original question or chart in this booklet. These four cases are sensitivity checks only.
  if(key==='acd')return code==='1'
    ? 'Compare the modes of transport children used on trips to and from school in 1990 and 2010.'
    : 'Average health will be worse in future than it is today. To what extent do you agree or disagree?';
  const academic=key==='ac';
  const page=(academic?{'1A':3,'1B':4,'1C':5,'2A':6,'2B':7}:{'1A':3,'1B':4,'2A':5,'2B':6})[code];
  const text=docs[academic?'ac':'gt'][page];
  if(!line(text).includes('Sample Task – '+code))throw Error('Check prompt identity');
  if(code.startsWith('2'))return line(text.match(/following topic:([\s\S]+?)Give reasons/)[1]);
  const task=text.split('minutes on this task.')[1];
  if(academic)return [line(task.split('Write at least')[0]),...figure[code].map(row=>row.join(' | '))].join('\n');
  const letter=paragraphs(task.split(/Page \d+ of 24/)[0]);
  if(letter.match(/^•/gm)?.length!==3)throw Error('Expected three letter points');
  return letter;
}

export function scoreTask(answer,prompt,track,task){
  if(![1,2].includes(task)||!['academic','general'].includes(track)||!prompt?.trim()||!answer?.trim())
    throw Error('Missing or invalid case input');
  if(/examiner comment|sample script|candidate response|\bband\s*\d/i.test(line(answer)))
    throw Error('Possible non-candidate text in response');
  const prompts=task===1?[prompt,'']:['',prompt];
  return assessWriting({track,prompts,['task'+task]:answer}).tasks[task-1].score;
}

export function compare(dir,manual=false){
  const docs={}, rows=[], seen=new Set();
  for(const key of ['acd','gtd','gt',...(manual?['ac']:[])])docs[key]=pdfPages(dir,key);
  for(const [key,entries] of Object.entries(pages)){
    const paper=key==='ac'||key==='gt';
    if(paper&&!manual)continue;
    const track=key.startsWith('ac')?'academic':'general';
    for(const [start,end,code,number] of entries){
      const task=Number(code[0]);
      const page=docs[key][start];
      const heading=paper?'Sample Task '+code+' Sample Script '+number:
        key==='acd'?'Writing Part '+code+' Candidate Response '+number:'Sample Task '+task+' Sample Script '+number;
      if(!line(page).replace(/ – /g,' ').includes(heading))throw Error('Check response mapping for '+key+start);
      const answer=paper?paragraphs(readFileSync(join(dir,key+start+'.txt'),'utf8')):digitalResponse(key,start,page);
      const fingerprint=line(answer).toLowerCase().replace(/[^a-z0-9]/g,'');
      if(seen.has(fingerprint))throw Error('Repeated response');
      seen.add(fingerprint);
      const score=scoreTask(answer,getPrompt(docs,key,code),track,task);
      const match=docs[key][end].match(/Examiner\s+comment\s+Band\s+(\d+(?:\.\d+)?)/i);
      if(!match)throw Error('Missing band for '+key+start);
      const id='W'+String(rows.length+1).padStart(2,'0');
      const source='IELTS.org · '+(track==='academic'?'Academic':'GT')+' '+code+' · '+
        (paper?'paper':'digital')+' p.'+start+(end===start?'':'–'+end)+' · '+(paper?'script ':'response ')+number;
      rows.push({id,source,url:sources[key].url+'#page='+start,task,track,reference:Number(match[1]),score,
        ...(paper?{manual:true}:{}),...(key==='acd'?{approximate:true}:{})});
    }
  }
  return rows;
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const [dir,flag,...extra]=process.argv.slice(2);
  if(!dir||(flag&&flag!=='--manual')||extra.length)throw Error('Usage: node scripts/validation/writing.mjs DIRECTORY [--manual]');
  console.log(JSON.stringify(compare(dir,flag==='--manual'),null,2));
}
