import { orderLesson,projectPanel } from './appsec-views.mjs';
import { lastScore,submissionIssue,report } from './appsec-model.mjs';
import { units } from './data/appsec/lessons.mjs';
import { models } from './data/field/models.mjs';
import { button,el,field,link } from './dom.mjs';
import { drawWorkspaceFrame,exerciseRow,pageHeading,panelCard,securityTrack,trackHref } from './curriculum-ui.mjs';
import { courses,byCourse,reviewed } from './data/field/security.mjs';
import { fieldResult,securityHref } from './field-state.mjs';
import { fieldCheck,simulation } from './field-check.mjs';

const allWeeks = courses.flatMap(course => course.weeks);
const recent = (w,state) => Math.max(state[w.id]?.note?.at ?? 0,state[w.id]?.lastRun?.at ?? 0,...Object.values(state[w.id]?.answers ?? {}));
function done(w,state) {
  if (!fieldResult(w,state[w.id]).complete) return false;
  if (!w.id.startsWith('appsec/')) return true;
  if (w.number === 8) return report(byCourse.get('appsec'),state).complete;
  return Boolean(lastScore(w.number-1,state[w.id])?.complete);
}
const next = (course,state) => course.weeks.find(w => !done(w,state));
const summary = (course,state) => course.weeks.filter(w => done(w,state)).length;
const heading = (view,...args) => pageHeading('specialization-'+view+'-title',...args);
const catalog = () => link('All security courses',trackHref(securityTrack,'practice'),'button secondary');
const rhythm = 'Each week includes 30 min of concepts and decisions, 3 h building, 1 h testing changed inputs, 30 min of source review and 1 h for evidence and recall. Split work in Weekly planner.';
const scope = 'Use synthetic data and isolated fixtures. Keep secrets and personal data out of notes. No cloud account, live target or model key is required.';

function library(root,state) {
  const controls = el('div','','devops-controls');
  const search = field(controls,'Find a course or skill','input',{type:'search',placeholder:'Try OAuth, restore or Kubernetes',maxLength:100});
  const count = el('p','','muted');
  count.setAttribute('role','status');
  const grid = el('div','','security-grid');
  function draw() {
    const query = search.value.trim().toLowerCase();
    const matched = courses.filter(c => [c.title,c.needs,c.outcome,...c.weeks.flatMap(w => [w.title,w.concept,w.build])]
      .some(t => t.toLowerCase().includes(query)));
    count.textContent = matched.length+' courses · 8 weeks each · 6 hours per week';
    grid.replaceChildren(...matched.map(c => {
      const card = link('',securityHref(c.key),'card course-card');
      const progress = summary(c,state);
      const meter = el('progress','','bar');
      meter.max = 8;
      meter.value = progress;
      meter.setAttribute('aria-label',c.title+' progress');
      card.append(el('span','Course '+String(courses.indexOf(c)+1).padStart(2,'0')+' / 10','mono'),
        el('h2',c.title),el('p',c.outcome),el('span',progress+' of 8 weeks recorded','muted'),meter);
      return card;
    }));
  }
  search.oninput = draw;
  draw();
  root.append(controls,count,grid);
}

function outline(c,state) {
  const list = el('ul','','devops-list');
  for (const w of c.weeks) {
    const record = state[w.id];
    const label = done(w,state) ? 'Recorded' : record?.note?.complete ? 'Lab review due'
      : record?.note ? 'Draft' : record?.answers || record?.lastRun ? 'In progress' : 'Open';
    list.append(exerciseRow(w.title+(models.has(w.id) ? ' · Simulator' : ''),'Week '+w.number+' · '+label+' · '+w.deliver,
      link('Week '+w.number,securityHref(c.key,w.number),'button secondary')));
  }
  return list;
}

