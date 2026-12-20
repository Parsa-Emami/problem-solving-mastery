import { button,el,field,link,choice } from './dom.mjs';
import { panelCard } from './curriculum-ui.mjs';
import { recordRun,securityHref } from './field-state.mjs';
import { suites,grade } from './data/appsec/suites.mjs';
import { reading,rubric,studyPlan,units } from './data/appsec/lessons.mjs';
import { marksTotal,policyFile,projectRecord,report } from './appsec-model.mjs';

const repo = 'https://github.com/Parsa-Emami/problem-solving-mastery/tree/main/labs/appsec';
const pretty = data => el('pre',JSON.stringify(data,null,2),'order-code');
function fold(title,...children) {
  const box = el('details','','order-fold');
  box.append(el('summary',title),...children);
  return box;
}
function external(label,url) {
  return Object.assign(link(label,url,'reference-link'),{target:'_blank',rel:'noopener noreferrer'});
}
function download(name,body,type) {
  const url = URL.createObjectURL(new Blob([body],{type}));
  const a = link('',url);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url),30000);
}

function exportsFor(c,store) {
  const root = el('div','','utility-actions');
  root.append(button('Save policies · JSON',() => download('orders-v1.json',JSON.stringify(policyFile(c,store.value.field),null,2),'application/json')),
    button('Save project record · MD',() => download('order-api.md',projectRecord(c,store.value.field),'text/markdown')));
  return root;
}

export function projectPanel(c,store) {
  const status = report(c,store.value.field);
  const root = panelCard('Order API practicum');
  root.classList.add('order-panel');
  const summary = el('div','','order-metrics');
  for (const [value,label] of [
    [status.checks+'/'+status.total,'Contract checks'],
    [status.midpoint ? 'Recorded' : 'Open','Midpoint'],
    [status.complete ? 'Recorded' : 'Open','Capstone'],
  ]) {
    const box = el('div');
    box.append(el('strong',value),el('span',label));
    summary.append(box);
  }
  const weeks = el('div','','order-weeks');
  for (const w of status.weeks) {
    const tile = link('',securityHref(c.key,w.week));
    tile.dataset.done = String(w.recorded);
    tile.append(el('span','W'+w.week),' ',el('strong',(w.latest ?? '–')+'/'+w.cases));
    tile.setAttribute('aria-label',tile.textContent+' · Week '+w.week+' · '+w.title+' · '+(w.recorded ? 'recorded' : 'open'));
    weeks.append(tile);
  }
  const plan = fold('How to spend six hours each week',...studyPlan.map(([name,time,description]) =>
    el('p',name+' · '+time+' min. '+description)));
  const outstanding = status.weeks.find(w => !w.recorded);
  root.append(el('p','Follow one fictional order from quote to release. Run the same 50 checks on a phone and in Node 24. No real accounts or customer data.'),summary,weeks,
    el('p','A week needs a solved recall question, passing lab and evidence. A capstone adds a self-review of at least 80/100. Earlier course notes remain available.','muted'),
    plan,fold('Move between phone and terminal',el('p','Open Weekly planner and download the lab kit. Extract it and put orders-v1.json at its root. The policy export contains saved choices only. Your Markdown record includes your notes. Use Progress for a full backup.'),
      el('pre','node labs/appsec/check.mjs all --config orders-v1.json','order-code'),
      external('Read the lab guide',repo)));
  if (outstanding) root.append(link('Open lab '+outstanding.week,securityHref(c.key,outstanding.week),'button primary'));
  root.append(exportsFor(c,store));
  return root;
}

function fieldGuide(i) {
  const unit = units[i];
  const panel = panelCard('Field guide',el('p',unit.risk,'exercise-meta'),el('p',unit.aim));
  const notes = unit.lessons.map(([name,body],n) => fold((n+1)+' · '+name,el('p',body)));
  notes[0].open = true;
  panel.append(...notes,el('h3','Worked case'),el('p',unit.example[0]),fold('Compare your reasoning',el('p',unit.example[1])));
  return panel;
}

