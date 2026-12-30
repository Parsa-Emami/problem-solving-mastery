import {test,expect} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import {edition} from '../../site/ielts/editions.mjs';

const key='mastery-ielts-v1';
const read=page=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
const raw=page=>page.getByRole('heading',{name:'نتیجهٔ خام · ۱ از ۴۰'});
const submit=async page=>{
  page.once('dialog',d=>d.accept());
  await page.getByRole('button',{name:'پایان و ثبت'}).click();
  await expect(raw(page)).toBeVisible();
};

test('public evidence opens on demand, distinguishes missing audio and preserves personal records',async({page})=>{
  test.setTimeout(60000);
  await page.setViewportSize({width:320,height:760});
  const files=[];
  page.on('request',r=>{if(/evidence-(writing|speaking|audio)\.mjs$/.test(r.url()))files.push(r.url());});
  await page.goto('/ielts.html#mocks');
  const before=await read(page);
  expect(files).toHaveLength(0);
  await page.locator('nav a[href="#validation"]').click();
  await expect(page.locator('h1')).toHaveText('اعتبارسنجی و سطح ماک‌ها');
  expect(files).toHaveLength(3);
  await expect(page.locator('.audit-count b')).toHaveText(['۲۳ از ۲۳','۰٫۸۳','۱۲ از ۲۳','۲','۵','۶٫۵','۱٫۵','02:45','۷','۷٫۵','۰٫۵','01:50']);
  await expect(page.getByText(/در این آزمایش فقط متن/)).toBeVisible();
  await page.locator('summary').filter({hasText:/مقایسهٔ ده ضبط/}).click();
  await expect(page.getByRole('table',{name:/نمرهٔ مرجع و شاخص/}).locator('tbody tr')).toHaveCount(10);
  await expect(page.getByText(/دو قطعه نمی‌شود/)).toBeVisible();
  await page.locator('summary').filter({hasText:/نتایج پنج نوشته/}).click();
  await expect(page.getByRole('table',{name:/پنج نمونهٔ جدید/}).locator('tbody tr')).toHaveCount(5);
  await expect(page.getByText(/۲۸ پاسخ با سؤال مشخص.*۰٫۷۷/)).toBeVisible();
  for(const title of [/تک‌تک نوشته‌ها/,/همهٔ نمونه‌های Speaking/,/حفظ می‌کنند/,/تفکیک خطا/]){
    await page.locator('summary').filter({hasText:title}).click();
  }
  await expect(page.getByRole('table',{name:/نمرات منتشرشده/}).locator('tbody tr')).toHaveCount(27);
  await expect(page.getByRole('table',{name:/نمرهٔ کل رسمی/}).locator('tbody tr')).toHaveCount(12);
  await expect(page.locator('.pair a[href*="/academic/listening"]')).toHaveCount(4);
  await expect(page.getByText(/۲٬۳۴۳ واژه/)).toBeVisible();
  await page.getByLabel('مسیر مقایسه').selectOption('general');
  await expect(page.getByText(/۲٬۳۴۳ واژه/)).toHaveCount(0);
  await page.locator('summary').filter({hasText:/توزیع سؤال‌های انتخابی/}).click();
  await expect(page.getByRole('table',{name:/پاسخ انتخابی از ده سؤال/}).locator('tbody tr')).toHaveCount(7);
  await expect(page.locator('.pair a[href*="/general/listening"]')).toHaveCount(4);
  await page.locator('summary').filter({hasText:'جزئیات فرم A'}).click();
  await expect(page.getByText(/از ۲۴ به ۱۶/).first()).toBeVisible();
  await expect(page.getByText(/۲٬۲۲۴ واژه/)).toBeVisible();
  const report=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']).analyze();
  expect(report.violations.map(v=>[v.id,v.nodes.map(n=>n.target)])).toEqual([]);
  for(const width of [320,1280]){
    await page.setViewportSize({width,height:800});
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  }
  expect(await read(page)).toEqual(before);
});

test('a new Listening response uses the revised key and raw comparison never creates a band',async({page})=>{
  await page.goto('/ielts.html#test/a/academic/listening');
  await page.getByRole('button',{name:'تمرین آزاد'}).click();
  await page.getByLabel(/^3\. .*bank/).fill('people');
  await submit(page);
  await page.reload();
  await expect(raw(page)).toBeVisible();
  await page.getByText('مقایسه با میانگین‌های رسمی').click();
  await expect(page.getByText(/۲۹ پاسخ درست کمتر/)).toBeVisible();
  await page.getByLabel('مرجع مقایسه').selectOption('5');
  await expect(page.getByText(/۱۵ پاسخ درست کمتر/)).toBeVisible();
  const state=await read(page);
  expect(state.history[0].edition).toBe(edition);
  expect(state.bands).toHaveLength(0);
});

test('a resumed full recording keeps the previous multiple choice key after deployment',async({page})=>{
  await page.goto('/ielts.html#test/a/academic/listening');
  await page.evaluate(k=>{
    const active={'a/academic/listening':{id:'first',form:'a',track:'academic',skill:'listening',
      started:Date.now(),timed:false,programme:2,answers:['','','C'],played:[]}};
    localStorage.setItem(k,JSON.stringify({track:'academic',lessons:{},active,history:[],bands:[],reviews:{},weekly:{}}));
  },key);
  await page.reload();
  await expect(page.locator('[name="q2"][value="C"]')).toBeChecked();
  await submit(page);
  await page.reload();
  await expect(raw(page)).toBeVisible();
  await expect(page.getByText(/با کلید فرم اولیه/)).toBeVisible();
  await expect(page.getByText('مقایسه با میانگین‌های رسمی')).toHaveCount(0);
  await page.goto('/ielts.html#mocks');
  await expect(page.getByText('نسخهٔ قبلی را انجام داده‌ای')).toBeVisible();
  await expect(page.getByText('انجام شد',{exact:true})).toHaveCount(0);
});

test('missing Writing weights leave diagnostics available without inventing a score',async({page})=>{
  page.once('dialog',d=>d.accept());
  await page.route('**/writing-estimator.mjs',route=>route.abort());
  await page.goto('/ielts.html#test/a/academic/writing');
  await page.getByRole('button',{name:'تمرین آزاد'}).click();
  await page.locator('textarea').last().fill('I think libraries should remain open because many people need them.');
  await page.getByRole('button',{name:'پایان و ثبت'}).click();
  await expect(page.getByText(/مدل بارگذاری نشد/)).toBeVisible();
  await expect(page.locator('summary').filter({hasText:/Lexical resource/})).toHaveCount(2);
  await expect(page.locator('details.local-index')).toHaveCount(0);
});
