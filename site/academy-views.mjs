import {drawReviews} from './review-views.mjs';
import {reviewHref} from './review-state.mjs';
import {practiceBox} from './drill-view.mjs';
import {drawTransfer} from './transfer-views.mjs';
import {resultFor,transferHref} from './transfer-state.mjs';
import {el,link,button,field,choice} from './dom.mjs';
import {pageHeading,panelCard,drawWorkspaceFrame} from './curriculum-ui.mjs';
import {actions,code,download,evidence,external,fold,journal,quizBox,status} from './session-view.mjs';
import {courses,byKey,lessons,catalog,byArea,studyLessons,courseMinutes,projectRhythm,groups,routes,scope,rhythm,commands,report,vendorSources,vendorNotes,version,sourceList} from './data/academy/index.mjs';

const home='#academy/practice';
const repo='https://github.com/Parsa-Emami/problem-solving-mastery/';
const heading=(view,...args)=>pageHeading('specialization-'+view+'-title',...args);
const jump=(name,href,primary=false)=>link(name,href,'button '+(primary?'primary':'secondary'));
const setup=()=>external('Lab guide and expected results',repo+'tree/main/labs/academy');
const outline=()=>external('Project and study sequence',repo+'blob/main/docs/academy.md');
const groupLabel=c=>(c.extension?'Project workshop':groups[c.group])+' · '+courseMinutes(c)/60+' h';

function sandbox(c,i){
  const m=c.model;
  const controls=el('div','','eng-form academy-model');
  const cases=field(controls,'Choose a fixture','select');
  for(const [k,row] of m.cases.entries()) choice(cases,String(k),row.label);
  cases.value=String((i.n-1)%m.cases.length);
  const input=field(controls,'Input JSON','textarea',{rows:7,spellcheck:false,maxLength:4096,dir:'ltr'});
  const prediction=field(controls,'Your prediction (optional)','input',{maxLength:240,placeholder:'What changes and why?'});
  const result=status();
  function reset(){
    input.value=JSON.stringify(m.cases[cases.selectedIndex].input,null,2);
    prediction.value='';
    result.textContent='Predict the result, run the model, then edit one value.';
  }
  cases.onchange=reset;
  input.oninput=()=>{result.textContent='Input changed. Run the model again.';};
  reset();
  controls.append(actions(button('Run model',()=>{
    try {
      const value=JSON.parse(input.value);
      const answer=m.run(value);
      result.textContent='Observed · '+JSON.stringify(answer)+(prediction.value.trim()?' · Predicted · '+prediction.value.trim():'');
    } catch(error){
      result.textContent=error instanceof SyntaxError?'Enter valid JSON using double quotes.':error.message;
    }
  },'button primary'),button('Reset fixture',reset)),result);
  const lab=fold('Course lab · '+m.title,el('p',m.contract),controls,
    el('p','The browser runs the reference on synthetic data. Save observations in your notebook. To test your own code, download the lab kit under Weekly planner, edit labs/academy/student.mjs and run these commands from the extracted root with Node 24.','muted'),
    code(commands(c.key).join('\n')),setup());
  lab.open=i.n===1;
  return lab;
}

function lesson(root,c,i,store){
  const quiz=quizBox(i,store);
  const nav=actions();
  if(i.n>1) nav.append(jump('Previous lesson',c.items[i.n-2].href));
  const next=c.items[i.n];
  nav.append(next?jump('Next lesson · '+next.n,next.href,true):jump('Review progress','#academy/progress',true));
  root.append(heading('practice',i.title,c.title+' · Lesson '+i.n+' of '+c.items.length+' · '+i.minutes+' min'+(i.module?' · '+i.module:''),jump('Course outline',c.href)),
    panelCard('How it works',el('p',i.concept),external(...i.reading)),
    panelCard(i.gate?'Independent project review':'Build and verify',el('p',i.task),el('h3','Change one assumption'),el('p',i.transfer),el('h3','What to keep'),el('p',i.output),
      actions(i.module?jump('Project workshops','#academy/studies'):jump('Related practice',i.related),jump('Transfer lab',transferHref(c.key)),jump('Professional review',reviewHref(c.key)))),
    i.module?practiceBox(c.key,i.n):sandbox(c,i),quiz,evidence(c,i,store,quiz),nav);
}

