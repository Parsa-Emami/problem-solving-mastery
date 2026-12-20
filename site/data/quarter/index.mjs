import {reviews} from './reviews.mjs';
import {addDays} from '../calendar.mjs';
import {titles,quarterStart} from '../../quarter-state.mjs';
import {sources,hiring,scope} from './sources.mjs';
import architecture from './architecture.mjs';
import design from './design.mjs';
import fullstack from './fullstack.mjs';

export const guide='https://github.com/Parsa-Emami/problem-solving-mastery/tree/main/labs/quarter';
export const rhythm='15 min for retrieval, 25 for the lesson and source, 50 for implementation, 20 for a changed case, 10 for an English defense. On a phone, predict and inspect the fixtures. Revisit walkthroughs in a private terminal before claiming implementation.';
const tracks={architecture,design,fullstack};
const outcomes=[
  'Defend service boundaries with diagrams, decision records and executable rules.',
  'Quantify a design, identify the bottleneck and defend recovery under a changed workload.',
  'Deliver a Laravel and React reservation with SQL evidence, accessibility checks and recovery.',
];
export const courses=Object.entries(tracks).map(([key,rows],k)=>({
  key,title:titles[key],unit:'Lesson',outcome:outcomes[k],href:'#q1/course/'+key,
  items:rows.map((row,index)=>{
    const n=index+1,day=index*3+k+1;
    return {...row,n,day,id:key+'/'+n,key,title:row.title,minutes:120,date:addDays(quarterStart,day-1),
      gate:n%10===0,review:reviews[key+'/'+n],reading:sources[row.source],href:'#q1/day/'+day};
  }),
}));
export const calendar=courses.flatMap(c=>c.items).sort((a,b)=>a.day-b.day);
export const byKey=Object.fromEntries(courses.map(c=>[c.key,c]));
export function quarterBook() {
  const lines=['## Q1 2027 · Engineering lab',rhythm,'Start with labs/quarter/README.md. The shared schedule runs 1 January through 31 March. Each course also works on its own.',
    scope,...hiring.map(([name,url,skill,key,n])=>'['+name+']('+url+') · '+skill+' · '+titles[key]+' '+n)];
  for(const i of calendar) {
    const q=i.quiz;
    lines.push('### '+i.date+' · '+titles[i.key]+' '+i.n+' · Day '+i.day+' · '+i.title,i.concept,i.task,i.output,
      '['+i.reading[0]+']('+i.reading[1]+')',q.question,...q.choices.map(c=>'- '+c),
      '<details><summary>Compare after your attempt</summary>\n\n'+q.choices[q.correct]+' · '+q.why+'\n\n</details>');
    if (i.gate) lines.push('Panel follow-up',i.review[0],
      '<details><summary>Compare after your defense</summary>',i.review[1],i.review[2],'</details>',
      'Independent review required. Score correctness, reproduction, failure handling and communication at 0, 15 or 25 each. Minimum 80/100 with all earlier work recorded in this course.');
  }
  return lines;
}
