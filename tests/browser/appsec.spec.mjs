import { expect,test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { readFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { byCourse } from '../../site/data/field/security.mjs';
import { suites } from '../../site/data/appsec/suites.mjs';

const course = byCourse.get('appsec');
const base = '/#security/course/appsec';
async function policy(page,i,values=suites[i].reference) {
  const controls = page.locator('#specialization-practice .order-panel select');
  for (const [n,value] of values.entries()) await controls.nth(n).selectOption(String(value));
  await page.getByRole('button',{name:/^Run \d+ checks$/}).click();
  await expect(page.locator('.order-score:visible')).toContainText('checks · First run');
}
async function recall(page,i) {
  const w = course.weeks[i];
  for (const [n,label] of w.rows.entries()) {
    if (w.mask & (1 << n)) await page.getByLabel(label,{exact:true}).check();
  }
  await page.getByRole('button',{name:'Check selection'}).click();
  await expect(page.locator('.check-response:visible')).toContainText('Correct selection');
}
async function audit(page) {
  const results = await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']).analyze();
  expect(results.violations.map(v => [v.id,v.nodes.map(n => n.target)])).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize().width);
}

test('phone project works offline and preserves the first run across correction, reload and backup',async ({page,context}) => {
  test.setTimeout(60000);
  await page.setViewportSize({width:320,height:760});
  await page.goto(base);
  await expect(page.locator('.order-metrics:visible')).toContainText('0/50');
  await audit(page);
  await page.locator('#study-plan > summary').click();
  await page.getByRole('button',{name:'Save for offline use'}).click();
  await expect(page.locator('.offline-kit [role=status]')).toContainText('Offline copy ready',{timeout:20000});
  await context.setOffline(true);
  await page.goto(base+'/1');
  await page.reload();
  await page.getByRole('button',{name:'Run 5 checks'}).click();
  await expect(page.locator('.order-score')).toContainText('Choose all three');
  await policy(page,0,[0,0,0]);
  await expect(page.locator('.order-score')).toContainText('Review differences');
  await expect(page.locator('.order-results')).toContainText('Expected');
  await recall(page,0);
  await page.getByLabel('My evidence').fill('Q1 · Catalog price and stale version, offline model only.');
  await page.getByRole('button',{name:'Record week'}).click();
  await expect(page.locator('#security-notes')).toContainText('Pass the policy lab');
  await audit(page);
  await policy(page,0);
  await expect(page.locator('.order-score')).toContainText('5/5 checks · First run 2/5');
  await page.getByRole('button',{name:'Record week'}).click();
  await expect(page.locator('#security-notes')).toContainText('Evidence recorded');
  await page.reload();
  await expect(page.locator('.order-score')).toContainText('5/5 checks · First run 2/5');
  await page.goto('/#security/progress');
  const download = page.waitForEvent('download');
  await page.getByRole('button',{name:'Export progress'}).click();
  const backup = await readFile(await (await download).path());
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.locator('#import-file').setInputFiles({name:'progress.json',mimeType:'application/json',buffer:backup});
  await expect(page.getByRole('dialog')).toContainText('Order API · 1 weekly policies');
  await page.getByRole('button',{name:'Merge backup'}).click();
  await expect(page.getByRole('dialog')).not.toBeVisible();
  await page.goto(base+'/1');
  await expect(page.locator('.order-score')).toContainText('5/5 checks · First run 2/5');
});

test('all eight labs, evidence gate, downloaded policies and Markdown project record',async ({page}) => {
  test.setTimeout(90000);
  await page.setViewportSize({width:375,height:800});
  const submit = page.getByRole('button',{name:'Record week'});
  await page.goto(base+'/8');
  await policy(page,7);
  await recall(page,7);
  await page.getByLabel('My evidence').fill('Candidate B · Full matrix, owner review pending.');
  await submit.click();
  await expect(page.locator('#security-notes')).toContainText('Finish the labs and evidence');
  for (const [i,w] of course.weeks.entries()) {
    await page.goto(base+'/'+w.number);
    await expect(page.getByRole('heading',{name:w.title,exact:true})).toBeVisible();
    await policy(page,i);
    await expect(page.locator('.order-score:visible')).toContainText('Lab passed');
    if (i !== 7) await recall(page,i);
    await page.getByLabel('My evidence').fill('Week '+w.number+' · Synthetic policy exercise passed. Terminal work is separate.');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    if (i === 7) {
      await submit.click();
      await expect(page.locator('#security-notes')).toContainText('80/100');
      for (const name of ['Scope','Reproduction','Negative evidence','Decision']) {
        await page.getByRole('combobox',{name,exact:true}).selectOption('25');
      }
      await page.getByRole('button',{name:'Save self-review'}).click();
      await expect(page.getByText('Saved score · 100/100')).toBeVisible();
      await audit(page);
    }
    await submit.click();
    await expect(page.locator('#security-notes')).toContainText('Evidence recorded');
  }
  await page.goto(base);
  await expect(page.locator('.order-metrics:visible')).toContainText('50/50');
  await expect(page.locator('.order-weeks:visible [data-done=true]')).toHaveCount(8);
  const json = page.waitForEvent('download');
  await page.getByRole('button',{name:'Save policies · JSON'}).click();
  const file = await (await json).path();
  const replay = execFileSync(process.execPath,['labs/appsec/check.mjs','all','--config',file],{encoding:'utf8'});
  expect(replay).toContain('50/50 contract checks passed');
  const md = page.waitForEvent('download');
  await page.getByRole('button',{name:'Save project record · MD'}).click();
  expect(await readFile(await (await md).path(),'utf8')).toContain('Practicum · recorded');
  await page.goto(base+'/3');
  await policy(page,2,[0,0,0]);
  await page.goto(base);
  await expect(page.locator('.order-weeks:visible [data-done=true]')).toHaveCount(6);
  await expect(page.getByRole('link',{name:'Open lab 3'})).toBeVisible();
});