function decisions(w,store) {
  const i = w.number-1;
  const suite = suites[i];
  const panel = panelCard('Policy lab · '+suite.name,el('p',suite.goal),el('p','Pick three rules. Run the synthetic cases, inspect each difference and change one rule at a time. Only submitted choices are saved.','muted'));
  panel.classList.add('order-panel');
  const settings = el('div','','order-settings');
  const previous = store.value.field[w.id]?.lastRun;
  const controls = suite.options.map(({label,choices},n) => {
    const select = field(settings,label,'select');
    choice(select,'','Choose a rule');
    choices.forEach((name,index) => choice(select,String(index),name));
    if (previous) select.value = String(previous.values[n]);
    return select;
  });
  const feedback = el('p','','order-score');
  feedback.setAttribute('role','status');
  const examples = el('div','','order-results');
  function show(saved=true) {
    const row = store.value.field[w.id];
    const run = row?.lastRun;
    if (!run) return;
    const current = grade(i,run.values);
    const original = grade(i,row.firstRun.values);
    const total = current.rows.length;
    feedback.textContent = (current.complete ? 'Lab passed' : 'Review differences')+' · '+current.passed+'/'+total+
      ' checks · First run '+original.passed+'/'+total+(saved ? '' : ' · Tab only. Export progress.');
    feedback.dataset.pass = String(current.complete);
    const ordered = [...current.rows].sort((a,b) => Number(a.pass)-Number(b.pass));
    examples.replaceChildren(...ordered.map((row,index) => {
      const detail = fold((row.pass ? 'Pass' : 'Review')+' · '+row.label,el('p',row.why),
        el('h3','Fixture'),pretty(row.input),el('h3','Your output'),pretty(row.actual));
      if (!row.pass) detail.append(el('h3','Expected'),pretty(row.expected));
      detail.open = index === 0 && !row.pass;
      return detail;
    }));
  }
  const run = button('Run '+suite.cases.length+' checks',async () => {
    const missing = controls.find(s => s.value === '');
    if (missing) {
      feedback.textContent = 'Choose all three rules first.';
      missing.focus();
      return;
    }
    const values = controls.map(s => Number(s.value));
    run.disabled = true;
    controls.forEach(s => { s.disabled = true; });
    const saved = await store.commit(state => recordRun(state,w.id,values),'draft');
    controls.forEach(s => { s.disabled = false; });
    run.disabled = false;
    panel.dataset.pending = 'false';
    show(saved);
  },'button primary');
  settings.addEventListener('change',() => {
    panel.dataset.pending = 'true';
    examples.replaceChildren();
    feedback.textContent = 'Rules changed. Run checks to save the new selection.';
    delete feedback.dataset.pass;
  });
  panel.append(settings,run,feedback,examples);
  show();
  return panel;
}

function assignment(w) {
  const i = w.number-1;
  const unit = units[i];
  const examples = suites[i].cases.map(row => fold(row.label,pretty(row.input),el('h3','Expected contract'),pretty(row.expected)));
  const sources = el('div','','order-sources');
  sources.append(...unit.sources.map(k => external(...reading[k])));
  const list = el('ol','','principal-list');
  list.append(...unit.build.map(step => el('li',step)));
  return panelCard('Build your version',el('p',w.build),list,
    fold('Phone · inspect all fixtures',el('p','Predict each response before opening the expected contract. Use your notes to trace a new input and mark it as a phone exercise.'),...examples),
    fold('Local or online terminal · Node 24',el('p','From the extracted lab kit or a private development workspace, edit the matching function in labs/appsec/student.mjs. It starts unfinished. Compare with the reference after your own run.'),
      el('pre','node labs/appsec/check.mjs '+w.number+' --show\nnode labs/appsec/check.mjs '+w.number+' --mine\nnode labs/appsec/check.mjs '+w.number+' --reference\nnode labs/appsec/rehearse.mjs','order-code'),
      el('p','The rehearsal uses a temporary loopback listener and an in-memory SQLite database. Keep ports private. No external API is contacted.'),
      external('Setup, expected results and scope',repo)),
    el('h3','Change one condition'),el('p',w.transfer),
    el('h3','Recall without notes'),el('p',unit.recall[0]),fold('Check your answer',el('p',unit.recall[1])),
    el('h3','Source review'),el('p','Check one statement against the source and name a simplification in this model.'),sources);
}

function review(c,store) {
  const status = report(c,store.value.field);
  const panel = panelCard('Release review',el('p','For each criterion choose 0 for missing, 15 for partial or 25 for demonstrated. Aim for 80 or higher. Your score describes your own evidence.'),
    el('p','The capstone requires all eight labs, eight recall questions and evidence records. Browser checks cannot certify your own implementation.'));
  const controls = el('div','','order-settings');
  const selects = rubric.map(([title,description],i) => {
    const group = el('div');
    const select = field(group,title,'select');
    for (const [mark,name] of [[0,'Missing'],[15,'Partial'],[25,'Demonstrated']]) choice(select,String(mark),mark+' · '+name);
    select.value = String(status.marks?.[i] ?? 0);
    group.append(el('p',description,'muted'));
    controls.append(group);
    return select;
  });
  const score = el('p',status.marks ? 'Saved score · '+status.score+'/100' : 'No review saved.');
  score.setAttribute('role','status');
  const marks = () => selects.map(s => Number(s.value));
  controls.onchange = () => {
    panel.dataset.pending = 'true';
    score.textContent = 'Unsaved score · '+marksTotal(marks())+'/100';
  };
  const save = button('Save self-review',async () => {
    const ratings = marks();
    save.disabled = true;
    selects.forEach(s => { s.disabled = true; });
    const saved = await store.commit(state => {
      const row = state.field['appsec/8'] ??= {};
      row.review = {at:Date.now(),marks:ratings};
    },'draft');
    panel.dataset.pending = 'false';
    score.textContent = (saved ? 'Saved score' : 'Tab only')+' · '+marksTotal(ratings)+'/100';
    selects.forEach(s => { s.disabled = false; });
    save.disabled = false;
  });
  panel.append(controls,score,save,exportsFor(c,store));
  return panel;
}

export function orderLesson(c,w,store,recall) {
  return [fieldGuide(w.number-1),recall,decisions(w,store),assignment(w),...(w.number === 8 ? [review(c,store)] : [])];
}
