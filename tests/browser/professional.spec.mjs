import {test,expect} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import {readFile} from 'node:fs/promises';
import {briefs,projects,projectFor} from '../../site/data/reviews/index.mjs';
import {storageKey} from '../../site/model.mjs';

const click=(page,name)=>page.getByRole('button',{name,exact:true}).click();
const title=(page,name)=>expect(page.getByRole('heading',{level:1,name,exact:true})).toBeVisible();
async function audit(page){
  const report=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']).analyze();
  expect(report.violations.map(v=>[v.id,v.nodes.slice(0,2).map(n=>n.target)])).toEqual([]);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
}

test('professional reviews, five perspectives and all public project cases work on a phone',async({page})=>{
  test.setTimeout(80000);
  await page.setViewportSize({width:320,height:800});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto('/#academy/review');
  await title(page,'Professional reviews');
  await expect(page.locator('.review-list a')).toHaveCount(40);
  await expect(page.locator('.review-projects a')).toHaveCount(8);
  await audit(page);
  await page.getByLabel('Find a review or reading').fill('busywork');
  await expect(page.locator('.review-list a')).toHaveCount(1);
  await page.locator('.review-list a').click();
  await title(page,briefs.craft[0]);
  await audit(page);
  for(const [key,[name,sources]] of Object.entries(briefs)){
    await page.goto('/#academy/review/'+key);
    await title(page,name);
    await expect(page.locator('.review-reading a')).toHaveCount(sources.split(' ').length);
    await expect(page.getByRole('link',{name:'Integrated project',exact:true})).toHaveAttribute('href','#academy/project/'+projectFor[key]);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),key).toBe(true);
  }
  for(const [id,p] of Object.entries(projects)){
    await page.goto('/#academy/project/'+id);
    await title(page,p.title);
    await expect(page.locator('.review-list a')).toHaveCount(5);
    const result=page.locator('.review-case [role=status]');
    if(id==='strategy'){
      await click(page,'Check prediction');
      await expect(result).toHaveText(/Use a JSON/);
      await page.getByLabel('Predict the output as JSON').fill('[99]');
      await click(page,'Check prediction');
      await expect(result).toHaveText(/Try again/);
      await click(page,'Reveal example');
      await expect(result).toContainText(p.tests[0][2]);
      await audit(page);
    }
    for(const [i,[,expected,why]] of p.tests.entries()){
      await page.getByLabel('Project case').selectOption({index:i});
      await page.getByLabel('Predict the output as JSON').fill(JSON.stringify(expected));
      await click(page,'Check prediction');
      await expect(result).toHaveAttribute('data-correct','true');
      await expect(result).toContainText(why);
    }
  }
  await page.goto('/#academy/project/constructor');
  await title(page,'Professional reviews');
  await expect(page.getByText('No baseline recorded',{exact:true})).toHaveCount(40);
  expect(errors).toEqual([]);
});

test('record challenge and follow-up separately, export, then deliberately replace a baseline',async({page})=>{
  await page.clock.setFixedTime(new Date('2026-12-21T20:31:00Z'));
  await page.goto('/#academy/course/craft');
  await page.getByRole('link',{name:'Professional review',exact:true}).click();
  await title(page,briefs.craft[0]);
  await click(page,'Save baseline');
  await expect(page.locator('.review-stages')).toContainText('at least 8');
  await page.getByRole('combobox',{name:'Assistance'}).selectOption('Independent attempt');
  for(const [i,text] of ['Run my test\n# private heading','Median 31 milliseconds','Undo if over 32','One local trace'].entries())
    await page.locator('.review-stages textarea').nth(i).fill(text);
  await click(page,'Save baseline');
  const stages=page.locator('.review-stages');
  await expect(stages).toContainText('Follow-up opens 2027-01-21');
  await expect(page.getByRole('button',{name:'Save follow-up'})).toHaveCount(0);
  await page.getByLabel('Reviewer involvement').selectOption('Peer reproduced the result');
  await page.getByLabel('Changed constraint or objection').fill('A different cohort');
  await page.getByLabel('Your revision and what it changed').fill('Changed the denominator');
  await click(page,'Save challenge');
  await expect(stages).toContainText('Peer reproduced the result');
  await page.clock.setFixedTime(new Date('2027-01-20T20:31:00Z'));
  await page.reload();
  await expect(stages).toContainText('Follow-up due');
  await page.getByLabel('Later sample and comparison').fill('Median 34 ms now');
  await page.getByLabel('Adoption, adverse effects and next decision').fill('Roll back change');
  await click(page,'Save follow-up');
  await expect(stages).toContainText('Follow-up recorded');
  const event=page.waitForEvent('download');
  await click(page,'Download private notes');
  const file=await event;
  const md=await readFile(await file.path(),'utf8');
  expect(md).toContain('    # private heading');
  expect(md).toContain('Roll back change');
  expect(md).toContain('Changed the denominator');
  await page.getByText('Read or replace baseline',{exact:false}).click();
  await click(page,'Replace baseline');
  await expect(stages).toContainText('Confirm replacement');
  await page.getByLabel('Replace this baseline',{exact:false}).check();
  await click(page,'Replace baseline');
  await expect(stages).toContainText('Follow-up opens 2027-02-20');
  const saved=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),storageKey);
  expect(Object.keys(saved.professional.craft)).toEqual(['base']);
  expect(saved.transfer).toEqual({});
  expect(saved.engineering).toEqual({});
});
