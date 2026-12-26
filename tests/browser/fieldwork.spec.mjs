import {test,expect} from '@playwright/test';
import {ids,getSuite} from '../../site/data/workshop/engine/registry.mjs';
import {stretch} from '../../site/data/workshop/engine/stretch.mjs';
import {readFile} from 'node:fs/promises';
import AxeBuilder from '@axe-core/playwright';

const finals=Object.assign({},...await Promise.all(['delivery','assurance','platform'].map(async name=>
  JSON.parse(await readFile(new URL('../../site/data/workshop/finals/'+name+'.json',import.meta.url),'utf8')))));
const button=(page,name)=>page.getByRole('button',{name,exact:true});
const open=(page,id='')=>page.goto('/#academy/europe/field'+(id?'/'+id:''));
test.beforeEach(async({page})=>{await page.setViewportSize({width:320,height:820});});
const fits=async(page,id)=>expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),id).toBe(true);

test('run every browser suite and check its separate transfer assignment on mobile',async({page})=>{
  test.setTimeout(90000);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await open(page);
  await button(page,'Run all 40 suites').click();
  const count=ids.reduce((sum,id)=>sum+getSuite(id).fixtures.length,0);
  await expect(page.getByText(count+' of '+count+' reference checks passed · 40 of 40 seeded faults detected.')).toBeVisible();
  await page.getByText('Results by area').click();
  await fits(page,'index');
  const download=page.waitForEvent('download');
  await button(page,'Save reference report').click();
  expect((await download).suggestedFilename()).toBe('fieldwork-report.md');
  for(const id of ids){
    await open(page,id);
    const {contract,fixtures}=getSuite(id);
    await expect(page.getByText('python3 labs/projects/run.py '+id,{exact:true})).toBeVisible();
    await expect(page.getByRole('link',{name:'Open project guide'})).toHaveAttribute('href',/labs\/projects\/[-a-z_]+\.md$/);
    await expect(page.getByText('python3 labs/finals/run.py '+id+' --report tests.json',{exact:true})).toBeVisible();
    for(const text of Object.values(finals[id]))await expect(page.getByText(text,{exact:true})).toBeVisible();
    await expect(page.getByText(contract,{exact:true})).toBeVisible();
    await expect(page.getByLabel('Test input').locator('option')).toHaveCount(fixtures.length);
    await button(page,'Run reference checks').click();
    await expect(page.getByText(/^Reference passed ·/)).toContainText(fixtures.length+'/'+fixtures.length);
    await page.getByText(/^Inspect first difference/).click();
    await page.getByText(/^Day 7 ·/).click();
    await expect(page.getByText(stretch[id],{exact:true})).toBeVisible();
    await expect(page.locator('.eu-course input[type=checkbox]')).not.toBeChecked();
    await fits(page,id);
  }
  await open(page);
  await expect(page.getByText(/^0 of 40 with self-reported/)).toBeVisible();
  expect(errors).toEqual([]);
});

test('predict before revealing evidence, switch inputs, and open the native editor from the lesson',async({page})=>{
  await open(page,'craft');
  const field=page.getByLabel('Predict the JSON output');
  const check=button(page,'Compare prediction');
  await field.fill('not JSON');
  await check.click();
  await expect(page.getByText(/^Enter valid JSON/)).toBeVisible();
  await field.fill('{"A":50,"B":30,"C":20}');
  await check.click();
  await expect(page.getByText(/^Different result/)).toBeVisible();
  await page.getByText('Inspect expected output').click();
  await expect(page.locator('.eu-course details[open] pre')).toContainText('"A": 51');
  await field.fill('{"B":30,"C":20,"A":51}');
  await check.click();
  await expect(page.getByText(/^Prediction matches/)).toBeVisible();
  await page.getByLabel('Test input').selectOption('1');
  await expect(field).toHaveValue('');
  await expect(page.getByText(/^Prediction matches/)).toHaveCount(0);
  await open(page,'stacklab');
  const popup=page.waitForEvent('popup');
  await page.getByRole('link',{name:'Open local editor'}).click();
  const editor=await popup;
  await expect(editor.locator('#draft')).toContainText('D/4 · Blue');
  await editor.close();
  await button(page,'Run reference checks').click();
  const audit=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']).analyze();
  expect(audit.violations.map(v=>[v.id,v.nodes.map(n=>n.target)])).toEqual([]);
});

test('find the final, score examples offline and download a private brief without granting credit',async({page,context})=>{
  await open(page);
  await page.getByLabel('Find an area or problem').fill(finals.architecture.title);
  await page.locator('.eu-course .eng-phases article').getByRole('link').click();
  await page.getByText('Top 1% target · practice rubric',{exact:true}).click();
  const levels=page.getByLabel(/^Practice level ·/);
  await expect(levels).toHaveCount(5);
  await context.setOffline(true);
  for(let i=0;i<5;i++)await levels.nth(i).selectOption(i===4?'3':'4');
  await expect(page.getByText(/^Practice estimate · 95\/100/)).toContainText('No credit recorded.');
  await fits(page,'expanded assessment');
  const saved=page.waitForEvent('download');
  await button(page,'Download final brief').click();
  const file=await saved;
  expect(file.suggestedFilename()).toBe('final-architecture.md');
  const body=await readFile(await file.path(),'utf8');
  expect(body).toContain(finals.architecture.metric);
  expect(body).toContain('Independent transfer · practice level 3');
  await expect(page.locator('.eu-course input[type=checkbox]')).not.toBeChecked();
  await context.setOffline(false);
  await page.reload();
  await expect(levels.first()).toHaveValue('0');
});
