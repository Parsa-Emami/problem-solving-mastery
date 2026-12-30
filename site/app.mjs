import {installGuide} from './guide/navigation.mjs';
import { focusAreas } from './plan-state.mjs';
import { mountWeeklyPlan } from './weekly-plan.mjs';
import { createCalibrationView } from './calibration-view.mjs';
import { baseline } from './data/baseline.mjs';
import { levels,phases,protocol,session } from './data/curriculum.mjs';
import { days,supplemental } from './data/practice.mjs';
import { localDate,releaseFor } from './data/calendar.mjs';
import { $,button,choice,el,link } from './dom.mjs';
import { engineeringTrack } from './engineering-state.mjs';
import { isSpecialization } from './specialization-state.mjs';
import { createProgressStore } from './browser-store.mjs';
import { dueReviews,exerciseStatus,getExercise,metrics,nextExercise,rank,score,gateStatus } from './model.mjs';
import { mountMotion,mountShader } from './shader.mjs';
import { createWorkbench } from './workbench.mjs';
import { mountProgressBackup } from './progress-backup.mjs';
import { createCurriculumRuntime,resolveCurriculumRoute } from './curriculum-router.mjs';
import { securityTrack,curriculumRoute,devopsTrack,drawWorkspaceFrame,exerciseRow,interviewTrack,masteryTrack,mountCurriculumTabs,principalTrack,trackHref,views } from './curriculum-ui.mjs';

