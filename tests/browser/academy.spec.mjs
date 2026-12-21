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
  await page.getByRole('tab',{name:'Academy',exact:true}).click();
  await expect(page.getByRole('heading',{level:1,name:'Engineering Academy'})).toBeVisible();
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
  await expect(page.locator('#specialization-roadmap details').last().locator('a')).toHaveCount(66);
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
    await page.getByRole('radio').nth((i.quiz.correct+Number(wrong))%3).check();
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
  await expect(page.getByText('4/4 recorded · 1 independent · 3/4 correct first answers')).toBeVisible();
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
  await expect(page.getByRole('dialog')).toContainText('plus Academy · 4 new');
  await click(page,'Merge backup');
  await expect(page.getByText('4/4 recorded · 1 independent · 3/4 correct first answers')).toBeVisible();
});
