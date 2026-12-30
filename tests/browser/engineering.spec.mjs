import {expect,test} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import {readFile} from 'node:fs/promises';
import {courses} from '../../site/data/engineering/index.mjs';

async function audit(page) {
  const report=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']).analyze();
  expect(report.violations.map(v=>[v.id,v.nodes.slice(0,2).map(n=>n.target)])).toEqual([]);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
}
const action=(p,name)=>p.getByRole('button',{name,exact:true}).click();
const choose=(p,name,value)=>p.getByRole('combobox',{name,exact:true}).selectOption(value);

test('phone runs both counter schedules and saves a position with unknown location support',async({page})=>{
  await page.setViewportSize({width:320,height:760});
  await page.goto('/#backend/workspace');
  await expect(page.getByRole('heading',{name:'Backend Systems',level:1})).toBeVisible();
  await audit(page);
  await action(page,'Continue · Day 1');
  await action(page,'Run both schedules');
  await expect(page.getByText(/Stale result 111/)).toBeVisible();
  await choose(page,'Write order','B then A');
  await action(page,'Run both schedules');
  await expect(page.getByText(/Stale result 107/)).toBeVisible();
  await page.locator('#specialization-practice summary').filter({hasText:'Weekly role screen'}).click();
  await page.getByRole('textbox',{name:'Role alias and dated source note'}).fill('Practice A · Dec 20');
  await choose(page,'Stack fits','Yes');
  await choose(page,'Language and level fit','Yes');
  await action(page,'Save screen');
  await expect(page.getByText(/Saved · Verify missing evidence/)).toBeVisible();
  await audit(page);
  await page.reload();
  await page.locator('#specialization-practice summary').filter({hasText:'Weekly role screen'}).click();
  await expect(page.getByRole('textbox',{name:'Role alias and dated source note'})).toHaveValue('Practice A · Dec 20');
  await page.goto('/#backend/day/63');
  const cv=page.waitForEvent('download');
  await action(page,'Download CV template');
  expect(await readFile(await (await cv).path(),'utf8')).toContain('Backend Software Engineer');
  await page.goto('/#backend/day/90');
  await page.getByRole('radio').first().check();
  await action(page,'Check answer');
  await page.getByLabel('Evidence and limits').fill('Current test is a walkthrough only, incomplete prior sessions.');
  await action(page,'Record evidence');
  await expect(page.getByText('Finish day 1 first.')).toBeVisible();
  await audit(page);
});

test('offline Node course remembers attempts, requires an independent review and exports the record',async({page,context})=>{
  test.setTimeout(90000);
  await page.setViewportSize({width:375,height:800});
  await page.goto('/#node/practice');
  await expect(page.getByRole('heading',{name:'Node.js Crash Course · Practice'})).toBeVisible();
  await audit(page);
  await page.locator('#study-plan > summary').click();
  await action(page,'Save for offline use');
  await expect(page.locator('.offline-kit [role=status]')).toContainText('Offline copy ready',{timeout:20000});
  await context.setOffline(true);
  await page.reload();
  for(const i of courses.node.items) {
    await page.goto('/'+i.href);
    await expect(page.getByRole('heading',{name:i.title,level:1})).toBeVisible();
    if(i.n===1) {
      await page.getByRole('radio').first().check();
      await action(page,'Check answer');
      await expect(page.getByText(/First attempt · missed/)).toBeVisible();
      await audit(page);
    }
    await page.getByRole('radio').nth(i.quiz.correct).check();
    await action(page,'Check answer');
    await expect(page.locator('.eng-quiz [role=status]')).toContainText('Correct ·');
    await page.getByLabel('Evidence and limits').fill('Sample test fixture '+i.n+' with one changed input and an explicit limitation.');
    if(i.gate) {
      await action(page,'Record evidence');
      await expect(page.getByText(/Use independent evidence/)).toBeVisible();
      await choose(page,'Practice mode','Independent implementation');
      for(const name of ['Correctness','Reproduction','Failure handling','Communication']) await choose(page,name,'25');
    }
    await action(page,'Record evidence');
    await expect(page.locator('.eng-form [role=status]')).toContainText('Recorded');
  }
  await page.goto('/#node/progress');
  await expect(page.getByText(/12 \/ 12 recorded/)).toBeVisible();
  await expect(page.getByText(/11 \/ 12 first answers/)).toBeVisible();
  const download=page.waitForEvent('download');
  await action(page,'Download journal');
  expect(await readFile(await (await download).path(),'utf8')).toContain('Review · 100/100');
  await audit(page);
});
