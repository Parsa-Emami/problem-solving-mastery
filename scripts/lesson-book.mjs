import { courses,reviewed } from '../site/data/field/security.mjs';
import { drills } from '../site/data/field/operations.mjs';
import { selectedRows } from '../site/field-check.mjs';
import { baseline } from '../site/data/baseline.mjs';
import { days } from '../site/data/practice.mjs';
import { devopsDays,devopsPhases } from '../site/data/devops/index.mjs';
import { networkLessons } from '../site/data/devops/network.mjs';
import { exercises,resourceById } from '../site/data/principal/index.mjs';
import { exercises as interviews } from '../site/data/interview/index.mjs';
import security from '../site/data/specializations/security.mjs';
import reverse from '../site/data/specializations/reverse.mjs';
import social from '../site/data/social/course.mjs';
import { library,guideFor } from '../site/data/studio/lessons.mjs';

export function lessonBook() {
  const lines = ['# Mastery Lab · Offline field guide',
    'Work from memory before consulting examples. Record assistance and keep the first attempt. Use the browser for scheduled benchmarks and calibration.',
    'Use the supplied files with the guides under docs/ and labs/. External courses are linked. The examples here are original practice material.',
    '## Evidence sheet',
    'Exercise ID · date · elapsed time · prediction · independent or assisted · observed result · counterexample · artifact path · peer feedback · next retest'];
  const cite = ([name,url]) => '['+name+']('+url+')';
  const guide = ([reading,example,variant]) => lines.push('<details><summary>Study guide</summary>',example,variant,cite(library[reading]),'</details>');
  lines.push('## Problem Solving');
  for (const item of [...baseline,...days]) {
    lines.push('### '+item.id+' · '+item.title,item.prompt,item.evidence);
    guide(guideFor('mastery',item));
  }
  lines.push('## Principal 90');
  for (const item of exercises) {
    lines.push('### '+item.id+' · '+item.title,item.prompt,item.evidence,item.transfer);
    guide(guideFor('principal',item));
    lines.push(item.sources.map(id => {
      const ref = resourceById.get(id);
      return cite([ref.title,ref.url])+' · '+ref.section;
    }).join('  \n'));
  }
  lines.push('## Interview 90');
  for (const item of interviews.filter(i => i.kind !== 'benchmark')) {
    lines.push('### '+item.id+' · '+item.title,item.prompt);
    guide(guideFor('interview',item));
  }
  function check(item) {
    lines.push(item.question,...item.rows.map(text => '- [ ] '+text),
      '<details><summary>Compare your selection</summary>',selectedRows(item,item.mask),item.why,'</details>');
  }
  lines.push('## DevOps 60','Start in labs/platform/README.md. Tool examples assume an isolated lab.');
  for (const phase of devopsPhases) {
    lines.push('### '+phase.title,phase.outcome,phase.gate,...phase.docs.map(d => cite([d.title,d.url])));
    for (const d of devopsDays.filter(d => d.phase === phase.id)) {
      const drill = drills.get(d.id);
      lines.push('#### '+d.id+' · '+d.title,d.model,d.lab,drill.procedure,'~~~text\n'+drill.sample+'\n~~~',d.evidence,cite([d.reading.title,d.reading.url]));
      check(drill);
    }
  }
  lines.push('## Security 2027','Reviewed '+reviewed+'. Choose one 8-week course at a time. Use synthetic data only.');
  for (const c of courses) {
    lines.push('### '+c.title,c.needs,c.outcome);
    for (const w of c.weeks) {
      lines.push('#### Week '+w.number+' · '+w.title,w.concept);
      check(w);
      lines.push(w.build,w.transfer,w.deliver,cite(w.reading));
    }
  }
  lines.push('## Networking');
  for (const l of networkLessons) lines.push('### '+l.id+' · '+l.title,l.model,...l.procedure,l.evidence,l.trap,l.question,
    ...l.reading.map(r => cite([r.label,r.url])),'<details><summary>Check your answer</summary>\n\n'+l.answer+'\n\n</details>');
  for (const course of [security,reverse,social]) {
    lines.push('## '+course.title,course.scope,course.prerequisites,course.tools,...course.rubric.map(([name,n]) => name+' · '+n+' points'));
    course.weeks.forEach(([title,model,task,check,evidence,question,answer,refs],i) => {
      lines.push('### Week '+(i+1)+' · '+title,model,task,check,evidence,question,...refs.map(key => cite(course.resources[key])));
      if (course.cases) {
        const [scenario,options] = course.cases[i];
        lines.push(scenario,...options.map(([option]) => '- '+option));
      }
      lines.push('<details><summary>Compare after your attempt</summary>',answer);
      if (course.cases) {
        const [,options,best] = course.cases[i];
        lines.push(...options.map(([option,why],index) => (index === best ? 'Preferred · ' : '')+option+' — '+why));
      }
      lines.push('</details>');
    });
  }
  if (lines.some(line => typeof line !== 'string' || !line.trim())) throw Error('Missing lesson content');
  return lines.join('\n\n')+'\n';
}
