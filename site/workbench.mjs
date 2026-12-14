import { lessonGuide } from './lesson-guide.mjs';
import { $,button,check,choice,el,field,link } from './dom.mjs';
import { localDate } from './data/calendar.mjs';
import { phases,rubric } from './data/curriculum.mjs';
import { days } from './data/practice.mjs';
import { activeDraft,dueReviews,effectiveHelp,exerciseComplete,gateStatus,getExercise,helpOptions,score } from './model.mjs';

const helpLabels = ['Independent','Hint 1 · Framing','Hint 2 · Direction','Hint 3 · Pattern','Hint 4 · Pseudocode','Read a reference','Saw a solution'];
const anchors = [
  'Defines the goal, assumptions and constraints.',
  'Uses workable subproblems or a testable model.',
  'Compares approaches and defends the choice.',
  'Demonstrates the result with checks, proof or evidence.',
  'Identifies costs or the important trade-offs.',
  'Challenges the approach with relevant boundary cases.',
  'Accurately records the help used.',
  'Explains what worked, what failed and why.',
];

export function createWorkbench(store,notify,onClose) {
  const dialog = $('#dialog');
  const body = $('#dialog-body');
  let trigger;
  let cleanUp = () => {};

  function show(title,kicker) {
    cleanUp();
    cleanUp = () => {};
    if (!dialog.open) trigger = document.activeElement;
    $('#dialog-title').textContent = title;
    body.replaceChildren(el('p',kicker,'eyebrow'));
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
    $('#close').focus();
    return body;
  }

  function dismiss() {
    if (!dialog.open) return;
    cleanUp();
    cleanUp = () => {};
    dialog.close();
    onClose();
    let destination = trigger?.isConnected && trigger.getClientRects().length ? trigger : null;
    if (!destination && trigger?.dataset.dialogReturn) {
      destination = [...document.querySelectorAll('[data-dialog-return]')].find(node =>
        node.dataset.dialogReturn === trigger.dataset.dialogReturn && node.getClientRects().length,
      );
    }
    (destination ?? $('#main')).focus({preventScroll:true});
  }

  function close(result,notice) {
    dismiss();
    notify(result ? notice : 'Saved in this tab. Export a backup to keep your changes.');
  }

  $('#close').addEventListener('click',dismiss);
  dialog.addEventListener('cancel',event => {
    event.preventDefault();
    dismiss();
  });
  window.addEventListener('pagehide',() => cleanUp());

  function openExercise(item,review = null) {
    if (!item) return;
    const root = show(item.title,item.id+' / '+(item.mode ?? item.category));
    const timer = mountTimer(item,review);
    root.append(timer.node);

    const statement = el('div','','statement');
    statement.append(el('h3','Problem'),el('p',item.prompt),el('h3','What to submit'),el('p',item.evidence));
    root.append(statement);
    if (item.assessment === 'Weekly + monthly') {
      root.append(el('p','Monthly check: add one unfamiliar timed problem, compare accuracy and time with your previous checkpoint, and choose a weakness to revisit.','callout'));
    }
    if (item.interview) {
      root.append(el('p','Mock interview: ask a peer to time your attempt and score it with the same rubric. Record one disagreement and the evidence that resolved it.','callout'));
    }
    if (item.questions?.length) {
      const checkpoints = el('ul','','entry-list');
      item.questions.forEach(id => {
        const question = getExercise(id);
        const finished = exerciseComplete(store.value,question);
        const row = el('li');
        const title = el('span',id+' · '+question.title);
        row.append(title,button(finished ? 'Review' : 'Open',() => openExercise(question),'text-button'));
        checkpoints.append(row);
      });
      root.append(el('h3','Diagnostic prompts'),checkpoints);
    }

    if (review) {
      cleanUp = timer.stop;
      drawRetest(item,review);
      return;
    }

    const tools = el('div','','workbench-tools');
    const permalink = new URL('#exercise/'+item.id,location.href).href;
    const copy = button('Copy exercise link',async () => {
      try {
        await navigator.clipboard.writeText(permalink);
        copy.textContent = 'Link copied';
      } catch {
        copy.replaceWith(link('Open direct link',permalink,'text-button'));
      }
    },'text-button');
    tools.append(copy);
    const reading = item.reading && item.phase > 0 ? link('Reference reading',item.reading.url,'text-button') : null;
    if (reading) {
      reading.target = '_blank';
      reading.rel = 'noopener noreferrer';
      tools.append(reading);
    }
    root.append(tools);

    const previous = store.value.attempts[item.id];
    const draft = activeDraft(store.value,item.id);
    let revealed = Math.max(previous?.revealed ?? 0,draft?.revealed ?? 0);
    let mandatoryHelp = effectiveHelp(previous?.help,revealed,draft?.help);
    const form = el('form','','form');
    form.append(el('h3',previous?.completed ? 'Update your attempt' : 'Record your reasoning'));
    const row = el('div','','form-grid');
    const minutes = field(row,'Minutes spent','input',{name:'minutes',type:'number',min:'1',max:'600',value:draft?.minutes ?? previous?.minutes ?? '',required:true});
    const help = field(row,'Help used','select',{name:'help'});
    helpOptions.forEach((value,index) => choice(help,value,helpLabels[index]));
    help.value = effectiveHelp(draft?.help ?? previous?.help,revealed,mandatoryHelp);
    form.append(row);

    const notes = field(form,'Evidence and mistakes','textarea',{name:'notes',maxLength:12000,minLength:8,required:true,placeholder:'Write your assumptions, tested approach, evidence and a lesson to reuse.'});
    notes.value = draft?.notes ?? previous?.notes ?? '';

    const scoring = el('fieldset','','scoring');
    const heading = el('legend','Self-assessment');
    const rubricHeader = el('div','','card-top');
    const total = el('output','','saved-score');
    const guide = el('details','','rubric-guide');
    guide.append(el('summary','Scoring guide'));
    const criteria = el('ul');
    rubric.forEach(([name],index) => criteria.append(el('li',name+' — '+anchors[index])));
    guide.append(criteria);
    rubricHeader.append(guide,total);
    const inputs = el('div','','form-grid');
    const scores = rubric.map(([name,max],index) => field(inputs,name+' / '+max,'input',{
      name:'score'+index, type:'number', min:'0', max:String(max), step:'1', value:draft?.rubric[index] ?? previous?.rubric[index] ?? '',required:true,
    }));
    scoring.append(heading,rubricHeader,inputs);
    form.append(scoring);

    const accepted = check(form,'I verified the acceptance criteria.',draft?.accepted ?? previous?.accepted);
    const status = el('p',draft ? 'Draft restored from this browser.' : 'Changes are saved as a draft on this device.','muted');
    status.setAttribute('role','status');
    const error = el('p','','form-error');
    error.setAttribute('role','alert');
    error.hidden = true;
    const actions = el('div','','form-actions');
    const submit = el('button','Save completed attempt','button primary');
    submit.type = 'submit';
    actions.append(submit,status);
    form.append(error,actions);

    let pending;
    let delay;
    function flushDraft() {
      clearTimeout(delay);
      if (!pending) return;
      const local = pending;
      pending = null;
      return store.flush(state => {
        if ((state.drafts[item.id]?.updatedAt ?? 0) > local.updatedAt) return;
        state.drafts[item.id] = local;
      });
    }

    function queueDraft() {
      const value = {
        updatedAt:Date.now(), minutes:minutes.value === '' ? '' : Number(minutes.value), notes:notes.value,
        help:effectiveHelp(help.value,revealed,mandatoryHelp), revealed, rubric:scores.map(input => input.value === '' ? '' : Number(input.value)),
        accepted:accepted.checked,
      };
      total.textContent = score(value.rubric)+' / 100';
      pending = value;
      clearTimeout(delay);
      delay = setTimeout(() => {
        status.textContent = flushDraft() ? 'Draft saved.' : 'Draft held in this tab.';
      },250);
    }
    function trackHelp() {
      help.value = effectiveHelp(help.value,revealed,mandatoryHelp);
      const floor = helpOptions.indexOf(effectiveHelp(mandatoryHelp,revealed));
      Array.from(help.options).forEach((option,index) => { option.disabled = index < floor; });
    }
    trackHelp();
    total.textContent = score(scores.map(input => input.value))+' / 100';
    form.addEventListener('input',queueDraft);
    help.addEventListener('change',trackHelp);
    const recordReference = () => {
        mandatoryHelp = effectiveHelp('reference',revealed,mandatoryHelp);
        trackHelp();
        queueDraft();
        flushDraft();
    };
    root.append(lessonGuide('mastery',item,recordReference));
    if (reading) {
      reading.addEventListener('click',recordReference);
      reading.addEventListener('auxclick',event => { if (event.button === 1) recordReference(); });
    }

    if (item.phase > 0 && !item.assessment && !item.interview && item.phase !== 15) {
      const hints = el('div','','hint-panel');
      const hintList = el('ol');
      const entries = [
        'Restate the goal. Choose the smallest concrete example you can check by hand.',
        item.method,
        'Compare two candidate approaches using this requirement: '+item.evidence,
        'Write a sequence of actions that consumes the example, preserves one invariant per step and checks the output against an independent reference.',
      ];
      const trigger = button('Reveal hint',() => { revealed++; trackHelp(); queueDraft(); paintHints(); },'text-button');
      const paintHints = () => {
        hintList.replaceChildren(...entries.slice(0,revealed).map(value => el('li',value)));
        hintList.hidden = !revealed;
        trigger.disabled = revealed >= entries.length;
        trigger.textContent = revealed === entries.length ? 'All hints revealed' : 'Reveal hint '+(revealed+1)+' of '+entries.length;
      };
      hints.append(trigger,hintList);
      paintHints();
      root.append(hints);
    }

    root.append(form);
    cleanUp = () => { timer.stop(); flushDraft(); };
    form.addEventListener('submit',async event => {
      event.preventDefault();
      error.hidden = true;
      const outstanding = (item.questions ?? []).filter(id => !exerciseComplete(store.value,getExercise(id)));
      if (outstanding.length || notes.value.trim().length < 8) {
        error.textContent = outstanding.length
          ? 'Complete the linked diagnostic prompts first. Your session notes have been saved as a draft.'
          : 'Write at least eight characters of evidence.';
        error.hidden = false;
        return;
      }
      submit.disabled = true;
      clearTimeout(delay);
      pending = null;
      const result = await store.commit(state => {
        const saved = state.attempts[item.id];
        revealed = Math.max(revealed,saved?.revealed ?? 0,activeDraft(state,item.id)?.revealed ?? 0);
        const now = Date.now();
        const date = saved?.completed ? saved.date : localDate();
        if (saved?.date !== date) {
          delete state.reviews[item.id];
          delete state.reviewEntries[item.id];
        }
        state.attempts[item.id] = {
          date, updatedAt:now, minutes:Number(minutes.value), rubric:scores.map(input => Number(input.value)),
          accepted:accepted.checked, completed:true, help:effectiveHelp(help.value,revealed,mandatoryHelp,saved?.help,activeDraft(state,item.id)?.help), revealed, notes:notes.value.trim(),
        };
        state.drafts[item.id] = {updatedAt:now,cleared:true};
      });
      timer.clear();
      close(result,'Attempt saved. Spaced reviews will appear on Progress.');
    });
  }

  function drawRetest(item,review) {
    body.append(el('p','Try again independently. Record what you recalled, what changed and what you still need to test.','callout'));
    const form = el('form','','form');
    const notes = field(form,'Retest evidence','textarea',{maxLength:12000,minLength:8,required:true});
    const outcome = field(form,'Result','select',{required:true});
    choice(outcome,'','Choose an outcome');
    choice(outcome,'recalled','Recalled independently');
    choice(outcome,'again','Needs another pass');
    const error = el('p','','form-error');
    error.setAttribute('role','alert');
    error.hidden = true;
    const finish = el('button','Save review','button primary');
    finish.type = 'submit';
    form.append(error,finish);
    body.append(form);
    form.addEventListener('submit',async event => {
      event.preventDefault();
      error.hidden = true;
      if (notes.value.trim().length < 8) {
        error.textContent = 'Describe what you could recall and what you would check.';
        error.hidden = false;
        return;
      }
      finish.disabled = true;
      let recorded = false;
      const result = await store.commit(state => {
        const date = localDate();
        if (!dueReviews(state,date).some(entry => entry.id === item.id && entry.offset === review.offset)) return;
        state.reviewEntries[item.id] ??= {};
        state.reviewEntries[item.id][review.offset] = {date, result:outcome.value, notes:notes.value.trim(), updatedAt:Date.now()};
        recorded = true;
      });
      close(result,recorded ? 'Retest recorded.' : 'This review was already updated.');
    });
  }

  function openGate(phase) {
    const index = phases.indexOf(phase);
    const root = show(phase.title,phase.id+' / Phase gate');
    root.append(el('p',phase.gate),el('p','The assessment needs verified acceptance, independent work and a score of 85 or higher.','callout'));
    if (index === 15) root.append(el('p','Choose three or more separate completed exercises across both final weeks with independent work and accepted results. Record the reviewer’s feedback.'));
    const old = store.value.gates[phase.id];
    const form = el('form','','form');
    const select = field(form,'Assessment exercise','select',{required:true});
    days.filter(day => day.phase === index && day.number === 6).forEach(day => choice(select,day.id,day.title));
    if (old) select.value = old.attempt;
    const notes = field(form,'Verification evidence','textarea',{required:true,minLength:8,maxLength:12000,placeholder:'Record acceptance checks, peer feedback and evidence of independent transfer.'});
    notes.value = old?.evidence ?? '';
    const additional = [];
    if (index === 15) {
      const list = el('fieldset');
      list.append(el('legend','Final panel evidence'));
      days.filter(day => day.phase === 15 && day.number !== 7).forEach(day => additional.push(
        [day.id,check(list,day.title,old?.additional.includes(day.id))],
      ));
      form.append(list);
    }
    const submit = el('button','Save gate evidence','button primary');
    submit.type = 'submit';
    form.append(submit);
    form.addEventListener('submit',async event => {
      event.preventDefault();
      if (notes.value.trim().length < 8) {
        notes.value = notes.value.trim();
        notes.reportValidity();
        return;
      }
      submit.disabled = true;
      const result = await store.commit(state => {
        state.gates[phase.id] = {
          attempt:select.value, evidence:notes.value.trim(), updatedAt:Date.now(),
          additional:additional.filter(([,input]) => input.checked).map(([id]) => id),
        };
      });
      close(result,gateStatus(store.value,phase) ? 'Phase gate passed.' : 'Gate evidence saved. Complete the remaining requirements to pass.');
    });
    root.append(form);
    cleanUp = () => {};
  }

  return {openExercise,openGate,dismiss,show,setCleanup:callback => { cleanUp = callback; }};
}

