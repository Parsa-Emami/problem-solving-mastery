import { el,field,link,button,choice } from './dom.mjs';
import { drawWorkspaceFrame,pageHeading,panelCard,trackHref } from './curriculum-ui.mjs';
import { courses,cvDraft,templates,guide,atlas,weekly,rhythm,rubric } from './data/engineering/index.mjs';
import { modes,practiceReport,completed,score,roleStatus } from './engineering-state.mjs';

const status=()=>Object.assign(el('p','','check-response'),{role:'status'});
const external=(label,url)=>Object.assign(link(label,url,'reference-link'),{target:'_blank',rel:'noopener noreferrer'});
const code=text=>el('pre',text,'order-code');
const actions=(...nodes)=>{
  const box=el('div','','utility-actions');
  box.append(...nodes);
  return box;
};
function download(name,content) {
  const url=URL.createObjectURL(new Blob([content],{type:'text/markdown'}));
  const a=link('',url);
  a.download=name;
  a.click();
  setTimeout(()=>URL.revokeObjectURL(url),30000);
}
function select(parent,label,values) {
  const input=field(parent,label,'select');
  for(const v of values) choice(input,v,v);
  return input;
}
function fold(label,...nodes) {
  const details=el('details','','order-fold');
  details.append(el('summary',label),...nodes);
  return details;
}

function diagram() {
  const panel=panelCard('Lost update simulator',el('p','Both requests read 100 before either writes. Change a delta or reverse the order. Predict the stale result before running.'));
  const row=el('div','','eng-grid');
  const make=(name,value)=>field(row,name,'input',{type:'number',min:1,max:100,step:1,required:true,value});
  const a=make('A adds',7),b=make('B adds',11);
  const order=select(row,'Write order',['A then B','B then A']);
  const result=status();
  const trace=el('div','','eng-trace');
  row.oninput=()=>{trace.replaceChildren();result.textContent='';};
  panel.append(row,button('Run both schedules',()=>{
    if (!a.reportValidity() || !b.reportValidity()) return;
    const x=a.valueAsNumber,y=b.valueAsNumber;
    const [first,last]=order.selectedIndex ? [y,x] : [x,y];
    const expected=100+x+y;
    trace.replaceChildren();
    for(const [name,end] of [['Stale writes',100+last],['Relative updates',expected]]) {
      const line=el('div');
      line.append(el('span',name),el('strong','100 → '+(100+first)+' → '+end));
      trace.append(line);
    }
    result.textContent='Stale result '+(100+last)+' · Expected '+expected+' · Lost '+first+' units. This is a model. Run the two database connections to collect implementation evidence.';
  },'button primary'),trace,result);
  return panel;
}

function screen(store,week) {
  const editor=el('div','','eng-form');
  const slots=el('div','','eng-grid');
  const w=select(slots,'Week',Array.from({length:13},(_,i)=>String(i+1)));
  w.value=String(week);
  const slot=select(slots,'Position',['1','2','3','4','5']);
  editor.append(el('p',weekly),slots);
  const name=field(editor,'Role alias and dated source note','input',{maxLength:280,placeholder:'Example · role A · 20 Dec · check hiring location'});
  const filters=el('div','','eng-grid');
  const fields=['Stack fits','Language and level fit','Role supports my location'].map(label=>select(filters,label,['Unknown','Yes','No']));
  const message=status();
  const key=()=>w.value+'/'+slot.value;
  const fit=()=>fields.map(f=>f.value);
  function show(prefix='') {
    const count=Object.entries(store.value.roles).filter(([id,r])=>id.startsWith(w.value+'/') && r.text).length;
    message.textContent=prefix+roleStatus(fit())+' · '+count+' of 5 positions screened this week.';
  }
  function load() {
    const saved=store.value.roles[key()];
    name.value=saved?.text ?? '';
    fields.forEach((f,i)=>{ f.value=saved?.fit[i] ?? 'Unknown'; });
    show();
  }
  slots.onchange=load;
  filters.onchange=()=>show('Unsaved · ');
  name.oninput=()=>show('Unsaved · ');
  load();
  async function save(clear=false) {
    if (!clear && !name.value.trim()) { message.textContent='Enter a role alias and source note.'; return; }
    const id=key(), entry={text:clear?'':name.value.trim(),fit:clear?fields.map(()=>'Unknown'):fit(),at:Date.now()};
    const ok=await store.commit(state=>{state.roles[id]=entry;},'draft');
    load();
    show(ok ? 'Saved · ' : 'Tab only · ');
  }
  editor.append(filters,actions(button('Save screen',()=>save()),button('Clear position',()=>save(true))),
    message,el('p','Save before changing slots. Screen notes appear in your private progress backup. Keep names and personal details out.','muted'),
    external('Check the current Dutch route','https://ind.nl/en/residence-permits/work/highly-skilled-migrant'));
  return fold('Weekly role screen · start in week 1',editor);
}

