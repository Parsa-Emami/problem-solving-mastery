import {openPicker} from './picker.mjs';
import {expect,test} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import {readFile} from 'node:fs/promises';
import {calendar,courses} from '../../site/data/quarter/index.mjs';

const click=(p,name)=>p.getByRole('button',{name,exact:true}).click();
async function audit(page) {
  const report=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']).analyze();
  expect(report.violations.map(v=>[v.id,v.nodes.slice(0,2).map(n=>n.target)])).toEqual([]);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
}
test('phone moves between the three models and can adopt the calendar explicitly',async({page})=>{
  await page.setViewportSize({width:320,height:760});
  await page.goto('/');
  await page.locator('#study-plan > summary').click();
  await page.getByLabel('Primary track').selectOption('node');
  await click(page,'Save weekly plan');
  await expect(page.locator('#plan-summary')).toContainText('Node.js');
  await page.locator('#study-plan > summary').click();
  await openPicker(page);
  await page.getByRole('tab',{name:'Architecture & Full Stack'}).click();
  const summary=page.locator('#plan-summary');
  await expect(page.getByRole('button',{name:'Start day 1'})).toBeVisible();
  await expect(summary).not.toContainText('Q1 2027');
  await audit(page);
  await click(page,'Use 2 hours daily from 1 January');
  await expect(summary).toContainText('7 × 120 min');
  await page.reload();
  await expect(summary).toContainText('Q1 2027');
  await click(page,'Start day 1');
  const result=page.locator('#specialization-practice .order-fold:visible [role=status]').first();
  await expect(result).toContainText('Cycle found');
  await page.getByRole('checkbox',{name:'Domain → HTTP'}).uncheck();
  await expect(result).toContainText('Allowed edges · acyclic');
  await audit(page);
  await page.getByRole('link',{name:'Next day · 2',exact:true}).click();
  await expect(result).toContainText('1800 queued · 60 s to drain');
  await page.getByRole('spinbutton',{name:'Arrivals/s after burst'}).fill('90');
  await click(page,'Calculate backlog');
  await expect(result).toContainText('No spare capacity');
  await audit(page);
  await page.getByRole('link',{name:'Next day · 3',exact:true}).click();
  for(const name of ['Submit','Timeout','Retry','Success']) await click(page,name);
  await expect(result).toContainText('confirmed · Key 1 · Requests 2');
  for(const name of ['Reset journey','Submit','Capacity','Submit','Success']) await click(page,name);
  await expect(result).toContainText('confirmed · Key 2 · Requests 2');
  await audit(page);
});

test('offline courses keep answers, block premature reviews and export shared evidence',async({page,context})=>{
  test.setTimeout(90000);
  await page.setViewportSize({width:390,height:812});
  await page.goto('/#q1/roadmap');
  await expect(page.getByRole('heading',{name:'Q1 calendar'})).toBeVisible();
  await page.locator('#study-plan > summary').click();
  await click(page,'Save for offline use');
  await expect(page.locator('.offline-kit [role=status]')).toContainText('Offline copy ready',{timeout:20000});
  await context.setOffline(true);
  await page.reload();
  await audit(page);
  for (const c of courses) {
    await page.goto('/'+c.href);
    await expect(page.getByRole('heading',{level:1,name:c.title})).toBeVisible();
    await expect(page.locator('.q-agenda a:visible')).toHaveCount(30);
  }
  const notes='Fixture R1 produced one receipt. No external load was applied.';
  for(const i of [calendar[0],calendar[27]]) {
    await page.goto('/'+i.href);
    await expect(page.getByRole('heading',{level:1,name:i.title})).toBeVisible();
    if(!i.gate) {
      await page.getByRole('radio').nth((i.quiz.correct+1)%3).check();
      await click(page,'Check answer');
      await expect(page.getByText(/First attempt · missed/)).toBeVisible();
    }
    await page.getByRole('radio').nth(i.quiz.correct).check();
    await click(page,'Check answer');
    await expect(page.locator('.eng-quiz [role=status]')).toContainText('Correct ·');
    await page.getByLabel('Evidence and limits').fill(notes);
    await click(page,'Record evidence');
    await expect(page.locator('.eng-form [role=status]')).toContainText(i.gate?'Finish lesson 2 first.':'Recorded');
  }
  await page.goto('/#q1/progress');
  await page.reload();
  await expect(page.getByText(/1\/30 recorded · 0 independent · 1\/2 first answers/)).toBeVisible();
  const event=page.waitForEvent('download');
  await click(page,'Download Q1 portfolio');
  const text=await readFile(await (await event).path(),'utf8');
  for (const title of [...courses.map(c=>c.title),notes]) expect(text).toContain(title);
  await audit(page);
});
