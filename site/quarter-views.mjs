import {el,link,field,button,check} from './dom.mjs';
import {pageHeading,panelCard,drawWorkspaceFrame} from './curriculum-ui.mjs';
import {actions,code,download,evidence,external,fold,journal,quizBox,status} from './session-view.mjs';
import {completed,practiceReport,modes} from './engineering-state.mjs';
import {quarterDefaults,titles} from './quarter-state.mjs';
import {readPlan} from './plan-state.mjs';
import {courses,byKey,calendar,rhythm,guide} from './data/quarter/index.mjs';
import {hiring,scope} from './data/quarter/sources.mjs';
import {boundaries,capacity,burst,baseEdges,journey,journeyStart,transitions} from './data/quarter/labs.mjs';

const all={title:'Q1 2027 · Engineering portfolio',unit:'Day',items:calendar};
const heading=(view,...args)=>pageHeading('specialization-'+view+'-title',...args);
const jump=(name,href,primary=false)=>link(name,href,'button '+(primary?'primary':'secondary'));
const studyDate=iso=>new Date(iso).toLocaleDateString('en-GB',{timeZone:'UTC',month:'short',day:'numeric'});
const repository='https://github.com/Parsa-Emami/problem-solving-mastery/';
const labs={
  architecture() {
    const box=el('div'), result=status();
    box.append(el('p','Proposed module graph. Toggle dependencies to test direction and cycles. The PHP reference currently couples the action to its database adapter.'),
      code(baseEdges.map(e=>e.join(' → ')).join('\n')));
    const options=[['Worker','Booking'],['HTTP','SQL'],['Domain','HTTP']];
    const toggles=options.map((e,i)=>check(box,e.join(' → '),i===2));
    function run() {
      const graph=boundaries([...baseEdges,...options.filter((_,i)=>toggles[i].checked)]);
      result.textContent=graph.pass?'Allowed edges · acyclic':'Forbidden · '+graph.invalid.join(', ')+' · Cycle '+(graph.cycle?'found':'absent');
      result.dataset.correct=String(graph.pass);
    }
    box.append(result);
    box.onchange=run;
    run();
    return box;
  },
  design() {
    const box=el('div'), fields=el('div','','eng-grid'),result=status();
    box.append(el('p','Predict the peak backlog and time to drain. This constant-rate model assumes an empty queue and no rejected work.'),fields);
    const labels=['Peak arrivals/s','Workers','Requests/s per worker','Database limit/s','Burst seconds','Arrivals/s after burst'];
    const inputs=Object.entries(burst).map(([key,value],i)=>[key,field(fields,labels[i],'input',{type:'number',value,required:true,min:0,step:1})]);
    const run=()=>{
      try {
        const input=Object.fromEntries(inputs.map(([k,node])=>[k,node.valueAsNumber]));
        const r=capacity(input);
        result.textContent=r.bottleneck+' · '+r.limit+'/s · '+r.backlog+' queued · '+(r.drain===null?'No spare capacity to drain':r.drain+' s to drain');
      } catch(error) { result.textContent=error.message; }
    };
    fields.oninput=()=>{result.textContent='Inputs changed. Recalculate to check your prediction.';};
    box.append(button('Calculate backlog',run),result);
    run();
    return box;
  },
  fullstack() {
    const box=el('div'),buttons=actions(),result=status();
    box.append(el('p','Try a timeout followed by a retry. Compare a known refusal followed by a corrected submit. The key counter represents distinct operations.'),buttons,result);
    let state=journeyStart;
    const events=[];
    function show() {
      result.textContent=state.phase+' · Key '+state.key+' · Requests '+state.requests+' · '+events.slice(-7).join(' → ');
      buttons.replaceChildren(...Object.keys(transitions[state.phase]).map(event=>button(event,()=>{
        state=journey(state,event);
        events.push(event);
        show();
        buttons.querySelector('button').focus({preventScroll:true});
      })),button('Reset journey',()=>{state=journeyStart;events.length=0;show();buttons.querySelector('button').focus({preventScroll:true});}));
    }
    show();
    return box;
  },
};

