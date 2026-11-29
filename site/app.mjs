import { baseline } from './data/baseline.mjs';
import { levels, phases, protocol, rubric, session } from './data/curriculum.mjs';
import { days, supplemental } from './data/practice.mjs';
import { localDate, releaseFor } from './data/calendar.mjs';
import { dueReviews, emptyState, gateStatus, mergeState, metrics, rank, readState, score, storageKey } from './model.mjs?v=2';
import { mountMotion, mountShader } from './shader.mjs?v=2';

const $ = selector => document.querySelector(selector);
const viewNames = ['workspace','roadmap','progress'];
const courses = new Map([...baseline,...days].map(item=>[item.id,item]));
const repository = $('[data-repository]').href;
const dialog = $('#dialog');
const body = $('#dialog-body');
const toast = $('#toast');
let toastTimer;
let timer;
let state = emptyState();
let selectedPhase;
let next;
let today = localDate();
let daily = releaseFor(today);
let feed;

function el(tag, text = '', className = '') {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function button(label, action, className = 'button secondary') {
  const node = el('button',label,className);
  node.type = 'button';
  node.addEventListener('click',action);
  return node;
}

function appendLink(parent, title, url, className = '') {
  const link = el('a',title,className);
  link.href = url;
  parent.append(link);
}

function notify(message) {
  toast.hidden = false;
  toast.textContent = message;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(()=>{toast.hidden=true;},4300);
}

function storageAlert(message) {
  $('#storage-alert').textContent = message;
  $('#storage-alert').hidden = false;
}

try {
  const raw = localStorage.getItem(storageKey);
  if (raw) state = readState(JSON.parse(raw));
} catch {
  storageAlert('Stored progress could not be loaded. Import a progress backup to restore your record.');
}

function save() {
  try {
    localStorage.setItem(storageKey,JSON.stringify(state));
    $('#storage-alert').hidden = true;
  } catch {
    storageAlert('This browser blocked local saving. Export a backup before closing the page.');
    render();
    return false;
  }
  render();
  return true;
}

window.addEventListener('storage',event=>{
  if (event.key !== storageKey || !event.newValue) return;
  try {
    state = mergeState(state,readState(JSON.parse(event.newValue)));
    render();
  } catch {
    storageAlert('The progress update from another tab could not be read.');
  }
});

function formattedDate(date) {
  return new Intl.DateTimeFormat('en',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'}).format(new Date(date));
}

function showView() {
  const candidate = location.hash.slice(1);
  const name = viewNames.includes(candidate) ? candidate : 'workspace';
  const previous = $('.navigation [aria-current]')?.dataset.view;
  for (const view of viewNames) {
    $('#' + view).hidden = view !== name;
    const link = $('[data-view="'+view+'"]');
    if (view === name) link.setAttribute('aria-current','page');
    else link.removeAttribute('aria-current');
  }
  if (previous !== name) {
    window.scrollTo({top:0,behavior:'instant'});
    $('#main').focus({preventScroll:true});
  }
}

function showDialog(title) {
  clearInterval(timer);
  $('#dialog-title').textContent = title;
  body.replaceChildren();
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
  $('#close').focus({preventScroll:true});
  return body;
}

function entry(parent,label,action,caption = 'Open') {
  const li = el('li');
  li.append(el('span',label),button(caption,action,'text-button'));
  parent.append(li);
}

function itemById(id) {
  if (courses.has(id)) return courses.get(id);
  if (id.startsWith('transfer-')) {
    const item = releaseFor(id.slice(9));
    return item?.id === id ? item : null;
  }
  return null;
}

function showPhase(phase) {
  const index = phases.indexOf(phase);
  const root = showDialog(phase.id+' · '+phase.title);
  root.className = 'problem-content';
  root.append(el('p',phase.description),el('p',phase.gate,'muted'));
  const list = el('ul','','entry-list');
  if (index === 0) entry(list,'30 baseline prompts',showBaseline,'Open baseline');
  days.filter(day=>day.phase===index).forEach(day=>{
    const status = state.attempts[day.id]?.completed ? ' · logged' : '';
    entry(list,'Week '+day.week+' / '+day.number+' · '+day.title+status,()=>showExercise(day));
  });
  root.append(list);
  if (index === 1 || index === 2) {
    root.append(el('p','The first sessions of this phase overlap the preceding phase. Use the linked readings and protocol to begin while completing the previous phase.','muted'));
  }
}

function showBaseline() {
  const root = showDialog('PSM-00 · Baseline assessment');
  root.className = 'problem-content';
  root.append(el('p','Attempt each prompt independently. Record your first reasoning, time and uncertainty before scoring it.'));
  const list = el('ul','','entry-list');
  baseline.forEach(item=>{
    const status = state.attempts[item.id]?.completed ? ' · logged' : '';
    entry(list,item.id + ' · ' + item.title + status,()=>showExercise(item));
  });
  root.append(list);
}

function timerControl(minutes) {
  let remaining = minutes * 60;
  let ends = 0;
  const block = el('div','','card-top');
  const display = el('span',minutes+' min','muted mono');
  const start = button('Start timer',()=>{
    if (ends) {
      clearInterval(timer);
      ends = 0;
      start.textContent = 'Resume timer';
      return;
    }
    start.textContent = 'Pause timer';
    ends = Date.now()+remaining*1000;
    timer = setInterval(()=>{
      remaining = Math.max(0,Math.ceil((ends-Date.now())/1000));
      display.textContent = Math.floor(remaining/60)+':'+String(remaining%60).padStart(2,'0');
      if (!remaining) {
        ends = 0;
        start.disabled = true;
        start.textContent = 'Time complete';
        clearInterval(timer);
        notify('Timebox complete. Record the evidence you have.');
      }
    },250);
  },'text-button');
  block.append(display,start);
  return block;
}

function showExercise(item, review = null) {
  if (!item) return;
  const root = showDialog(item.title);
  root.className = 'problem-content';
  root.append(el('p',item.id+' · '+(item.mode ?? item.category),'eyebrow'));
  root.append(timerControl(item.minutes),el('p',item.prompt),el('h3','Deliver'),el('p',item.evidence));
  if (item.questions?.length) {
    const list = el('ul','','entry-list');
    item.questions.forEach(id=>{
      const question = courses.get(id);
      entry(list,id+' · '+question.title,()=>showExercise(question));
    });
    root.append(list);
  }
  if (review) {
    root.append(el('p','Redo the problem independently before opening your older notes. Compare correctness and state one changed constraint.','muted'));
    root.append(button('Confirm independent retest',()=>{
      state.reviews[item.id] = [...new Set([...(state.reviews[item.id] ?? []),review.offset])];
      dialog.close();
      if (save()) notify('Review completed.');
    },'button primary'));
    return;
  }
  let seenHint = 0;
  if (item.phase > 0 && item.reading) {
    appendLink(root,item.reading.title,item.reading.url,'reference-link');
    const hints = [
      'Write down the unknowns, the smallest input and one example you can check by hand.',
      item.method ?? 'Model the state and compare two approaches.',
      'Use the current phase topics to choose a candidate. Write a test that would reject it.',
      'Write language-neutral steps: parse or state inputs, preserve one invariant per transition, produce an output, and verify it against a small independent oracle.',
    ];
    const hintList = el('div');
    const hint = button('Reveal hint 1 of 4',()=>{
      hintList.append(el('p','Hint '+(seenHint+1)+' · '+hints[seenHint],'muted'));
      seenHint++;
      help.value = 'hint'+Math.max(seenHint,Number(help.value.slice(4)) || 0);
      if (seenHint === 4) hint.disabled = true;
      hint.textContent = seenHint === 4 ? 'All hints viewed' : 'Reveal hint '+(seenHint+1)+' of 4';
    },'text-button');
    root.append(el('div'),hint,hintList);
  }
  const previous = state.attempts[item.id];
  const form = el('form','','form');
  form.append(el('h3','Record an attempt'));
  const metadata = el('div','','form-grid');
  const duration = field(metadata,'Minutes spent','input',{name:'minutes',type:'number',min:'1',max:'600',value:previous?.minutes || '',required:true});
  const help = field(metadata,'Help used','select',{name:'help'});
  [['none','Independent'],['hint1','Hint 1 · Direction'],['hint2','Hint 2 · Model'],['hint3','Hint 3 · Pattern'],['hint4','Hint 4 · Pseudocode'],['solution','Saw a solution']].forEach(([value,title])=>{
    const option = el('option',title);
    option.value=value;
    help.append(option);
  });
  help.value = previous?.help ?? 'none';
  form.append(metadata);
  const notes = field(form,'Evidence and mistakes','textarea',{name:'notes',maxLength:12000,required:true,placeholder:'Reasoning, alternatives, tests, assumptions and one pattern to transfer.'});
  notes.value = previous?.notes ?? '';
  const rubricBox = el('fieldset');
  rubricBox.append(el('legend','Self-assessment'));
  const scores = el('div','','form-grid');
  const inputs = rubric.map(([label,max],index)=>field(scores,label+' / '+max,'input',{
    name:'score'+index,type:'number',min:'0',max:String(max),step:'1',required:true,value:previous?.rubric[index] ?? '',
  }));
  rubricBox.append(scores);
  const total = el('output',score(inputs.map(input=>input.value))+' / 100','saved-score');
  rubricBox.append(total);
  scores.addEventListener('input',()=>{total.textContent=score(inputs.map(input=>input.value))+' / 100';});
  form.append(rubricBox);
  const accept = check(form,'Acceptance criteria passed',previous?.accepted);
  const complete = check(form,'Mark this exercise complete',previous?.completed);
  const submit = el('button','Save attempt','button primary');
  submit.type = 'submit';
  form.append(submit);
  form.addEventListener('submit',event=>{
    event.preventDefault();
    if (notes.value.trim().length < 8) {
      notify('Add a short evidence note before saving.');
      notes.focus();
      return;
    }
    const revealed = help.value === 'solution' || seenHint === 0 ? help.value : 'hint'+Math.max(seenHint,Number(help.value.slice(4)) || 0);
    const recordedDate = previous?.date ?? localDate();
    state.attempts[item.id] = {date:recordedDate,updatedAt:Date.now(),minutes:Number(duration.value),
      rubric:inputs.map(input=>Number(input.value)),accepted:accept.checked,completed:complete.checked,help:revealed,notes:notes.value.trim()};
    dialog.close();
    if (save()) notify(complete.checked ? 'Exercise recorded. Review intervals scheduled.' : 'Attempt saved.');
  });
  root.append(form);
}

function field(parent,label,tag,attributes) {
  const wrapper = el('label',label);
  const input = el(tag);
  for (const [name,value] of Object.entries(attributes)) input[name]=value;
  wrapper.append(input);
  parent.append(wrapper);
  return input;
}

function check(parent,label,active) {
  const wrapper = el('label','','check-row');
  const input = el('input');
  input.type='checkbox';
  input.checked=Boolean(active);
  wrapper.append(input,document.createTextNode(label));
  parent.append(wrapper);
  return input;
}

function showGate(phase) {
  const index = phases.indexOf(phase);
  const root = showDialog(phase.id + ' · Phase gate');
  root.className = 'problem-content';
  root.append(el('p',phase.gate),el('p','A gate requires a completed independent assessment with accepted results and a rubric score of at least 85.','muted'));
  if (index === 15) root.append(el('p','Select evidence from at least three different independent exercises across both final weeks.','muted'));
  const old = state.gates[phase.id];
  const form = el('form','','form');
  const select = field(form,'Assessment exercise','select',{required:true});
  days.filter(item=>item.phase===index && item.number===6).forEach(item=>{
    const option = el('option',item.title);
    option.value=item.id;
    select.append(option);
  });
  if (old) select.value=old.attempt;
  const notes = field(form,'Verification evidence','textarea',{required:true,maxLength:12000,placeholder:'Evidence of acceptance, reviewer feedback, and independent transfer.'});
  notes.value=old?.evidence ?? '';
  const additional = index === 15 ? days.filter(item=>item.phase===15 && item.number!==7).map(item=>[
    item.id,check(form,item.title,old?.additional.includes(item.id)),
  ]) : [];
  const submit = el('button','Save gate assessment','button primary');
  submit.type='submit';
  form.append(submit);
  form.addEventListener('submit',event=>{
    event.preventDefault();
    if (notes.value.trim().length<8) {
      notify('Add verification evidence before saving.');
      notes.focus();
      return;
    }
    state.gates[phase.id] = {attempt:select.value,evidence:notes.value.trim(),updatedAt:Date.now(),additional:additional.filter(([,input])=>input.checked).map(([id])=>id)};
    const passed = gateStatus(state,phase);
    selectedPhase = phase.id;
    dialog.close();
    if (save()) notify(passed ? 'Phase gate passed.' : 'Gate evidence saved. Requirements are still pending.');
  });
  root.append(form);
}

function showRoadmap() {
  const container = $('#phase-list');
  const openPhases = new Set([...container.querySelectorAll('details[open]')].map(item=>item.dataset.phase));
  container.replaceChildren();
  phases.forEach((phase,index)=>{
    const details = el('details','','card phase');
    details.dataset.phase=phase.id;
    details.open=openPhases.has(phase.id) || selectedPhase===phase.id || (openPhases.size===0 && index===0);
    const header = el('summary');
    const heading = el('div');
    heading.append(el('span',phase.id+' · Week '+phase.weeks,'mono'),el('strong',phase.title));
    header.append(heading);
    const content = el('div','','phase-content');
    content.append(el('p',phase.description),el('p',phase.gate),el('p',phase.topics.join(' · '),'topic-list'));
    appendLink(content,phase.reading.title,phase.reading.url);
    const actions = el('div','','phase-actions');
    const passed = gateStatus(state,phase);
    actions.append(button('Browse sessions',()=>showPhase(phase)),button(passed ? 'View passed gate' : 'Record gate evidence',()=>showGate(phase),'text-button'));
    content.append(actions);
    details.append(header,content);
    container.append(details);
  });
}

function drawReports(report) {
  $('#baseline-profile').textContent = report.baseline + ' / 30 independent prompts · ' + (report.baselineScore === null ? 'unrated' : report.baselineScore + ' / 100 · '+rank(report.baselineScore));
  const breakdown = $('#baseline-breakdown');
  const rows = el('ul','','entry-list');
  const groups = Map.groupBy(baseline,item=>item.category);
  for (const [category,items] of groups) {
    const done = items.filter(item=>state.attempts[item.id]?.completed && state.attempts[item.id]?.help==='none');
    const li = el('li');
    li.append(el('span',category),el('span',done.length+' / '+items.length,'mono muted'));
    rows.append(li);
  }
  breakdown.replaceChildren(rows);
  $('#mastery-profile').textContent = report.mastery === null
    ? report.passed+' / 16 gates passed · Complete the final blind panel to establish a mastery level.'
    : report.mastery+' / 100 · '+rank(report.mastery);
  const scale = el('ul','','entry-list');
  levels.forEach(([min],index)=>{
    const li = el('li');
    li.append(el('span',rank(min)),el('span',min+'–'+(levels[index+1]?.[0]-1 || 100),'mono muted'));
    scale.append(li);
  });
  $('#level-scale').replaceChildren(scale);
  const review = dueReviews(state,today).filter(({id})=>itemById(id));
  const list = el('ul','','entry-list');
  review.forEach(item=>entry(list,itemById(item.id).title+' · +'+item.offset+'d · '+formattedDate(item.due),()=>showExercise(itemById(item.id),item),'Retest'));
  $('#review-list').replaceChildren(review.length ? list : el('p','Your review queue is clear.','empty'));
  $('#history-summary').textContent = report.independent+' qualifying independent attempts · '+report.streak+' day streak';
  const attempts = Object.entries(state.attempts).filter(([id])=>itemById(id)).sort((a,b)=>b[1].updatedAt-a[1].updatedAt);
  const history = el('ul','','entry-list');
  attempts.slice(0,12).forEach(([id,attempt])=>entry(history,itemById(id).title+' · '+score(attempt.rubric)+'/100',()=>showExercise(itemById(id)),'Details'));
  $('#history-list').replaceChildren(attempts.length ? history : el('p','Your saved attempts will appear here.','empty'));
}

function render() {
  today=localDate();
  daily=releaseFor(today);
  const report=metrics(state,today);
  $('#stat-percent').textContent=report.percent+'%';
  $('#stat-sessions').textContent=report.completed+' / '+report.total+' sessions';
  $('#stat-phases').replaceChildren(document.createTextNode(report.passed),el('span',' / '+phases.length));
  $('#stat-streak').replaceChildren(document.createTextNode(report.streak),el('span',report.streak===1 ? ' day' : ' days'));
  $('#curriculum-bar').setAttribute('aria-valuenow',report.percent);
  $('#curriculum-bar').style.setProperty('--progress',100*report.completed/report.total+'%');
  next = baseline.find(item=>!state.attempts[item.id]?.completed || state.attempts[item.id]?.help!=='none')
    ?? days.find(item=>item.number!==7 && !state.attempts[item.id]?.completed) ?? daily;
  $('#start-label').textContent = report.baseline === 0 ? 'Start baseline' : 'Continue training';
  $('#next-title').textContent=next?.title ?? 'Curriculum complete';
  $('#next-id').textContent=next?.id ?? 'PSM-15';
  $('#next-description').textContent=next ? (next.id===baseline[0].id ? 'Start with a reasoning challenge about a booking API and the final available seat.' : next.prompt) : 'Return to the review queue for spaced practice.';
  $('#next-duration').textContent=next ? next.minutes+' min · '+(next.category ?? next.mode) : '';
  $('#open-next').disabled=!next;
  $('#training-date').textContent=formattedDate(today);
  $('#daily-title').textContent=daily?.title ?? 'Release pending';
  $('#daily-description').textContent=daily?.prompt ?? 'Daily practice begins on the curriculum start date.';
  $('#daily-id').textContent=daily?.week ? 'W'+daily.week+' / D'+daily.number : daily ? 'TRANSFER' : '';
  $('#open-daily').disabled=!daily;
  const archive=$('#daily-archive');
  archive.hidden=feed?.date!==today || feed.id!==daily?.id || !/^daily\/\d{4}-\d{2}-\d{2}\.md$/.test(feed.archive);
  if (!archive.hidden) archive.href=repository+'/blob/main/'+feed.archive;
  drawReports(report);
  showRoadmap();
}

function prepareSupportingContent() {
  const steps = $('#protocol');
  protocol.forEach(item=>steps.append(el('li',item)));
  const plan = $('#session-plan');
  session.forEach(([label,minutes])=>{
    const row = el('div');
    row.append(el('dt',label),el('dd',minutes+' min'));
    plan.append(row);
  });
  const banks = $('#source-banks');
  supplemental.forEach(item=>{
    const section=el('div','','bank');
    appendLink(section,item.title,item.reading.url,'reference-link');
    section.append(el('p',item.description));
    banks.append(section);
  });
}

$('#start').addEventListener('click',()=>showExercise(next));
$('#open-next').addEventListener('click',()=>showExercise(next));
$('#open-daily').addEventListener('click',()=>showExercise(daily));
$('#open-baseline').addEventListener('click',showBaseline);
$('#close').addEventListener('click',()=>dialog.close());
dialog.addEventListener('close',()=>clearInterval(timer));
window.addEventListener('hashchange',showView);
window.addEventListener('focus',()=>{if (localDate()!==today) render();});
$('#export').addEventListener('click',()=>{
  const url=URL.createObjectURL(new Blob([JSON.stringify(state,null,2)],{type:'application/json'}));
  const link=el('a');
  link.href=url;
  link.download='mastery-progress-'+today+'.json';
  link.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
  $('#backup-status').textContent='Progress backup downloaded.';
});
$('#import').addEventListener('click',()=>$('#import-file').click());
$('#import-file').addEventListener('change',async event=>{
  const [file]=event.target.files;
  event.target.value='';
  if (!file) return;
  try {
    if (file.size>8_000_000) throw Error('Progress backup is too large.');
    state=mergeState(state,readState(JSON.parse(await file.text())));
    $('#backup-status').textContent=save() ? 'Progress backup merged.' : 'Backup loaded for this tab. Local saving is blocked.';
  } catch {
    $('#backup-status').textContent='Select a valid Mastery Lab progress backup.';
  }
});
prepareSupportingContent();
showView();
render();
mountMotion();
mountShader($('#shader'));
fetch('./data/daily.json',{cache:'no-cache'}).then(response=>response.ok ? response.json() : null).then(result=>{
  feed=result;
  render();
}).catch(()=>{});