function notebook(w,store,notify) {
  const appsec = w.id.startsWith('appsec/');
  const existing = store.value.field[w.id]?.note;
  const root = panelCard('Evidence',el('p',w.deliver),el('p','Solve the selection and include an artifact ID, observed outcome and limitation. Use 30–2,000 characters. This is a self-assessment.','muted'));
  if (appsec) root.append(el('p',units[w.number-1].evidence),
    el('p','Save drafts as you work. Recording requires a solved recall question and a passing policy lab. Identify phone, terminal or independent review evidence.','muted'));
  const note = field(root,'My evidence','textarea',{rows:6,dir:'auto',value:existing?.text ?? '',maxLength:2000});
  const message = el('p',existing ? (existing.complete ? 'Evidence recorded.' : 'Draft saved.') : '');
  message.setAttribute('role','status');
  const actions = el('div','','utility-actions');
  async function save(complete) {
    const text = note.value.trim();
    if (complete && !fieldResult(w,store.value.field[w.id]).solved) {
      message.textContent = 'Solve the selection first. You can save a draft now.';
      return;
    }
    if (complete && text.length < 30) {
      message.textContent = 'Describe your results in at least 30 characters.';
      note.focus();
      return;
    }
    if (complete && appsec) {
      const pending = root.parentElement.querySelector('[data-pending=true]');
      const issue = pending ? 'Submit your changed policy or self-review first.'
        : submissionIssue(byCourse.get('appsec'),w.number-1,store.value.field);
      if (issue) {
        message.textContent = issue;
        return;
      }
    }
    const saved = await store.commit(state => {
      const item = state.field[w.id] ??= {};
      item.note = {text,complete,at:Date.now()};
    });
    notify(saved ? (complete ? 'Evidence recorded.' : 'Draft saved.') : 'Saved in this tab only. Export progress.');
    document.querySelector('#security-notes textarea')?.focus({preventScroll:true});
  }
  root.id = 'security-notes';
  actions.append(button(existing?.complete ? 'Reopen as draft' : 'Save draft',() => save(false)),
    button('Record week',() => save(true),'button primary'));
  root.append(message,actions);
  return root;
}

function lesson(root,c,w,store,notify) {
  const ref = link(...w.reading,'reference-link');
  ref.target = '_blank';
  ref.rel = 'noopener noreferrer';
  const navigation = el('div','','utility-actions');
  if (w.number > 1) navigation.append(link('Previous week',securityHref(c.key,w.number-1),'button secondary'));
  navigation.append(link('All weeks',securityHref(c.key),'button secondary'));
  navigation.append(w.number < 8 ? link('Next week',securityHref(c.key,w.number+1),'button primary')
    : link('Review progress',trackHref(securityTrack,'progress'),'button primary'));
  const recall = panelCard('On your phone',el('p',w.concept),fieldCheck(w,store),...simulation(w.id));
  root.append(heading('practice',w.title,c.title+' · Week '+w.number+' of 8 · 6 h',catalog()));
  if (c.key === 'appsec') {
    root.append(...orderLesson(c,w,store,recall),notebook(w,store,notify),navigation);
    return;
  }
  root.append(recall,
    panelCard('Build and test',el('p',w.build),el('h3','Change one condition'),el('p',w.transfer),el('p',scope,'muted')),
    panelCard('Check your reasoning',el('p','Online · Compare your decision to the source. Cite one section and explain where the exercise simplifies it.'),ref,
      el('p','Offline · Recreate the four rows from memory in a table or local script. Change one value, predict the result and test it. After seven days repeat without notes.')),
    notebook(w,store,notify),navigation);
}

