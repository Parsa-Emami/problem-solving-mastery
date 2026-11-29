import { baseline } from './data/baseline.mjs';
import { levels,phases,protocol,session } from './data/curriculum.mjs';
import { days,supplemental } from './data/practice.mjs';
import { localDate,releaseFor } from './data/calendar.mjs';
import { $,button,choice,el,link } from './dom.mjs';
import { createProgressStore } from './browser-store.mjs';
import { dueReviews,exerciseStatus,getExercise,mergeState,metrics,nextExercise,rank,readState,score,gateStatus } from './model.mjs';
import { mountMotion,mountShader } from './shader.mjs';
import { createWorkbench } from './workbench.mjs';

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
  render();
});

function showRoute() {
  const hash = location.hash.slice(1);
  const item = hash.startsWith('exercise/') ? getExercise(hash.slice(9)) : null;
  const target = item ? 'practice' : hash === 'reviews' ? 'progress' : views.includes(hash) ? hash : 'workspace';
  const changed = view !== target;
  view = target;
  for (const name of views) {
    const active = name === view;
    $('#'+name).hidden = !active;
    const nav = $('[data-view="'+name+'"]');
    if (active) nav.setAttribute('aria-current','page');
    else nav.removeAttribute('aria-current');
  }
  if (!item && dialog.open) workbench.dismiss();
  if (changed && hash !== 'main') {
    $('#main').focus({preventScroll:true});
    window.scrollTo({top:0,behavior:'instant'});
  }
  render();
  if (hash === 'reviews') $('#review-card').focus();
  if (item) workbench.openExercise(item);
  else if (hash.startsWith('exercise/')) notify('That exercise is unavailable. Find an exercise in Practice.');
}

function render() {
  today = localDate();
  daily = releaseFor(today);
  const state = store.value;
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
$('#export').addEventListener('click',() => {
  const url = URL.createObjectURL(new Blob([JSON.stringify(store.value,null,2)],{type:'application/json'}));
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
    const incoming = readState(JSON.parse(await file.text()));
    const saved = await store.commit(state => mergeState(state,incoming));
    $('#backup-status').textContent = saved ? 'Backup merged into your progress.' : 'Backup restored in this tab. Local saving is blocked.';
  } catch {
    $('#backup-status').textContent = 'Choose a valid Mastery Lab JSON backup under 8 MB.';
  }
});
prepare();
showRoute();
$('#app-fallback').hidden = true;
mountMotion();
mountShader($('#shader'));
updateRelease();
