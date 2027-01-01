import {projects} from '../site/role-projects/contracts.mjs';
import {units,roadmap,pathFor,training,sources,rubric,hostedIDE} from '../site/security/course.mjs';

const lines=['# Security Engineering & Backend','[Study guide](docs/security-engineering.md) · [Local practice](labs/security-lab/README.md) · [SQLite project runner](labs/role-projects/README.md)',
  'Read the lesson, run each exercise with synthetic data and record the expected and actual results. The answer key follows the projects.'];
const list=items=>items.map((text,i)=>(i+1)+'. '+text).join('\n');
const reading=([title,url,focus])=>'- ['+title+']('+url+') — '+focus;
lines.push('## What to do next',list(roadmap.map(({role,reason})=>'['+role.name+']('+hostedIDE(role.id)+') — '+reason)),
  'The links open the online IDE. Run the sample and submit your implementation to the hidden tests for an automatic grade. The study notes and review checklist below are for your portfolio.',
  '## Additional reading',training.map(reading).join('\n'));
for(const u of units.values()){
  lines.push('## '+(u.week?'Week '+u.week:'Workshop '+u.id)+' · '+u.title,u.term,u.objective,...u.lesson,
    '### Worked example',u.example,'### Hands-on lab','~~~text\n'+u.fixture+'\n~~~',list(u.steps),
    '**Evidence to collect** '+u.evidence,'**Change one condition** '+u.transfer,'### Quiz',u.question,list(u.options),
    u.sources.map(id=>reading(sources[id])).join('\n'));
}
lines.push('## Final projects','Use these checks to prepare for an independent review of your evidence.',list(rubric));
for(const {role:r} of roadmap){
  const project=projects[r.id];
  lines.push('### '+r.name,'['+r.title+']('+r.url+') · '+r.signal,
    pathFor(r.id).map(u=>u.id).join(' → '),'#### '+project.title,project.mission,'[Open online IDE]('+hostedIDE(r.id)+')',
    list(project.rules),'**Sample input**','~~~json\n'+JSON.stringify(project.sample,null,2)+'\n~~~',
    '**Expected output**','~~~json\n'+JSON.stringify(project.expected,null,2)+'\n~~~',
    '#### Portfolio extension','**'+r.project+'**',project.next,r.brief,
    '#### Portfolio deliverables',list(r.deliverables),'#### Acceptance checks',list(r.acceptance),r.change,'**Interview** '+r.interview);
}
lines.push('## Answer key');
for(const u of units.values())lines.push('**'+u.title+'** · '+(u.correct+1)+' · '+u.why);
for(const {role:r} of roadmap)lines.push('**'+r.project+'** · '+r.review);
process.stdout.write(lines.join('\n\n')+'\n');
