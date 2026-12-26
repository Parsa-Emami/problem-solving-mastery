import {test,expect} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import {launch} from '../../site/data/europe/launch.mjs';
import {practice} from '../../site/data/europe/practice.mjs';

const jump=async(page,route,title)=>{
  await page.goto('/#academy/europe/'+route);
  await expect(page.locator('.eu-course h1')).toContainText(title);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),route).toBe(true);
};
async function audit(page){
  const report=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']).analyze();
  expect(report.violations.map(v=>[v.id,v.nodes.map(n=>n.target)])).toEqual([]);
}
test.beforeEach(async({page})=>{await page.setViewportSize({width:320,height:820});});
test('a starter respects due dates, retains the last mistake and keeps the Dutch check separate',async({page})=>{
  const fetched=[];
  page.on('request',r=>fetched.push(r.url()));
  await jump(page,'start/nl','شروع ۱۲ روزه');
  expect(fetched.some(url=>url.endsWith('/data/europe/launch.mjs'))).toBe(true);
  expect(fetched.some(url=>url.endsWith('/data/europe/practice.mjs')||url.endsWith('/data/workshop/fieldwork.mjs'))).toBe(false);
  const answers=['hallo','goedemorgen','heet','woon','uit','Nederlandse','nul','zeven','dertien','twintig'];
  const fields=page.locator('.eu-course input');
  for(const [i,a] of answers.entries())await fields.nth(i).fill(a);
  await page.getByRole('button',{name:'بررسی ۱۰ پاسخ'}).click();
  await expect(page.getByText(/100 از ۱۰۰/)).toBeVisible();
  await page.getByRole('link',{name:'ادامه · روز 1',exact:true}).click();
  const line=page.getByLabel('عبارت شنیده‌شده');
  const check=page.getByRole('button',{name:'بررسی بازسازی'});
  await line.fill('foutje');
  await check.click();
  await expect(page.getByText(/با الگو فرق دارد/)).toBeVisible();
  await line.fill(launch.nl[0].line);
  await check.click();
  await expect(page.getByText(/با الگو مطابق است/)).toBeVisible();
  await page.reload();
  await page.getByText('آخرین تلاش نامطابق').click();
  await expect(page.getByText('foutje')).toBeVisible();
  await audit(page);
  await jump(page,'start/nl','شروع ۱۲ روزه');
  await expect(page.getByRole('link',{name:'ادامه · روز 2',exact:true})).toBeVisible();
});
test('each language has a blind prompt, two saved attempts, model feedback and next step',async({page})=>{
  for(const key of Object.keys(practice)){
    await jump(page,key+'/24','');
    await page.getByRole('link',{name:'مکالمهٔ این درس'}).click();
    const lesson=practice[key][23];
    await expect(page.getByText(lesson.answer,{exact:true})).toBeHidden();
    await page.getByLabel('پاسخ اول من').fill('First independent attempt '+key);
    await page.getByText('یک پاسخ ممکن و نکتهٔ دستوری').click();
    await expect(page.getByText(lesson.tip,{exact:true})).toBeVisible();
    await page.getByLabel('پاسخ تازهٔ من').fill('Changed time and location '+key);
    await page.getByRole('button',{name:'ذخیرهٔ مکالمه'}).click();
    await expect(page.getByText(/دو پاسخ ثبت شد/)).toBeVisible();
    await expect(page.getByRole('link',{name:'سنجش B2'})).toHaveAttribute('href','#academy/europe/'+key+'/test5');
    if(key==='sv')await audit(page);
    await page.reload();
    await expect(page.getByLabel('پاسخ اول من')).toHaveValue('First independent attempt '+key);
    await expect(page.getByLabel('پاسخ تازهٔ من')).toHaveValue('Changed time and location '+key);
  }
  await jump(page,'talk/nl/25','مسیر پیدا نشد');
  await jump(page,'start/constructor','مسیر پیدا نشد');
});
test('an independent case returns to its course, preserves evidence and filters the inventory',async({page})=>{
  await jump(page,'field','Independent cases');
  const list=page.locator('.eu-course .eng-phases article');
  await expect(list).toHaveCount(40);
  await page.getByLabel('Find an area or problem').fill('rounding complaint');
  await expect(list).toHaveCount(1);
  await list.getByRole('link').click();
  await expect(page.locator('.eu-course h1')).toContainText('rounding complaint');
  await page.locator('.eu-course textarea').first().fill('Expected 101 cents. Reversed item order and checked the tie.');
  await page.locator('.eu-course input[type=checkbox]').check();
  await page.getByRole('button',{name:'Save evidence'}).click();
  await expect(page.getByText('Saved.',{exact:true})).toBeVisible();
  await page.getByText('Review after attempting the change').click();
  await expect(page.getByText('node labs/fieldwork/check.mjs craft')).toBeVisible();
  await audit(page);
  await page.reload();
  await expect(page.locator('.eu-course input[type=checkbox]')).toBeChecked();
  await page.getByRole('link',{name:'Transfer test',exact:true}).click();
  await expect(page).toHaveURL(/#academy\/transfer\/craft$/);
  await page.getByRole('link',{name:'Independent case',exact:true}).click();
  await expect(page).toHaveURL(/#academy\/europe\/field\/craft$/);
  await jump(page,'field','Independent cases');
  await expect(page.getByText(/1 of 40 with self-reported/)).toBeVisible();
});

test('the professional sprint has 13 independent review records and returns to the hiring workshop',async({page})=>{
  await jump(page,'growth','Personal');
  await page.getByRole('link',{name:'Professional evidence · Q1 2027'}).click();
  await expect(page.locator('.eu-course h1')).toHaveText('Professional evidence · Q1 2027');
  await expect(page.locator('.eu-course textarea')).toHaveCount(13);
  const last=page.locator('.eu-course article').last();
  await last.locator('textarea').fill('One external reproduction, link withheld.');
  await last.getByRole('button',{name:'Save evidence'}).click();
  await expect(last.getByText('Saved.',{exact:true})).toBeVisible();
  await page.reload();
  await expect(last.locator('textarea')).toHaveValue('One external reproduction, link withheld.');
  await page.getByRole('link',{name:'Continue in the main course'}).click();
  await expect(page.locator('.eu-course h1')).toContainText('European engineering profile');
});
