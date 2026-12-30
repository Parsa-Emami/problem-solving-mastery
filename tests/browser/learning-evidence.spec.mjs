import {openPicker} from './picker.mjs';
import AxeBuilder from '@axe-core/playwright';
import { expect,test } from '@playwright/test';
import { questionsFor } from '../../site/data/calibration.mjs';

const dayZero = new Date('2026-12-07T08:00:00Z');
const coding = 'Diagnostic · coding';
const proof = 'A bounded fixture reproduced the target conditions and the recorded decision.';
const tags = ['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa'];

async function submitAnswers(page,form,forecast,missFirst = false) {
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Predict your score (0–100%)').fill(String(forecast));
  await dialog.getByRole('button',{name:'Begin questions'}).click();
  for (const [index,item] of questionsFor(form).entries()) {
    const answer = missFirst && !index ? (item.correct+1)%4 : item.correct;
    await dialog.getByRole('radio',{name:item.options[answer],exact:true}).check();
  }
  await dialog.getByRole('button',{name:'Score my answers'}).click();
}

async function fillPrincipal(page,{review = false,verified = true} = {}) {
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Minutes spent').fill('20');
  await dialog.getByLabel('Confidence before solving (0–100)').fill('80');
  await dialog.getByLabel('Confidence after solving (0–100)').fill('90');
  await dialog.getByLabel('Reasoning and evidence').fill(proof);
  for (const field of await dialog.locator('input[type=number]').all()) {
    const max = await field.getAttribute('max');
    if (max !== '100' && max !== '600') await field.fill(max);
  }
  if (verified) await dialog.getByLabel('I verified the acceptance criteria with the evidence above.').check();
  await dialog.getByRole('button',{name:review ? 'Save delayed review' : 'Save Principal attempt'}).click();
  await expect(dialog).toBeHidden();
}

test('both tracks share scored calibration, worked examples, delayed transfer and a portable backup',async ({page,browser,baseURL}) => {
  await page.setViewportSize({width:320,height:900});
  await page.clock.setFixedTime(dayZero);
  await page.goto('/#calibration');
  const laboratory = page.locator('#calibration');
  const start = laboratory.getByRole('button',{name:'Start Baseline · Form A'});
  await start.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('dialog').getByText('Expected answer:')).toHaveCount(0);
  await submitAnswers(page,'baseline',80,true);
  await expect(page.getByRole('heading',{name:'11 / 12 correct'})).toBeFocused();
  await page.getByText('Invariants and boundary cases · Revisit',{exact:true}).click();
  await expect(page.getByRole('heading',{name:'Worked example',exact:true})).toBeVisible();
  await expect(page.getByRole('link',{name:'Practice Invariants and boundary cases'})).toHaveAttribute('href','#exercise/PSM-00-Q16');
  const result = await new AxeBuilder({page}).withTags(tags).analyze();
  expect(result.violations.map(issue => issue.id)).toEqual([]);
  await page.keyboard.press('Escape');
  await expect(laboratory.getByRole('button',{name:'Review Baseline · Form A'})).toBeFocused();
  await expect(laboratory.getByText(/Delayed transfer opens 2026-12-14/)).toBeVisible();
  await openPicker(page);
  await page.getByRole('tab',{name:'Principal Engineering',exact:true}).click();
  await expect(laboratory.getByText(/Baseline · Form A · 11 \/ 12/)).toBeVisible();

  await page.clock.setFixedTime(new Date('2026-12-14T08:00:00Z'));
  await page.reload();
  await laboratory.getByRole('button',{name:'Start Delayed transfer · Form B'}).click();
  await submitAnswers(page,'transfer',90);
  await expect(page.getByRole('heading',{name:'12 / 12 correct'})).toBeVisible();
  await page.keyboard.press('Escape');
  await page.getByRole('link',{name:'Progress',exact:true}).click();
  await expect(page.locator('#calibration-progress')).toContainText('Change across forms: +1 correct.');
  const download = page.waitForEvent('download');
  await page.getByRole('button',{name:'Export progress'}).click();
  const file = await (await download).path();
  const restored = await browser.newContext({baseURL});
  try {
    const receiver = await restored.newPage();
    await receiver.goto('/#progress');
    await receiver.locator('#import-file').setInputFiles(file);
    await expect(receiver.getByText('Calibration submissions · 2 new · 0 existing')).toBeVisible();
    await receiver.getByRole('button',{name:'Merge backup',exact:true}).click();
    await expect(receiver.locator('#calibration-progress')).toContainText('12 / 12');
  } finally {
    await restored.close();
  }
});

