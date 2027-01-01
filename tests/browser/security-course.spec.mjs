import {openPicker} from './picker.mjs';
import {test,expect} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import {units,roleMap,roadmap,studyPlan,hostedIDE} from '../../site/security/course.mjs';
import {projects} from '../../site/role-projects/contracts.mjs';
import {drills} from '../../site/security/drills.mjs';

async function layout(page){
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  const result=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']).analyze();
  expect(result.violations.map(v=>[v.id,v.nodes.slice(0,2).map(n=>n.target)])).toEqual([]);
}
async function checkIDE(page,id){
  const moduleURL=await page.locator('script[type=module]').evaluate(node=>node.src);
  const expected=new URL('../final.html?final='+id,moduleURL);
  await expect(page.getByRole('link',{name:'Open online IDE for '+roleMap.get(id).name,exact:true})).toHaveAttribute('href',expected.href);
  await expect(page.getByRole('link',{name:'Open private studio directly'})).toHaveAttribute('href',hostedIDE(id));
}
test('security library leads to a filterable role path on a phone and preserves its context',async({page} )=>{
  test.setTimeout(60000);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.setViewportSize({width:320,height:800});
  await page.goto('/#courses/security');
  await page.getByLabel('Search courses').fill('Proofpoint');
  await page.locator('.guide-tile a[href="./security.html"]').click();
  await expect(page.locator('.unit')).toHaveCount(32);
  await expect(page.locator('html')).toHaveAttribute('lang','en');
  await expect(page.locator('html')).toHaveAttribute('dir','ltr');
  await expect(page.locator('.hero .primary')).toContainText('Start · Backend Engineer');
  await layout(page);
  await page.getByLabel('Learning path').selectOption('cyber');
  await expect(page).toHaveURL(/#path\/cyber$/);
  await page.getByLabel('Search lessons').fill('Proofpoint');
  await page.locator('a[href="#unit/trace/cyber"]').click();
  await expect(page.locator('pre')).toHaveText(units.get('trace').fixture);
  await layout(page);
  await expect(page.locator('a[href="#path/cyber"]').first()).toBeVisible();
  await page.goto('/security.html#roles');
  await expect(page.locator('.lane')).toHaveCount(7);
  await expect(page.locator('.lane h2')).toHaveText(roadmap.map(({role})=>role.name));
  await layout(page);
  await page.goto('/security.html#project/specialist');
  await expect(page.getByRole('checkbox')).toHaveCount(5);
  await layout(page);
  expect(errors).toEqual([]);
});
test('offline kit, quiz correction, export and isolated import preserve evidence and text',async({page,browser,context,baseURL})=>{
  test.setTimeout(75000);
  await page.goto('/');
  await page.locator('#study-plan > summary').click();
  await page.getByRole('button',{name:'Save for offline use'}).click();
  await expect(page.locator('.offline-kit [role=status]')).toContainText('Offline copy ready',{timeout:35000});
  await context.setOffline(true);
  await page.goto('/security.html#unit/1');
  const choose=page.getByRole('radio');
  const submit=page.getByRole('button',{name:'Check answer'});
  await choose.nth(0).check();await submit.click();
  await expect(page.getByText(/Try again\./)).toBeVisible();
  await choose.nth(1).check();await submit.click();
  const note='Synthetic evidence. <b>Literal text</b> — with independent positive and negative examples.';
  await page.getByRole('textbox').fill(note);
  await page.getByRole('checkbox').check();
  await page.getByRole('button',{name:'Save notes'}).click();
  await page.reload();
  await expect(page.getByRole('textbox')).toHaveValue(note);
  await expect(page.getByText(/First answer incorrect.*Latest answer correct/)).toBeVisible();
  const download=page.waitForEvent('download');
  await page.locator('#export').click();
  const backup=await (await download).path();
  const other=await browser.newPage({baseURL});
  try{
    await other.goto('/security.html#progress');
    const file=other.locator('input[type=file]');
    await file.setInputFiles({name:'invalid.json',mimeType:'application/json',buffer:Buffer.from('{}')});
    await other.getByRole('button',{name:'Merge portfolio'}).click();
    await expect(other.locator('#import-result')).toContainText('Invalid course backup');
    await file.setInputFiles(backup);
    await other.getByRole('button',{name:'Merge portfolio'}).click();
    await expect(other.locator('#import-result')).toContainText('Backup merged');
    await expect(other.getByText(/1 of 32 lessons/)).toBeVisible();
    await other.locator('a.unit').first().click();
    await expect(other.getByRole('textbox')).toHaveValue(note);
    await expect(other.getByRole('checkbox')).toBeChecked();
  }finally{await other.close();}
});
test('each reference model is reachable and predicts locally, including a custom input',async({page})=>{
  test.setTimeout(60000);
  await page.setViewportSize({width:375,height:780});
  for(const id of roleMap.keys()){
    const d=drills[id];
    await page.goto('/security.html#practice/'+id);
    await expect(page.locator('h1')).toHaveText(d.title);
    await checkIDE(page,id);
    const run=page.getByRole('button',{name:'Run reference model'});
    await page.getByLabel('Predicted output').fill(d.cases[0].expected);
    await run.click();
    await expect(page.locator('#prediction')).toContainText('Correct prediction');
    await page.getByLabel('Editable JSON input').fill('{');
    await run.click();
    await expect(page.locator('#prediction')).toContainText('Invalid JSON');
    await page.getByLabel('Editable JSON input').fill('{}');
    await run.click();
    await expect(page.locator('#prediction')).toContainText('invalid');
    await page.getByRole('button',{name:'Reset example'}).click();
    await expect(page.getByLabel('Editable JSON input')).toHaveValue(JSON.stringify(d.sample,null,2));
  }
  await layout(page);
  const download=page.waitForEvent('download');
  await page.getByRole('link',{name:'Download lab kit'}).click();
  expect((await download).suggestedFilename()).toBe('lab-kit.zip');
});
test('every lesson, workshop and project has a usable direct link at small widths',async({page})=>{
  test.setTimeout(60000);
  await page.setViewportSize({width:320,height:790});
  for(const [id,u] of units){
    await page.goto('/security.html#unit/'+id);
    await expect(page.locator('h1')).toContainText(u.title);
    await expect(page.locator('main .reading a')).toHaveCount(u.sources.length);
    await expect(page.getByRole('radio')).toHaveCount(3);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),id).toBe(true);
  }
  for(const [id,r] of roleMap){
    await page.goto('/security.html#project/'+id);
    await expect(page.locator('h1')).toHaveText(r.project);
    await checkIDE(page,id);
    await page.getByText('Input and output requirements').click();
    await expect(page.locator('.grading pre')).toHaveText([projects[id].sample,projects[id].expected].map(x=>JSON.stringify(x,null,2)));
    await page.getByText('Run the project locally with SQLite').click();
    await expect(page.getByText('node labs/role-projects/run.mjs '+id+' '+id+'.mjs')).toBeVisible();
    await expect(page.getByRole('checkbox')).toHaveCount(5);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),id).toBe(true);
  }
  await page.goto('/security.html#resources');
  await expect(page.locator('details')).toHaveCount(32);
  await layout(page);
});