function quizBox(i,store) {
  const group=el('fieldset','','field-check eng-quiz');
  const q=i.quiz;
  group.append(el('legend',q.question));
  const inputs=q.choices.map((label,n)=>{
    const wrapper=el('label');
    const input=Object.assign(el('input'),{type:'radio',name:'eng-'+i.id,value:String(n)});
    wrapper.append(input,document.createTextNode(label));
    group.append(wrapper);
    return input;
  });
  const result=status();
  const panel=panelCard('Check your reasoning',group);
  function show() {
    const row=store.value.engineering[i.id];
    if (!row?.latest) return;
    inputs[row.latest.answer].checked=true;
    const pass=row.latest.answer===q.correct;
    result.dataset.correct=String(pass);
    result.textContent=(pass?'Correct · ':'Review and retry · ')+q.why+
      ' First attempt · '+(row.first.answer===q.correct?'correct':'missed');
  }
  group.onchange=()=>{panel.dataset.pending='true';result.textContent='Submit this selection to update your result.';};
  const submit=button('Check answer',async()=>{
    const answer=inputs.findIndex(input=>input.checked);
    if (answer<0) {result.textContent='Select an answer first.';return;}
    submit.disabled=true;
    await store.commit(state=>{
      const entry=state.engineering[i.id] ??= {};
      const pick={answer,at:Date.now()};
      entry.first ??= pick;
      entry.latest=pick;
    },'draft');
    panel.dataset.pending='false';
    show();
    submit.disabled=false;
  });
  group.append(submit,result);
  show();
  return panel;
}

function evidence(c,i,store,quiz) {
  const row=store.value.engineering[i.id];
  const box=panelCard(i.gate?'Independent review':'Evidence notebook',el('p',i.output));
  box.classList.add('eng-form');
  const mode=select(box,'Practice mode',modes);
  mode.value=row?.note?.mode ?? modes[0];
  const marks=[];
  if (i.gate) {
    box.append(el('p','Complete prior sessions, pass the check and demonstrate the work independently. Rate each criterion 0 for absent, 15 for partial or 25 for demonstrated. Minimum 80/100.'));
    for(const [k,[name,prompt]] of rubric.entries()) {
      const input=select(box,name,['0','15','25']);
      input.value=String(row?.note?.marks?.[k] ?? 0);
      box.append(el('p',prompt,'muted'));
      marks.push(input);
    }
  }
  const text=field(box,'Evidence and limits','textarea',{rows:5,dir:'auto',maxLength:3000,
    value:row?.note?.text ?? '',placeholder:'Artifact ID · expected and observed result · change · limitation'});
  const result=status();
  if (row?.note) result.textContent=completed(i,row)?'Recorded'+(i.gate?' · '+score(row.note)+'/100':''):'Draft or review due';
  async function save(saved) {
    const note={mode:mode.value,text:text.value.trim(),saved,marks:marks.map(x=>Number(x.value)),at:Date.now()};
    if (saved) {
      if (quiz && (quiz.dataset.pending==='true'||store.value.engineering[i.id]?.latest?.answer!==i.quiz.correct)) {
        result.textContent='Pass the reasoning check first.';return;
      }
      if (note.text.length<30) { result.textContent='Include at least 30 characters of evidence.';text.focus();return; }
      if (i.gate) {
        const previous=practiceReport(c,store.value.engineering).pending.find(p=>p.n<i.n);
        if (previous) { result.textContent='Finish '+c.unit.toLowerCase()+' '+previous.n+' first.';return; }
        if (note.mode!==modes[2] || score(note)<80) {
          result.textContent='Use independent evidence and score at least 80/100. Current score '+score(note)+'/100.';return;
        }
      }
    }
    const ok=await store.commit(state=>{(state.engineering[i.id] ??= {}).note=note;},'draft');
    result.textContent=(saved?'Recorded':'Draft saved')+(i.gate?' · '+score(note)+'/100':'')+(ok?'':' · Tab only. Export progress.');
  }
  box.append(el('p','Save before leaving. A draft reopens this session. Practice modes and scores are self-reported. Use synthetic data only.','muted'),
    actions(button('Save draft',()=>save(false)),button('Record evidence',()=>save(true),'button primary')),result);
  return box;
}

