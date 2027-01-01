import {test,expect} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import {units,roleMap} from '../../site/security/course.mjs';
import {drills} from '../../site/security/drills.mjs';

async function layout(page){
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  const result=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']).analyze();
  expect(result.violations.map(v=>[v.id,v.nodes.slice(0,2).map(n=>n.target)])).toEqual([]);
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
  await expect(page.locator('.hero .primary')).toContainText('شروع');
  await layout(page);
  await page.getByLabel('مسیر یادگیری').selectOption('cyber');
  await expect(page).toHaveURL(/#path\/cyber$/);
  await page.getByLabel('جست‌وجوی درس').fill('Proofpoint');
  await page.locator('a[href="#unit/trace/cyber"]').click();
  await expect(page.locator('pre')).toHaveText(units.get('trace').fixture);
  await layout(page);
  await expect(page.locator('a[href="#path/cyber"]').first()).toBeVisible();
  await page.goto('/security.html#roles');
  await expect(page.locator('.lane')).toHaveCount(7);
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
  const submit=page.getByRole('button',{name:'بررسی پاسخ'});
  await choose.nth(0).check();await submit.click();
  await expect(page.getByText(/پاسخ را بازبینی کن/)).toBeVisible();
  await choose.nth(1).check();await submit.click();
  const note='Synthetic evidence. <b>Literal text</b> — with independent positive and negative examples.';
  await page.getByRole('textbox').fill(note);
  await page.getByRole('checkbox').check();
  await page.getByRole('button',{name:'ثبت گزارش'}).click();
  await page.reload();
  await expect(page.getByRole('textbox')).toHaveValue(note);
  await expect(page.getByText(/پاسخ اول نیازمند اصلاح.*آخرین پاسخ درست/)).toBeVisible();
  const download=page.waitForEvent('download');
  await page.locator('#export').click();
  const backup=await (await download).path();
  const other=await browser.newPage({baseURL});
  try{
    await other.goto('/security.html#progress');
    const file=other.locator('input[type=file]');
    await file.setInputFiles({name:'invalid.json',mimeType:'application/json',buffer:Buffer.from('{}')});
    await other.getByRole('button',{name:'ادغام کارنامه'}).click();
    await expect(other.locator('#import-result')).toContainText('معتبر');
    await file.setInputFiles(backup);
    await other.getByRole('button',{name:'ادغام کارنامه'}).click();
    await expect(other.locator('#import-result')).toContainText('ادغام شد');
    await expect(other.getByText(/۱ از ۳۲ درس/)).toBeVisible();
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
    const run=page.getByRole('button',{name:'اجرای مدل مرجع'});
    await page.getByLabel('پیش‌بینی خروجی').fill(d.cases[0].expected);
    await run.click();
    await expect(page.locator('#prediction')).toContainText('درست پیش‌بینی کردی');
    await page.getByLabel('ورودی قابل ویرایش').fill('{');
    await run.click();
    await expect(page.locator('#prediction')).toContainText('معتبر نیست');
    await page.getByLabel('ورودی قابل ویرایش').fill('{}');
    await run.click();
    await expect(page.locator('#prediction')).toContainText('invalid');
    await page.getByRole('button',{name:'بازنشانی نمونه'}).click();
    await expect(page.getByLabel('ورودی قابل ویرایش')).toHaveValue(JSON.stringify(d.sample,null,2));
  }
  await layout(page);
  const download=page.waitForEvent('download');
  await page.getByRole('link',{name:'دریافت بستهٔ تمرین‌ها'}).click();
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
    await expect(page.getByRole('checkbox')).toHaveCount(5);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),id).toBe(true);
  }
  await page.goto('/security.html#resources');
  await expect(page.locator('details')).toHaveCount(32);
  await layout(page);
});
