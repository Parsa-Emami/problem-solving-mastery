import { createCalibrationView } from './calibration-view.mjs';
import { baseline } from './data/baseline.mjs';
import { levels,phases,protocol,session } from './data/curriculum.mjs';
import { days,supplemental } from './data/practice.mjs';
import { localDate,releaseFor } from './data/calendar.mjs';
import { $,button,choice,el,link } from './dom.mjs';
import { createProgressStore } from './browser-store.mjs';
import { dueReviews,exerciseStatus,getExercise,mergeState,metrics,nextExercise,rank,readState,score,gateStatus } from './model.mjs';
import { mountMotion,mountShader } from './shader.mjs';
import { createWorkbench } from './workbench.mjs';
import { contentVersion,trackId } from './data/principal/catalog.mjs';
import { exerciseById } from './data/principal/index.mjs';
import { createPrincipalWorkbench } from './principal-workbench.mjs';
import { createPrincipalViews } from './principal-views.mjs';
import { createInterviewViews } from './interview-views.mjs';
import { byId as interviewExercise } from './data/interview/index.mjs';

const views = ['workspace','practice','roadmap','progress'];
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
let interviewMode = false;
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
  if (location.hash.startsWith('#exercise/')) history.replaceState(null,'','#practice');
  if (location.hash.startsWith('#interview/exercise/')) history.replaceState(null,'','#interview/practice');
  render();
});

const principalWorkbench = createPrincipalWorkbench(store,workbench,notify,id => workbench.openExercise(getExercise(id)));
const principalViews = createPrincipalViews(principalWorkbench);
const interview = createInterviewViews(store,workbench,notify);
const calibration = createCalibrationView(store,workbench);
const activeTrack = () => trackOverride ?? store.value.principal.settings.track;

function showRoute() {
  const hash = location.hash.slice(1);
  const previousMode = interviewMode;
  interviewMode = hash === 'interview' || hash.startsWith('interview/') || hash === 'main' && interviewMode;
  const route = hash.startsWith('interview/') ? hash.slice(10) : hash;
  const id = route.startsWith('exercise/') ? route.slice(9) : '';
  const item = id && (interviewMode ? interviewExercise.get(id) : exerciseById.get(id) ?? getExercise(id));
  if (item && !interviewMode) trackOverride = item.track ?? 'mastery-24';
  const target = item || hash === 'calibration' ? 'practice' : hash === 'reviews' ? 'progress'
    : views.includes(route) ? route : hash === 'main' && view || 'workspace';
  const changed = view !== target || previousMode !== interviewMode;
  view = target;
  for (const name of views) {
    const active = name === view;
    $('#'+name).hidden = !active;
    const nav = $('[data-view="'+name+'"]');
    nav.href = interviewMode ? '#interview'+(name === 'workspace' ? '' : '/'+name) : '#'+name;
    if (active) nav.setAttribute('aria-current','page');
    else nav.removeAttribute('aria-current');
  }
  document.querySelectorAll('.wordmark').forEach(link => { link.href = interviewMode ? '#interview' : '#workspace'; });
  if (!item && dialog.open) workbench.dismiss();
  if (changed && hash !== 'main') {
    $('#main').focus({preventScroll:true});
    window.scrollTo({top:0,behavior:'instant'});
  }
  render();
  if (hash === 'calibration') $('#calibration').focus();
  if (hash === 'reviews') $(activeTrack() === trackId ? '#principal-review-card' : '#review-card').focus();
  if (item && interviewMode) interview.open(item);
  else if (item?.track === trackId) principalWorkbench.open(item);
  else if (item) workbench.openExercise(item);
  else if (id) notify('That exercise is unavailable. Find an exercise in Practice.');
}

