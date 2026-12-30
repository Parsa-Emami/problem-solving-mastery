import {pathToFileURL} from 'node:url';
import {extra} from './writing-extra.mjs';
import {scoreTask} from './writing.mjs';
import {reviewWriting} from '../../site/ielts/writing-rubric.mjs';

// A disjoint set of five tasks. The owner must have the source files locally.
// No prompt, candidate, PDF text or comments are emitted by this entry point.
export function checkExtra(dir){
  return extra(dir).map(({answer,prompt,id,task,track,url,reference})=>{
    const input={track,['task'+task]:answer,prompts:task===1?[prompt,'']:['',prompt]};
    const before=reviewWriting(input).tasks[task-1].score;
    return {id,task,track,url,reference,before,score:scoreTask(answer,prompt,track,task)};
  });
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)
  console.log(JSON.stringify(checkExtra(process.argv[2]),null,2));
