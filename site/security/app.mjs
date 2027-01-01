import {el,link,button,field,choice,check} from '../dom.mjs';
import {units,roleMap,phases,phase,pathFor,sources,training,rubric,roadmap,studyPlan,hostedIDE} from './course.mjs';
import {storageKey,merge,answerRecord,summary,nextStep} from './state.mjs';
import {drills} from './drills.mjs';
import {projects} from '../role-projects/contracts.mjs';
import {offlineKit} from '../offline-kit.mjs';

const main=document.querySelector('main');
const alert=document.querySelector('#alert');
const p=(t,c='')=>el('p',t,c);
const eyebrow=t=>p(t,'eyebrow');
const h=t=>el('h2',t);
const code=t=>el('pre',t);
const wrap=(cls,...nodes)=>{const node=el('div','',cls);node.append(...nodes);return node;};
const card=(...nodes)=>wrap('card stack',...nodes);
const row=(...nodes)=>wrap('row',...nodes);
const action=(title,url,primary=false)=>link(title,url,'action'+(primary?' primary':''));
const status=()=>{const s=p('');s.setAttribute('role','status');return s;};
const list=(items,ordered=true)=>{
  const node=el(ordered?'ol':'ul');
  for(const line of items)node.append(el('li',line));
  return node;
};
const details=(title,...nodes)=>{
  const node=el('details');node.append(el('summary',title),...nodes);return node;
};
const unitURL=(u,role)=>'#unit/'+u.id+(role?'/'+role.id:'');
const pathURL=role=>role?'#path/'+role.id:'#home';
const label=u=>u.week?'Week '+u.week:'Workshop';
const plural=(n,word)=>n+' '+word+(n===1?'':'s');
const number=i=>String(i+1).padStart(2,'0');
function kitLink(){
  const widget=offlineKit();
  const a=widget.querySelector('a');
  a.className='action';
  a.download='lab-kit.zip';
  widget.querySelector('button').className='';
  return widget;
}
function ideLink(role,primary=true){
  const url=new URL('../final.html',import.meta.url);
  url.searchParams.set('final',role.id);
  const a=action('Open online IDE',url.href,primary);
  a.setAttribute('aria-label','Open online IDE for '+role.name);
  return a;
}
function grading(role){
  const project=projects[role.id];
  return wrap('card stack grading',eyebrow('Graded project'),h(project.title),p(project.mission),
    row(ideLink(role),link('Open private studio directly',hostedIDE(role.id))),
    p('Run the sample, then submit your code for hidden tests and an automatic grade. Sign in to the private studio when prompted.'),
    details('Input and output requirements',list(project.rules),el('h3','Sample input'),code(pretty(project.sample)),
      el('h3','Expected output'),code(pretty(project.expected))),
    p('The studio keeps your grades. Course backups contain your quiz answers and notes. Use synthetic data only.','muted'));
}
const pretty=input=>JSON.stringify(input,null,2);
let state=merge();
function warn(text){
  alert.hidden=false;alert.textContent=text;
}
function sync(){
  const raw=localStorage.getItem(storageKey);
  if(raw!==null)state=merge(state,JSON.parse(raw));
}
try{sync();}catch{warn('Could not read saved work. Export your portfolio before leaving.');}
function save(snapshot){
  state=merge(state,snapshot);
  try{
    sync();
    localStorage.setItem(storageKey,JSON.stringify(state));
    alert.hidden=true;
    return true;
  }catch{
    warn('Could not save to this browser. Export your portfolio before leaving.');
    return false;
  }
}
function record(id,data){
  return save({course:storageKey,records:{[id]:data}});
}
document.querySelector('#export').onclick=()=>{
  const url=URL.createObjectURL(new Blob([pretty(state)],{type:'application/json'}));
  const a=link('Portfolio',url);
  a.download='security-lab.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),3000);
};

