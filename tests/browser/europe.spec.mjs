import {expect,test} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import {readFile} from 'node:fs/promises';
import {languages} from '../../site/data/europe/languages.mjs';

const home='/#academy/europe';
const area='.eu-course';
const button=(p,name)=>p.getByRole('button',{name,exact:true}).click();
async function visit(page,part,title){
  await page.goto(home+part);
  await expect(page.locator(area+' h1')).toContainText(title);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),part).toBe(true);
}
async function audit(page){
  const result=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']).analyze();
  expect(result.violations.map(v=>[v.id,v.nodes.slice(0,2).map(n=>n.target)])).toEqual([]);
}
test('language desk on a narrow phone, recall, private notes, routing and export',async({page})=>{
  await page.setViewportSize({width:320,height:800});
  await page.goto('/#academy/practice');
  await page.getByRole('link',{name:'Language courses',exact:true}).click();
  await expect(page.locator('#guide-screen h1')).toHaveText('Languages');
  await audit(page);
  await page.locator('a[href="#languages/nl/1"]').click();
  const answer=page.getByLabel('عبارت جاافتاده',{exact:false});
  await answer.fill('heb');
  await button(page,'بررسی پاسخ');
  await expect(page.getByText(/با متن نمونه فرق دارد/)).toBeVisible();
  await answer.fill('Heet');
  await button(page,'بررسی پاسخ');
  await expect(page.getByText(/درست است\./)).toBeVisible();
  await page.locator(area+' textarea').fill('Private synthetic example · correct the verb.');
  await page.locator(area+' input[type=checkbox]').check();
  await button(page,'ذخیرهٔ یادداشت');
  await expect(page.locator(area+' .check-response').last()).toHaveText('ذخیره شد.');
  await audit(page);
  await page.reload();
  await expect(page.locator(area+' textarea')).toHaveValue(/Private synthetic/);
  await page.getByRole('link',{name:'برنامهٔ هلندی'}).click();
  await expect(page.locator(area+' h1')).toHaveText('هلندی · A0 تا B2');
  await expect(page.locator(area+' [data-complete=true]')).toHaveCount(1);
  const download=page.waitForEvent('download');
  await button(page,'دریافت دفتر تمرین');
  const content=await readFile(await (await download).path(),'utf8');
  expect(content).toContain('heb');
  expect(content).toContain('Private synthetic');
  await visit(page,'/constructor','زبان و مهاجرت');
  await page.goto('/#academy/practice');
  await expect(page.getByRole('heading',{level:1})).toHaveText('Academy courses');
});
test('role screens, language models, technical routes and level exams fit 320px',async({page})=>{
  test.setTimeout(70000);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.setViewportSize({width:320,height:800});
  await visit(page,'','زبان و مهاجرت');
  for(const [lang,c] of Object.entries(languages)){
    await visit(page,'/'+lang,c.name);
    await visit(page,'/'+lang+'/24','دفاع از تصمیم');
    await visit(page,'/'+lang+'/test5','B2');
  }
  await audit(page);
  await visit(page,'/sv/test1','Pre-A1');
  await button(page,'ثبت ارزیابی اول');
  await expect(page.getByText(/هر پنج امتیاز/)).toBeVisible();
  for(const select of await page.locator(area+' .eng-grid select').all())await select.selectOption('3');
  await page.locator(area+' textarea').fill('Verified a new short clip and a spoken response.');
  await button(page,'ثبت ارزیابی اول');
  await expect(page.getByText(/تکلیف تازه از/)).toBeVisible();
  await page.reload();
  await expect(page.locator(area+' textarea')).toHaveValue(/Verified/);
  for(const [code,title] of Object.entries({se:'سوئد',nl:'هلند',be:'بلژیک',no:'نروژ'}))await visit(page,'/jobs/'+code,title);
  await audit(page);
  await visit(page,'/jobs/nl','هلند');
  await expect(page.getByText(/رقم جاری.*۴٬۵۲۳/)).toBeVisible();
  await visit(page,'/jobs/be','بلژیک');
  await expect(page.getByText(/۴٬۰۱۵٫۴۴.*مشروط/)).toBeVisible();
  await visit(page,'/skills','Engineering');
  await visit(page,'/java','Java & Spring');
  await visit(page,'/fullstack','Full-stack project');
  await visit(page,'/docker','Dockerize');
  await expect(page.locator(area+' textarea')).toHaveCount(11);
  await expect(page.getByRole('link',{name:'Laravel Compose · three-day lab'})).toHaveAttribute('href',/labs\/europe\/laravel$/);
  await visit(page,'/database','Database');
  await audit(page);
  expect(errors).toEqual([]);
});
test('vocabulary persists a correction and reveals another card',async({page})=>{
  await visit(page,'/sv/words','واژگان سوئدی');
  const input=page.locator(area+' input');
  await input.fill('hallå');
  await button(page,'بررسی کارت');
  await expect(page.getByText(/با الگو مقایسه کن/)).toBeVisible();
  await input.fill('hej');
  await button(page,'بررسی کارت');
  await expect(page.getByText(/درست است\./)).toBeVisible();
  await page.reload();
  await expect(page.getByLabel(/2 · صبح بخیر/)).toBeVisible();
  await audit(page);
});

