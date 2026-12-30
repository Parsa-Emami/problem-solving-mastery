import {test,expect} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import {studios} from '../../site/guide/studios.mjs';

async function checkLayout(page){
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  const result=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']).analyze();
  expect(result.violations.map(v=>[v.id,v.nodes.slice(0,2).map(n=>n.target)])).toEqual([]);
}
test('the directory filters by goal, historic names, local language and security specialism',async({page})=>{
  await page.setViewportSize({width:1200,height:900});
  await page.goto('/#courses');
  await expect(page.locator('.guide-topic')).toHaveCount(7);
  await expect(page.locator('#track-controls')).toBeHidden();
  await checkLayout(page);
  await page.getByLabel('My goal').selectOption('career');
  await expect(page.locator('.guide-path li a')).toHaveText(['Technical Interviews','Languages','IELTS · Band 9']);
  const search=page.getByLabel('Search courses');
  await search.fill('Q1 2027');
  await expect(page.locator('.guide-tile h2')).toHaveText('Architecture & Full Stack');
  await search.fill('زبان سوئدی');
  await expect(page.locator('.guide-tile h2')).toHaveText('Swedish');
  await search.fill('');
  await page.locator('.guide-topic[data-group="security"]').click();
  await page.getByRole('combobox',{name:'Focus',exact:true}).selectOption('Security engineering specialisms');
  await expect(page.locator('.guide-tile')).toHaveCount(10);
  await search.fill('agent');
  await expect(page.locator('.guide-tile h2')).toHaveText('AI Agent Security');
  await page.getByRole('combobox',{name:'Focus',exact:true}).selectOption('Core programmes');
  await expect(page.locator('.guide-tile')).toHaveCount(0);
  await page.goto('/#courses/ielts');
  await page.locator('#guide-screen a[href="./ielts.html#coach"]').click();
  await expect(page.locator('h1')).toContainText('امروز چه تمرینی');
  await page.getByRole('link',{name:'فهرست دوره‌ها'}).click();
  await expect(page.locator('.guide-topic')).toHaveCount(7);
});

test('language links and technical suggestions stay in their own workspace on phones',async({page})=>{
  await page.setViewportSize({width:320,height:790});
  await page.goto('/#languages');
  await expect(page.locator('.guide-tile')).toHaveCount(5);
  await page.locator('a[href="#languages/sv/1"]').click();
  await expect(page.locator('.eu-course h1')).toBeVisible();
  await expect(page.locator('#language-nav')).toBeVisible();
  await expect(page.locator('#track-picker')).toBeHidden();
  await expect(page.locator('#study-plan')).toBeHidden();
  await expect(page.locator('.eu-course a[href^="#academy/europe/sv"]')).toHaveCount(0);
  await page.locator('#language-nav a[href="#languages/sv/words"]').click();
  await expect(page).toHaveURL(/#languages\/sv\/words$/);
  await page.goto('/#backend/day/1');
  await page.locator('#help-panel > summary').click();
  await expect(page.locator('#detail-coach .guide-meta')).toContainText('Backend Systems');
  await page.evaluate(()=>{location.hash='node/workspace';location.hash='principal/workspace';location.hash='devops/workspace';});
  await expect(page.locator('#workspace-coach .guide-meta')).toContainText('DevOps & Reliability');
  await expect(page.locator('#detail-coach')).toBeHidden();
  await expect(page.locator('#language-nav')).toBeHidden();
  await expect(page.locator('#guide-case')).toHaveAttribute('href','#applied/devops-60');
  await checkLayout(page);
});

test('applied prediction, personal evidence, correction and next action survive reload and backup',async({page,browser,baseURL})=>{
  test.setTimeout(60000);
  await page.setViewportSize({width:320,height:800});
  await page.goto('/#applied/backend');
  const unit=studios.backend;
  const screen=page.locator('#guide-screen');
  const guess=screen.getByRole('radio');
  await expect(guess).toHaveCount(3);
  await checkLayout(page);
  const submit=screen.getByRole('button',{name:'بررسی پیش‌بینی'});
  await submit.click();
  await expect(screen.getByText('اول یک گزینه را انتخاب کن.')).toBeVisible();
  const wrong=(unit.correct+1)%3;
  await guess.nth(wrong).check();
  await screen.getByRole('combobox').selectOption('sure');
  await submit.click();
  await expect(screen.getByText(unit.explanations[wrong])).toBeVisible();
  const note='Local evidence from a synthetic example. <b>Literal text</b>.';
  await screen.getByRole('textbox').fill(note);
  await screen.getByRole('checkbox').check();
  await screen.getByRole('button',{name:'ثبت شاهد عملی'}).click();
  await expect(screen.getByText(/شاهد با تأیید خودت/)).toBeVisible();
  await page.goto('/#backend/workspace');
  const advice=page.locator('#workspace-coach');
  await expect(advice.locator('.guide-why')).toContainText('confident');
  await advice.getByRole('link',{name:'Open recommendation'}).click();
  await expect(screen.getByRole('textbox')).toHaveValue(note);
  await guess.nth(unit.correct).check();
  await submit.click();
  await expect(screen.getByText(unit.explanations[unit.correct])).toBeVisible();
  await page.reload();
  await expect(screen.getByText(/پاسخ اول نادرست.*پاسخ آخر درست/)).toBeVisible();
  await page.goto('/#mastery/progress');
  const download=page.waitForEvent('download');
  await page.locator('#export').click();
  const file=await (await download).path();
  const other=await browser.newPage({baseURL});
  try{
    await other.goto('/#progress');
    await other.locator('#import-file').setInputFiles(file);
    await other.getByRole('button',{name:'Merge backup',exact:true}).click();
    await expect(other.getByText('Backup merged into your progress.')).toBeVisible();
    await other.goto('/#applied/backend');
    await expect(other.locator('#guide-screen textarea')).toHaveValue(note);
    await expect(other.locator('#guide-screen input[type=checkbox]')).toBeChecked();
    await expect(other.getByText(/پاسخ اول نادرست.*پاسخ آخر درست/)).toBeVisible();
  }finally{await other.close();}
});