function progress(root,state,store) {
  const attempted = allWeeks.filter(w => state[w.id]?.answers);
  const first = attempted.filter(w => fieldResult(w,state[w.id]).first.mask === w.mask);
  root.append(heading('progress','Security progress','First selections measure recall. Recorded weeks require both a solved case and your own evidence.',catalog()),
    panelCard('Case accuracy',el('p',first.length+' correct on the first try out of '+attempted.length+' attempted · '+
      attempted.filter(w => fieldResult(w,state[w.id]).solved).length+' solved including retries.')));
  for (const c of courses) {
    const block = el('details','','lesson-guide');
    const count = summary(c,state);
    const middle = c.weeks.slice(0,4).every(w => done(w,state));
    block.append(el('summary',c.title+' · '+count+'/8'),el('p','Week 4 review '+(middle ? 'recorded' : 'open')+
      ' · Capstone '+(count === 8 ? 'recorded' : 'open')),outline(c,state));
    if (c.key === 'appsec') block.querySelector('summary').after(projectPanel(c,store));
    root.append(block);
  }
}

export function createSecurityViews(store,notify) {
  return {draw(view,root,state,today,{route}) {
    root.replaceChildren();
    if (view === 'workspace') {
      const latest = allWeeks.filter(w => recent(w,state)).sort((a,b) => recent(b,state)-recent(a,state))[0];
      const c = byCourse.get(latest?.id.split('/')[0]) ?? courses[0];
      const resume = latest && !done(latest,state) ? latest : next(c,state);
      const total = allWeeks.filter(w => done(w,state)).length;
      drawWorkspaceFrame({
        title:'Security',accent:'2027',context:'10 independent courses · English',
        description:'Practice decisions on your phone. Build a portfolio project in eight weeks per course. Choose one skill below.',
        action:{label:resume ? (latest ? 'Resume · ' : 'Start · ')+c.title : 'Choose another course',
          run:() => { location.hash = resume ? securityHref(c.key,resume.number) : trackHref(securityTrack,'practice'); }},
        stats:[
          {label:'Per course',value:'48 h',detail:'8 weeks × 6 hours',destination:'roadmap'},
          {label:'Weeks recorded',value:total+' / 80',detail:'Cases with evidence',meter:{completed:total,total:80},destination:'progress'},
          {label:'Capstones',value:courses.filter(c => !next(c,state)).length+' / 10',detail:'All eight weeks recorded',destination:'progress'},
        ],
      },securityTrack,today);
      return library(root,state);
    }
    if (view === 'progress') return progress(root,state,store);
    if (view === 'roadmap') {
      root.append(heading(view,'Security roadmap','Reviewed '+reviewed+' · Priorities for 2027. Choose one course at a time.',catalog()),
        panelCard('A sustainable week',el('p',rhythm),el('p',scope)),
        panelCard('Review standard',el('p','At week 4 reproduce the first four results. At week 8 defend a capstone. Score 25 each for scope, reproducibility, a negative test and a decision with limitations. Aim for 80/100 and independent reproduction. Progress records submissions, not professional certification.')));
      for (const c of courses) {
        const block = el('details','','lesson-guide');
        block.append(el('summary',c.title),el('p',c.outcome),outline(c,state));
        root.append(block);
      }
      return;
    }
    const match = /^course\/([a-z]+)(?:\/([1-8]))?$/.exec(route);
    const c = byCourse.get(match?.[1]);
    if (c && match[2]) return lesson(root,c,c.weeks[Number(match[2])-1],store,notify);
    if (c) {
      const w = next(c,state);
      root.append(heading(view,c.title,c.outcome,catalog()),
        panelCard('Before you start',el('p','Prerequisites · '+c.needs),el('p',rhythm),
          w ? link('Continue with week '+w.number,securityHref(c.key,w.number),'button primary') : link('Review progress',trackHref(securityTrack,'progress'),'button secondary')),
        ...(c.key === 'appsec' ? [projectPanel(c,store)] : []),outline(c,state));
      return;
    }
    root.append(heading('practice','Security courses','Choose one eight-week project. Use Weekly planner to split sessions or save a copy offline.'));
    if (route.startsWith('course/')) root.append(el('p','Unknown course or week. Choose a course below.','notice'));
    library(root,state);
  }};
}