test('writing stays on demand, works offline and retains a private edit after reloading',async({page,context})=>{
  test.setTimeout(60000);
  await page.setViewportSize({width:320,height:820});
  const requests=[];
  page.on('request',r=>requests.push(r.url()));
  await visit(page,'/nl','هلندی');
  expect(requests.some(r=>r.endsWith('/europe/writing.mjs'))).toBeFalsy();
  await page.locator('#language-offline > summary').click();
  await button(page,'Save for offline use');
  await expect(page.locator('#language-offline [role=status]')).toContainText('Offline copy ready',{timeout:25000});
  await page.locator('#language-offline > summary').click();
  await context.setOffline(true);
  await page.reload();
  await page.getByRole('link',{name:'کارگاه نوشتن · B2',exact:true}).click();
  await expect(page.locator(area+' h1')).toContainText('هلندی · B2');
  const draft=page.getByLabel('پیش‌نویس اول'),revision=page.getByLabel('نسخهٔ بازنویسی‌شده');
  await draft.fill('Ik kom op maandag.');
  await page.getByText('پس از نوشتن · یک پاسخ ممکن',{exact:true}).click();
  await expect(page.getByText(/Geachte leden/)).toBeVisible();
  await page.getByLabel('بازخورد و دلیل یک اصلاح').fill('تاریخ را درست کردم');
  await revision.fill('Ik kom op dinsdag.');
  await button(page,'مقایسهٔ دو نسخه');
  await expect(page.locator(area+' del')).toHaveText('maandag.');
  await expect(page.locator(area+' ins')).toHaveText('dinsdag.');
  await button(page,'ذخیرهٔ نوشته‌ها');
  await expect(page.getByText('ذخیره شد.',{exact:true})).toBeVisible();
  await audit(page);
  await page.reload();
  await expect(draft).toHaveValue('Ik kom op maandag.');
  await expect(revision).toHaveValue('Ik kom op dinsdag.');
  await expect(page.getByLabel('بازخورد و دلیل یک اصلاح')).toHaveValue('تاریخ را درست کردم');
  for(const [lang,c] of Object.entries(languages)){
    for(let n=1;n<=5;n++)await visit(page,'/'+lang+'/write'+n,c.name+' · '+['Pre-A1','A1','A2','B1','B2'][n-1]);
  }
});

test('spelling, extended tracks and their journals work on mobile',async({page})=>{
  test.setTimeout(50000);
  await page.setViewportSize({width:320,height:812});
  for(const lang of Object.keys(languages)){
    await visit(page,'/'+lang+'/1','اولین برخورد');
    await page.locator(area+' summary').filter({hasText:'A0 ·'}).click();
    await page.getByText('کلید هجی',{exact:true}).click();
    await expect(page.locator(area+' summary').filter({hasText:'A0 ·'})).toContainText('الفبای');
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  }
  await audit(page);
  await visit(page,'/skills','Engineering');
  await page.getByRole('link',{name:'Database · 16 weeks',exact:true}).click();
  await expect(page.locator(area+' h1')).toContainText('Relational databases');
  await expect(page.locator(area+' textarea')).toHaveCount(16);
  await page.locator(area+' textarea').last().fill('Synthetic ledger reproduced by a peer.');
  await page.getByRole('button',{name:'Save evidence',exact:true}).last().click();
  await expect(page.getByText('Saved.',{exact:true})).toBeVisible();
  await page.reload();
  await expect(page.locator(area+' textarea').last()).toHaveValue('Synthetic ledger reproduced by a peer.');
  await visit(page,'/design24','Software architecture');
  await expect(page.locator(area+' textarea')).toHaveCount(24);
  await visit(page,'/career48','European engineering profile');
  await expect(page.locator(area+' textarea')).toHaveCount(8);
  await audit(page);
});

test('A0 first exchange checks ten responses and carries a correction into vocabulary review',async({page})=>{
  await page.setViewportSize({width:320,height:740});
  await visit(page,'/nl/1','اولین برخورد');
  const toggle=page.locator(area+' summary').filter({hasText:'A0-01'});
  await toggle.click();
  const quiz=page.locator(area+' details').filter({has:page.getByRole('button',{name:'بررسی ده پاسخ'})});
  const answers=quiz.locator('input');
  await expect(answers).toHaveCount(10);
  await button(page,'بررسی ده پاسخ');
  await expect(quiz.getByRole('status').filter({hasText:'همهٔ سؤال‌ها'})).toBeVisible();
  const entries=['incorrect','Tot ziens','Bedankt','ik','de taal','herhalen','langzamer','een','drie','vijf'];
  for(const [i,text] of entries.entries())await answers.nth(i).fill(text);
  await button(page,'بررسی ده پاسخ');
  await expect(quiz.getByRole('status').filter({hasText:'9/10'})).toContainText('Hallo');
  await answers.first().fill('Hallo');
  await button(page,'بررسی ده پاسخ');
  await expect(quiz.getByRole('status').filter({hasText:'10/10'})).toBeVisible();
  await audit(page);
  await visit(page,'/nl/words','واژگان');
  await expect(page.getByLabel(/صبح بخیر/)).toBeVisible();
});