const dialog = $('#dialog');
const repository = $('[data-repository]').href;
const catalogue = [...baseline,...days];
const pageSize = 12;
const dateLabel = new Intl.DateTimeFormat('en',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'});
const formatDate = date => dateLabel.format(new Date(date));
const progressNames = {todo:'To do',draft:'Draft',complete:'Complete'};

let page = 0;
let view;
let trackOverride;
let navigation = 0;
let rendering = 0;
let next;
let today;
let daily;
let feed;
let toastTimer;

function storageAlert(message) {
  const element = $('#storage-alert');
  element.textContent = message;
  element.hidden = !message;
}
function notify(message) {
  const toast = $('#toast');
  clearTimeout(toastTimer);
  toast.hidden = false;
  toast.textContent = message;
  toastTimer = setTimeout(() => { toast.hidden = true; },4500);
}

const store = createProgressStore((warning,kind) => {
  storageAlert(warning);
  if (kind !== 'draft' && !dialog.open) render();
});
storageAlert(store.readInitial());

const workbench = createWorkbench(store,notify,() => {
  if (curriculumRoute(location.hash.slice(1)).route.startsWith('exercise/')) {
    history.replaceState(null,'',trackHref(activeTrack(),'practice'));
  }
  render();
});

const guide = installGuide();
const runtime = createCurriculumRuntime(store,workbench,notify);
const calibration = createCalibrationView(store,workbench);
const activeTrack = () => trackOverride ?? store.value.principal.settings.track;

function planArea() {
  if (activeTrack()==='academy') {
    const key=location.hash.split('/')[2];
    return Object.hasOwn(focusAreas,key)?key:'craft';
  }
  if (activeTrack()===devopsTrack && /^#devops\/network(?:\/|$)/.test(location.hash)) return 'network';
  if (activeTrack() !== securityTrack) return activeTrack();
  const [,key] = /^#security\/course\/([a-z]+)/.exec(location.hash) ?? [];
  return key || 'appsec';
}
const refreshPlan = mountWeeklyPlan(store,planArea,notify);
const curriculumTabs = mountCurriculumTabs(track => {
  if (track === activeTrack() && (track !== principalTrack || store.value.principal.settings.start)) return;
  location.hash = trackHref(track,view);
  if (!engineeringTrack(track) && track !== interviewTrack && track !== devopsTrack && track !== securityTrack && !isSpecialization(track)) {
    store.commit(state => {
      const current = state.principal.settings;
      state.principal.settings = {...current,track,start:current.start || (track === principalTrack ? localDate() : ''),updatedAt:Date.now()};
    });
  }
});

async function showRoute() {
  const revision = ++navigation;
  const previousTrack = document.documentElement.dataset.curriculum;
  const leavingDirectory = !$('#guide-screen').hidden;
  const hash = location.hash;
  const target = resolveCurriculumRoute(hash.slice(1),view);
  if (target.track) trackOverride = target.track;
  const changed = leavingDirectory || view !== target.view || previousTrack !== activeTrack();
  view = target.view;
  for (const name of views) $('#'+name).hidden = name !== view;

  if (!target.exerciseTrack && dialog.open) workbench.dismiss();
  const detail = target.track==='academy' && ['europe','transfer','studies','review','project'].includes(target.route)
    || (engineeringTrack(target.track) && /^(session|day|course|transfer|review|project|europe)\//.test(target.route))
    || (isSpecialization(target.track) && target.route.startsWith('week/'))
    || (target.track === securityTrack && target.route.startsWith('course/'))
    || (target.track === devopsTrack && /^network(?:\/|$)/.test(target.route));
  if ((changed || detail) && target.route !== 'main') {
    if (!curriculumTabs.hasFocus()) $('#main').focus({preventScroll:true});
    window.scrollTo({top:0,behavior:'instant'});
  }
  if (!(await render()) || revision !== navigation || hash !== location.hash) return;
  if (target.route === 'calibration') $('#calibration').focus();
  if (target.route === 'reviews') {
    const review = {[masteryTrack]:'#review-card',[principalTrack]:'#principal-review-card',[interviewTrack]:'#interview-review-card'};
    $(review[activeTrack()])?.focus();
  }
  if (target.exerciseTrack === masteryTrack) workbench.openExercise(getExercise(target.id));
  else if (target.exerciseTrack) runtime.get(target.exerciseTrack)?.open(target.id);
  else if (target.id) notify('That exercise is unavailable. Find an exercise in Practice.');
}

function showCurriculumStatus(message = '',failed = false) {
  $('#curriculum-panel').hidden = Boolean(message);
  $('#curriculum-loading').hidden = !message;
  $('#curriculum-load-status').textContent = message;
  $('#reload-curriculum').hidden = !failed;
}

function render() {
  const revision = ++rendering;
  today = localDate();
  daily = releaseFor(today);
  const state = store.value;
  const track = activeTrack();
  const {route} = curriculumRoute(location.hash.slice(1));
  if (guide.begin(location.hash.slice(1),track,route,view,store,today)) return true;
  const principal = track === principalTrack;
  const interviewMode = track === interviewTrack;
  const devops = track === devopsTrack;
  const specialization = engineeringTrack(track) || track === securityTrack || isSpecialization(track);
  curriculumTabs.select(track);
  const challenge = ['academy','q1','security'].includes(track) ? 'studio-'+track : track;
  $('#track-challenges').href = './challenges.html#'+challenge;
  $('#track-studio').href = new URL('./studio.html?track='+(interviewMode?'interview':track),import.meta.url).href;
  refreshPlan();
  for (const name of views) {
    const nav = $('[data-view="'+name+'"]');
    nav.href = trackHref(track,name);
    if (name === view) nav.setAttribute('aria-current','page');
    else nav.removeAttribute('aria-current');
  }
  document.querySelectorAll('.wordmark').forEach(link => { link.href = trackHref(track); });
  $('#training-budget').value = interviewMode ? state.interview.settings.budget : state.principal.settings.budget;
  $('#budget-control').hidden = track === masteryTrack || devops || specialization;
  $('#curriculum-pace').hidden = track !== masteryTrack;
  const panel = $('#'+view);
  panel.querySelector('[data-legacy]').hidden = track !== masteryTrack;
  const principalPanel = $('#principal-'+view);
  const interviewPanel = $('#interview-'+view);
  principalPanel.hidden = !principal;
  interviewPanel.hidden = !interviewMode;
  const devopsPanel = $('#devops-'+view);
  devopsPanel.hidden = !devops;
  const specializationPanel = $('#specialization-'+view);
  specializationPanel.hidden = !specialization;
  const prefix = specialization ? 'specialization-' : devops ? 'devops-' : interviewMode ? 'interview-' : principal ? 'principal-' : '';
  if (view !== 'workspace') panel.setAttribute('aria-labelledby',prefix+view+'-title');
  let moduleKey=track;
  if(track==='academy'&&/^europe(\/|$)/.test(route)){
    const key=route.split('/')[1];
    moduleKey=['talk','start','field'].includes(key)?key:
      route==='europe/profile13'?'profile13':
      /\/write[1-5]$/.test(route)?'writing':
      /^europe\/(db16|design24|career48)$/.test(route)?'seminars':'europe';
  }
  const curriculum = runtime.get(moduleKey);
  if (track !== masteryTrack && !curriculum) {
    showCurriculumStatus('Loading curriculum…');
    return runtime.load(moduleKey).then(() => {
      if (revision === rendering) render();
      return true;
    },() => {
      if (revision === rendering) showCurriculumStatus('This curriculum could not load. Reload the workspace to try again.',true);
      return false;
    });
  }
  showCurriculumStatus();
  $('#calibration').hidden = specialization;
  if (!specialization) calibration.draw(view,state.calibration,today,principal);
  if (curriculum) {
    const target = specialization ? specializationPanel : devops ? devopsPanel : interviewMode ? interviewPanel : principalPanel;
    const progress = engineeringTrack(track) ? state.engineering : track === securityTrack ? state.field : specialization ? state.specializations[track]
      : devops ? state.devops : interviewMode ? state.interview : state.principal;
    curriculum.draw(view,target,progress,today,{route});
  } else {
    if (view === 'workspace') drawDashboard(state,metrics(state,today));
    if (view === 'practice') drawLibrary(state);
    if (view === 'roadmap') drawRoadmap(state);
    if (view === 'progress') drawProgress(state,metrics(state,today));
  }
  guide.complete(track,route,view);
  return true;
}

function drawDashboard(state,report) {
  $('#baseline-bar').value = report.baseline;
  $('#baseline-count').textContent = report.baseline+' / '+baseline.length+' independent prompts';

  next = nextExercise(state);
  const draft = next && exerciseStatus(state,next) === 'draft';
  drawWorkspaceFrame({
    title:'Problem Solving',accent:'Mastery',
    context:next ? phases[next.phase].title : 'Curriculum complete',
    description:'Solve unfamiliar problems with clear reasoning, reliable evidence and sound engineering judgment.',
    action:{label:next?.id === baseline[0].id && !draft ? 'Start baseline' : next ? 'Continue practice' : 'Review progress',run:continueTraining},
    stats:[
      {label:'Curriculum progress',value:report.percent+'%',detail:report.completed+' / '+report.total+' sessions',destination:'progress',
        meter:{completed:report.completed,total:report.total}},
      {label:'Phase gates',value:report.passed+' / '+phases.length,detail:'Passed assessments',destination:'roadmap'},
      {label:'Practice streak',value:report.streak+(report.streak === 1 ? ' day' : ' days'),detail:'Consecutive practice days',destination:'progress'},
    ],
  },masteryTrack,today);
  $('#next-title').textContent = next?.title ?? 'Curriculum complete';
  $('#next-id').textContent = next?.id ?? 'PSM-15';
  $('#next-description').textContent = next?.id === baseline[0].id
    ? 'Investigate why a booking API sometimes accepts multiple reservations for the final seat.'
    : next?.prompt ?? 'Revisit your work through spaced practice and take on an unfamiliar transfer drill.';
  $('#next-duration').textContent = next ? next.minutes+' min · '+(next.category ?? next.mode) : '';
  $('#open-next').textContent = draft ? 'Resume draft' : next ? 'Open exercise' : 'View progress';
  $('#baseline-strip').hidden = next?.phase !== 0;

  $('#daily-title').textContent = daily?.title ?? 'Release pending';
  $('#daily-description').textContent = daily?.prompt ?? 'Daily practice opens when the curriculum begins.';
  $('#daily-id').textContent = daily?.week ? 'W'+daily.week+' / D'+daily.number : daily ? 'Transfer' : '';
  $('#open-daily').disabled = !daily;
  const archive = $('#daily-archive');
  const published = daily && feed?.date === today && feed?.id === daily.id && feed.archive === 'daily/'+today+'.md';
  archive.hidden = !published;
  if (published) archive.href = repository+'/blob/main/'+feed.archive;
  $('#feed-status').textContent = published ? 'Published' : daily ? 'Calendar preview' : '';
  const due = dueReviews(state,today).length;
  $('#review-shortcut').textContent = due ? 'Review queue · '+due+' due' : 'Review queue';
}

function filters() {
  return {
    query:$('#practice-search').value.trim().toLowerCase(),
    week:$('#practice-week').value,
    phase:$('#practice-phase').value,
    kind:$('#practice-kind').value,
    status:$('#practice-status').value,
  };
}

function matchType(item,kind) {
  switch (kind) {
    case 'baseline': return Boolean(item.category);
    case 'core': return Boolean(item.week && item.number !== 7);
    case 'weekly': return Boolean(item.assessment);
    case 'monthly': return item.assessment === 'Weekly + monthly';
    case 'interview': return item.interview === true;
    case 'recovery': return item.number === 7;
    default: return true;
  }
}

function itemMeta(item) {
  return [item.id,item.week ? 'Week '+item.week+' · Day '+item.number : item.category ?? 'Transfer',
    item.assessment ?? (item.interview ? 'Mock interview' : item.mode),item.minutes+' min'].filter(Boolean).join(' / ');
}

function drawLibrary(state) {
  const {query,week,phase,kind,status} = filters();
  const transfer = [...new Set([...Object.keys(state.attempts),...Object.keys(state.drafts)])]
    .filter(id => id.startsWith('transfer-')).map(getExercise).filter(Boolean);
  const items = [...catalogue,...transfer].filter(item => {
    const content = [item.id,item.title,item.prompt,item.topic,item.mode,item.category,phases[item.phase].title].join(' ').toLowerCase();
    return query.split(/\s+/).every(term=>content.includes(term)) && (week === 'all' || Number(week) === (item.week ?? (item.category ? 1 : 0)))
      && (phase === 'all' || Number(phase) === item.phase) && matchType(item,kind) && (status === 'all' || exerciseStatus(state,item) === status);
  });
  const count = Math.ceil(items.length/pageSize);
  page = Math.max(0,Math.min(page,count-1));
  const list = $('#practice-results');
  list.replaceChildren(...items.slice(page*pageSize,(page+1)*pageSize).map(item => {
    const status = exerciseStatus(state,item);
    const meta = el('div','','exercise-actions');
    const open = button(status === 'draft' ? 'Resume' : status === 'complete' ? 'Details' : 'Open',() => workbench.openExercise(item));
    open.setAttribute('aria-label',open.textContent+' '+item.title);
    open.dataset.dialogReturn = item.id;
    meta.append(el('span',progressNames[status],'state-chip '+status),open);
    return exerciseRow(item.title,itemMeta(item),meta);
  }));
  if (!items.length) list.append(el('li','No exercises match these filters.','card empty-state'));
  $('#practice-count').textContent = items.length
    ? 'Showing '+(page*pageSize+1)+'–'+Math.min(items.length,(page+1)*pageSize)+' of '+items.length+(items.length===1 ? ' exercise' : ' exercises')
    : 'No matches';
  $('#practice-pagination').hidden = count < 2;
  $('#practice-page').textContent = 'Page '+(page+1)+' of '+count;
  $('#previous-page').disabled = page === 0;
  $('#next-page').disabled = page+1 >= count;
}

function openLibrary({kind='all',week='all',phase='all',status='all'} = {}) {
  $('#practice-phase').value = phase;
  $('#practice-week').value = week;
  $('#practice-kind').value = kind;
  $('#practice-status').value = status;
  $('#practice-search').value = '';
  page = 0;
  if (view === 'practice' && location.hash === '#practice') render();
  else location.hash = 'practice';
}

function drawRoadmap(state) {
  const container = $('#phase-list');
  const open = new Set([...container.querySelectorAll('details[open]')].map(item => item.dataset.phase));
  const first = !container.children.length;
  container.replaceChildren(...phases.map((phase,index) => {
    const row = el('li');
    const details = el('details','','card phase');
    details.dataset.phase = phase.id;
    details.open = open.has(phase.id) || (first && index === 0);
    const header = el('summary');
    const title = el('div');
    title.append(el('span',phase.id+' · Week '+phase.weeks,'mono'),el('strong',phase.title));
    header.append(title);
    const passed = gateStatus(state,phase);
    const status = el('span',passed ? 'Passed' : state.gates[phase.id] ? 'Evidence saved' : 'Open','state-chip '+(passed ? 'complete' : 'todo'));
    header.append(status);
    const content = el('div','','phase-content');
    content.append(el('p',phase.description),el('p',phase.gate),el('p',phase.topics.join(' · '),'topic-list'),
      link(phase.reading.title,phase.reading.url));
    const actions = el('div','','phase-actions');
    const gate = button(passed ? 'View gate evidence' : 'Record gate evidence',() => workbench.openGate(phase),'text-button');
    gate.dataset.dialogReturn = phase.id;
    actions.append(button('Browse phase exercises',() => openLibrary({phase:String(index)})),gate);
    content.append(actions);
    details.append(header,content);
    row.append(details);
    return row;
  }));
}

function entry(list,label,action,caption) {
  const node = el('li');
  const open = button(caption,action,'text-button');
  open.setAttribute('aria-label',caption+' '+label);
  open.dataset.dialogReturn = caption+' '+label;
  node.append(el('span',label),open);
  list.append(node);
}

function drawProgress(state,report) {
  $('#baseline-profile').textContent = report.baseline+' / '+baseline.length+' independent prompts · '+(report.baselineScore === null
    ? 'Awaiting full baseline' : report.baselineScore+' / 100 · '+rank(report.baselineScore));
  const groups = el('ul','','profile-list');
  report.profile.forEach(group => {
    const row = el('li');
    const line = el('div','','card-top');
    line.append(el('span',group.name),el('span',group.independent+' / '+group.total
      +(group.independent ? ' · '+Math.round(group.points/group.independent)+'% avg' : ''),'muted mono'));
    const bar = el('progress','','bar');
    bar.max = group.total;
    bar.value = group.independent;
    bar.setAttribute('aria-label',group.name+' baseline progress');
    row.append(line,bar);
    groups.append(row);
  });
  $('#baseline-breakdown').replaceChildren(groups);
  $('#mastery-profile').textContent = report.mastery === null
    ? report.passed+' / '+phases.length+' gates passed · Complete the blind panel to establish a level.'
    : report.mastery+' / 100 · '+rank(report.mastery);
  const scale = el('ol','','level-list');
  levels.forEach(([min,name],index) => {
    const row = el('li');
    const max = index+1 < levels.length ? levels[index+1][0]-1 : 100;
    if (report.mastery !== null && report.mastery >= min && report.mastery <= max) row.setAttribute('aria-current','true');
    row.append(el('span','L'+index,'level-pill'),el('span',name),el('span',min+'–'+max,'mono muted'));
    scale.append(row);
  });
  $('#level-scale').replaceChildren(scale);
  const queue = dueReviews(state,today);
  const list = el('ul','','entry-list');
  queue.forEach(item => entry(list,getExercise(item.id).title+' · '+formatDate(item.due),() => workbench.openExercise(getExercise(item.id),item),'Retest'));
  $('#review-list').replaceChildren(queue.length ? list : el('p','Your review queue is clear.','empty'));
  const history = el('ul','','entry-list');
  const completed = Object.entries(state.attempts).filter(([id]) => exerciseStatus(state,getExercise(id)) === 'complete');
  completed.sort((first,second) => second[1].updatedAt-first[1].updatedAt).slice(0,6).forEach(([id,attempt]) =>
    entry(history,getExercise(id).title+' · '+score(attempt.rubric)+'/100',() => workbench.openExercise(getExercise(id)),'Details'),
  );
  $('#history-summary').textContent = report.independent+' qualifying independent attempts · '+report.streak+' day streak';
  $('#history-list').replaceChildren(history.children.length ? history : el('p','Completed attempts will appear here.','empty'));
  $('#browse-history').hidden = !history.children.length;
}

function prepare() {
  phases.forEach((phase,index) => choice($('#practice-phase'),String(index),phase.id+' · '+phase.title));
  for (let week=1; week<=24; week++) choice($('#practice-week'),String(week),'Week '+week);
  protocol.forEach(item => $('#protocol').append(el('li',item)));
  session.forEach(([label,minutes]) => {
    const row = el('div');
    row.append(el('dt',label),el('dd',minutes+' min'));
    $('#session-plan').append(row);
  });
  supplemental.forEach(item => {
    const section = el('div','','bank');
    section.append(link(item.title,item.reading.url,'reference-link'),el('p',item.description));
    $('#source-banks').append(section);
  });
}

function updateRelease() {
  fetch('./data/daily.json',{cache:'no-cache'}).then(response => response.ok ? response.json() : null).then(result => {
    feed = result;
    if (view === 'workspace' && !dialog.open && $('#guide-screen').hidden) render();
  }).catch(() => {});
}

function refreshDate() {
  if (!document.hidden && localDate() !== today) {
    render();
    updateRelease();
  }
}
function continueTraining() {
  if (next) workbench.openExercise(next);
  else location.hash = 'progress';
}
function flipPage(direction) {
  page += direction;
  drawLibrary(store.value);
  $('#practice-results').querySelector('button')?.focus();
}

$('#open-next').addEventListener('click',continueTraining);
$('#open-daily').addEventListener('click',() => workbench.openExercise(daily));
$('#open-baseline').addEventListener('click',() => openLibrary({kind:'baseline'}));
$('#browse-history').addEventListener('click',() => openLibrary({status:'complete'}));
$('#reset-filters').addEventListener('click',() => openLibrary());
$('#previous-page').addEventListener('click',() => flipPage(-1));
$('#next-page').addEventListener('click',() => flipPage(1));
$('.library-controls').addEventListener('input',() => { page = 0; drawLibrary(store.value); });
$('#reload-curriculum').addEventListener('click',() => location.reload());
window.addEventListener('hashchange',showRoute);
window.addEventListener('focus',refreshDate);
document.addEventListener('visibilitychange',refreshDate);
setInterval(refreshDate,60_000);
$('#training-budget').addEventListener('change',async event => {
  const budget = Number(event.target.value);
  const group = activeTrack() === interviewTrack ? 'interview' : 'principal';
  await store.commit(state => {
    state[group].settings = {...state[group].settings,budget,updatedAt:Date.now()};
  });
});


prepare();
mountProgressBackup(store,workbench);
showRoute();
$('#app-fallback').hidden = true;
mountMotion();
mountShader($('#shader'));
updateRelease();
