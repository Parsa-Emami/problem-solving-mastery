import {openPicker} from './picker.mjs';
import AxeBuilder from '@axe-core/playwright';
import { expect,test } from '@playwright/test';

const scenario = 'Diagnostic · coding';
const evidence = 'Used a small exhaustive example to disprove the initial hypothesis.';
const exercise = '#exercise/PSM90-DIAG-CODING';

async function choosePrincipal(page) {
  await openPicker(page);
  await page.getByRole('tab',{name:'Principal Engineering',exact:true}).click();
}

async function submitEvidence(page,{review = false} = {}) {
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Minutes spent').fill('32');
  await dialog.getByLabel('Confidence before solving (0–100)').fill('78');
  await dialog.getByLabel('Confidence after solving (0–100)').fill('94');
  await dialog.getByLabel('Reasoning and evidence').fill(evidence);
  for (const field of await dialog.locator('fieldset input[type=number]').all()) {
    await field.fill(await field.getAttribute('max'));
  }
  await dialog.getByLabel('I verified the acceptance criteria with the evidence above.').check();
  await dialog.getByRole('button',{name:review ? 'Save delayed review' : 'Save Principal attempt'}).click();
  await expect(dialog).toBeHidden();
}

test('Principal budgets constrain Stretch and the original track remains selectable',async ({page}) => {
  await page.goto('/#practice');
  await choosePrincipal(page);
  const budget = page.getByLabel('Study budget');
  const results = page.locator('#principal-practice [role=status]');
  for (const [hours,count] of [[15,96],[25,108],[35,120]]) {
    await budget.selectOption(String(hours));
    await expect(results).toContainText(count+' exercises');
  }
  await page.getByRole('combobox',{name:'Domain',exact:true}).selectOption('database');
  await page.getByRole('searchbox',{name:'Search exercises'}).fill('query plan');
  await expect(page.getByText('Read a PostgreSQL query plan',{exact:true})).toBeVisible();
  await page.getByRole('link',{name:'Roadmap',exact:true}).click();
  await page.getByLabel('Calendar view').selectOption('day');
  await expect(page.getByText('Day 90',{exact:true}).first()).toBeVisible();
  await page.reload();
  await expect(budget).toHaveValue('35');
  await openPicker(page);
  await page.getByRole('tab',{name:'Problem Solving & Algorithms',exact:true}).click();
  await expect(page.getByRole('heading',{name:'Roadmap'})).toBeVisible();
});

test('direct exercises distinguish assisted drafts, independent evidence and delayed retests',async ({page}) => {
  await page.clock.setFixedTime(new Date('2026-12-06T08:00:00Z'));
  await page.goto('/'+exercise);
  let dialog = page.getByRole('dialog',{name:scenario});
  await expect(dialog).toBeVisible();
  await submitEvidence(page);
  await page.goto('/#exercise/PSM90-DIAG-DEBUGGING');
  dialog = page.getByRole('dialog',{name:'Diagnostic · debugging'});
  await dialog.getByRole('button',{name:'Reveal hint 1 of 3'}).click();
  await page.keyboard.press('Escape');
  await page.goto('/#exercise/PSM90-DIAG-DEBUGGING');
  await expect(dialog.getByLabel('I used a reference or other help.')).toBeChecked();
  await submitEvidence(page);
  await page.getByRole('link',{name:'Progress',exact:true}).click();
  await expect(page.getByText(/100\/100 · Aided/)).toBeVisible();
  await expect(page.getByRole('button',{name:'Retest '+scenario})).toHaveCount(0);
  await page.clock.setFixedTime(new Date('2026-12-07T08:00:00Z'));
  await page.goto('/'+exercise);
  await page.keyboard.press('Escape');
  await page.getByRole('link',{name:'Progress',exact:true}).click();
  await page.getByRole('button',{name:'Retest '+scenario}).click();
  await expect(page.getByRole('heading',{name:'Changed constraint'})).toBeVisible();
  await submitEvidence(page,{review:true});
  await expect(page.getByRole('button',{name:'Retest '+scenario})).toHaveCount(0);
  await expect(page.locator('.principal-metrics div').filter({hasText:'Retention score'})).toContainText('1 / 100');
});