function lesson(root,i,store) {
  const c=byKey[i.key];
  const quiz=quizBox(i,store);
  const model=fold('Interactive lab · '+({architecture:'dependency rules',design:'capacity and queues',fullstack:'request states'})[i.key],labs[i.key]());
  model.open=i.n===1;
  const challenge=panelCard('Build and verify',el('p',i.task),el('h3','What to keep'),el('p',i.output),
    el('p','Change one constraint and compare the result. State which assumption failed. Explain the outcome in English.','muted'));
  if(i.gate) challenge.append(el('h3','Panel follow-up'),el('p',i.review[0]),
    fold('Compare after your defense',el('p',i.review[1]),el('h3','One more change'),el('p',i.review[2])));
  const setup=fold('Terminal, phone and offline kit',el('p',rhythm),
    el('p','Under Weekly planner, download the kit. From its root, implement the matching function in labs/quarter/student.mjs and run the first command. Use the reference after an independent attempt. The delivery rehearsal needs PHP, Composer and Docker.'),
    code('node labs/quarter/check.mjs --mine\nnode labs/quarter/check.mjs --reference\nbash labs/delivery/rehearse.sh'),
    external('Lab guide and expected results',guide));
  if(i.n===26) setup.append(code('node labs/engineering/evaluate.mts'));
  const future=calendar[i.day];
  const nextCourse=c.items[i.n];
  const nav=actions();
  if(i.day>1) nav.append(jump('Previous day',calendar[i.day-2].href));
  if(nextCourse) nav.append(jump('Next in this course',nextCourse.href));
  nav.append(jump(future?'Next day · '+future.day:'Review quarter',future?.href ?? '#q1/progress',true));
  root.append(heading('practice',i.title,c.title+' · Lesson '+i.n+' of 30 · '+i.date+' · 120 min',jump('Course outline',c.href)),
    panelCard(i.gate?'Review brief':'Core idea',el('p',i.concept),external(...i.reading)),
    challenge,model,setup,quiz,evidence(c,i,store,quiz),nav);
}

function agenda(items,state,next) {
  const list=el('div','','eng-list q-agenda');
  for(const i of items) {
    const a=link('',i.href);
    const done=completed(i,state[i.id]);
    a.dataset.complete=String(done);
    if(next===i) a.setAttribute('aria-current','step');
    const copy=el('div');
    copy.append(el('small',studyDate(i.date)+' · '+titles[i.key]+(i.gate?' · Review':'')),el('strong',i.title));
    const mark=el('span',done?'✓':i===next?'→':'');
    mark.setAttribute('aria-hidden','true');
    a.append(el('span',String(i.day).padStart(2,'0')),copy,mark);
    if(done) copy.firstChild.append(' · Recorded');
    list.append(a);
  }
  return list;
}

function cards(state) {
  const grid=el('div','','q-cards');
  courses.forEach((c,k)=>{
    const row=practiceReport(c,state);
    const card=link('',c.href,'card q-course');
    const meter=el('progress','','bar');
    meter.max=30;
    meter.value=row.count;
    meter.setAttribute('aria-label',c.title+' recorded lessons');
    card.append(el('span','0'+(k+1)+' / 03 · 60 h'),el('h2',c.title),el('p',c.outcome),meter,
      el('strong',row.count+'/30 recorded · Open course ↗'));
    grid.append(card);
  });
  return grid;
}
function roleMap() {
  return fold('European role examples and assessment links',el('p',scope),...hiring.map(([name,url,description,key,n])=>{
    const row=el('p');
    row.append(external(name,url),' · '+description+' · ',link('Practice '+titles[key]+' '+n,byKey[key].items[n-1].href,'reference-link'));
    return row;
  }),external('Review all study areas',repository+'blob/main/docs/catalog-audit.md'));
}
function schedule(store,today,pending) {
  const plan=store.value.plan;
  const active=plan.main==='q1' && !plan.secondary && plan.start===quarterDefaults.start && plan.days.length===7 && plan.minutes===120;
  const missed=pending.filter(i=>i.date<today).length;
  const box=panelCard('1 January – 31 March 2027',el('p','One shared reservation project · 90 days · 180 hours. Each day rotates to the next course. The roadmap keeps its dates. The weekly planner picks up outstanding work.'),el('p',rhythm,'muted'));
  const target=calendar.find(i=>i.date===today);
  if (target) box.append(jump('Scheduled today · '+target.title,target.href));
  if(missed) box.append(el('p',missed+' earlier sessions still open. Use the first unfinished day to catch up.'));
  if(active) box.append(el('p','Quarter schedule saved in Weekly planner.'));
  else box.append(el('p','This replaces the current weekly schedule. Your evidence stays in place. You can adjust hours and study days in Weekly planner.'),
    button('Use 2 hours daily from 1 January',async()=>{
      await store.commit(state=>{state.plan=readPlan({...quarterDefaults,mode:state.plan.mode,updatedAt:Date.now()});});
    }));
  return box;
}
function progress(root,store,state) {
  root.append(panelCard('Evidence portfolio',el('p','Every lesson requires a correct answer and a note. Lessons 10, 20 and 30 in each course also require an independent review of at least 80/100. Scores and implementation modes are self-reported. Revisit walkthroughs before making a portfolio claim.'),
    el('p','The Markdown report contains private notes. Use the full progress backup for another browser.','muted'),
    button('Download Q1 portfolio',()=>download('q1-2027.md',courses.map(c=>journal(c,store.value.engineering)).join('\n\n')))));
  for(const c of courses) {
    const r=practiceReport(c,state);
    const panel=panelCard(c.title,el('p',r.count+'/30 recorded · '+r.independent+' independent · '+r.correct+'/'+r.attempts+' first answers correct'));
    const checks=actions();
    for (const i of c.items.filter(i=>i.gate)) {
      const complete=c.items.slice(0,i.n).every(p=>completed(p,state[p.id]));
      checks.append(jump('Review '+i.n+' · '+(complete?'Complete':'Open'),i.href));
    }
    panel.append(checks);
    const revisit=c.items.filter(i=>completed(i,state[i.id]) && state[i.id].note.mode!==modes[2]);
    if(revisit.length)panel.append(fold('Repeat independently · '+revisit.length,agenda(revisit,state)));
    root.append(panel);
  }
}

