import {openPicker} from './picker.mjs';
import AxeBuilder from '@axe-core/playwright';
import { expect,test } from '@playwright/test';

const start = new Date('2026-12-07T08:00:00Z');
const proof = 'The implementation passed the boundary case and recorded the expected outputs.';
const styles = ['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa'];

async function save(page,{review = false,help = 'none',partial = false} = {}) {
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Minutes spent').fill('12');
  await dialog.getByRole('combobox',{name:/^Result/}).selectOption(partial ? 'partial' : 'met');
  await dialog.getByLabel('Help used').selectOption(help);
  if (!review) await dialog.getByLabel('This scenario was unfamiliar before the attempt.').check();
  await dialog.getByLabel('Evidence and reasoning').fill(proof);
  if (partial) {
    await dialog.getByLabel('Root cause or best hypothesis').fill('An empty boundary input was missed.');
    await dialog.getByLabel('Correction and next step').fill('Re-run the empty boundary case with a changed input.');
  }
  for (const field of await dialog.locator('fieldset input[type=number]').all()) await field.fill('4');
  await dialog.getByRole('button',{name:review ? 'Save interview retest' : 'Save interview attempt'}).click();
  await expect(dialog).toBeHidden();
}

test('selects the interview track, starts a plan, saves evidence, and restores the same record from backup',async ({page,browser,baseURL}) => {
  await page.clock.setFixedTime(start);
  await page.goto('/');
  await openPicker(page);
  await page.getByRole('tab',{name:'Technical Interviews',exact:true}).click();
  await expect(page).toHaveURL(/#interview$/);
  await expect(page.getByRole('heading',{name:'Technical Interviews',exact:true})).toBeVisible();
  await page.getByRole('button',{name:'Start Interview Mastery'}).click();
  await expect(page.getByRole('button',{name:'Update start date'})).toBeVisible();
  await page.getByLabel('Study budget').selectOption('15');
  await page.getByLabel('Plan day').selectOption('30');
  await expect(page.getByRole('heading',{name:/Day 30 of 90/})).toBeVisible();
  await page.getByRole('link',{name:'Practice',exact:true}).click();
  await page.getByLabel('Search interview exercises').fill('reverse words');
  const open = page.getByRole('button',{name:'Open Reverse words'});
  await open.click();
  await page.getByRole('button',{name:'Start timer'}).click();
  await expect(page.getByRole('button',{name:'Pause'})).toBeVisible();
  await save(page);
  await expect(open).toBeFocused();

  await page.getByRole('link',{name:'Progress',exact:true}).click();
  await expect(page.getByText(/Easy · 1\/1 on time/)).toBeVisible();
  await expect(page.getByText('Algorithm topics practiced · 1 / 24')).toBeVisible();
  await page.getByRole('button',{name:'Copy readiness report'}).click();
  await expect(page.getByText(/Readiness report copied|Copy the selected report text/)).toBeVisible();
  const download = page.waitForEvent('download');
  await page.getByRole('button',{name:'Export progress'}).click();
  const path = await (await download).path();
  const receiver = await browser.newContext({baseURL});
  try {
    const restored = await receiver.newPage();
    await restored.clock.setFixedTime(start);
    await restored.goto('/#interview/progress');
    await restored.locator('#import-file').setInputFiles(path);
    await expect(restored.getByText('Interview attempts · 1 new · 0 existing')).toBeVisible();
    await restored.getByRole('button',{name:'Merge backup',exact:true}).click();
    await expect(restored.getByText(/Easy · 1\/1 on time/)).toBeVisible();
    await expect(restored.getByLabel('Study budget')).toHaveValue('15');
  } finally {
    await receiver.close();
  }

  await openPicker(page);
  await page.getByRole('tab',{name:'Principal Engineering',exact:true}).click();
  await expect(page.locator('#principal-progress h1')).toBeVisible();
  await expect(page.getByLabel('Study budget')).toHaveValue('25');
});

test('keeps aided evidence separate and supports accessible retest and journal workflows on mobile',async ({page}) => {
  await page.setViewportSize({width:320,height:900});
  await page.clock.setFixedTime(start);
  await page.goto('/#interview/exercise/algorithm-1-2');
  await expect(page.getByRole('dialog',{name:'Stable compaction'})).toBeVisible();
  expect((await new AxeBuilder({page}).withTags(styles).analyze()).violations.map(issue => issue.id)).toEqual([]);
  await save(page,{help:'ai',partial:true});
  await page.getByRole('link',{name:'Progress',exact:true}).click();
  await expect(page.getByText(/1 logged attempts · 1 aided · 1 with AI/)).toBeVisible();
  await expect(page.getByRole('button',{name:'Retest Stable compaction'})).toHaveCount(0);
  await page.clock.setFixedTime(new Date('2026-12-08T08:00:00Z'));
  await page.reload();
  await page.getByRole('button',{name:'Retest Stable compaction'}).click();
  await expect(page.getByText(/Explain the approach from memory/)).toBeVisible();
  await save(page,{review:true});
  await expect(page.getByText(/1 qualifying retests/)).toBeVisible();
  await expect(page.getByRole('button',{name:'Retest Stable compaction'})).toHaveCount(0);
  await page.getByText(/Stable compaction · 2026-12-07 · 80/).click();
  await expect(page.getByText(/An empty boundary input was missed/)).toBeVisible();
  await page.getByRole('link',{name:'Roadmap',exact:true}).click();
  await expect(page.getByRole('heading',{name:'Roadmap'})).toBeVisible();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth);
  expect(overflow).toBe(false);
  expect((await new AxeBuilder({page}).withTags(styles).analyze()).violations.map(issue => issue.id)).toEqual([]);
});
