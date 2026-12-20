import { engineeringTracks,sessionHref } from '../../engineering-state.mjs';
import { modules } from './backend.mjs';
import { nodeLessons } from './node.mjs';

export const rubric=[
  ['Correctness','Show the invariant and a changed input that could falsify it.'],
  ['Reproduction','Name a revision, environment, command and observed result.'],
  ['Failure handling','Demonstrate a rejected case and the recovery or safe fallback.'],
  ['Communication','Explain a trade-off in English unaided and name an untested limit.'],
];
const item=(track,n,fields)=>({id:track+'/'+n,n,href:sessionHref(track,n),minutes:90,...fields});
export const courses={
  node:{track:'node',title:engineeringTracks.node,unit:'Session',headline:['Node.js','Crash Course'],
    intro:'Twelve 90-minute sessions for developers who know JavaScript. Implement a typed reservation service and test it on loopback. Use Node 24.12+ and a private terminal for implementation.',
    phases:['Runtime and async control','Streams and persistence','Reliability and delivery'],
    items:nodeLessons.map(([title,fn,url,concept,example,task,question,choices,correct,why],i)=>item('node',i+1,{
      title,fn,concept,example,task,phase:Math.floor(i/4),module:title,gate:i===11,
      output:'Record your '+fn+' implementation, a failing and passing case, one changed input and the limit of the result.',
      quiz:{question,choices,correct,why},reading:[title+' · source',url],
      command:'node labs/engineering/run.mjs '+(i+1)+' --mine\nnode labs/engineering/run.mjs '+(i+1)+' --reference',
    }))},
  backend:{track:'backend',title:engineeringTracks.backend,unit:'Day',headline:['Backend','90'],
    intro:'Build depth in PHP, Laravel and SQL, then deliver a React and TypeScript feature. Turn your evidence into two CVs and three interviews. Allow 90 minutes per day and extra time for setup.',
    phases:['Days 1–30 · Backend depth','Days 31–60 · Ship and recover','Days 61–90 · Interview evidence'],
    items:modules.flatMap(([module,url,concept,question,choices,correct,why,days],i)=>
      days.map(([title,task,output],j)=>{
        const n=i*6+j+1;
        return item('backend',n,{title,concept,task,output,module,phase:Math.floor(i/5),gate:n%30===0,
          quiz:j===5 ? {question,choices,correct,why} : null,reading:[module+' · source',url],
          command:n<=3 ? 'uv sync --locked\nuv run --locked bfa run BFA-002 broken\nuv run --locked bfa run BFA-002 fixed'
            : n<=60 || n>=85 ? 'bash labs/delivery/rehearse.sh --serve'
            : n>=79 && n<=84 ? 'node labs/engineering/run.mjs 11 --reference\nnode labs/engineering/evaluate.mts' : '',
        });
      })),
  },
};

export const templates={
  63:['Backend Software Engineer','PHP and Laravel · Data integrity · Operations','Data correctness project and repeatable test','API decision and scope','Incident and recovery'],
  64:['Full-Stack Software Engineer','User journeys · React and TypeScript · Laravel','Product feature from UI to database','Accessibility and failure states','Delivery and operational evidence'],
};
export function cvDraft(day) {
  const [role,focus,...sections]=templates[day];
  return ['# [Your name] · '+role,'[Location · contact · verified portfolio links]','## Profile','[Two supported sentences about '+focus+']',
    '## Experience','[Employer · title · dates]',...sections.map(s=>'- '+s+' [your contribution, constraint, evidence]'),
    '## Selected practice project','[Label synthetic data and link one reproducible demo.]','## Skills and education','[Verified, relevant facts only.]'].join('\n');
}
export const atlas = 'https://github.com/Parsa-Emami/backend-failure-atlas';
export const guide='https://github.com/Parsa-Emami/problem-solving-mastery/tree/main/labs/engineering';
export const weekly='Start in week one. Review up to five suitable positions per week. Check skills, language and level, then confirm whether this specific role supports hiring from your location. Unknown needs follow-up. Keep the screen private. Nothing is sent.';
export const rhythm='Allow 15 minutes to predict, 50 to implement, 15 to change one condition and 10 to explain the result in English. A phone walkthrough can capture a prediction and trace. Revisit it in a terminal for implementation evidence.';
export function workbook() {
  const lines=[];
  for(const c of Object.values(courses)) {
    lines.push('## '+c.title,c.intro,rhythm,c.track==='backend'?weekly:'Run node labs/engineering/run.mjs all --reference to verify the lab kit.');
    for (const i of c.items) {
      lines.push('### '+c.unit+' '+i.n+' · '+i.title,i.module,i.concept);
      if(i.example) lines.push('~~~text\n'+i.example+'\n~~~');
      lines.push(i.task,i.output,'['+i.reading[0]+']('+i.reading[1]+')');
      if(i.command) lines.push(i.n<=3 && c.track==='backend'?'In a separate Backend Failure Atlas checkout, run these commands individually.':'From the kit root.',
        '~~~sh\n'+i.command+'\n~~~');
      if(i.quiz) lines.push(i.quiz.question,...i.quiz.choices.map(t=>'- '+t),'<details><summary>Review</summary>\n\n'+i.quiz.choices[i.quiz.correct]+' · '+i.quiz.why+'\n\n</details>');
      if (i.gate) lines.push('Independent review · minimum 80/100. Score 0 absent, 15 partial or 25 demonstrated.',...rubric.map(([k,v])=>k+' · '+v));
      if (templates[i.n]) lines.push(cvDraft(i.n));
    }
  }
  return lines;
}