export function mountTimer(item,review) {
  const initial = item.minutes * 60_000;
  const key = 'mastery.timer.'+item.id+(review ? '.review'+review.offset : '');
  let ticker;
  let remaining = initial;
  let ends = 0;
  try {
    const saved = JSON.parse(sessionStorage.getItem(key));
    if (saved && Number.isFinite(saved.remaining) && saved.remaining >= 0 && saved.remaining <= initial
        && Number.isFinite(saved.ends) && saved.ends >= 0) {
      ({remaining,ends} = saved);
    }
  } catch {
    // Timers also work in memory if session storage is unavailable.
  }
  const node = el('div','','timer');
  const text = el('strong','','mono');
  const track = el('progress','','bar');
  track.max = initial;
  track.setAttribute('aria-label','Timebox remaining');
  const toggle = button('',() => {
    if (ends) {
      remaining = Math.max(0,ends-Date.now());
      ends = 0;
    } else {
      if (!remaining) remaining = initial;
      ends = Date.now()+remaining;
    }
    write();
    start();
  },'button secondary');
  node.append(el('span','Timebox'),text,track,toggle);

  function write() {
    try {
      sessionStorage.setItem(key,JSON.stringify({remaining,ends}));
    } catch {
      // Keep the timer usable when storage is disabled.
    }
  }

  function paint() {
    const left = ends ? Math.max(0,ends-Date.now()) : remaining;
    const seconds = Math.ceil(left/1000);
    text.textContent = Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0');
    track.value = left;
    toggle.textContent = ends && left ? 'Pause' : !left ? 'Restart timer' : left === initial ? 'Start timer' : 'Resume timer';
    if (!left && ends) {
      ends = 0;
      remaining = 0;
      clearInterval(ticker);
      write();
    }
  }

  function start() {
    clearInterval(ticker);
    paint();
    if (ends) ticker = setInterval(paint,250);
  }
  start();

  return {node,stop:() => clearInterval(ticker),clear:() => {
    clearInterval(ticker);
    try { sessionStorage.removeItem(key); } catch {}
  }};
}
