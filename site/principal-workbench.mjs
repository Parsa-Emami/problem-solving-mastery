import { lessonGuide } from './lesson-guide.mjs';
import { button,check,choice,el,field,link } from './dom.mjs';
import { localDate } from './data/calendar.mjs';
import { artifactTypes,capstoneDeliverables,decisionFields,rubric } from './data/principal/catalog.mjs';
import { capstoneGate,competencyById,exerciseById,exercises,resourceById,weekById } from './data/principal/index.mjs';
import { availableReview,principalScore,qualifies,reviewerRoles } from './principal-model.mjs';
import { transferChallenge } from './data/principal/transfer.mjs';
import { mountTimer } from './workbench.mjs';

const input = {type:'number',min:0,step:1,required:true};
const list = values => {
  const root = el('ul','','principal-list');
  root.append(...values.map(value => el('li',value)));
  return root;
};
const submit = label => Object.assign(el('button',label,'button primary'),{type:'submit'});
const selected = fields => fields.filter(([,control]) => control.checked).map(([id]) => id);
const newId = () => crypto.randomUUID();

export function createPrincipalWorkbench(store,workbench,notify,openLegacy) {
  function save(form,action) {
    form.addEventListener('submit',async event => {
      event.preventDefault();
      const trigger = form.querySelector('button[type=submit]');
      trigger.disabled = true;
      try {
        await action();
      } finally {
        trigger.disabled = false;
      }
    });
  }

  function finish(result,label) {
    workbench.dismiss();
    notify(result ? label : 'Saved in this tab. Export a backup to keep your changes.');
  }

  function open(item,review = null) {
    const caption = review ? 'Delayed review · day '+review.offset+' · try '+review.sequence : item.assessment || 'Practice';
    const root = workbench.show(item.title,item.id+' / '+caption);
    const timer = mountTimer(item,review);
    root.append(timer.node,el('h3',review ? 'Changed constraint' : 'Problem'));
    root.append(el('p',review ? item.transfer : item.prompt,'statement'));
    if (review) {
      const variation = transferChallenge(item,review.offset,review.sequence);
      root.append(el('p',variation.scenario),el('p',variation.evidence,'callout'));
      if (variation.revisit) root.append(el('p',variation.revisit,'muted'));
    } else if (Object.values(store.value.principal.attempts).some(attempt => attempt.exerciseId === item.id)) {
      root.append(el('p','You have seen this prompt before. A new submission practices the same problem, while the review queue supplies evidence on a changed scenario.','callout'));
    }
    root.append(el('h3','Acceptance criteria'),list(item.acceptance),el('p',item.policy,'muted'));
    root.append(el('p','Target competencies · '+item.competencies.map(id => competencyById.get(id).title).join(' · '),'muted'));
    if (item.prerequisites.length) {
      root.append(el('p','Suggested prerequisites · '+item.prerequisites.map(id => weekById.get(id).title).join(' · '),'muted'));
    }
    if (item.deliverables.length) {
      root.append(el('h3','Portfolio deliverables'),list(capstoneDeliverables.filter(value => item.deliverables.includes(value.id)).map(value => value.title)));
    }
    if (!review && item.legacy.length) {
      const details = el('details','','principal-details');
      details.append(el('summary','Existing baseline prompts'));
      item.legacy.forEach(id => details.append(button(id,() => openLegacy(id),'text-button')));
      root.append(details);
    }
    if (!review && ['performance','concurrency','backend-correctness','database','distributed-systems','reliability','capstone'].includes(item.domain)) {
      const repository = document.querySelector('[data-repository]').href;
      root.append(link('Local lab commands and synthetic fixtures',repository+'/blob/main/labs/principal/README.md','reference-link'));
    }
    const principal = store.value.principal;
    const draft = review ? null : principal.drafts[item.id];
    const previous = draft?.cleared ? null : draft;
    let hint = review ? 0 : draft?.hint ?? 0;
    let forcedAid = previous?.aided ?? false;
    const form = el('form','','form');
    const fields = el('div','','form-grid');
    const minutes = field(fields,'Minutes spent','input',{...input,min:1,max:600,value:previous?.minutes ?? ''});
    const before = field(fields,'Confidence before solving (0–100)','input',{...input,max:100,value:previous?.confidenceBefore ?? ''});
    const after = field(fields,'Confidence after solving (0–100)','input',{...input,max:100,value:previous?.confidenceAfter ?? ''});
    const assistance = check(fields,'I used a reference or other help.',forcedAid);
    form.append(fields);
    const evidence = field(form,'Reasoning and evidence','textarea',{
      required:true,minLength:8,maxLength:12000,value:previous?.evidence ?? '',
      placeholder:'State assumptions and hypotheses. Record checks, observations, alternatives and what you would change.',
    });
    const scoring = el('fieldset');
    const scoringFields = el('div','','form-grid');
    const total = el('output','','saved-score');
    const scores = rubric.map(([id,label,max,anchor]) => {
      const itemField = field(scoringFields,label+' / '+max,'input',{...input,max,value:previous?.scores?.[id] ?? ''});
      itemField.title = anchor;
      return [id,itemField];
    });
    const guide = el('details','','principal-details');
    guide.append(el('summary','Rubric scoring guide'),list(rubric.map(([,label,max,anchor]) => label+' ('+max+') · '+anchor)));
    scoring.append(el('legend','Evidence rubric'),guide,scoringFields,total);
    form.append(scoring);

    const artifactFields = [];
    if (Object.keys(principal.artifacts).length) {
      const references = el('fieldset','','principal-choices');
      references.append(el('legend','Link portfolio artifacts'));
      for (const [id,value] of Object.entries(principal.artifacts).sort((a,b) => b[1].updatedAt-a[1].updatedAt).slice(0,100)) {
        artifactFields.push([id,check(references,value.title+' · '+artifactTypes[value.type],previous?.artifactIds.includes(id))]);
      }
      const artifacts = el('details','','principal-details');
      artifacts.append(el('summary','Artifact links'),references);
      form.append(artifacts);
    }
    const verified = check(form,'I verified the acceptance criteria with the evidence above.',previous?.verified);
    const error = el('p','','form-error');
    error.setAttribute('role','alert');
    error.hidden = true;
    form.append(error,submit(review ? 'Save delayed review' : 'Save Principal attempt'));

    function snapshot() {
      const value = control => control.value !== '' && control.validity.valid ? Number(control.value) : '';
      return {
        minutes:value(minutes),confidenceBefore:value(before),confidenceAfter:value(after),
        hint,aided:assistance.checked || forcedAid || hint > 0,verified:verified.checked,
        evidence:evidence.value,scores:Object.fromEntries(scores.map(([id,control]) => [id,value(control)])),
        artifactIds:[...new Set([...selected(artifactFields),...(previous?.artifactIds.filter(id => !artifactFields.some(([key]) => key === id)) ?? [])])],
        updatedAt:Date.now(),
      };
    }

    let pending = false;
    let delay;
    function persist() {
      clearTimeout(delay);
      if (review || !pending) return;
      pending = false;
      const value = snapshot();
      store.flush(state => {
        const existing = state.principal.drafts[item.id];
        value.hint = Math.max(existing?.hint ?? 0,value.hint);
        value.aided ||= value.hint > 0;
        state.principal.drafts[item.id] = value;
      });
    }

    function refresh() {
      total.textContent = principalScore(snapshot().scores)+' / 100';
      assistance.checked ||= hint > 0 || forcedAid;
      assistance.disabled = hint > 0 || forcedAid;
    }

    function saveDraft() {
      refresh();
      pending = true;
      clearTimeout(delay);
      if (!review) delay = setTimeout(persist,300);
    }

    form.addEventListener('input',saveDraft);
    if (!review) {
      const hints = el('div','','hint-panel');
      const reveal = button('Reveal hint',() => { hint++; saveDraft(); persist(); renderHints(); },'text-button');
      const hintList = el('ol','','principal-list');
      function renderHints() {
        hintList.replaceChildren(...item.hints.slice(0,hint).map(line => el('li',line)));
        reveal.disabled = hint >= item.hints.length;
        reveal.textContent = reveal.disabled ? 'All hints revealed' : 'Reveal hint '+(hint+1)+' of '+item.hints.length;
      }
      hints.append(reveal,hintList);
      renderHints();
      root.append(hints);
    }
    const sources = el('details','','principal-details');
    sources.append(el('summary','References · opening a source marks this attempt aided'));
    for (const id of item.sources) {
      const source = resourceById.get(id);
      const citation = link(source.title,source.url,'reference-link');
      citation.target = '_blank';
      citation.rel = 'noopener noreferrer';
      const recordAid = () => { forcedAid = true; saveDraft(); persist(); };
      citation.addEventListener('click',recordAid);
      citation.addEventListener('auxclick',recordAid);
      const row = el('p');
      row.append(citation,document.createTextNode(' · '+source.section));
      sources.append(row);
    }
    const share = button('Copy exercise link',async () => {
      const url = new URL('#exercise/'+item.id,location.href).href;
      try {
        await navigator.clipboard.writeText(url);
        notify('Exercise link copied.');
      } catch {
        share.replaceWith(link('Open exercise link',url,'text-button'));
      }
    },'text-button');
    if (!review) root.append(lessonGuide('principal',item,() => {
      forcedAid = true;
      saveDraft();
      persist();
    }),share,sources);
    root.append(form);
    refresh();
    workbench.setCleanup(() => { persist(); timer.stop(); });

    save(form,async () => {
      if (evidence.value.trim().length < 8) {
        error.textContent = 'Enter at least eight characters of evidence.';
        error.hidden = false;
        return;
      }
      const record = {...snapshot(),evidence:evidence.value.trim(),date:localDate()};
      let recorded = false;
      const result = await store.commit(state => {
        const principal = state.principal;
        if (review) {
          if (!availableReview(principal,record.date,review.attemptId,review.offset,review.sequence)) return;
          principal.reviewAttempts['review-'+newId()] = {...record,attemptId:review.attemptId,offset:review.offset};
        } else {
          record.hint = Math.max(principal.drafts[item.id]?.hint ?? 0,record.hint);
          record.aided ||= record.hint > 0;
          const repeated = Object.values(principal.attempts).some(attempt => attempt.exerciseId === item.id);
          principal.attempts[newId()] = {...record,exerciseId:item.id,repeated,submittedAt:record.updatedAt};
          principal.drafts[item.id] = {cleared:true,updatedAt:record.updatedAt,hint:record.hint};
        }
        recorded = true;
      });
      if (!recorded) {
        error.textContent = 'This review is no longer due. Reopen the queue for the next scheduled review.';
        error.hidden = false;
        return;
      }
      pending = false;
      clearTimeout(delay);
      timer.clear();
      finish(result,review ? (qualifies(record) ? 'Independent delayed review saved.' : 'Review saved. Try again on a later day.') : 'Principal attempt saved.');
    });
  }

  function artifact(id = null,exerciseId = '',attemptId = '') {
    const record = id ? store.value.principal.artifacts[id] : null;
    const root = workbench.show(record ? 'Edit design artifact' : 'New design artifact','Principal 90');
    const form = el('form','','form');
    const title = field(form,'Artifact title','input',{required:true,maxLength:140,value:record?.title ?? ''});
    const type = field(form,'Artifact type','select');
    Object.entries(artifactTypes).forEach(([value,label]) => choice(type,value,label));
    type.value = record?.type ?? 'adr';
    const exercise = field(form,'Exercise evidence','select');
    choice(exercise,'','General portfolio artifact');
    exercises.forEach(item => choice(exercise,item.id,item.id+' · '+item.title));
    exercise.value = record?.exerciseId ?? exerciseId;
    const body = field(form,'Artifact content','textarea',{required:true,minLength:8,maxLength:12000,value:record?.body ?? '',
      placeholder:'Context and constraints\nOptions and trade-offs\nDecision and verification evidence\nRisks and revisit trigger'});
    const deliverables = el('fieldset','','principal-choices');
    deliverables.append(el('legend','Capstone deliverables'));
    const checks = capstoneDeliverables.map(value => [value.id,check(deliverables,value.title,record?.deliverables.includes(value.id))]);
    form.append(deliverables);
    const verified = check(form,'This artifact includes reproducible verification evidence.',record?.verified);
    form.append(submit('Save artifact'));
    root.append(form);
    save(form,async () => {
      if (!title.value.trim() || body.value.trim().length < 8) {
        body.setCustomValidity('Provide an artifact title and at least eight characters of evidence.');
        body.reportValidity();
        body.setCustomValidity('');
        return;
      }
      const key = id ?? newId();
      const saved = await store.commit(state => {
        state.principal.artifacts[key] = {
          title:title.value.trim(),type:type.value,body:body.value.trim(),verified:verified.checked,
          exerciseId:exercise.value,deliverables:selected(checks),updatedAt:Date.now(),
        };
        const attempt = Object.hasOwn(state.principal.attempts,attemptId) && state.principal.attempts[attemptId];
        if (attempt && attempt.artifactIds.length < 100) {
          attempt.artifactIds = [...new Set([...attempt.artifactIds,key])].sort();
          attempt.updatedAt = Date.now();
        }
      });
      finish(saved,'Artifact saved.');
    });
  }

  function decision(id = null) {
    const record = id ? store.value.principal.decisions[id] : null;
    const root = workbench.show(record ? 'Edit decision' : 'New decision','Decision journal');
    const form = el('form','','form');
    const fields = Object.entries(decisionFields).map(([key,label]) => [
      key,field(form,label,'textarea',{required:['decision','context'].includes(key),maxLength:12000,value:record?.[key] ?? ''}),
    ]);
    form.append(submit('Save decision'));
    root.append(form);
    save(form,async () => {
      const values = Object.fromEntries(fields.map(([key,control]) => [key,control.value.trim()]));
      if (!values.decision || !values.context) {
        fields.find(([key]) => key === (!values.decision ? 'decision' : 'context'))[1].focus();
        return;
      }
      const key = id ?? newId();
      const saved = await store.commit(state => {
        state.principal.decisions[key] = {...values,updatedAt:Date.now()};
      });
      finish(saved,'Decision saved.');
    });
  }

  function notes() {
    const root = workbench.show('Edit workspace notes','Principal 90');
    const form = el('form','','form');
    const body = field(form,'Notes','textarea',{maxLength:12000,value:store.value.principal.notes.body});
    form.append(submit('Save notes'));
    root.append(form);
    save(form,async () => {
      const saved = await store.commit(state => {
        state.principal.notes = {body:body.value,updatedAt:Date.now()};
      });
      finish(saved,'Notes saved.');
    });
  }

  const repairActions = {
    theory:'Draw the mechanism and predict an outcome before opening the references.',
    framing:'Rewrite the goal as a measurable outcome. List one assumption that would invalidate it.',
    design:'Compare two approaches on the same boundary or failure case.',
    implementation:'Write a minimal failing case and rerun it with one input changed.',
    measurement:'Record a baseline and a repeatable observation that can disprove your prediction.',
    tradeoffs:'Name the cost or risk you chose to accept and define a threshold for reversing the choice.',
    communication:'Write a short decision note with its audience, owner and requested next action.',
  };

  function attempt(record) {
    const item = exerciseById.get(record.exerciseId);
    const context = record.offset ? 'Delayed evidence · day '+record.offset : 'Attempt evidence';
    const root = workbench.show(item.title,context+' · '+record.date);
    root.append(el('p',principalScore(record.scores)+' / 100 · '+record.minutes+' min'),el('p',record.evidence,'principal-text'));
    const weakest = rubric.reduce((lowest,criterion) =>
      record.scores[criterion[0]]/criterion[2] < record.scores[lowest[0]]/lowest[2] ? criterion : lowest,
    );
    if (record.scores[weakest[0]] < weakest[2]) {
      root.append(el('h3','Suggested next drill'),el('p',weakest[1]+': '+repairActions[weakest[0]],'callout'));
    }
    for (const id of record.artifactIds) {
      const entry = store.value.principal.artifacts[id];
      if (entry) root.append(button(entry.title,() => artifact(id),'text-button'));
    }
    if (!record.offset) root.append(button('Start another attempt',() => open(item),'button secondary'));
  }

  function panelReview(attemptId) {
    const attempt = store.value.principal.attempts[attemptId];
    if (attempt?.exerciseId !== capstoneGate) return;
    const root = workbench.show('Record reviewer feedback','Principal 90 capstone');
    root.append(el('p','Ask a practice reviewer to score the defense before reading your own score. Capture the evidence they actually observed and a concrete next action.','muted'));
    root.append(list([
      'Which invariant survives partial failure, and how would you prove it?',
      'Which assumption or threshold would reverse the decision?',
      'How would a different team adopt this change and know it worked?',
    ]));
    const form = el('form','','form');
    const role = field(form,'Reviewer role','select');
    Object.entries(reviewerRoles).forEach(([value,label]) => choice(role,value,label));
    const grid = el('div','','form-grid');
    const scores = rubric.map(([id,label,max,anchor]) => {
      const control = field(grid,label+' / '+max,'input',{...input,max});
      control.title = anchor;
      return [id,control];
    });
    form.append(grid);
    const observation = field(form,'Observed evidence','textarea',{required:true,minLength:12,maxLength:2000});
    const nextAction = field(form,'Action for the next defense','textarea',{required:true,minLength:12,maxLength:2000});
    const message = el('p','','form-error');
    message.setAttribute('role','alert');
    message.hidden = true;
    form.append(message,submit('Save reviewer feedback'));
    root.append(form);
    save(form,async () => {
      const date = localDate();
      if (date < attempt.date || observation.value.trim().length < 12 || nextAction.value.trim().length < 12) {
        message.textContent = 'Use an existing defense and enter at least 12 characters for the observation and the next action.';
        message.hidden = false;
        return;
      }
      const saved = await store.commit(state => {
        state.principal.panelFeedback[newId()] = {
          attemptId,date,role:role.value,updatedAt:Date.now(),
          observation:observation.value.trim(),nextAction:nextAction.value.trim(),
          scores:Object.fromEntries(scores.map(([id,control]) => [id,control.valueAsNumber])),
        };
      });
      finish(saved,'Capstone reviewer feedback recorded.');
    });
  }

  return {open,artifact,decision,notes,attempt,panelReview};
}