function detail(root,c,i,store) {
  const intro=panelCard(i.fn ? 'How it works' : i.module,el('p',i.concept),external(...i.reading));
  if(i.example) intro.append(code(i.example));
  const task=panelCard('Hands-on assignment',el('p',i.task));
  if (i.command) {
    const inAtlas=c.track==='backend' && i.n<=3;
    task.append(el('p',inAtlas?'Use a separate Atlas checkout. Run commands individually. Exit 10 is expected for broken. Exit 20 is a setup failure.':
      c.track==='node'?'From the kit root, edit '+i.fn+' in labs/engineering/student.mts. It starts unfinished. Compare the reference only after your own attempt.':
      'Use the isolated lab on a computer. It downloads tools and starts temporary services. Reuse one run for related days.','muted'),code(i.command));
    if(inAtlas) task.append(external('Open Backend Failure Atlas',atlas));
  }
  task.append(fold('Phone, terminal and offline study',el('p',rhythm),el('p','Use Weekly planner to save an offline copy and download the kit. A private online workspace can run the same commands when its tools and local ports are available. Keep ports private.'),external('Lab setup and expected results',guide)));
  if(templates[i.n]) task.append(code(cvDraft(i.n)),button('Download CV template',()=>download('cv-'+i.n+'.md',cvDraft(i.n))));
  if(c.track==='backend' && i.n<=6) task.append(external('Published BFA-002 preview','https://parsa-emami.github.io/backend-failure-atlas/cases/bfa-002-lost-update/index.html'));
  const quiz=i.quiz && quizBox(i,store);
  root.append(pageHeading('specialization-practice-title',i.title,c.title+' · '+c.unit+' '+i.n+' of '+c.items.length+' · 90 min',
    link('All sessions',trackHref(c.track,'practice'),'button secondary')),intro);
  if (c.track==='backend' && i.n<=6) root.append(diagram());
  root.append(task);
  if(quiz) root.append(quiz);
  if(c.track==='backend' && (i.n===1 || i.n%7===0 || (i.n>=73 && i.n<=78))) root.append(screen(store,Math.ceil(i.n/7)));
  root.append(evidence(c,i,store,quiz));
  const nav=actions();
  if (i.n>1) nav.append(link('Previous',c.items[i.n-2].href,'button secondary'));
  const next=c.items[i.n];
  nav.append(link(next?'Next '+c.unit.toLowerCase():'Review progress',next?.href ?? trackHref(c.track,'progress'),'button primary'));
  root.append(nav);
}

function catalog(c,state,pending) {
  const grid=el('div','','eng-phases');
  for (const [n,title] of c.phases.entries()) {
    const days=c.items.filter(i=>i.phase===n);
    const count=days.filter(i=>completed(i,state[i.id])).length;
    const panel=panelCard(title,el('p',count+' of '+days.length+' recorded','exercise-meta'));
    const links=el('div','','eng-list');
    for (const i of days) {
      const item=link('',i.href);
      const done=completed(i,state[i.id]);
      item.dataset.complete=String(done);
      const marker=done?'✓':i===pending?'→':i.gate?'◆':'';
      item.append(el('span',String(i.n).padStart(2,'0')),el('strong',i.title),el('span',marker));
      if(i===pending) item.setAttribute('aria-current','step');
      item.setAttribute('aria-label',item.textContent+' · '+(done?'recorded':i.gate?'review':'open'));
      links.append(item);
    }
    if (days.length>6) {
      const block=fold('Browse '+days.length+' days',links);
      block.open=pending?.phase===n;
      panel.append(block);
    } else panel.append(links);
    grid.append(panel);
  }
  return grid;
}

