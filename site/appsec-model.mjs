import { suites,grade } from './data/appsec/suites.mjs';
import { fieldResult } from './field-state.mjs';

export const lastScore = (index,row) => row?.lastRun ? grade(index,row.lastRun.values) : null;
export const marksTotal = marks => (marks ?? []).reduce((a,b) => a+b,0);

export function report(course,state) {
  const weeks = course.weeks.map((w,index) => {
    const row = state[w.id];
    const result = lastScore(index,row);
    const first = row?.firstRun ? grade(index,row.firstRun.values) : null;
    const evidence = fieldResult(w,row).complete;
    return {week:w.number,title:w.title,cases:suites[index].cases.length,evidence,
      first:first?.passed ?? null,latest:result?.passed ?? null,passed:result?.complete ?? false,
      recorded:evidence && Boolean(result?.complete)};
  });
  const marks = state['appsec/8']?.review?.marks;
  const score = marksTotal(marks);
  const midpoint = weeks.slice(0,4).every(r => r.recorded);
  const complete = weeks.every(r => r.recorded) && score >= 80;
  weeks[7].recorded = complete;
  return {weeks,score,marks,midpoint,complete,
    checks:weeks.reduce((n,w) => n+(w.latest ?? 0),0),
    total:weeks.reduce((n,w) => n+w.cases,0)};
}

export function submissionIssue(course,index,state) {
  if (!lastScore(index,state[course.weeks[index].id])?.complete) return 'Pass the policy lab for this week before recording your evidence.';
  if (index === 7) {
    const status = report(course,state);
    const pending = status.weeks.slice(0,7).filter(w => !w.recorded);
    if (pending.length) return 'Finish the labs and evidence for weeks '+pending.map(w => w.week).join(', ')+'.';
    if (status.score < 80) return 'Save your capstone self-review with at least 80/100. Improve any missing evidence first.';
  }
  return '';
}

export function policyFile(course,state) {
  return {format:'orders-v1',weeks:course.weeks.map(w => state[w.id]?.lastRun?.values ?? null)};
}

export function projectRecord(course,state) {
  const status = report(course,state);
  const text = ['# Order API · practice record','Synthetic exercises only. Evidence and review scores are self-reported.',
    'Latest checks · '+status.checks+'/'+status.total,'Midpoint · '+(status.midpoint ? 'recorded' : 'open'),
    'Self-review · '+(status.marks ? status.score+'/100' : 'pending'),
    'Practicum · '+(status.complete ? 'recorded' : 'open')];
  for (const [i,w] of status.weeks.entries()) {
    const row = state[course.weeks[i].id];
    text.push('## Week '+w.week+' · '+w.title,
      'First run · '+(w.first ?? '—')+'/'+w.cases+' · Latest run · '+(w.latest ?? '—')+'/'+w.cases,
      'Evidence · '+(w.evidence ? 'recorded' : 'open'));
    if (row?.lastRun) {
      text.push('Run time · '+new Date(row.lastRun.at).toISOString());
      text.push(...suites[i].options.map((o,k) => o.label+' · '+o.choices[row.lastRun.values[k]]));
      const failed = lastScore(i,row).rows.filter(r => !r.pass);
      if (failed.length) text.push('Revisit · '+failed.map(r => r.label).join(', '));
    }
    if (row?.note?.text) text.push(row.note.text.split(/\r\n?|\n/).map(line => '    '+line).join('\n'));
  }
  return text.join('\n\n')+'\n';
}