function agenda(c,r){
  const list=el('div','','eng-list q-agenda');
  for(const i of c.items){
    if(i.module&&i.module!==c.items[i.n-2]?.module) list.append(el('h2',i.module));
    const a=link('',i.href);
    const done=!r.pending.includes(i);
    if(i===r.pending[0]) a.setAttribute('aria-current','step');
    a.dataset.complete=String(done);
    const body=el('div');
    body.append(el('small',(i.gate?'Independent review':'Lesson')+' · '+i.minutes+' min'+(done?' · Recorded':'')),el('strong',i.title));
    const mark=el('span',done?'✓':'→');
    mark.setAttribute('aria-hidden','true');
    a.append(el('span',String(i.n).padStart(2,'0')),body,mark);
    list.append(a);
  }
  return list;
}

function sources(){
  return fold('Sources and certification scope · '+version,el('p',scope),el('p',vendorNotes),
    ...vendorSources.map(pair=>external(...pair)),outline());
}
function course(root,c,r){
  const next=r.pending[0];
  const how=panelCard('Before you start',el('p',c.outcome),el('p','Prerequisites · '+c.needs),
    actions(jump(c.bridge,c.destination),jump('Transfer lab',transferHref(c.key)),jump('Professional review',reviewHref(c.key)),setup()),el('p',c.extension?projectRhythm:rhythm+' '+projectRhythm,'muted'));
  const modules=actions();
  for(const [name,items] of Object.entries(Object.groupBy(c.items.filter(i=>i.module),i=>i.module)))
    modules.append(jump(name+' · '+items[0].n+'–'+items.at(-1).n,items[0].href));
  how.append(modules);
  if(c.group) how.append(el('p',scope),external(...vendorSources[c.group===1?0:2]));
  if(c.key==='pen200') how.append(external(...vendorSources.at(-1)));
  root.append(heading('practice',c.title,groupLabel(c)+' · '+r.count+'/'+c.items.length+' recorded',
    jump(c.extension?'Project workshops':'All courses',c.extension?'#academy/studies':home),next?jump('Start lesson '+next.n,next.href,true):jump('Review evidence','#academy/progress',true)),
    how,agenda(c,r),sources());
}
function cards(root,reports){
  const search=el('div','','eng-form academy-search');
  const input=field(search,'Find a course or lesson','input',{type:'search',placeholder:'Try CEH, Cloud, Kubernetes or SQL'});
  const count=status();
  const results=el('div','','eng-list');
  search.append(count,results);
  root.append(search);
  const sections=[];
  input.oninput=()=>{
    const term=input.value.toLowerCase().trim();
    results.replaceChildren();
    for(const section of sections) section.hidden=Boolean(term);
    count.textContent='';
    if(!term) return;
    for(const c of catalog){
      const courseMatch=[c.title,c.key,groups[c.group]??'workshop'].some(s=>s.toLowerCase().includes(term));
      const hits=courseMatch?[c]:c.items.filter(i=>[i.title,i.reading[0],i.concept,i.task,i.module??''].some(s=>s.toLowerCase().includes(term)));
      for(const item of hits){
        const a=link('',item.href);
        a.append(el('span',item.n?String(item.n):'›'),el('strong',item.n?c.title+' · '+item.title:c.title),el('span','→'));
        results.append(a);
      }
    }
    count.textContent=results.childElementCount?results.childElementCount+' results':'No matches. Try a course code or a shorter term.';
  };
  for(const [index,label] of groups.entries()){
    const box=el('section','','academy-section');
    const list=el('div','','q-cards');
    sections.push(box);
    box.append(el('h2',label+(index>1?' · Defensive companions':'')),list);
    for(const c of courses.filter(course=>course.group===index)){
      const r=reports.get(c);
      const card=link('',c.href,'card q-course');
      card.dataset.group=String(index);
      const meter=el('progress','','bar');
      meter.max=c.items.length;
      meter.value=r.count;
      meter.setAttribute('aria-label',c.title+' recorded lessons');
      card.append(el('span',c.items.length+' lessons · '+courseMinutes(c)/60+' hours'),el('h3',c.title),el('p',c.outcome),meter,
        el('strong',r.count+'/'+c.items.length+' recorded · Open course'));
      list.append(card);
    }
    root.append(box);
  }
}
function roadmap(root,reports){
  root.append(panelCard('Choose a route',el('p',rhythm+' '+projectRhythm),el('p','Use Weekly planner for one or two courses at a time. Each route follows a project. Repeat assisted work independently before adding it to a portfolio.'),actions(outline(),setup())));
  for(const [label,keys,goal] of routes){
    const list=el('div','','eng-list');
    for(const [k,key] of keys.entries()){
      const c=byKey.get(key),r=reports.get(c);
      const a=link('',c.href);
      a.append(el('span',String(k+1)),el('strong',c.title+' · '+r.count+'/'+c.items.length),el('span','→'));
      list.append(a);
    }
    root.append(panelCard(label,el('p',goal),list));
  }
  root.append(sources(),fold('Reading list · '+sourceList.length+' sources and books',...sourceList.map(pair=>external(...pair))));
}
function workshops(root,state){
  const filters=el('div','','eng-form');
  const search=field(filters,'Find a project module','input',{type:'search',placeholder:'Try PEN-210, migration or incident'});
  const statusFilter=field(filters,'Module status','select');
  for(const label of ['All modules','Work remaining','Complete']) choice(statusFilter,label,label);
  const list=el('div','','eng-list');
  const count=status();
  const modules=[];
  let complete=0;
  for(const c of catalog){
    const {pending}=report(c,state);
    const groups=Object.groupBy(c.items.filter(i=>i.module),i=>i.module);
    for(const [name,items] of Object.entries(groups)){
      const open=items.filter(i=>pending.includes(i));
      const done=items.length-open.length;
      complete+=done;
      const a=link('',(open[0]??items[0]).href);
      const body=el('div');
      body.append(el('strong',name),el('div',c.title),
        el('small','Lessons '+items[0].n+'–'+items.at(-1).n+' · '+done+'/'+items.length+' recorded · '+courseMinutes({items})+' min'));
      a.dataset.complete=String(!open.length);
      a.append(el('span',String(modules.length+1)),body,el('span','→'));
      const terms=[c.key,c.title,name,...items.map(i=>i.title)].join(' ').toLowerCase();
      modules.push({a,terms,remaining:!!open.length});
    }
  }
  function show(){
    const term=search.value.trim().toLowerCase();
    const matches=modules.filter(m=>m.terms.includes(term)&&[true,m.remaining,!m.remaining][statusFilter.selectedIndex]);
    list.replaceChildren(...matches.map(m=>m.a));
    count.textContent=matches.length+' of '+modules.length+' modules shown';
  }
  statusFilter.onchange=search.oninput=show;
  show();
  root.append(heading('practice','Project workshops',catalog.length+' areas · '+complete+' of '+studyLessons.length+' project lessons recorded',
    jump('Academy courses',home),jump('Review evidence','#academy/progress'),jump('Professional reviews',reviewHref())),
    panelCard('From a lesson to a working project',el('p',projectRhythm),
      el('p','Each module opens at its next unfinished lesson. Use Course outline to see prerequisites. Finish earlier lessons in the outline before recording an independent review.')),
    filters,count,list);
}

