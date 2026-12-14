import { lessonGuide } from './lesson-guide.mjs';
import { button,check,choice,el,field,link } from './dom.mjs';
import { localDate } from './data/calendar.mjs';
import { sections } from './data/interview/index.mjs';
import { checkpointAvailable,dueReviews,firstAttempts,helpOptions,readInterview,rubric,score } from './interview-model.mjs';
import { mountTimer } from './workbench.mjs';

const sqlFixture = new URL('./data/interview/orders.sql',import.meta.url);
const outcomes = {met:'Met the exercise criteria',partial:'Partial result',blocked:'Blocked or timed out'};
const deliverables = {
  algorithm:'Submit your code, test at least a normal and an edge case, and explain the invariant and time/space complexity in English.',
  coding:'Provide code and tests. Spend the first 5 minutes clarifying, 5 on design, 15 implementing, 10 testing and 5 explaining trade-offs.',
  design:'Use 5 minutes for requirements, 5 for scale, 10 for components, 10 for data/API, 10 for reliability and 10 for security and trade-offs.',
  architecture:'Write an ADR with two alternatives, consequences, a reason to revisit the decision, and evidence for the choice.',
  fundamentals:'Define the concept, explain an application and a limitation, and give one example from your work.',
  sql:'Run your query or schema on the SQLite fixture. Record expected and actual results and at least one boundary case.',
  recovery:'Record the recovery point, integrity checks, failures and how you verified the restored results.',
  security:'Describe assets, boundaries, intended controls, decisions, verification and residual risk. Use synthetic data.',
  debugging:'Record expected and observed behavior, two hypotheses, evidence, root cause, smallest fix and a regression test.',
  review:'Write prioritized English findings with severity, cause, impact, a suggested correction and tests.',
  behavioral:'Use a real example. Describe the situation, task, your actions and the outcome with evidence you can support.',
  hr:'Answer aloud in English. Give the facts that apply to your situation and one useful question for the recruiter.',
  portfolio:'Without reading the README, sketch the architecture, trace a request, explain scaling and failure, verify a claim, and say what you personally built.',
  english:'Read, speak or record locally. Write one sentence you improved and one follow-up you can now answer.',
  mock:'Record questions, reasoning, results, a changed assumption and a next action. Record peer observations separately when available.',
  benchmark:'Use the same four scoring dimensions each time. Record actual elapsed time, what worked, and anything left incomplete.',
};

