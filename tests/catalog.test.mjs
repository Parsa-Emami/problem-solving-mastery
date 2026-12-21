import test from 'node:test';
import assert from 'node:assert/strict';
import {lessonBook} from '../scripts/lesson-book.mjs';
import {baseline} from '../site/data/baseline.mjs';
import {days} from '../site/data/practice.mjs';
import {exercises} from '../site/data/principal/index.mjs';
import {exercises as interviews} from '../site/data/interview/index.mjs';
import {devopsDays} from '../site/data/devops/index.mjs';
import {networkLessons} from '../site/data/devops/network.mjs';
import {courses as security} from '../site/data/field/security.mjs';
import reverse from '../site/data/specializations/reverse.mjs';
import readiness from '../site/data/specializations/security.mjs';
import social from '../site/data/social/course.mjs';
import {courses as engineering} from '../site/data/engineering/index.mjs';
import {catalog} from '../site/data/academy/index.mjs';
import {calendar} from '../site/data/quarter/index.mjs';

test('workbook includes each teaching unit, keeps benchmark prompts private and attaches primary readings locally',()=>{
  const book=lessonBook();
  const modules=book.split(/^#{3,4} /m).slice(1);
  const headings=new Map(modules.map(text=>[text.split('\n',1)[0],text]));
  let included=0;
  function present(name,...contents) {
    const block=headings.get(name);
    assert.ok(block,name);
    for(const text of contents) assert.ok(text && block.includes(text),name);
    included++;
  }
  for(const item of [...baseline,...days,...exercises,...interviews]) {
    const label=item.id+' · '+item.title;
    if(item.kind==='benchmark') {
      assert.ok(!headings.has(label) && !book.includes(item.prompt),label);
      continue;
    }
    const readings=item.reading?.url?[item.reading.url]:[];
    present(label,item.prompt,...readings);
  }
  for(const d of devopsDays) present(d.id+' · '+d.title,d.lab,d.evidence,d.reading.url);
  for(const l of networkLessons) present(l.id+' · '+l.title,l.evidence,l.answer);
  for(const c of security) for(const w of c.weeks)
    present('Week '+w.number+' · '+w.title,w.build,w.transfer,w.deliver,w.reading[1]);
  for (const c of [readiness,reverse,social]) c.weeks.forEach(([title,,task,,evidence,,answer],index)=>
    present('Week '+(index+1)+' · '+title,task,evidence,answer));
  for(const c of Object.values(engineering)) for(const i of c.items)
    present(c.unit+' '+i.n+' · '+i.title,i.task,i.output,i.reading[1]);
  for(const i of calendar) {
    const label=[...headings.keys()].find(h=>h.startsWith(i.date+' · ') && h.endsWith('Day '+i.day+' · '+i.title));
    present(label,i.task,i.output,i.reading[1],i.quiz.why);
  }
  for(const i of catalog.flatMap(c=>c.items)) present(i.id+' · '+i.title,i.concept,i.task,i.transfer,i.output,i.reading[1],i.quiz.why);
  assert.equal(included,1820);
  assert.equal(interviews.filter(i=>i.kind==='benchmark').length,32);
});