test('workspace notes, decisions and artifacts survive export, preview and import',async ({browser,baseURL,page}) => {
  await page.goto('/#workspace');
  await choosePrincipal(page);
  await page.getByRole('button',{name:'Edit workspace notes'}).click();
  await page.getByLabel('Notes',{exact:true}).fill('Preserve <b>literal markup</b>.');
  await page.getByRole('button',{name:'Save notes'}).click();
  await expect(page.getByText('Preserve <b>literal markup</b>.')).toBeVisible();
  await page.getByRole('button',{name:'New decision',exact:true}).click();
  await page.getByLabel('Decision',{exact:true}).fill('Keep ranking independent of settlement');
  await page.getByLabel('Context',{exact:true}).fill('One synthetic tournament');
  await page.getByLabel('Revisit trigger').fill('Database reads exceed the measured budget');
  await page.getByRole('button',{name:'Save decision'}).click();
  await page.getByRole('button',{name:'New design artifact'}).click();
  await page.getByLabel('Artifact title').fill('ADR 001 · settlement');
  await page.getByLabel('Artifact content').fill(evidence);
  await page.getByText('Five ADRs with alternatives and reversal criteria',{exact:true}).click();
  await page.getByLabel('This artifact includes reproducible verification evidence.').check();
  await page.getByRole('button',{name:'Save artifact'}).click();
  await expect(page.getByText('ADR 001 · settlement',{exact:true})).toBeVisible();
  await page.getByRole('link',{name:'Progress',exact:true}).click();
  await expect(page.getByText('Five ADRs with alternatives and reversal criteria · 1 / 5 verified',{exact:true})).toBeVisible();
  const download = page.waitForEvent('download');
  await page.getByRole('button',{name:'Export progress'}).click();
  const file = await (await download).path();

  const context = await browser.newContext({baseURL});
  try {
    const other = await context.newPage();
    await other.goto('/#progress');
    await other.locator('#import-file').setInputFiles(file);
    await expect(other.getByRole('dialog',{name:'Preview backup merge'})).toBeVisible();
    await expect(other.getByText('Artifacts · 1 new · 0 existing')).toBeVisible();
    await other.getByRole('button',{name:'Cancel merge'}).click();
    await openPicker(other);
    await expect(other.getByRole('tab',{name:'Problem Solving & Algorithms'})).toHaveAttribute('aria-selected','true');
    await other.locator('#import-file').setInputFiles(file);
    await other.getByRole('button',{name:'Merge backup',exact:true}).click();
    await expect(other.getByText('Backup merged into your progress.')).toBeVisible();
    await other.getByRole('link',{name:'Workspace',exact:true}).click();
    await expect(other.getByText('ADR 001 · settlement',{exact:true})).toBeVisible();
    await expect(other.getByText('Keep ranking independent of settlement',{exact:true})).toBeVisible();
  } finally {
    await context.close();
  }
});

test('Principal routes reflow and pass axe with keyboard dialog focus return',async ({page}) => {
  await page.goto('/#workspace');
  await choosePrincipal(page);
  const tags = ['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa'];
  for (const width of [320,768,1440]) {
    await page.setViewportSize({width,height:900});
    for (const route of ['workspace','practice','roadmap','progress']) {
      await page.goto('/#'+route);
      await expect(page.locator('#principal-'+route)).toBeVisible();
      const [documentWidth,viewport] = await page.evaluate(() => [document.documentElement.scrollWidth,innerWidth]);
      expect(documentWidth,route+' at '+width).toBeLessThanOrEqual(viewport);
      if (width === 320) {
        const result = await new AxeBuilder({page}).withTags(tags).analyze();
        expect(result.violations.map(item => [item.id,item.nodes.map(node => node.target)])).toEqual([]);
      }
    }
  }
  await page.goto('/#practice');
  const trigger = page.getByRole('button',{name:'Open '+scenario,exact:true});
  await trigger.focus();
  await page.keyboard.press('Enter');
  const dialog = page.getByRole('dialog',{name:scenario});
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('button',{name:'Close dialog'})).toBeFocused();
  const result = await new AxeBuilder({page}).withTags(tags).analyze();
  expect(result.violations.map(item => [item.id,item.nodes.map(node => node.target)])).toEqual([]);
  await page.keyboard.press('Escape');
  await expect(trigger).toBeFocused();
});
