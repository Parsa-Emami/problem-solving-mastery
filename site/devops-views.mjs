import { models } from './data/field/models.mjs';
import { drills } from './data/field/operations.mjs';
import { fieldCheck,simulation } from './field-check.mjs';
import { fieldResult } from './field-state.mjs';
import { $,button,choice,el,field,link } from './dom.mjs';
import { drawWorkspaceFrame,devopsTrack,exerciseRow,pageHeading,panelCard,trackHref } from './curriculum-ui.mjs';
import { addDays } from './data/calendar.mjs';
import { createNetworkView,networkHref,networkCount,networkLessonsFor } from './devops-network-view.mjs';
import { devopsById,devopsDays,devopsPhases } from './data/devops/index.mjs';

const guide = 'https://github.com/Parsa-Emami/problem-solving-mastery/blob/main/docs/devops-60.md';
const starter = 'https://github.com/Parsa-Emami/problem-solving-mastery/tree/main/labs/platform';
const dayHref = id => '#devops/exercise/'+id;
const phasesById = new Map(devopsPhases.map(phase => [phase.id,phase]));
const complete = (state,day) => Boolean(state.days[day.id]?.complete);
const phaseDays = phase => devopsDays.slice(phase.first-1,phase.last);
const passed = (state,phase) => Boolean(state.gates[phase.id]?.complete && phaseDays(phase).every(day => complete(state,day)));
const labels = {workspace:'Lab settings',practice:'Daily practice',roadmap:'DevOps roadmap',progress:'DevOps progress'};
const paceLabel = {essential:'Essential · 2–3 hours daily',full:'Full · 4–6 hours daily'};

function list(items) {
  const root = el('ul','','principal-list');
  root.append(...items.map(text => el('li',text)));
  return root;
}

function sourceLinks(phase) {
  const root = el('ul','','principal-list');
  for (const doc of phase.docs) {
    const item = el('li');
    item.append(link(doc.title,doc.url,'reference-link'));
    root.append(item);
  }
  return root;
}