export function createInterviewWorkbench(store,workbench,notify) {
  function open(item,review) {
    const root = workbench.show(item.title,review ? 'Interview Mastery 90 · delayed review' : sections[item.kind]);
    const today = localDate();
    const state = store.value.interview;
    if (item.kind === 'benchmark' && !checkpointAvailable(state,item,today)) {
      root.append(el('p','This benchmark prompt opens on its scheduled day after you set a start date.'));
      return;
    }
    const originals = firstAttempts(state);
    const past = originals.get(item.id)?.[1];
    const mockSource = item.exercise && originals.has(item.exercise.id);
    const timer = mountTimer({...item,id:'interview-'+item.id+'-'+item.minutes},review);
    workbench.setCleanup(timer.stop);
    root.append(timer.node,el('h3',review ? 'Retest prompt' : 'Exercise'),el('p',review ? review.prompt+' '+item.prompt : item.prompt),
      el('h3','What to submit'),el('p',deliverables[item.kind] ?? 'Record the result, verification, one trade-off and your next improvement.'));
    if (item.kind === 'sql' || item.kind === 'recovery' || item.fixture) {
      const fixture = link('Download SQLite fixture',sqlFixture.href,'button secondary');
      fixture.download = 'orders.sql';
      root.append(fixture,el('p','Load orders.sql into a local SQLite database. Save a scratch copy before changing the schema.','muted'));
    }
    if (past && !review) root.append(el('p','You already logged this prompt. Another attempt adds practice history and retains the original benchmark or novelty result.','callout'));
    if (item.fullLoop) root.append(el('p','For the final gate, ask a peer to observe and capture their feedback in the separate field below.','callout'));
    root.append(el('p','During independent attempts use your editor, terminal, debugger, compiler and tests. Use references after the timebox to analyze gaps.','muted'));

    const form = el('form','','form interview-form');
    const row = el('div','','form-grid');
    const minutes = field(row,'Minutes spent','input',{type:'number',min:1,max:600,required:true});
    const outcome = field(row,'Result','select',{required:true});
    const help = field(row,'Help used','select',{required:true});
    const initial = control => choice(control,'','Choose…');
    initial(outcome);
    initial(help);
    Object.entries(outcomes).forEach(([id,label]) => choice(outcome,id,label));
    Object.entries(helpOptions).forEach(([id,label]) => choice(help,id,label));
    if (!review) root.append(lessonGuide('interview',item,() => {
      if (!help.value || help.value === 'none') help.value = 'reference';
      help.querySelector('option[value="none"]').disabled = true;
    }));
    form.append(row);
    const novel = review ? null : check(form,'This scenario was unfamiliar before the attempt.',false);
    if (novel) novel.disabled = Boolean(past || mockSource);
    const evidence = field(form,'Evidence and reasoning','textarea',{required:true,minLength:12,maxLength:1800,
      placeholder:'Summarize the work, tests and trade-offs. Reference a local recording, commit or notes if useful.'});

    const scoring = el('fieldset');
    scoring.append(el('legend','Self-assessment rubric'),el('p','0 = no evidence · 1 = major gaps · 2 = partial · 3 = workable · 4 = strong · 5 = verified and explained','muted'));
    const rubricFields = rubric.map(([label,description]) => field(scoring,label+' (0–5) · '+description,'input',{type:'number',min:0,max:5,required:true}));
    form.append(scoring);
    const journal = el('details','','principal-details');
    journal.append(el('summary','Mistake journal'));
    const errorType = field(journal,'Error type','input',{maxLength:160,placeholder:'Example: missed boundary case'});
    const rootCause = field(journal,'Root cause or best hypothesis','textarea',{maxLength:500});
    const knowledgeGap = field(journal,'Knowledge gap','textarea',{maxLength:500});
    const repair = field(journal,'Correction and next step','textarea',{maxLength:500});
    form.append(journal);
    outcome.addEventListener('change',() => {
      const incomplete = ['partial','blocked'].includes(outcome.value);
      rootCause.required = repair.required = incomplete;
      rootCause.minLength = repair.minLength = incomplete ? 5 : 0;
      if (incomplete) journal.open = true;
    });
    const peer = item.kind === 'mock' && !review
      ? field(form,'Peer observations (optional)','textarea',{maxLength:700,placeholder:'Record an observation, its evidence and the suggested change.'}) : null;
    const status = el('p','','muted');
    status.setAttribute('role','status');
    const save = el('button',review ? 'Save interview retest' : 'Save interview attempt','button primary');
    save.type = 'submit';
    form.append(save,status);
    root.append(form);

    form.addEventListener('submit',async event => {
      event.preventDefault();
      save.disabled = true;
      try {
        const id = crypto.randomUUID();
        const date = localDate();
        const record = {
          date,updatedAt:Date.now(),minutes:Number(minutes.value),outcome:outcome.value,help:help.value,
          scores:rubricFields.map(input => Number(input.value)),evidence:evidence.value,errorType:errorType.value,
          rootCause:rootCause.value,knowledgeGap:knowledgeGap.value,repair:repair.value,peer:peer?.value ?? '',
        };
        const saved = await store.commit(snapshot => {
          const current = snapshot.interview;
          let updated;
          if (review) {
            const stillDue = dueReviews(current,date).some(entry => entry.attemptId === review.attemptId && entry.offset === review.offset);
            if (!stillDue) throw Error('This retest is no longer due. Reopen the review queue to check its status.');
            updated = {...current,reviews:{...current.reviews,[id]:{...record,attemptId:review.attemptId,offset:review.offset}}};
          } else {
            const original = firstAttempts(current);
            const unfamiliar = novel.checked && !original.has(item.id) && !(item.exercise && original.has(item.exercise.id));
            updated = {...current,attempts:{...current.attempts,[id]:{...record,exerciseId:item.id,unfamiliar}}};
          }
          snapshot.interview = readInterview(updated);
          return snapshot;
        });
        timer.clear();
        workbench.dismiss();
        notify(saved ? 'Interview evidence saved · '+score(record)+'/100 self-score' : 'Evidence is in this tab. Export a backup to keep it.');
      } catch (error) {
        save.disabled = false;
        status.textContent = error.message;
      }
    });
  }

  function gate(gate) {
    const root = workbench.show(gate.title,'Final gate evidence');
    root.append(el('p',gate.rate
      ? 'Link a qualifying attempt and meet the minimum sample size and success rate shown in Progress.'
      : 'Link '+gate.need+' distinct qualifying exercise'+(gate.need === 1 ? '' : 's')+' and describe how the work meets this requirement.'));
    if (!gate.available.length) {
      root.append(el('p','Complete a qualifying independent exercise to attach its evidence.'));
      return;
    }
    const form = el('form','','form interview-form');
    const evidence = field(form,'How the linked work meets this requirement','textarea',{required:true,minLength:12,maxLength:1500,
      value:gate.evidence?.evidence ?? ''});
    const options = el('fieldset');
    options.append(el('legend','Link interview attempts'));
    const existing = new Set(gate.evidence?.attemptIds ?? []);
    const records = gate.available.map(entry => {
      const input = check(options,entry.item.title+' · '+entry.attempt.date+' · '+score(entry.attempt)+'/100',existing.has(entry.id));
      return [entry.id,input];
    });
    const submit = el('button','Save gate evidence','button primary');
    submit.type = 'submit';
    const status = el('p','','muted');
    status.setAttribute('role','status');
    form.append(options,submit,status);
    root.append(form);
    form.addEventListener('submit',async event => {
      event.preventDefault();
      const attemptIds = records.filter(([,input]) => input.checked).map(([id]) => id);
      if (!attemptIds.length || attemptIds.length > 30 || evidence.value.trim().length < 12) {
        status.textContent = 'Select 1–30 attempts and describe the evidence in at least 12 characters.';
        return;
      }
      submit.disabled = true;
      const saved = await store.commit(snapshot => {
        snapshot.interview.gates[gate.id] = {evidence:evidence.value,attemptIds,updatedAt:Date.now()};
      });
      workbench.dismiss();
      notify(saved ? 'Gate evidence saved.' : 'Evidence is in this tab. Export a backup to keep it.');
    });
  }

  return {open,gate};
}