test('a repeated original is excluded and a failed delayed attempt stays visible after a new scenario passes',async ({page}) => {
  await page.clock.setFixedTime(dayZero);
  await page.goto('/#workspace');
  await openPicker(page);
  await page.getByRole('tab',{name:'Principal Engineering',exact:true}).click();
  await page.goto('/#exercise/PSM90-DIAG-CODING');
  await fillPrincipal(page,{verified:false});
  await page.goto('/#exercise/PSM90-DIAG-CODING');
  await expect(page.getByText(/You have seen this prompt before/)).toBeVisible();
  await fillPrincipal(page);
  await page.getByRole('link',{name:'Progress',exact:true}).click();
  await expect(page.getByText(/Repeated prompt/)).toBeVisible();

  await page.clock.setFixedTime(new Date('2026-12-08T08:00:00Z'));
  await page.reload();
  await page.getByRole('button',{name:'Retest '+coding}).click();
  await expect(page.getByText(/Assume extreme skew/)).toBeVisible();
  await fillPrincipal(page,{review:true,verified:false});
  await expect(page.getByRole('button',{name:'Retest '+coding})).toHaveCount(0);
  await page.clock.setFixedTime(new Date('2026-12-09T08:00:00Z'));
  await page.reload();
  await page.getByRole('button',{name:'Retest '+coding}).click();
  await expect(page.getByText(/Set usable memory/)).toBeVisible();
  await fillPrincipal(page,{review:true});
  await page.getByText('2 recorded review attempts',{exact:true}).click();
  await expect(page.getByText(/Needs further practice/)).toBeVisible();
  await expect(page.getByText(/day 1 · Passed/)).toBeVisible();
});

test('a completed defense can capture a reviewer assessment separately',async ({page}) => {
  await page.clock.setFixedTime(dayZero);
  await page.goto('/#workspace');
  await openPicker(page);
  await page.getByRole('tab',{name:'Principal Engineering',exact:true}).click();
  await page.goto('/#exercise/PSM90-CAPSTONE-6');
  await fillPrincipal(page);
  await page.getByRole('link',{name:'Progress',exact:true}).click();
  await page.getByRole('button',{name:'Record reviewer feedback'}).click();
  const dialog = page.getByRole('dialog',{name:'Record reviewer feedback'});
  for (const field of await dialog.locator('input[type=number]').all()) {
    await field.fill(await field.getAttribute('max'));
  }
  await dialog.getByLabel('Architecture and design / 20',{exact:true}).fill('12');
  await dialog.getByLabel('Observed evidence').fill('The candidate identified a possible rollback path.');
  await dialog.getByLabel('Action for the next defense').fill('Validate the rollback threshold against a burst of delayed events.');
  await dialog.getByRole('button',{name:'Save reviewer feedback'}).click();
  await expect(dialog).toBeHidden();
  await page.getByText('Engineer · 2026-12-07',{exact:true}).click();
  await expect(page.getByText('92 / 100 · Revision requested',{exact:true})).toBeVisible();
  await page.reload();
  await page.getByText('Engineer · 2026-12-07',{exact:true}).click();
  await expect(page.getByText(/Validate the rollback threshold/)).toBeVisible();
});