function portfolio(root,state,reports,records,today){
  root.append(panelCard('Private evidence',el('p','Your export includes first and latest answers, notes and self-reviews. A draft or a failed retry reopens any later review until prior work is complete. Use the shared JSON backup to move progress.'),
    actions(button('Download Academy portfolio',()=>download('academy-portfolio.md',
      catalog.map(c=>journal(c,state,reports.get(c).pending)).join('\n\n'))),jump('All courses',home))));
  for(const [c,r] of reports){
    const row=panelCard(c.title,el('p',r.count+'/'+c.items.length+' recorded · '+r.independent+' independent · '+r.correct+'/'+r.attempts+' correct first answers'));
    const result=resultFor(c.key,records[c.key],today);
    row.append(el('p','Transfer · '+(result.clean?'both first answers correct and marked unaided':
      result.retained?'both solved after help or retry':result.available?'retest due':
      result.solved?'retest opens '+result.due:'awaiting first solution')+
      (records[c.key]?.note?' · Project notes saved':' · No project notes')));
    const nav=actions(jump('Outline',c.href),jump('Transfer lab',transferHref(c.key)),jump('Professional review',reviewHref(c.key)));
    if(r.pending.length) nav.append(jump('Continue lesson '+r.pending[0].n,r.pending[0].href,true));
    for(const i of c.items.filter(i=>i.gate)) nav.append(jump('Review '+i.n+' · '+(r.pending.includes(i)?'Open':'Complete'),i.href));
    row.append(nav);
    root.append(row);
  }
}

