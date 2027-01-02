import {openPicker} from './picker.mjs';
import {expect,test} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import {readFile} from 'node:fs/promises';
import {courses,byKey} from '../../site/data/academy/index.mjs';

const click=(page,name)=>page.getByRole('button',{name,exact:true}).click();
async function audit(page) {
  const result=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']).analyze();
  expect(result.violations.map(v=>[v.id,v.nodes.slice(0,2).map(n=>n.target)])).toEqual([]);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
}

test('Academy phone catalog, project routes, editable models and every course outline',async({page})=>{
  test.setTimeout(60000);
  await page.setViewportSize({width:320,height:800});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto('/');
  await openPicker(page);
  await page.getByRole('tab',{name:'Engineering Projects',exact:true}).click();
  await expect(page.getByRole('heading',{level:1,name:'Engineering Projects'})).toBeVisible();
  await expect(page.locator('#workspace .academy-section a')).toHaveCount(17);
  const search=page.getByLabel('Find a course or lesson');
  await search.fill('PEN-210');
  await expect(page.locator('#workspace .academy-search a')).toHaveAttribute('href','#academy/course/pen210');
  await search.fill('TelemEtry');
  await expect(page.locator('#workspace .academy-search a').first()).toBeVisible();
  await search.fill('unlistedterm');
  await expect(page.locator('#workspace .academy-search [role=status]')).toContainText('No matches');
  await search.clear();
  await audit(page);
  await page.getByRole('link',{name:'Roadmap',exact:true}).click();
  await expect(page.getByRole('heading',{name:'Academy study routes'})).toBeVisible();
  await page.locator('#specialization-roadmap summary').last().click();
  await expect(page.locator('#specialization-roadmap details').last().locator('a')).toHaveCount(146);
  await audit(page);
  for(const c of courses){
    await page.goto('/'+c.href);
    await expect(page.getByRole('heading',{level:1,name:c.title,exact:true})).toBeVisible();
    await expect(page.locator('#specialization-practice .q-agenda a')).toHaveCount(c.items.length);
    await page.locator('#specialization-practice .q-agenda a').first().click();
    await expect(page.getByRole('heading',{level:1,name:c.items[0].title})).toBeVisible();
    await click(page,'Run model');
    await expect(page.locator('.academy-model [role=status]')).toContainText(JSON.stringify(c.model.cases[0].expected));
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  }
  await page.goto('/#academy/course/cloudlab/1');
  const status=page.locator('.academy-model [role=status]');
  await page.getByLabel('Choose a fixture').selectOption('2');
  await click(page,'Run model');
  await expect(status).toContainText('"deficit":30');
  await page.getByLabel('Input JSON').fill('{');
  await click(page,'Run model');
  await expect(status).toContainText('valid JSON');
  await page.getByLabel('Input JSON').fill('{"a":60,"b":60,"c":30,"database":95,"demand":120}');
  await click(page,'Run model');
  await expect(status).toContainText('"surviving":90');
  await audit(page);
  await page.goto('/#academy/course/constructor/1');
  await expect(page.locator('#specialization-practice')).toContainText('unavailable');
  await expect(page.locator('#specialization-practice .q-course')).toHaveCount(17);
  expect(errors).toEqual([]);
});

