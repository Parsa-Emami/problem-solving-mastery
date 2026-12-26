import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {audit} from '../scripts/course-audit.mjs';
import {languages} from '../site/data/europe/languages.mjs';
import {practice} from '../site/data/europe/practice.mjs';
import {launch} from '../site/data/europe/launch.mjs';
import {fieldwork} from '../site/data/workshop/fieldwork.mjs';
import {attempt,readEurope} from '../site/europe-state.mjs';
import {emptyState,readState,mergeState} from '../site/model.mjs';
import {resolveCurriculumRoute} from '../site/curriculum-router.mjs';
import {studyHref} from '../site/academy-state.mjs';
import {reviewHref} from '../site/review-state.mjs';

test('independent problems match every audited course, reference and alternate condition',()=>{
  assert.deepEqual(fieldwork.map(x=>x.id),audit().map(x=>x.area));
  for(const col of ['title','brief','task','change','review'])assert.equal(new Set(fieldwork.map(x=>x[col])).size,40);
  for(const x of fieldwork){
    assert.ok(x.brief.length>75&&x.review.length>90&&x.change.length>35,x.id);
    assert.equal(new URL(x.source).protocol,'https:');
    assert.equal(studyHref(x.id),'#academy/course/'+x.id);
    assert.equal(reviewHref(x.id),'#academy/review/'+x.id);
    assert.equal(resolveCurriculumRoute('academy/europe/field/'+x.id).view,'practice');
  }
  const pass=execFileSync(process.execPath,['labs/fieldwork/check.mjs'],{encoding:'utf8'});
  assert.equal(pass.match(/^PASS /gm).length,40);
});

test('60 starters and 120 dialogues survive as original standalone material in the offline book',()=>{
  const book=execFileSync(process.execPath,['scripts/europe-audit.mjs','--book'],{encoding:'utf8',maxBuffer:3e6});
  for(const lang of Object.keys(languages)){
    assert.equal(launch[lang].length,12);
    assert.equal(practice[lang].length,languages[lang].lessons.length);
    for(const day of launch[lang]){
      assert.ok(day.line?.length>5&&day.line.length<=135&&day.title&&day.meaning&&day.prompt);
      assert.ok(book.includes(day.line)&&book.includes(day.tip));
    }
    for(const x of practice[lang]){
      assert.ok(x.answer&&x.cue&&/[آ-ی]/u.test(x.tip));
      assert.ok(book.includes(x.answer)&&book.includes(x.tip)&&book.includes(x.cue));
    }
  }
  for(const x of fieldwork)assert.ok(book.includes(x.change)&&book.includes(x.review));
  assert.equal(new Set(Object.values(launch).flat().map(x=>x.line)).size,60);
  for(const col of ['cue','answer','tip'])assert.equal(new Set(Object.values(practice).flat().map(x=>x[col])).size,120);
});

test('separate notes, review attempts and all 40 independent cases round-trip privately',()=>{
  const a=emptyState(),b=emptyState();
  const note=(text,at=500)=>({note:{text,done:true,at}});
  for(const row of fieldwork)a.europe['field/'+row.id]=note('Observed a counterexample for '+row.id);
  a.europe['nl/talk24']=note('Ik ben het ermee eens.');
  b.europe['nl/retry24']=note('Onder die voorwaarde wel.',600);
  a.europe['sv/start12']=attempt(null,'fel','rätt','2026-12-25',200);
  b.europe['sv/start12']=attempt(a.europe['sv/start12'],'rätt','rätt','2026-12-26',400);
  const merged=mergeState(readState(JSON.parse(JSON.stringify(a))),b).europe;
  assert.equal(Object.keys(merged).length,43);
  assert.equal(merged['sv/start12'].miss.answer,'fel');
  assert.equal(merged['sv/start12'].last.due,'2026-12-27');
  assert.equal(merged['nl/talk24'].note.text,'Ik ben het ermee eens.');
  assert.equal(merged['nl/retry24'].note.at,600);
  assert.equal(merged['field/mastery-24'].note.done,true);
  for(const id of ['field/constructor','field/unknown','field/craft/test','nl/start13','nl/talk25','en/talk1','sv/retry0']){
    assert.deepEqual(readEurope({[id]:note('malformed identifier')}),{});
  }
});

test('the ledger CI matrix has no acceptance input and only two public pulls',()=>{
  const ci=readFileSync('.github/workflows/engine-matrix.yml','utf8');
  assert.match(ci,/engine: \[mariadb, oracle\]/);
  assert.doesNotMatch(ci,/ACCEPT_|LICENSE=|sqlserver|db2|--privileged/i);
});
