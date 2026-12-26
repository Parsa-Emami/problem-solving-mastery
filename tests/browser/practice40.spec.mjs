import {test,expect} from '@playwright/test';
import {readFile} from 'node:fs/promises';
import AxeBuilder from '@axe-core/playwright';
import {ids} from '../../site/data/workshop/engine/registry.mjs';

test('answer-free route, search, language-specific commands, local report and all 40 briefs fit a phone',async({page})=>{
  test.setTimeout(80000);
  const faults=[];
  page.on('pageerror',error=>faults.push(error.message));
  await page.setViewportSize({width:320,height:820});
  await page.goto('/#academy/europe/field');
  await page.getByRole('link',{name:'Start blind coding practice'}).click();
  const list=page.locator('#choices a');
  await expect(list).toHaveCount(40);
  await expect(page.locator('article h2')).toHaveText('Reconcile independent parcel feeds');
  const search=page.locator('#query');
  await search.fill('weighted payout');
  await expect(list).toHaveCount(1);
  await list.click();
  await expect(page.locator('article h2')).toHaveText('Reconcile a weighted payout ledger');
  await page.locator('select').selectOption('js');
  await expect(page.locator('article pre').last()).toContainText('grade craft --lang js --round 1 --local');
  await search.fill('');
  const event=page.waitForEvent('download');
  await page.locator('header a[download]').click();
  const file=await event;
  expect(file.suggestedFilename()).toBe('practice40.zip');
  expect((await readFile(await file.path())).readUInt32LE(0)).toBe(0x04034b50);
  await page.locator('summary').last().click();
  const sample={version:'practice40-v1',selected:1,assessments:[{area:'craft',mode:'practice',rounds:[
    {form:1,bands:{baseline:4,boundary:4,conflict:3,recovery:4,transfer:4},points:95,technical_target:false,blockers:['repeat-conflict']}
  ]}]};
  const upload=async obj=>page.locator('input[type=file]').setInputFiles({
    name:'score.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(obj))
  });
  await upload(sample);
  await expect(page.locator('#result')).toContainText('نیاز به تمرین');
  sample.assessments[0].rounds[0].technical_target=true;
  await upload(sample);
  await expect(page.locator('#result')).toContainText('گزارش خوانده نشد');
  const all=await page.locator('#choices a').evaluateAll(links=>links.map(a=>a.hash.slice(1)));
  expect(all.sort()).toEqual([...ids].sort());
  for(const key of ids){
    await page.evaluate(k=>{location.hash=k;},key);
    await expect(page.locator('article b').first()).toHaveText(key);
    await expect(page.locator('article pre').last()).toContainText('grade '+key);
    expect(await page.locator('article li').count()).toBeGreaterThanOrEqual(4);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),key).toBe(true);
  }
  await page.locator('summary').first().click();
  const a11y=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze();
  expect(a11y.violations.map(v=>[v.id,v.nodes.map(n=>n.target)])).toEqual([]);
  expect(faults).toEqual([]);
});

test('a final opens its corresponding practice page without loading answer modules',async({page})=>{
  await page.goto('/#academy/europe/field/privacy');
  await page.getByRole('link',{name:'Practice without answers'}).click();
  await expect(page.locator('#task b').first()).toHaveText('privacy');
  const modules=await page.evaluate(()=>performance.getEntriesByType('resource').map(x=>x.name));
  expect(modules.filter(url=>url.includes('/workshop/engine/')||url.includes('/workshop/finals/'))).toEqual([]);
});