export function createDevopsViews(store,workbench,notify) {
  let filters = {query:'',phase:'all',status:'all'};
  function evidenceDialog({id,title,criterion,kind,canPass = () => true}) {
    const current = store.value.devops[kind][id];
    const root = workbench.show(title,kind === 'gates' ? 'DevOps 60 · Phase gate' : id);
    const form = el('form','','devops-evidence');
    if (kind === 'days') {
      const day = devopsById.get(id);
      const phase = phasesById.get(day.phase);
      const drill = drills.get(id);
      const steps = el('details','','lesson-guide');
      steps.open = store.value.plan.mode !== 'online';
      steps.append(el('summary','Local walkthrough · example or command'),el('p',drill.procedure),
        el('pre',drill.sample),el('p','Run kit commands from its root. Other snippets assume your own disposable project and the tools for this phase.'),
        link('Starter and tooling guide',starter,'reference-link'));
      const remote = el('details','','lesson-guide');
      remote.open = store.value.plan.mode !== 'local';
      remote.append(el('summary','Online and phone practice'),
        el('p','Solve the selection above. Change a single row, justify the new answer using the reading below and save a draft.'),
        el('p','For terminal work, open a private browser workspace with the required tools. Use the same inputs and compare the observed result. Keep ports private. Return to a VM for unsupported host or cluster work.'),
        link('Browser terminal setup and cost limits',starter+'#online','reference-link'));
      const references = el('details','','principal-details');
      references.append(el('summary','Online reading · '+phase.title),sourceLinks(phase));
      const primary = link('Read · '+day.reading.title,day.reading.url,'reference-link');
      primary.target = '_blank';
      primary.rel = 'noopener noreferrer';
      form.append(el('h3','How it works'),el('p',day.model),fieldCheck(drill,store),...simulation(id),
        el('h3','Local experiment'),el('p',day.lab),steps,remote,
        el('p',store.value.devops.settings.pace === 'full'
          ? 'Change one condition in your sandbox. Predict the symptom, record the first signal and verify recovery from the client.'
          : 'Record a prediction, result and limit. Use only disposable environments you own.','callout'),
        primary,references,el('h3','Acceptance check'));
    }
    form.append(el('p',criterion),el('p','Include a test, observed result and local artifact ID. Omit secrets and private data.','muted'));
    const notes = field(form,'Evidence and notes','textarea',{value:current?.notes ?? '',maxLength:3000,dir:'auto'});
    const status = el('p','','muted');
    status.setAttribute('role','status');
    const actions = el('div','','utility-actions');
    async function save(mark,ev) {
      const text = notes.value.trim();
      if (mark && text.length < 12) { status.textContent = 'Include at least 12 characters of evidence.'; notes.focus(); return; }
      if (mark && !canPass(store.value.devops)) {
        status.textContent = 'First record evidence for every lab in this phase.';
        return;
      }
      ev.currentTarget.disabled = true;
      const saved = await store.commit(state => {
        state.devops[kind][id] = {notes:text,complete:mark && canPass(state.devops),updatedAt:Date.now()};
      });
      workbench.dismiss();
      notify(saved ? (mark ? 'Evidence saved.' : 'Draft saved.') : 'Saved in this tab only. Export a backup.');
    }
    actions.append(button(current?.complete ? 'Reopen and save draft' : 'Save draft',event => save(false,event)),button(kind === 'gates' ? 'Record gate evidence' : 'Record completion',event => save(true,event),'button primary'));
    form.addEventListener('submit',event => event.preventDefault());
    form.append(status,actions);
    root.append(form);
    if (kind !== 'days') notes.focus();
  }

  const showNetwork = createNetworkView(lesson => evidenceDialog({id:lesson.id,kind:'network',title:lesson.title,criterion:lesson.evidence}));

  function open(id) {
    const day = devopsById.get(id);
    if (!day) return;
    evidenceDialog({id,kind:'days',title:'Day '+day.day+' · '+day.title,criterion:day.evidence});
    const related = networkLessonsFor(day.day);
    if (related.length) {
      const links = el('ul','','principal-list');
      for (const item of related) {
        const li = el('li');
        li.append(link(item.id+' · '+item.title,networkHref(item.id),'reference-link'));
        links.append(li);
      }
      const aside = el('aside');
      aside.append(el('h3','Related networking lessons'),links);
      $('#dialog-body').append(aside);
    }
  }

  function settingsCard(state) {
    const form = el('form','','devops-controls');
    const pace = field(form,'Daily pace','select');
    for (const id of ['essential','full']) choice(pace,id,paceLabel[id]);
    pace.value = state.settings.pace;
    const start = field(form,'Personal start date','input',{type:'date',value:state.settings.start});
    const save = el('button','Save plan','button secondary');
    save.type = 'submit';
    form.append(save);
    form.addEventListener('submit',async event => {
      event.preventDefault();
      const saved = await store.commit(value => {
        value.devops.settings = {start:start.value,pace:pace.value,updatedAt:Date.now()};
      });
      notify(saved ? 'DevOps plan saved.' : 'Saved in this tab only. Export a backup.');
      $('#devops-workspace')?.querySelector('button[type=submit]')?.focus();
    });
    return panelCard(labels.workspace,el('p','Use an isolated lab. Cite only the environment you tested.'),form);
  }

  function workspace(root,state,today) {
    const next = devopsDays.find(day => !complete(state,day));
    const total = devopsDays.filter(day => complete(state,day)).length;
    const gates = devopsPhases.filter(phase => passed(state,phase)).length;
    drawWorkspaceFrame({
      title:'DevOps',accent:'60',context:'Build · Break · Recover',
      description:'Build one local platform from Linux to GitOps. Rehearse failure and record evidence that recovery worked.',
      action:{label:next ? 'Open next lab' : 'Review evidence',run:() => { location.hash = next ? dayHref(next.id) : trackHref(devopsTrack,'progress'); }},
      stats:[
        {label:'DevOps days',value:total+' / 60',detail:'Completed with learner evidence',destination:'progress',meter:{completed:total,total:60}},
        {label:'Phase gates',value:gates+' / 9',detail:'Self-assessed checkpoints',destination:'roadmap'},
        {label:'Track pace',value:state.settings.pace === 'full' ? '4–6 h' : '2–3 h',detail:'Suggested daily budget',destination:'workspace'},
      ],
    },devopsTrack,today);
    root.append(settingsCard(state),panelCard('First run · no Docker required',
      el('p','On a phone, open a day and try its case before reading the answer. Save a draft and return for terminal work. In Weekly planner, save this site offline or download the lab kit.'),
      el('pre','python3 labs/platform/rehearse.py all'),
      el('p','Run with Python 3.11+ locally or in a private browser terminal. Compare live and ready, retry a write, restore a snapshot and measure an error budget. The full platform requires additional tools.'),
      link('Open starter lab',starter,'button secondary'),link('Security courses','#security/practice','button secondary')),
      panelCard('Networking deep dive',
      el('p','14 lessons in troubleshooting with a local lab and an independent assessment.'),
      link('Networking Lab',networkHref(),'button primary')));
    if (next) {
      const planned = state.settings.start ? ' · Suggested date '+addDays(state.settings.start,next.day-1) : '';
      root.append(panelCard('Next lab · Day '+next.day,el('p',next.title+planned),el('p','Deliver · '+next.evidence),link('Open lab',dayHref(next.id),'button primary')));
    }
    root.append(panelCard('One service from first boot to incident response',list([
      'Start with FastAPI, PostgreSQL, Redis and Nginx on Linux. Rebuild the stack with Compose.',
      'Match local tests to GitHub Actions and describe the lab with OpenTofu and Ansible.',
      'Deploy to kind using Helm and Argo CD. Connect Prometheus, Grafana and OpenTelemetry to an incident timeline.',
    ]),link('Field guide and examples',guide,'reference-link')));
  }

  function practice(root,state) {
    const header = pageHeading('devops-practice-title',labels.practice,'Find a lab by subject, phase or progress.');
    root.append(header);
    const controls = el('div','','card library-controls devops-controls');
    const q = field(controls,'Search labs','input',{type:'search',maxLength:120,value:filters.query,dir:'auto'});
    const phase = field(controls,'Phase','select');
    choice(phase,'all','All phases');
    for (const p of devopsPhases) choice(phase,p.id,p.title);
    phase.value = filters.phase;
    const status = field(controls,'Status','select');
    for (const [id,label] of [['all','All'],['todo','Open'],['done','Recorded']]) choice(status,id,label);
    status.value = filters.status;
    const count = el('p','','muted');
    count.setAttribute('role','status');
    const results = el('ul','','devops-list');
    const update = () => {
      filters = {query:q.value,phase:phase.value,status:status.value};
      const pattern = q.value.trim().toLocaleLowerCase();
      const matched = devopsDays.filter(day =>
        (phase.value === 'all' || day.phase === phase.value) &&
        (status.value === 'all' || complete(state,day) === (status.value === 'done')) &&
        [day.id,day.title,day.model,day.lab,day.evidence,phasesById.get(day.phase).title].some(value => value.toLocaleLowerCase().includes(pattern)));
      count.textContent = matched.length+' labs found.';
      results.replaceChildren(...matched.map(day => exerciseRow('Day '+day.day+' · '+day.title+(models.has(day.id) ? ' · Simulator' : ''),day.id+' · '+(complete(state,day) ? 'Evidence recorded' : 'Open'),
        link('Open day '+day.day,dayHref(day.id),'button secondary'))));
    };
    controls.addEventListener('input',update);
    root.append(controls,count,results);
    update();
  }

  function roadmap(root,state) {
    root.append(pageHeading('devops-roadmap-title',labels.roadmap,'60 days, nine phases and one reproducible platform.',
      link('Networking Lab',networkHref(),'button primary'),
      link('Field guide',guide,'button secondary')));
    const architecture = el('pre','Linux/systemd → Nginx → FastAPI → PostgreSQL / Redis\nGitHub Actions → registry → Argo CD → Helm / kind\nAPI / DB signals → Prometheus / Grafana / OpenTelemetry');
    architecture.dir = 'ltr';
    root.append(panelCard('Lab architecture',architecture,el('p','Use isolated synthetic data. Check context and workspace before cleanup. No cloud account required.'),
      list(['Essential · Run the daily experiment and verify the output.','Full · Introduce one controlled failure and document recovery.','Beyond day 60 · Compare capacity, cost and recovery across two designs.'])));
    for (const phase of devopsPhases) {
      const done = phaseDays(phase).filter(day => complete(state,day)).length;
      const total = phase.last-phase.first+1;
      const heading = 'Day '+phase.first+' to '+phase.last+' · '+phase.title;
      root.append(panelCard(heading,el('p',phase.outcome),el('p','Gate · '+phase.gate),
        el('p',done+' / '+total+' labs · '+(passed(state,phase) ? 'Phase evidence recorded' : 'Phase open'),'muted'),
        sourceLinks(phase),
        button('Record phase '+(devopsPhases.indexOf(phase)+1),() => evidenceDialog({
          id:phase.id,title:phase.title,criterion:phase.gate,kind:'gates',
          canPass:current => phaseDays(phase).every(day => complete(current,day)),
        }))));
    }
  }

  function progress(root,state) {
    const days = devopsDays.filter(day => complete(state,day));
    const gates = devopsPhases.filter(phase => passed(state,phase));
    const attempts = [...drills.values()].map(d => ({...fieldResult(d,store.value.field[d.id]),drill:d})).filter(r => r.first);
    const solved = attempts.filter(r => r.solved).length;
    const missed = attempts.filter(r => r.first.mask !== r.drill.mask);
    root.append(pageHeading('devops-progress-title',labels.progress,'These counts reflect your own evidence. Request an independent review before drawing conclusions.'),
      panelCard('Summary',el('p',days.length+' / 60 days · '+gates.length+' / 9 phases with evidence'),
        el('p','Phone cases attempted · '+attempts.length+' · '+(attempts.length-missed.length)+' correct on first try · '+solved+' solved. Cases are separate from lab evidence.'),
        ...missed.filter(r => !r.solved).map(r => link('Revisit '+r.drill.id,dayHref(r.drill.id),'reference-link case-revisit')),
        el('p','The shared backup includes your notes and settings.'),
        link(networkCount(state)+' / 14 networking lessons with evidence',networkHref(),'reference-link')),
      panelCard('Final submission',
        list(['Day 57 · Rebuild from a clean clone.','Day 58 · Diagnose an incident and verify recovery.','Day 59 · Defend an unfamiliar scenario aloud.','Day 60 · Submit the project, diagram, ADR, restore evidence, four runbooks and two postmortems.']),
        link('Acceptance criteria',guide,'reference-link')));
    if (days.length) {
      const history = el('ul','','devops-list');
      const recent = [...days].sort((a,b) => state.days[b.id].updatedAt-state.days[a.id].updatedAt).slice(0,8);
      history.append(...recent.map(day => exerciseRow(day.title,day.id,link('Evidence for day '+day.day,dayHref(day.id),'button secondary'))));
      root.append(panelCard('Recent labs',history));
    }
  }

  return {open,draw(view,root,state,today,{route} = {}) {
    root.classList.add('devops-flow');
    root.replaceChildren();
    if (view === 'workspace') workspace(root,state,today);
    if (view === 'practice') practice(root,state);
    if (view === 'roadmap') {
      if (route === 'network' || route?.startsWith('network/')) showNetwork(root,state,route.split('/')[1]);
      else roadmap(root,state);
    }
    if (view === 'progress') progress(root,state);
  }};
}