export function createAcademyViews(store){
  return {draw(view,root,state,today,{route}){
    root.replaceChildren();
    if(/^(review|project)(\/|$)/.test(route)) return drawReviews(root,route,store,today);
    if(route==='transfer'||route.startsWith('transfer/')) return drawTransfer(root,route,store,today);
    if(route==='studies') return workshops(root,state);
    const reports=new Map((view==='progress'?catalog:courses).map(c=>[c,report(c,state)]));
    const match=/^course\/([a-z0-9-]+)(?:\/([1-9]\d*))?$/.exec(route);
    const c=byArea.get(match?.[1]);
    if(c&&view==='practice'){
      const i=c.items[Number(match[2])-1];
      if(i) return lesson(root,c,i,store);
      if(!match[2]) return course(root,c,reports.get(c)??report(c,state));
    }
    const rows=courses.map(c=>reports.get(c));
    const total=field=>rows.reduce((n,row)=>n+row[field],0);
    const recent=lessons.filter(i=>state[i.id]).sort((a,b)=>lastActivity(b)-lastActivity(a));
    function lastActivity(i){
      return Math.max(state[i.id].latest?.at??0,state[i.id].note?.at??0);
    }
    const preferred=[store.value.plan.main,store.value.plan.secondary,...recent.map(i=>i.key)];
    const next=preferred.map(k=>reports.get(byKey.get(k))?.pending[0]).find(Boolean) ?? rows.find(r=>r.pending.length)?.pending[0];
    if(view==='workspace'){
      drawWorkspaceFrame({title:'Engineering',accent:'Academy',context:courses.length+' courses · English',
        description:'Build a receipt service, rehearse a failed release and review its controls. Choose an engineering course or a defensive CEH or OffSec companion.',
        action:{label:next?(recent.length?'Continue · ':'Start · ')+byKey.get(next.key).title.split(' · ')[0]:'Review portfolio',run:()=>{location.hash=next?.href??'#academy/progress';}},
        stats:[
          {label:'Lessons',value:total('count')+' / '+lessons.length,detail:'Recorded sessions',meter:{completed:total('count'),total:lessons.length},destination:'practice'},
          {label:'First attempts',value:total('correct')+' / '+total('attempts'),detail:'Correct before retry',destination:'progress'},
          {label:'Study routes',value:routes.length,detail:'Projects and prerequisites',destination:'roadmap'},
        ]},'academy',today);
    } else {
      root.append(heading(view,({practice:'Academy courses',roadmap:'Academy study routes',progress:'Academy progress'})[view],
        total('count')+' of '+lessons.length+' recorded · '+total('independent')+' independent'+(view==='progress'?' across Academy courses. Other workshops appear below.':''),
        view==='practice'?jump('Choose a route','#academy/roadmap'):jump('Browse courses',home)));
    }
    root.append(actions(jump('Project workshops · '+catalog.length+' areas','#academy/studies'),jump('Transfer labs · 40 study areas',transferHref()),jump('Professional reviews',reviewHref()),jump('Independent cases','#academy/europe/field'),jump('Language courses','#languages'),jump('Careers & relocation','#courses/career')));
    if(view==='progress') return portfolio(root,state,reports,store.value.transfer,today);
    if(view==='roadmap') return roadmap(root,reports);
    if(route.startsWith('course/')) root.append(el('p','That Academy course or lesson is unavailable. Choose a course below.','notice'));
    root.append(sources());
    cards(root,reports);
  }};
}