test('recommendations start with backend and advance only on a saved project checklist',async({page})=>{
  await page.goto('/security.html');
  const recommendation=page.locator('.recommendation');
  await expect(recommendation.locator('h3')).toHaveText('Backend Engineer');
  await recommendation.getByText('Why this order?').click();
  await expect(recommendation.locator('ol a')).toHaveText(roadmap.map(({role})=>role.name));
  await page.locator('.hero .primary').click();
  await expect(page).toHaveURL(/#path\/backend$/);
  await expect(page.locator('.hero .primary')).toHaveAttribute('href','#unit/1/backend');
  await expect(page.locator('.hero a[href*="final.html"]')).toHaveAttribute('href',/final\.html\?final=backend$/);
  await page.locator('.hero').getByText('Project brief').click();
  const save=page.getByRole('button',{name:'Save notes'});
  await expect(page.getByRole('checkbox')).toHaveCount(5);
  for(const item of await page.getByRole('checkbox').all())await item.check();
  await save.click();
  await expect(page.getByText('Write at least 40 characters or uncheck the boxes to save a draft.')).toBeVisible();
  await page.getByRole('textbox').fill('The repeated transfer and the delayed reply produced the same final balances.');
  await save.click();
  await expect(page.getByText('Saved. 5 of 5 review items complete.')).toBeVisible();
  await page.reload();
  await expect(page.getByRole('checkbox',{checked:true})).toHaveCount(5);
  await page.getByRole('navigation').getByText('Syllabus').click();
  await expect(recommendation.locator('h3')).toHaveText('Security Engineer II, Stores AppSec');
  await expect(recommendation.getByText('Open lesson')).toHaveAttribute('href','#unit/1/stores');
});

test('the course picker links to the English programme and its thirteen-course study plan',async({page})=>{
  await page.setViewportSize({width:320,height:800});
  await page.goto('/#backend/workspace');
  await openPicker(page);
  const picker=page.locator('#track-picker');
  await expect(picker.getByRole('tab')).toHaveCount(12);
  const direct=picker.getByRole('link',{name:/Security Engineering & Backend/});
  await expect(direct).toHaveAttribute('href','./security.html');
  await direct.click();
  await page.getByRole('link',{name:'What should I study next?'}).click();
  await expect(page).toHaveURL(/security\.html#roadmap$/);
  await expect(page.getByRole('heading',{level:1})).toHaveText('What should I study next?');
  await expect(page.locator('.courses a')).toHaveText(studyPlan.map(c=>c.title));
  await expect(page.locator('.path-list:not(.courses) a')).toHaveText(roadmap.map(step=>step.role.name));
  await layout(page);
  await page.getByRole('link',{name:'Start with Backend Systems'}).click();
  await expect(page).toHaveURL(/\/#backend\/workspace$/);
  await expect(page.locator('#current-track')).toHaveText('Backend Systems');
});

test('every career path opens its own project editor and public example',async({page})=>{
  test.setTimeout(60000);
  for(const {role} of roadmap){
    await page.goto('/security.html#path/'+role.id);
    await page.getByRole('link',{name:'Open online IDE for '+role.name,exact:true}).click();
    await expect(page).toHaveURL(new RegExp('/final\\.html\\?final='+role.id+'$'));
    await expect(page.locator('#mission')).toHaveText(projects[role.id].mission);
    await expect(page.locator('#code')).toBeEditable();
    expect(JSON.parse(await page.locator('#example').textContent())).toEqual(projects[role.id].sample);
  }
});