test('offline Academy retakes, planner, independent review, export and restore',async({page,context})=>{
  test.setTimeout(90000);
  await page.setViewportSize({width:390,height:800});
  const course=byKey.get('ai300');
  await page.goto('/'+course.items[0].href);
  const planner=page.locator('#study-plan > summary');
  await planner.click();
  await expect(page.getByLabel('Primary track')).toHaveValue('ai300');
  await click(page,'Save for offline use');
  await expect(page.locator('.offline-kit [role=status]')).toContainText('Offline copy ready',{timeout:20000});
  await context.setOffline(true);
  await page.reload();
  async function answer(i,wrong=false){
    await page.goto('/'+i.href);
    await expect(page.getByRole('heading',{name:i.title,level:1})).toBeVisible();
    if(i.quiz.written) await page.getByLabel('Calculated output').fill(i.quiz.correct);
    else await page.getByRole('radio').nth((i.quiz.correct+Number(wrong))%3).check();
    await click(page,'Check answer');
    await expect(page.locator('.eng-quiz [role=status]')).toContainText(wrong?'Review and retry':'Correct ·');
    await page.getByLabel('Evidence and limits').fill('Test case '+i.id+' with one approval and one refusal. This is a synthetic result.');
  }
  const response=page.locator('article.eng-form [role=status]');
  await answer(course.items[3]);
  await click(page,'Record evidence');
  await expect(response).toContainText('Finish lesson 1 first');
  await answer(course.items[0],true);
  await click(page,'Save draft');
  await expect(response).toContainText('Draft saved');
  await page.reload();
  await expect(page.getByLabel('Evidence and limits')).toHaveValue(/ai300\/1/);
  for (const i of course.items) {
    await answer(i);
    if(i.n===1) await expect(page.locator('.eng-quiz [role=status]')).toContainText('First attempt · missed');
    if(i.gate){
      await click(page,'Record evidence');
      await expect(response).toContainText('Use independent evidence');
      await page.getByLabel('Practice mode').selectOption('Independent implementation');
      for(const name of ['Correctness','Reproduction','Failure handling','Communication']) await page.getByRole('combobox',{name,exact:true}).selectOption('25');
    }
    await click(page,'Record evidence');
    await expect(response).toContainText('Recorded');
    if(i.n===1){
      await planner.click();
      await expect(page.locator('.plan-block').first()).toHaveAttribute('href',course.items[1].href);
      await planner.click();
    }
  }
  await page.goto('/#academy/progress');
  await expect(page.getByText('21/21 recorded · 5 independent · 20/21 correct first answers')).toBeVisible();
  await audit(page);
  const md=page.waitForEvent('download');
  await click(page,'Download Academy portfolio');
  expect(await readFile(await (await md).path(),'utf8')).toContain('Review · 100/100');
  const json=page.waitForEvent('download');
  await click(page,'Export progress');
  const buffer=await readFile(await (await json).path());
  await page.evaluate(()=>localStorage.clear());
  await page.reload();
  await page.locator('#import-file').setInputFiles({name:'academy.json',mimeType:'application/json',buffer});
  await expect(page.getByRole('dialog')).toContainText('plus Academy · 21 new');
  await click(page,'Merge backup');
  await expect(page.getByText('21/21 recorded · 5 independent · 20/21 correct first answers')).toBeVisible();
});

test('workshops on a narrow screen keep generated practice distinct from submitted answers',async({page})=>{
  await page.setViewportSize({width:320,height:800});
  await page.goto('/#academy/studies');
  const list=page.locator('#specialization-practice .eng-list a');
  await expect(list).toHaveCount(84);
  await page.getByLabel('Find a project module').fill('mastery-24');
  await expect(list).toHaveCount(1);
  await list.click();
  await expect(page).toHaveURL(/#academy\/course\/mastery-24\/1$/);
  await page.getByText('Extra practice · ',{exact:false}).first().click();
  const seed=page.getByLabel('Practice seed');
  const input=page.locator('.seed-practice pre').first();
  await seed.fill('42');
  const example=await input.textContent();
  await click(page,'Next case');
  await expect(seed).toHaveValue('43');
  await expect(input).not.toHaveText(example);
  await seed.fill('-2');
  await expect(page.getByRole('button',{name:'Check practice case'})).toBeDisabled();
  await seed.fill('42');
  await expect(input).toHaveText(example);
  await click(page,'Reveal practice result');
  await expect(page.locator('.seed-practice [role=status]')).toContainText('Expected');
  await expect(page.getByLabel('Calculated output')).toHaveValue('');
  await audit(page);
  const {byArea}=await import('../../site/data/academy/index.mjs');
  const i=byArea.get('mastery-24').items[0];
  const answer=page.getByLabel('Calculated output'),status=page.locator('.written-check [role=status]');
  for(const [input,expected] of [['{}','Invalid input'],['-999','Review and retry'],[i.quiz.correct,'Correct ·']]){
    await answer.fill(input);
    await click(page,'Check answer');
    await expect(status).toContainText(expected);
    const solution=page.locator('.written-check details');
    if(input==='-999'){
      await solution.locator('summary').click();
      await expect(solution.locator('pre')).toHaveText(i.quiz.correct);
      await click(page,'Record evidence');
      await expect(page.locator('article.eng-form [role=status]')).toContainText('Pass the reasoning check first.');
    }else if(input==='{}') await expect(solution).toBeHidden();
    else await expect(solution).toBeVisible();
  }
  await page.getByLabel('Evidence and limits').fill('Replayed the changed case with a smaller input. Observation and limits recorded.');
  await click(page,'Record evidence');
  await expect(page.locator('article.eng-form [role=status]')).toContainText('Recorded');
  await page.reload();
  await expect(answer).toHaveValue(i.quiz.correct);
  await expect(status).toContainText('First attempt · missed · -999');
  await page.getByRole('link',{name:'Course outline'}).click();
  await expect(page.locator('.q-agenda [aria-current=step]')).toHaveAttribute('href','#academy/course/mastery-24/2');
  await page.getByRole('link',{name:'Original course'}).click();
  await expect(page.locator('html')).toHaveAttribute('data-curriculum','mastery-24');
});