function render() {
  today = localDate();
  daily = releaseFor(today);
  const state = store.value;
  const principal = !interviewMode && activeTrack() === trackId;
  $('#calibration').hidden = $('#calibration-progress').hidden = interviewMode;
  $('#training-track').value = interviewMode ? 'interview-90' : activeTrack();
  $('#training-budget').value = interviewMode ? state.interview.settings.budget : state.principal.settings.budget;
  $('#budget-control').hidden = !principal && !interviewMode;
  const panel = $('#'+view);
  panel.querySelector('[data-legacy]').hidden = principal || interviewMode;
  const target = $('#principal-'+view);
  const interviewTarget = $('#interview-'+view);
  target.hidden = !principal;
  interviewTarget.hidden = !interviewMode;
  const prefix = interviewMode ? 'interview-' : principal ? 'principal-' : '';
  if (view !== 'workspace') panel.setAttribute('aria-labelledby',prefix+view+'-title');
  if (interviewMode) {
    interview.draw(view,interviewTarget,state.interview,today);
    return;
  }
  calibration.draw(view,state.calibration,today,principal);
  if (principal) {
    principalViews.draw(view,target,state.principal,today);
    return;
  }
  if (view === 'workspace') drawDashboard(state,metrics(state,today));
  if (view === 'practice') drawLibrary(state);
  if (view === 'roadmap') drawRoadmap(state);
  if (view === 'progress') drawProgress(state,metrics(state,today));
}