export function createQuarterViews(store) {
  return {draw(view,root,state,today,{route}) {
    root.replaceChildren();
    const r=practiceReport(all,state);
    const next=r.pending[0];
    const i=calendar.find(row=>route==='day/'+row.day);
    const c=courses.find(row=>route==='course/'+row.key);
    if(view==='practice' && i) return lesson(root,i,store);
    if(view==='practice' && c) {
      const row=practiceReport(c,state);
      const first=row.pending[0];
      root.append(heading(view,c.title,'30 lessons · 60 hours · '+row.count+' recorded',jump('All courses','#q1/practice'),
        jump(first?'Start lesson '+first.n:'Review progress',first?.href ?? '#q1/progress',true)),
        panelCard('Course outcome',el('p',c.outcome),el('p','The numbers at left show the shared calendar day. Follow the course alone or rotate through all three each week.','muted')),
        agenda(c.items,state,first));
      return;
    }
    if(view==='workspace') {
      drawWorkspaceFrame({title:'Engineering',accent:'Q1 2027',context:'Three courses · English',
        description:'Design a booking service, size it and ship it. Follow one reservation from a mobile form to competing writes on MySQL and PostgreSQL.',
        action:{label:next?'Start day '+next.day:'Review portfolio',run:()=>{location.hash=next?.href ?? '#q1/progress';}},
        stats:[
          {label:'Quarter',value:r.count+' / 90',detail:'Recorded sessions',meter:{completed:r.count,total:90},destination:'roadmap'},
          {label:'First attempts',value:r.correct+' / '+r.attempts,detail:'Correct before retry',destination:'practice'},
          {label:'Independent',value:r.independent,detail:'Self-reported evidence',destination:'progress'},
        ]},'q1',today);
    } else {
      root.append(heading(view,({practice:'Q1 courses',roadmap:'Q1 calendar',progress:'Quarter progress'})[view],r.count+' of 90 days recorded · '+r.independent+' independent',
        next?jump('Continue day '+next.day,next.href,true):jump('Browse courses','#q1/practice')));
    }
    if(view==='progress') return progress(root,store,state);
    if(view!=='roadmap') root.append(cards(state));
    if(view!=='practice') root.append(schedule(store,today,r.pending));
    if(view==='roadmap') {
      for(const [index,name] of ['January','February','March'].entries()) {
        const month=calendar.filter(i=>Number(i.date.slice(5,7))===index+1);
        const box=fold(name+' · '+month.filter(i=>completed(i,state[i.id])).length+'/'+month.length,agenda(month,state,next));
        box.open=month.includes(next);
        root.append(box);
      }
    } else root.append(roleMap(),panelCard('Begin with the last seat',el('p','Prerequisites · basic JavaScript, HTTP, SQL and Git. Use the phone labs for predictions and a private terminal for implementation. Keep ports private.'),
      actions(jump('Calendar','#q1/roadmap'),external('Set up the project',guide),jump('Review backend foundations','#backend/workspace'))));
  }};
}