function journal(c,state) {
  const lines=['# '+c.title,'Private practice record. Verify evidence before sharing.'];
  for (const i of c.items) {
    const row=state[i.id];
    if(!row) continue;
    lines.push('## '+c.unit+' '+i.n+' · '+i.title,completed(i,row)?'Recorded':'Open');
    if(row.first && i.quiz) lines.push('First choice · '+i.quiz.choices[row.first.answer],'Latest choice · '+i.quiz.choices[row.latest.answer]);
    if(row.note) {
      lines.push(row.note.mode+' · '+new Date(row.note.at).toISOString());
      if(i.gate) lines.push('Review · '+score(row.note)+'/100');
      lines.push(row.note.text.split(/\r\n?|\n/).map(line=>'    '+line).join('\n'));
    }
  }
  return lines.join('\n\n')+'\n';
}

export function createEngineeringViews(track,store) {
  const c=courses[track];
  return {draw(view,root,state,today,{route}) {
    root.replaceChildren();
    const report=practiceReport(c,state);
    const pending=report.pending[0];
    const next=pending?.href ?? trackHref(track,'progress');
    const label=pending?'Continue · '+c.unit+' '+pending.n:'Review your evidence';
    const check=report.correct+' / '+report.attempts;
    const count=report.count+' / '+c.items.length;
    const prefix=track==='node'?'session':'day';
    const routeId=route.split('/')[1];
    const item=c.items.find(i=>route===prefix+'/'+i.n && String(i.n)===routeId);
    if(view==='practice' && item) return detail(root,c,item,store);
    if(view==='workspace') {
      drawWorkspaceFrame({title:c.headline[0],accent:c.headline[1],context:'English · '+(track==='node'?'18 hours':'135 hours'),
        description:c.intro,action:{label,run:()=>{location.hash=next;}},
        stats:[
          {label:'Recorded',value:count,detail:'Sessions with evidence',meter:{completed:report.count,total:c.items.length},destination:'practice'},
          {label:'First answers',value:check,detail:'Correct out of attempted',destination:'progress'},
          {label:'Independent',value:report.independent,detail:'Self-reported builds',destination:'progress'},
        ]},track,today);
    } else {
      root.append(pageHeading('specialization-'+view+'-title',c.title+' · '+({practice:'Practice',roadmap:'Roadmap',progress:'Progress'})[view],
        count+' recorded · '+report.independent+' independent · '+check+' first answers correct',
        link(pending?label:'Browse sessions',pending?next:trackHref(track,'practice'),'button primary')));
    }
    if(view==='roadmap'||view==='workspace') {
      const node=track==='node';
      root.append(panelCard(node?'Build a service in 12 sessions':'One feature across 90 days',el('p',rhythm),
        el('p',node?'Start with functions and promises. Introduce streams and HTTP, then exercise SQLite and failure handling. Use the local TypeScript tests after trying each session.':
          'Start with BFA-002. Keep PHP, SQL and a single product feature central. Complete the delivery review before the optional AI extension. Use Node.js as a second backend when time permits.'),
        actions(external('Local setup and lab kit guide',guide),
          link(node?'See Backend 90':'See Node.js',node?'#backend/workspace':'#node/workspace','button secondary'),
          link(node?'Order API practicum':'Interview practice',node?'#security/course/appsec':'#interview/practice','button secondary'))));
    }
    if (view==='progress') {
      const reviewed=c.items.filter(i=>i.gate);
      const reportBox=panelCard('Independent reviews',el('p','Complete the preceding work and show independent evidence with at least 80/100. A walkthrough can count as study. The app cannot certify a local build or job readiness.'));
      for (const i of reviewed) {
        const row=state[i.id];
        const ready=c.items.slice(0,i.n).every(p=>completed(p,state[p.id]));
        reportBox.append(link(c.unit+' '+i.n+' · '+(ready?'Complete':'Open')+' · '+score(row?.note)+'/100',i.href,'reference-link'));
      }
      reportBox.append(el('p','Your journal includes private notes. Export progress below to resume on another device.','muted'),
        button('Download journal',()=>download(track+'-practice.md',journal(c,store.value.engineering))));
      root.append(reportBox);
      const revisit=c.items.filter(i=>completed(i,state[i.id]) && state[i.id].note.mode!==modes[2]);
      if(revisit.length) root.append(fold('Revisit independently · '+revisit.length,...revisit.map(i=>link(i.title,i.href,'reference-link'))));
    }
    if (track==='backend' && view!=='practice') root.append(screen(store,Math.ceil((pending?.n ?? 90)/7)));
    root.append(catalog(c,state,pending));
  }};
}
