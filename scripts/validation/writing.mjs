// Offline replay of the published sample responses. Only score rows leave this process.
import {pathToFileURL} from 'node:url';
import {assessWriting} from '../../site/ielts/writing-feedback.mjs';

import {writingCases} from './writing-cases.mjs';
export {digitalResponse,sources} from './writing-cases.mjs';

const line=s=>s.trim().replace(/\s+/gu,' ');

export function scoreTask(answer,prompt,track,task){
  if(![1,2].includes(task)||!['academic','general'].includes(track)||!prompt?.trim()||!answer?.trim())
    throw Error('Missing or invalid case input');
  if(/examiner comment|sample script|candidate response|\bband\s*\d/i.test(line(answer)))
    throw Error('Possible non-candidate text in response');
  const prompts=task===1?[prompt,'']:['',prompt];
  return assessWriting({track,prompts,['task'+task]:answer}).tasks[task-1].score;
}

export function compare(dir,manual=false){
  return Array.from(writingCases(dir,manual),({answer,prompt,...row})=>({
    ...row,score:scoreTask(answer,prompt,row.track,row.task)
  }));
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const [dir,flag,...extra]=process.argv.slice(2);
  if(!dir||(flag&&flag!=='--manual')||extra.length)throw Error('Usage: node scripts/validation/writing.mjs DIRECTORY [--manual]');
  console.log(JSON.stringify(compare(dir,flag==='--manual'),null,2));
}
