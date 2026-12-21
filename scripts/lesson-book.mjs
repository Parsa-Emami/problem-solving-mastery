import {assignments} from '../site/data/transfer/cases.mjs';
import {focusAreas} from '../site/plan-state.mjs';
import { academyBook } from '../site/data/academy/index.mjs';
import { quarterBook } from '../site/data/quarter/index.mjs';
import { workbook } from '../site/data/engineering/index.mjs';
import { units,reading,rubric,studyPlan } from '../site/data/appsec/lessons.mjs';
import { suites } from '../site/data/appsec/suites.mjs';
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
  lines.push(...academyBook(),...quarterBook(),...workbook());
  lines.push('## Problem Solving');
  for (const item of [...baseline,...days]) {
    lines.push('### '+item.id+' · '+item.title,item.prompt,item.evidence);
    if (item.reading?.url) lines.push(cite([item.reading.title,item.reading.url]));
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
      if (c.key === 'appsec') {
        const unit = units[w.number-1];
        const suite = suites[w.number-1];
        if (w.number === 1) lines.push('Start with labs/appsec/README.md.',...studyPlan.map(([name,time,task]) => name+' · '+time+' min. '+task));
        lines.push(unit.risk,unit.aim);
        for (const [name,text] of unit.lessons) lines.push('##### '+name,text);
        lines.push('##### Worked case',unit.example[0],'<details><summary>Compare your reasoning</summary>',unit.example[1],'</details>');
        lines.push('##### '+suite.name,suite.goal,...suite.options.map(o => o.label+' · '+o.choices.join(' / ')),
          '~~~sh\nnode labs/appsec/check.mjs '+w.number+' --show\nnode labs/appsec/check.mjs '+w.number+' --mine\n~~~');
        for (const row of suite.cases) lines.push(row.label,'~~~json\n'+JSON.stringify(row.input)+'\n~~~',
          '<details><summary>Expected contract</summary>','~~~json\n'+JSON.stringify(row.expected)+'\n~~~',row.why,'</details>');
        lines.push('##### Independent work',...unit.build,unit.evidence,unit.recall[0],'<details><summary>Recall check</summary>',
          unit.recall[1],'</details>',...unit.sources.map(k => cite(reading[k])));
        if (w.number === 8) lines.push('##### Self-review · 0, 15 or 25 points each',...rubric.map(([name,description]) => name+' · '+description));
      }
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
  lines.push('## Transfer labs · apply each course independently',
    'Read labs/transfer/README.md before starting. Browser predictions and delayed retests are reserved for the app.');
  for(const [key,t] of Object.entries(assignments)){
    lines.push('### Transfer · '+focusAreas[key],t.title,t.contract,t.project,
      '~~~sh\nnode labs/transfer/check.mjs '+key+' --mine\n~~~',
      ...t.examples.map(([x,y])=>'\x60'+JSON.stringify(x)+'\x60 → \x60'+JSON.stringify(y)+'\x60'),
      '<details><summary>Review after implementation</summary>',t.why,'</details>');
  }
  return lines.join('\n\n')+'\n';
}
