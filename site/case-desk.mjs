import { button,choice,el,field,link } from './dom.mjs';
import { panelCard } from './curriculum-ui.mjs';
import { caseReport } from './case-state.mjs';

export function caseDesk([scenario,options,answer],id,store) {
  const responses = el('div','','case-options');
  const result = el('p','','case-result');
  result.setAttribute('role','status');
  const controls = el('div','','case-controls');
  const confidence = field(controls,'Confidence before deciding','select');
  choice(confidence,'','No forecast');
  for (const n of [40,60,80,95]) choice(confidence,String(n),n+'%');
  const first = el('p','','muted');
  const update = () => {
    const entry = store.value.caseDecisions[id];
    confidence.disabled = Boolean(entry);
    confidence.value = entry?.confidence ?? '';
    first.textContent = entry ? 'First choice · '+options[entry.choice][0]+'. Try another option to compare the reasoning.'
      : 'Your first choice is retained for review. You can explore every explanation afterward.';
  };
  update();
  controls.append(first);
  options.forEach(([label,why],i) => {
    const option = button(label,async () => {
      for (const child of responses.children) child.setAttribute('aria-pressed',String(child === option));
      if (!store.value.caseDecisions[id]) {
        const entry = {choice:i,confidence:Number(confidence.value) || null,updatedAt:Date.now()};
        for (const child of responses.children) child.disabled = true;
        await store.commit(state => { state.caseDecisions[id] ??= entry; },'draft');
        for (const child of responses.children) child.disabled = false;
        update();
        option.focus({preventScroll:true});
      }
      result.textContent = (i === answer ? 'Sound decision. ' : 'Reconsider. ')+why;
      result.dataset.correct = String(i === answer);
    });
    option.setAttribute('aria-pressed','false');
    responses.append(option);
  });
  const card = panelCard('Case desk',el('p',scenario),controls,responses,result);
  card.classList.add('case-desk');
  return card;
}

export function caseSummary(course,records) {
  const report = caseReport(records,course.cases);
  const bar = el('progress','','bar');
  bar.max = course.cases.length;
  bar.value = report.total;
  bar.setAttribute('aria-label','Cases attempted');
  const summary = panelCard('First decisions',bar,el('p',report.total+' of '+bar.max+' cases attempted · '+report.correct+' correct on first choice'));
  if (report.gap !== null) {
    const interpretation = report.gap > 0 ? 'above' : report.gap < 0 ? 'below' : 'equal to';
    summary.append(el('p','Across '+report.predicted+' forecasts, average confidence was '+(report.gap ? Math.abs(report.gap)+' percentage points ' : '')+interpretation+' first-choice accuracy. Small samples can vary widely.'));
  }
  if (report.missed.length) {
    summary.append(el('p','Revisit each decision with a different constraint. Explain what would justify changing the outcome.'));
    for (const id of report.missed) summary.append(link('Revisit · '+course.weeks[Number(id)-1][0],'#social/week/'+id,'reference-link case-revisit'));
  }
  summary.append(el('p','These practice choices are separate from weekly evidence and independent review.','muted'));
  return summary;
}