function drawDashboard(state,report) {
  $('#stat-percent').textContent = report.percent+'%';
  $('#stat-sessions').textContent = report.completed+' / '+report.total+' sessions';
  $('#stat-phases').replaceChildren(document.createTextNode(report.passed),el('span',' / '+phases.length));
  $('#stat-streak').replaceChildren(document.createTextNode(report.streak),el('span',report.streak === 1 ? ' day' : ' days'));
  const mainBar = $('#curriculum-bar');
  mainBar.value = report.completed;
  mainBar.max = report.total;
  $('#baseline-bar').value = report.baseline;
  $('#baseline-count').textContent = report.baseline+' / '+baseline.length+' independent prompts';

  next = nextExercise(state);
  const draft = next && exerciseStatus(state,next) === 'draft';
  $('#hero-phase').textContent = next ? phases[next.phase].title : 'Curriculum complete';
  $('#start').textContent = next?.id === baseline[0].id && !draft ? 'Start baseline' : next ? 'Continue practice' : 'Review progress';
  $('#next-title').textContent = next?.title ?? 'Curriculum complete';
  $('#next-id').textContent = next?.id ?? 'PSM-15';
  $('#next-description').textContent = next?.id === baseline[0].id
    ? 'Investigate why a booking API sometimes accepts multiple reservations for the final seat.'
    : next?.prompt ?? 'Revisit your work through spaced practice and take on an unfamiliar transfer drill.';
  $('#next-duration').textContent = next ? next.minutes+' min · '+(next.category ?? next.mode) : '';
  $('#open-next').textContent = draft ? 'Resume draft' : next ? 'Open exercise' : 'View progress';
  $('#baseline-strip').hidden = next?.phase !== 0;

  const date = $('#training-date');
  date.dateTime = today;
  date.textContent = formatDate(today)+' · Tehran';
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
    const row = el('li','','card exercise-row');
    const copy = el('div');
    copy.append(el('p',itemMeta(item),'mono muted'),el('h2',item.title));
    const status = exerciseStatus(state,item);
    const meta = el('div','','exercise-actions');
    const open = button(status === 'draft' ? 'Resume' : status === 'complete' ? 'Details' : 'Open',() => workbench.openExercise(item));
    open.setAttribute('aria-label',open.textContent+' '+item.title);
    open.dataset.dialogReturn = item.id;
    meta.append(el('span',progressNames[status],'state-chip '+status),open);
    row.append(copy,meta);
    return row;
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
    if (view === 'workspace' && !dialog.open) render();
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

$('#start').addEventListener('click',continueTraining);
$('#open-next').addEventListener('click',continueTraining);
$('#open-daily').addEventListener('click',() => workbench.openExercise(daily));
$('#open-baseline').addEventListener('click',() => openLibrary({kind:'baseline'}));
$('#browse-history').addEventListener('click',() => openLibrary({status:'complete'}));
$('#reset-filters').addEventListener('click',() => openLibrary());
$('#previous-page').addEventListener('click',() => flipPage(-1));
$('#next-page').addEventListener('click',() => flipPage(1));
$('.library-controls').addEventListener('input',() => { page = 0; drawLibrary(store.value); });
window.addEventListener('hashchange',showRoute);
window.addEventListener('focus',refreshDate);
document.addEventListener('visibilitychange',refreshDate);
setInterval(refreshDate,60_000);
$('#training-track').addEventListener('change',async event => {
  const track = event.target.value;
  if (track === 'interview-90') {
    location.hash = 'interview';
    return;
  }
  const leavingInterview = interviewMode;
  trackOverride = null;
  await store.commit(state => {
    const current = state.principal.settings;
    state.principal.settings = {...current,track,start:current.start || (track === trackId ? localDate() : ''),updatedAt:Date.now()};
  });
  if (leavingInterview) location.hash = view;
});
$('#training-budget').addEventListener('change',async event => {
  const budget = Number(event.target.value);
  const group = interviewMode ? 'interview' : 'principal';
  await store.commit(state => {
    state[group].settings = {...state[group].settings,budget,updatedAt:Date.now()};
  });
});

async function checksum(value) {
  const bytes = new TextEncoder().encode(JSON.stringify(value));
  const result = await crypto.subtle.digest('SHA-256',bytes);
  return Array.from(new Uint8Array(result),byte => byte.toString(16).padStart(2,'0')).join('');
}

$('#export').addEventListener('click',async () => {
  const backup = {...store.value,schemaVersion:2,contentVersion,exportedAt:new Date().toISOString()};
  backup.checksum = await checksum(backup);
  const url = URL.createObjectURL(new Blob([JSON.stringify(backup,null,2)],{type:'application/json'}));
  const file = link('',url);
  file.download = 'mastery-progress-'+today+'.json';
  file.click();
  setTimeout(() => URL.revokeObjectURL(url),1000);
  $('#backup-status').textContent = 'Backup created.';
});
$('#import').addEventListener('click',() => $('#import-file').click());
$('#import-file').addEventListener('change',async event => {
  const [file] = event.target.files;
  event.target.value = '';
  if (!file) return;
  try {
    if (file.size > 8_000_000) throw Error('Backup exceeds the 8 MB import limit.');
    const {checksum:expected,...raw} = JSON.parse(await file.text());
    if (expected !== undefined && (typeof expected !== 'string' || await checksum(raw) !== expected)) {
      throw Error('The backup checksum does not match.');
    }
    if (raw.schemaVersion !== undefined && raw.schemaVersion !== raw.version) throw Error('Unknown backup schema.');
    const incoming = readState(raw);
    const primary = store.value;
    const collections = [
      ['24-week attempts',primary.attempts,incoming.attempts],
      ['Calibration submissions',primary.calibration,incoming.calibration],
      ['Principal attempts',primary.principal.attempts,incoming.principal.attempts],
      ['Original Principal reviews',primary.principal.reviews,incoming.principal.reviews],
      ['Principal retest attempts',primary.principal.reviewAttempts,incoming.principal.reviewAttempts],
      ['Panel feedback',primary.principal.panelFeedback,incoming.principal.panelFeedback],
      ['Artifacts',primary.principal.artifacts,incoming.principal.artifacts],
      ['Decisions',primary.principal.decisions,incoming.principal.decisions],
      ['Interview attempts',primary.interview.attempts,incoming.interview.attempts],
      ['Interview retests',primary.interview.reviews,incoming.interview.reviews],
      ['Interview gate evidence',primary.interview.gates,incoming.interview.gates],
    ];
    const preview = workbench.show('Preview backup merge','Portable progress');
    preview.append(el('p','Backup schema '+raw.version+(raw.exportedAt ? ' · '+String(raw.exportedAt).slice(0,28) : '')));
    const differences = el('ul','','principal-list');
    for (const [label,current,backup] of collections) {
      const ids = Object.keys(backup);
      const fresh = ids.filter(id => !Object.hasOwn(current,id)).length;
      differences.append(el('li',label+' · '+fresh+' new · '+(ids.length-fresh)+' existing'));
    }
    preview.append(differences,el('p','Existing records with matching IDs keep their latest version. Settings, notes and drafts can also be updated.','muted'));
    preview.append(button('Merge backup',async event => {
      event.currentTarget.disabled = true;
      const saved = await store.commit(state => mergeState(state,incoming));
      workbench.dismiss();
      $('#backup-status').textContent = saved ? 'Backup merged into your progress.' : 'Backup restored in this tab. Local saving is blocked.';
    },'button primary'));
    preview.append(button('Cancel merge',workbench.dismiss));
  } catch (error) {
    $('#backup-status').textContent = error instanceof SyntaxError
      ? 'Choose a valid Mastery Lab JSON backup under 8 MB.'
      : String(error.message).slice(0,180);
  }
});
prepare();
showRoute();
$('#app-fallback').hidden = true;
$('#track-controls').hidden = false;
mountMotion();
mountShader($('#shader'));
updateRelease();