function reading([name,url,focus]){
  const a=Object.assign(link(name,url),{target:'_blank',rel:'noopener noreferrer'});
  return wrap('reading',a,p(focus,'muted'));
}
function unitLink(u,role){
  const a=link('',unitURL(u,role),'unit');
  const s=summary(u,state.records[u.id]);
  const flag=s.review?'Review due':s.done?'Complete':s.passed?'Add evidence':s.recorded?'Take quiz':state.records[u.id]?.quiz?'Try again':'';
  a.append(el('b',u.week?String(u.week).padStart(2,'0'):'＋'),wrap('',el('strong',u.title),el('small',u.term)));
  if(flag)a.append(el('span',flag,'status'));
  return a;
}
function syllabus(path,role){
  const group=wrap('stack');
  for(const [i,title] of phases.entries()){
    const items=path.filter(u=>phase(u)===i);
    if(items.length)group.append(h(title),wrap('card shelf',...items.map(u=>unitLink(u,role))));
  }
  return group;
}
function nextRole(role){
  const i=roadmap.findIndex(step=>step.role===role);
  const next=roadmap[i+1];
  return next?card(eyebrow('After this project · '+number(i+1)+' of '+roadmap.length),
    h(next.role.name),p(next.reason),row(action('View next path',pathURL(next.role)),link('Compare paths','#roles'))):
    card(h('Review your portfolio'),p('Pick one decision from each project and explain how the evidence changed your approach.'),
      row(action('Open portfolio','#progress'),link('Compare paths','#roles')));
}
function recommendation(index){
  const heading=wrap('row spread',h('What to do next'),link('What should I study next?','#roadmap'));
  if(index<0)return card(heading,p('All seven project checklists are complete. Review your grades in the studio and revisit any failed tests.'),
    row(action('Review projects','#progress'),link('Compare paths','#roles')));
  const {role,reason}=roadmap[index];
  const {next}=nextStep(pathFor(role.id),state);
  const options=row(action('Project brief','#project/'+role.id),ideLink(role));
  if(next)options.prepend(action(next.review?'Review lesson':'Open lesson',unitURL(next.unit,role)));
  return wrap('card stack recommendation',heading,eyebrow('Recommended path '+number(index)+' of '+roadmap.length),
    wrap('row',el('h3',role.name),link('View path',pathURL(role))),p(reason),options,
    details('Why this order?',p('Each project builds on the last. You can start with any role. Completing its review checklist moves this suggestion forward. Shared lessons count across paths.'),
      orderedPaths()));
}
function orderedPaths(){
  const steps=el('ol','','path-list');
  for(const {role,reason} of roadmap){
    const step=el('li');
    step.append(link(role.name,pathURL(role)),p(reason,'muted'));
    steps.append(step);
  }
  return steps;
}
function routeGuide(){
  const steps=el('ol','','card path-list courses');
  for(const {title,href,goal} of studyPlan){
    const step=el('li');
    step.append(link(title,href),p(goal,'muted'));
    steps.append(step);
  }
  const backend=studyPlan.find(c=>c.id==='backend');
  const first=roadmap[0].role;
  main.append(eyebrow('Study plan · 13 courses'),el('h1','What should I study next?'),
    wrap('card stack grading',h('Already building software?'),
      p('Start with Backend Systems. If you can explain a retry after a lost reply and test that the balance changes only once, go straight to the Backend Engineer project.'),
      row(action('Start with Backend Systems',backend.href,true),action('Read the backend brief','#project/'+first.id),ideLink(first,false))),
    h('Seven projects in order'),p('Follow each role link to its lessons, warm-up and graded project. Use the warm-up to decide which skills to revisit.'),
    wrap('card',orderedPaths()),
    h('Full learning path'),p('New to programming? Start with the first course. Move on when you can demonstrate the task under its title.'),
    steps);
}
function overview(role){
  const path=pathFor(role?.id);
  const {count,next,due}=nextStep(path,state);
  const bar=Object.assign(el('progress'),{max:path.length,value:count});
  bar.setAttribute('aria-label','Lessons completed');
  const metric=wrap('metric',el('strong',count+' of '+path.length),bar,
    p('Lessons with a correct answer and evidence','muted'),
    p(due.length?plural(due.length,'review')+' due':'No reviews due'));
  const title=role?.name??'Security Engineering & Backend';
  const intro=role?.focus??'Trace a request, protect the data it touches and decide when a change is safe to ship. Build a graded project for each role.';
  const started=path.some(u=>state.records[u.id]);
  const prompt=next?.review?'Review':started?'Continue':'Start';
  const nextLink=next?action(prompt+' · '+next.unit.title,unitURL(next.unit,role),true)
    :action('Choose a project',role?'#project/'+role.id:'#roles',true);
  const countText=role?plural(role.weeks.length,'week')+' · '+plural(path.length-role.weeks.length,'workshop'):
    '24 weeks · 8 workshops · 7 graded projects';
  const index=roadmap.findIndex(({role:r})=>!state.records['project-'+r.id]?.work?.marks.every(Boolean));
  const firstPath=!role&&index>=0&&!started?roadmap[index].role:null;
  const buttons=row(firstPath?action('Start · '+firstPath.name,pathURL(firstPath),true):nextLink);
  if(next)buttons.append(role?action('Project brief','#project/'+role.id):action('Compare paths','#roles'));
  if(role)buttons.append(ideLink(role,false));
  main.append(wrap('hero',wrap('',eyebrow(role?.title??'Career program'),el('h1',title),p(intro),p(countText,'muted'),buttons),metric));
  if(role){
    main.append(card(h('What this role involves'),p(role.signal),row(link('Role reference',role.url),
      link('Try the warm-up','#practice/'+role.id),link('Compare paths','#roles'))));
  }else{
    main.append(recommendation(index),details('Study plan and prerequisites',
      p('Start with the introductory resources if HTTP, loops, conditionals or SQL queries are new to you. Try the entry exercise and one quiz from each section before reading the worked example. Study any week where you cannot explain the result.'),
      p('Each week, allow one hour to study, two hours to run the lab and one hour to defend your decision. Set aside two hours per workshop and about 16 hours per project. The full course with one project takes about 128 hours.'),
      p('A correct answer and a saved evidence check complete a lesson. Review a mistake the next day and a successful recall after a week. Use synthetic data and keep secrets out of notes and code.'),
      row(link('Entry exercise','./#applied/security-lab'),link('Prerequisites','#resources')),kitLink()));
  }
  const picker=wrap('row');
  const select=field(picker,'Learning path','select');
  choice(select,'','All lessons');
  for(const {role:r} of roadmap)choice(select,r.id,r.name);
  select.value=role?.id??'';
  select.onchange=()=>{location.hash=pathURL(roleMap.get(select.value));};
  const query=field(picker,'Search lessons','input',{type:'search',maxLength:64,placeholder:'Permissions, AWS, API…'});
  const found=status();
  const results=wrap('stack',syllabus(path,role));
  const normalize=t=>t.normalize('NFKC').toLowerCase().replace(/[\s-]/g,'');
  query.oninput=()=>{
    const q=normalize(query.value.trim());
    const filtered=path.filter(u=>normalize([u.title,u.term,u.objective,...u.sources.map(i=>sources[i][0])].join(' ')).includes(q));
    found.textContent=q?filtered.length?plural(filtered.length,'lesson')+' found.':'No lessons found. Try a shorter search or choose all lessons.':'';
    results.replaceChildren(syllabus(filtered,role));
  };
  main.append(picker,found,results);
  if(role)main.append(row(action('Try the warm-up','#practice/'+role.id),action('Project brief','#project/'+role.id,true)),nextRole(role));
}
function chooseRoles(practice){
  main.append(eyebrow(practice?'Reference models':'Recommended order'),el('h1',practice?'Practice labs':'Career paths'),
    p(practice?'Predict a result, edit the JSON and run a local example. When you can explain the decision, open the online IDE to build the graded project.':
      'Start with Backend Engineer if you are exploring security. For a specific job, jump straight to that role. Six paths use example job postings. The standalone backend path builds the foundation for them.'),
    wrap('grid paths',...roadmap.map(({role:r,reason},i)=>wrap('card lane',
      eyebrow(number(i)+' / '+number(roadmap.length-1)),h(r.name),p(practice?drills[r.id].title:reason),
      p(practice?plural(drills[r.id].cases.length,'example'):r.project,'muted'),
      row(action(practice?'Warm-up':'Lessons',(practice?'#practice/':'#path/')+r.id),link('Project brief','#project/'+r.id),ideLink(r))))));
  if(practice)main.append(kitLink(),link('Local setup guide','https://github.com/Parsa-Emami/problem-solving-mastery/tree/main/labs/security-lab'));
}
function quiz(u){
  const box=card(h('Make a decision'));
  const choices=el('fieldset');
  choices.append(el('legend',u.question));
  const radios=u.options.map((t,i)=>{
    const radio=field(choices,t,'input',{type:'radio',name:'answer',value:i});
    radio.parentElement.prepend(radio);return radio;
  });
  const response=status(),history=p('','muted');
  const showHistory=()=>{
    const q=state.records[u.id]?.quiz;
    if(!q)return;
    const result=a=>a===u.correct?'correct':'incorrect';
    const date=new Date(summary(u,state.records[u.id]).due).toLocaleDateString('en-GB',{dateStyle:'medium'});
    history.textContent='First answer '+result(q.first)+' · Latest answer '+result(q.answer)+' · Review on '+date;
  };
  showHistory();
  box.append(choices,button('Check answer',()=>{
    const index=radios.findIndex(x=>x.checked);
    if(index<0){response.textContent='Choose one answer.';return;}
    record(u.id,{quiz:answerRecord(state.records[u.id]?.quiz,index)});
    response.className=index===u.correct?'ok':'warn';
    response.textContent=(index===u.correct?'Correct. ':'Try again. ')+u.why;
    showHistory();
  },'primary'),response,history);
  return box;
}
function evidence(id,project=false){
  const old=state.records[id]?.work;
  const box=card(h(project?'Project review checklist':'Save practical evidence'),
    p('Record what you expected, what happened and why. Write at least 40 characters to confirm a check. Save your notes before leaving.','muted'));
  const notes=field(box,'My notes','textarea',{rows:6,dir:'auto',maxLength:5000,value:old?.text??''});
  const checks=(project?rubric:['I checked the original output and ran the changed case.']).map((line,i)=>check(box,line,old?.marks[i]??false));
  const msg=status();
  const feedback=()=>{
    const n=state.records[id]?.work?.marks.filter(Boolean).length??0;
    return project?n+' of '+rubric.length+' review items complete.':n?'Evidence confirmed.':'Draft only.';
  };
  if(old)msg.textContent=feedback();
  box.append(button('Save notes',()=>{
    const marks=checks.map(c=>c.checked);
    if(notes.value.trim().length<40&&marks.some(Boolean)){
      msg.textContent='Write at least 40 characters or uncheck the boxes to save a draft.';return;
    }
    const ok=record(id,{work:{at:Date.now(),text:notes.value,marks}});
    msg.textContent=(ok?'Saved. ':'Kept in this tab only. ')+feedback();
  },'primary'),msg);
  if(project)box.append(p('These checks guide your next recommendation. Only submitted code affects your grade.','muted'));
  return box;
}
function lesson(u,role){
  const path=pathFor(role?.id);
  const i=path.indexOf(u);
  const next=path[i+1];
  const nav=row(link('Back to syllabus',pathURL(role)));
  if(i>0)nav.append(link('Previous lesson',unitURL(path[i-1],role)));
  if(next)nav.append(action('Next · '+next.title,unitURL(next,role),true));
  else nav.append(action(role?'Project brief':'Choose a project',role?'#project/'+role.id:'#roles',true));
  const related=roadmap.map(step=>step.role).filter(r=>pathFor(r.id).includes(u));
  main.append(link('← '+(role?.name??phases[phase(u)]),pathURL(role)),eyebrow(u.term),el('h1',label(u)+' · '+u.title),p(u.objective,'callout'),
    wrap('flow',wrap('stack',
      card(h('Lesson'),...u.lesson.map(t=>p(t)),details('Worked example',p(u.example))),
      card(h('Hands-on lab'),code(u.fixture),list(u.steps),h('Evidence to collect'),p(u.evidence),h('Change one condition'),p(u.transfer)),
      quiz(u),evidence(u.id)),
      wrap('stack',card(h('Guided reading'),...u.sources.map(id=>reading(sources[id]))),
        card(h('Related practice'),...related.map(r=>wrap('',el('small',r.name),link(drills[r.id].title,'#practice/'+r.id)))))),
    nav);
}
function localProject({id}){
  const run='node labs/role-projects/run.mjs '+id+' '+id+'.mjs --db work.sqlite --id first';
  return details('Run the project locally with SQLite',
    p('Extract the kit and save your solution beside the labs directory as '+id+'.mjs or '+id+'.py. Use Node.js 24. For Python, replace the solution filename in the command and install Python 3.'),
    p('Run only code you trust. Local code uses your device permissions and the database stores inputs and results as plain text. Use synthetic records.'),
    kitLink(),code(run+'\n'+run+'\nnode labs/role-projects/run.mjs report --db work.sqlite --project '+id),
    p('The first run compares your result with the public sample. The second reads the saved receipt. Expect one batch in the report. Choose a fresh ID when testing changes. Only online submissions receive a grade.'),
    link('Local runner guide','https://github.com/Parsa-Emami/problem-solving-mastery/tree/main/labs/role-projects'));
}
function project(r){
  main.append(link('← Back to path','#path/'+r.id),eyebrow(r.name),el('h1',r.project),grading(r),localProject(r),
    h('Portfolio extension'),p(projects[r.id].next,'callout'),p(r.brief),
    wrap('pair',card(h('Portfolio deliverables'),list(r.deliverables)),card(h('Acceptance checks'),list(r.acceptance))),
    details('After the first run · change one condition',p(r.change)),card(h('Interview question'),p(r.interview),
      p('Take three minutes to explain your decision using one number, one constraint and one next step.','muted'),details('Reviewer guide',p(r.review))),
    evidence('project-'+r.id,true),row(action('Try the warm-up','#practice/'+r.id),link('View portfolio','#progress')),nextRole(r));
}
function practice(r){
  const d=drills[r.id];
  const form=card(h('Predict and run'));
  const pick=field(form,'Choose an example','select');
  d.cases.forEach((_,i)=>choice(pick,String(i),'Example '+(i+1)));
  const input=field(form,'Editable JSON input','textarea',{className:'code',rows:9,maxLength:8192,spellcheck:false});
  const answer=field(form,'Predicted output without quotes','input',{maxLength:80,autocomplete:'off',spellcheck:false});
  const msg=status(),reason=p('','muted');
  msg.id='prediction';
  const clear=()=>{msg.textContent='';reason.textContent='';};
  pick.onchange=()=>{input.value=pretty(d.cases[pick.value].input);answer.value='';clear();};
  pick.onchange();input.oninput=clear;answer.oninput=clear;
  form.append(row(button('Run reference model',()=>{
    clear();
    if(!answer.value.trim()){msg.textContent='Predict the output first.';return;}
    let data;
    try{data=JSON.parse(input.value);}catch{msg.textContent='Invalid JSON. Fix the input or reset the example.';return;}
    const value=d.run(data);
    const hit=answer.value.trim()===value;
    msg.className=hit?'ok':'warn';
    msg.textContent=(hit?'Correct prediction. ':'Different result. ')+'The model returned '+value;
    const example=d.cases.find(c=>JSON.stringify(c.input)===JSON.stringify(data));
    reason.textContent=example?.reason??'Find the rule that determined the result. Change one field and test your explanation.';
  },'primary'),button('Reset example',pick.onchange,'')),msg,reason);
  const cli=card(h('Run the warm-up offline'),p('Unzip the lab kit and implement this role’s function in labs/security-lab/student.mjs. Run this command from the extracted folder with Node.js 24.'),
    kitLink(),code('node labs/security-lab/check.mjs '+r.id+' --mine'),
    p('Compare the reference implementation against the same public examples.'),
    code('node labs/security-lab/check.mjs '+r.id+' --reference'),
    link('Local checker guide','https://github.com/Parsa-Emami/problem-solving-mastery/tree/main/labs/security-lab'));
  main.append(link('← All practice labs','#practice'),eyebrow(r.name),el('h1',d.title),p(d.task,'callout'),
    wrap('pair',form,wrap('stack',grading(r),cli)),row(link('View path','#path/'+r.id),action('Project brief','#project/'+r.id,true)));
}
function resources(){
  main.append(eyebrow('Reading room'),el('h1','Courses and references'),
    p('Reviewed on 1 January 2027. Lessons and practice files are in the offline kit. External readings and grading need a connection. Some vendor courses require an organization account. You can complete the labs without buying a course or a cloud subscription.'),
    h('Supplementary courses'),wrap('grid',...training.map(entry=>card(reading(entry)))),
    h('Reading by lesson'));
  for(const u of units.values())main.append(details(label(u)+' · '+u.title,
    link('Open lesson',unitURL(u)),...u.sources.map(id=>reading(sources[id]))));
}
function portfolio(){
  const {count,due}=nextStep(pathFor(),state);
  const logs=[...units.values()].filter(u=>state.records[u.id]);
  const report=card(h('Merge a backup'),p('Export includes notes and quiz history. Merging keeps the latest notes and latest answer independently for each lesson. Entry exercises and studio grades are stored separately.'),
    p('To clear a note, uncheck its boxes and save an empty text field. Inspect exports before sharing.','muted'));
  const input=field(report,'Choose security-lab.json','input',{type:'file',accept:'.json,application/json'});
  const msg=status();
  report.append(button('Merge portfolio',async()=>{
    const file=input.files[0];
    if(!file||file.size>1500000){msg.textContent='Choose a backup of up to 1.5 MB.';return;}
    try{
      const ok=save(merge(JSON.parse(await file.text())));
      render();
      document.querySelector('#import-result').textContent=ok?'Backup merged.':'Merged in this tab only.';
    }catch{msg.textContent='Invalid course backup. Your current work is unchanged.';}
  },'primary'),msg);
  msg.id='import-result';
  main.append(eyebrow('Evidence portfolio'),el('h1','Progress and review'),
    p(count+' of '+units.size+' lessons complete with a correct answer and saved evidence. View automatic grades in the online IDE.'),
    h('Reviews due'),due.length?wrap('card shelf',...due.map(s=>unitLink(s.unit))):p('No reviews due.'),
    h('Lesson history'),logs.length?wrap('card shelf',...logs.map(u=>unitLink(u))):p('No lessons recorded yet.'),
    h('Project checklists'),wrap('grid',...roadmap.map(({role:r})=>{
      const w=state.records['project-'+r.id]?.work;
      return card(el('h3',r.name),p((w?.marks.filter(Boolean).length??0)+' of '+rubric.length+' review items complete'),
        link(r.project,'#project/'+r.id),row(ideLink(r,false)));
    })),report);
}
function render(){
  const [section,key,scope]=location.hash.slice(1).split('/');
  if(section==='main'&&main.querySelector('h1')){main.focus();return;}
  const r=roleMap.get(key);
  const u=units.get(key);
  main.replaceChildren();
  let tab='home';
  if(section==='unit'&&u){
    const role=roleMap.get(scope);
    lesson(u,role&&pathFor(role.id).includes(u)?role:null);
  }else if(section==='roadmap'){tab=section;routeGuide();}
  else if(section==='roles'){tab=section;chooseRoles(false);}
  else if(section==='path'&&r){tab='roles';overview(r);}
  else if(section==='project'&&r){tab='roles';project(r);}
  else if(section==='practice'){tab=section;r?practice(r):chooseRoles(true);}
  else if(section==='resources'){tab=section;resources();}
  else if(section==='progress'){tab=section;portfolio();}
  else overview();
  for(const a of document.querySelectorAll('nav a')){
    if(a.hash==='#'+tab)a.setAttribute('aria-current','page');
    else a.removeAttribute('aria-current');
  }
  document.title=main.querySelector('h1').textContent+' · Mastery Lab';
  main.focus({preventScroll:true});
  window.scrollTo(0,0);
}
document.querySelector('.skip').onclick=e=>{e.preventDefault();main.focus();};
window.addEventListener('hashchange',render);
render();
