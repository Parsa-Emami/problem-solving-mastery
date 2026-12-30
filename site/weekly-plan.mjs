import {names,length} from './guide/tracks.mjs';
import {reviewHref} from './review-state.mjs';
import {studyHref} from './academy-state.mjs';
import { $,el,field,link,choice } from './dom.mjs';
import { quarterDefaults,overlap } from './quarter-state.mjs';
import { transferHref } from './transfer-state.mjs';
import { focusAreas,readPlan } from './plan-state.mjs';
import { planWeek } from './plan-model.mjs';
import { localDate } from './data/calendar.mjs';
import { offlineKit } from './offline-kit.mjs';

const modes = {hybrid:'Hybrid',local:'Local only',online:'Online'};
const prompts = {
  local:'Use the lab kit or paper models. Record your prediction and a local test. Label simulated results.',
  online:'Attempt independently first. Check a claim against a primary source and request a consenting peer review.',
  hybrid:'Work offline first. When connected, check one assumption against a cited source and repeat with a changed input.',
};
const dates = new Intl.DateTimeFormat('en',{weekday:'short',month:'short',day:'numeric',timeZone:'UTC'});

function renderSession({date,blocks,remaining,needs},panel) {
  const row = el('li');
  row.append(el('strong',dates.format(new Date(date))));
  for (const block of blocks) {
    const item = link('',block.href,'plan-block');
    const tag = block.timed ? 'Timed' : block.continued ? 'Continue' : block.split ? 'Part 1' : 'Practice';
    item.append(el('span',focusAreas[block.area]+' · '+block.minutes+' min · '+tag),el('strong',block.title));
    item.addEventListener('click',() => { panel.open = false; });
    row.append(item);
  }
  if (remaining) row.append(el('span',remaining+' min · Review notes or check gates in Progress.','muted'));
  if (needs) row.append(el('span','Allow '+needs+' uninterrupted minutes for the next timed assessment.','muted'));
  return row;
}

export function mountWeeklyPlan(store,activeTrack,notify) {
  const labelOf=id=>names[id]?names[id]+' · '+length[id]:focusAreas[id];
  const panel = $('#study-plan');
  const container = $('#plan-content');
  const kit = offlineKit();
  const readings = el('details','','reading-shelf');
  let revision = 0;
  const current = () => store.value.plan.updatedAt ? store.value.plan : readPlan(activeTrack()==='q1'?quarterDefaults:{main:activeTrack()});
  function refresh() {
    const plan = current();
    $('#plan-summary').textContent = labelOf(plan.main)+' · '+plan.days.length+' × '+plan.minutes+' min · '+modes[plan.mode];
    if (!panel.open) return;
    const form = el('form','','planner-form');
    const selectors = el('div','','plan-selectors');
    const main = field(selectors,'Primary track','select');
    const secondary = field(selectors,'Alternate track','select');
    choice(secondary,'','One track only');
    for (const id of Object.keys(focusAreas)) {
      const name=labelOf(id);
      choice(main,id,name);
      choice(secondary,id,name);
    }
    main.value = plan.main;
    secondary.value = plan.secondary;
    const mode = field(selectors,'Study mode','select');
    for (const [id,label] of Object.entries(modes)) choice(mode,id,label);
    mode.value = plan.mode;
    const minutes = field(selectors,'Minutes per day','input',{type:'number',min:15,max:360,required:true,value:plan.minutes});
    const start = field(selectors,'Earliest start','input',{type:'date',min:'2000-01-01',max:'2100-12-31',value:plan.start});
    const days = el('fieldset','','day-picker');
    days.append(el('legend','Study days'));
    const toggles = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map((name,i) => {
      const label = el('label');
      const day = Object.assign(el('input'),{type:'checkbox',checked:plan.days.includes(i)});
      label.append(day,el('span',name));
      days.append(label);
      return day;
    });
    const submit = Object.assign(el('button','Save weekly plan','button primary'),{type:'submit'});
    const tools = el('div','','plan-tools');
    tools.append(days,submit);
    form.append(selectors,tools);
    const note = el('p','','muted');
    note.setAttribute('role','status');
    const timeline = el('ol','','week-timeline');
    const labs = el('div','','utility-actions');
    const values = () => ({main:main.value,secondary:secondary.value,mode:mode.value,minutes:minutes.valueAsNumber,
      start:start.value,days:toggles.flatMap((day,i) => day.checked ? [i] : [])});
    async function preview() {
      const request = ++revision;
      for (const option of secondary.options) option.disabled = overlap(main.value,option.value);
      if (overlap(main.value,secondary.value)) secondary.value = '';
      const settings = values();
      labs.replaceChildren(...[settings.main,settings.secondary].filter(Boolean).flatMap(key=>{
        const a=link(key==='q1'?'All transfer labs':'Transfer lab · '+focusAreas[key],transferHref(key),'button secondary');
        const b=link(key==='q1'?'All project workshops':'Project lessons · '+focusAreas[key],studyHref(key),'button secondary');
        const c=link(key==='q1'?'All professional reviews':'Professional review · '+focusAreas[key],reviewHref(key),'button secondary');
        for(const action of [a,b,c]) action.addEventListener('click',()=>{panel.open=false;});
        return [a,b,c];
      }));
      submit.disabled = !settings.days.length || !form.checkValidity();
      timeline.replaceChildren();
      readings.hidden = true;
      if (submit.disabled) {
        note.textContent = 'Choose a study day, 15–360 minutes and a valid optional date.';
        return;
      }
      note.textContent = 'Building your next seven days…';
      try {
        const sessions = await planWeek(settings,store.value,localDate());
        if (request !== revision) return;
        note.textContent = sessions.length*settings.minutes+' min available · '+prompts[settings.mode];
        timeline.replaceChildren(...sessions.map(session => renderSession(session,panel)));
        const unique = new Map();
        for (const {blocks} of sessions) {
          for (const {reading} of blocks) if (reading) unique.set(reading[1],reading[0]);
        }
        readings.hidden = settings.mode === 'local' || !unique.size;
        readings.replaceChildren(el('summary','This week’s sources · '+unique.size));
        for (const [url,label] of unique) {
          const source = link(label,url,'reference-link');
          source.target = '_blank';
          source.rel = 'noopener noreferrer';
          readings.append(source);
        }
      } catch {
        if (request === revision) note.textContent = 'This preview could not load. Refresh the offline copy or reconnect.';
      }
    }
    form.addEventListener('input',preview);
    form.addEventListener('submit',async event => {
      event.preventDefault();
      if (submit.disabled) return;
      const settings = readPlan({...values(),start:start.value || localDate(),updatedAt:Date.now()});
      const saved = await store.commit(state => { state.plan = settings; });
      notify(saved ? 'Weekly plan saved.' : 'Plan held in this tab. Export a backup.');
      container.querySelector('button[type="submit"]')?.focus({preventScroll:true});
    });
    const companion=link('Language review & relocation plan','#academy/europe','reference-link');
    companion.onclick=()=>{panel.open=false;};
    container.replaceChildren(form,note,labs,companion,timeline,readings,el('p','This rolling preview alternates study days and skips recorded work. Longer assignments span several blocks. Only submitted evidence changes course progress.','muted'),kit);
    preview();
  }
  panel.addEventListener('toggle',refresh);
  panel.hidden = false;
  return refresh;
}
