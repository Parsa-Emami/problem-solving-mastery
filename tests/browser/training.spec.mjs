import AxeBuilder from '@axe-core/playwright';
import { expect,test } from '@playwright/test';

const baseline = 'The last available seat';
const evidence = 'Compared row-level locking with a uniqueness constraint and checked concurrent requests.';

async function completeExercise(page,notes=evidence) {
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('spinbutton',{name:'Minutes spent'}).fill('15');
  await dialog.getByRole('textbox',{name:'Evidence and mistakes'}).fill(notes);
  for (const input of await dialog.locator('input[name^="score"]').all()) await input.fill(await input.getAttribute('max'));
  await dialog.getByRole('checkbox',{name:'I verified the acceptance criteria.'}).check();
  await dialog.getByRole('button',{name:'Save completed attempt'}).click();
  return dialog;
}

test('first exercise preserves its draft and timer and advances after saving',async ({page}) => {
  const errors = [];
  page.on('pageerror',error => errors.push(error.message));
  await page.goto('/');
  await expect(page.getByRole('heading',{name:'Problem Solving & Algorithms',exact:true})).toBeVisible();
  await page.getByRole('button',{name:'Start baseline'}).click();
  const dialog = page.getByRole('dialog',{name:baseline});
  await expect(dialog.getByText('PSM-00-Q01 / Debugging')).toBeVisible();
  await dialog.getByRole('button',{name:'Start timer'}).click();
  await dialog.getByRole('textbox',{name:'Evidence and mistakes'}).fill(evidence);
  await page.keyboard.press('Escape');
  await expect(dialog).not.toBeVisible();
  await page.reload();
  await page.getByRole('button',{name:'Resume draft'}).click();
  await expect(dialog.getByRole('button',{name:'Pause',exact:true})).toBeVisible();
  await expect(dialog.getByRole('textbox',{name:'Evidence and mistakes'})).toHaveValue(evidence);
  await completeExercise(page);
  await expect(dialog).not.toBeVisible();
  await expect(page.getByText('1 / 30 independent prompts')).toBeVisible();
  await expect(page.locator('#next-id')).toHaveText('PSM-00-Q02');
  await page.getByRole('link',{name:'Progress',exact:true}).click();
  await expect(page.getByText(/1 qualifying independent attempts/)).toBeVisible();
  expect(errors).toEqual([]);
});

test('diagnostic day validates its prerequisites and a backup restores progress in a separate device',async ({page,browser,baseURL}) => {
  await page.goto('/#exercise/day-001');
  const day = await completeExercise(page);
  await expect(day.getByRole('alert')).toContainText('Complete the linked diagnostic prompts first');
  await page.goto('/#exercise/PSM-00-Q01');
  const first = page.getByRole('dialog',{name:baseline});
  await expect(first).toBeVisible();
  await completeExercise(page,'An evidence note with literal <strong>markup</strong> remains plain text.');
  await expect(first).not.toBeVisible();
  await page.getByRole('link',{name:'Progress',exact:true}).click();
  const download = page.waitForEvent('download');
  await page.getByRole('button',{name:'Export progress'}).click();
  const path = await (await download).path();

  const device = await browser.newContext({baseURL});
  try {
    const other = await device.newPage();
    await other.goto('/#progress');
    await other.locator('#import-file').setInputFiles(path);
    await other.getByRole('button',{name:'Merge backup',exact:true}).click();
    await expect(other.getByText('Backup merged into your progress.')).toBeVisible();
    await other.getByRole('button',{name:/Details The last available seat/}).click();
    await expect(other.getByRole('textbox',{name:'Evidence and mistakes'})).toHaveValue('An evidence note with literal <strong>markup</strong> remains plain text.');
  } finally {
    await device.close();
  }
});

test('library search, assessments, phase browsing and shareable exercises',async ({page}) => {
  await page.goto('/#practice');
  await expect(page.locator('#practice-count')).toContainText('198 exercises');
  await page.getByRole('button',{name:'Next',exact:true}).click();
  await expect(page.locator('#practice-count')).toContainText('13–24');
  await page.getByLabel('Search exercises').fill('psm-00-q01');
  await expect(page.locator('#practice-count')).toContainText('1 exercise');
  await page.getByRole('button',{name:'Open '+baseline}).click();
  await expect(page.getByRole('dialog',{name:baseline})).toBeVisible();
  await page.keyboard.press('Escape');
  await page.getByRole('button',{name:'Clear filters'}).click();
  await page.getByLabel('Exercise type').selectOption('monthly');
  await expect(page.locator('#practice-count')).toContainText('6 exercises');
  await page.getByLabel('Exercise type').selectOption('interview');
  await expect(page.locator('#practice-count')).toContainText('12 exercises');
  await page.getByRole('link',{name:'Roadmap',exact:true}).click();
  await page.getByText('Data Structures',{exact:true}).click();
  await page.locator('details[data-phase="PSM-04"]').getByRole('button',{name:'Browse phase exercises',exact:true}).click();
  await expect(page.getByRole('combobox',{name:'Phase',exact:true})).toHaveValue('4');
  await expect(page.locator('#practice-count')).toContainText('14 exercises');
});

test('review evidence is saved and an overdue item cannot be cleared repeatedly on one day',async ({page}) => {
  await page.clock.setFixedTime(new Date('2026-12-10T08:00:00Z'));
  await page.addInitScript(() => {
    if (localStorage.getItem('problem-solving-mastery.progress.v1')) return;
    localStorage.setItem('problem-solving-mastery.progress.v1',JSON.stringify({
      version:1,gates:{},reviews:{},attempts:{'PSM-00-Q01':{
        date:'2026-11-29',updatedAt:1,completed:true,accepted:true,help:'none',minutes:15,rubric:[10,15,20,20,10,10,10,5],notes:'Original evidence',
      }},
    }));
  });
  await page.goto('/#reviews');
  await page.getByRole('button',{name:/Retest The last available seat/}).click();
  await page.getByRole('textbox',{name:'Retest evidence'}).fill('I correctly identified two independent ways to test the invariant.');
  await page.getByRole('combobox',{name:'Result',exact:true}).selectOption('recalled');
  await page.getByRole('button',{name:'Save review',exact:true}).click();
  await expect(page.getByText('Your review queue is clear.')).toBeVisible();
  await page.clock.setFixedTime(new Date('2026-12-11T08:00:00Z'));
  await page.reload();
  await expect(page.getByRole('button',{name:/Retest The last available seat/})).toBeVisible();
});

test('mobile layouts, dashboard, progress and the workbench meet scoped automated accessibility checks',async ({page}) => {
  await page.setViewportSize({width:320,height:800});
  for (const route of ['workspace','practice','roadmap','progress']) {
    await page.goto('/#'+route);
    await expect(page.locator('#'+route)).toBeVisible();
    const dimensions = await page.evaluate(() => [document.documentElement.scrollWidth,innerWidth]);
    expect(dimensions[0]).toBeLessThanOrEqual(dimensions[1]);
    const results = await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']).analyze();
    expect(results.violations.map(({id,nodes}) => ({id,targets:nodes.map(node => node.target)}))).toEqual([]);
  }
  await page.goto('/#exercise/PSM-00-Q01');
  await expect(page.getByRole('dialog',{name:baseline})).toBeVisible();
  const results = await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']).analyze();
  expect(results.violations.map(({id,nodes}) => ({id,targets:nodes.map(node => node.target)}))).toEqual([]);
});

test('the published curriculum remains reachable with JavaScript disabled',async ({browser,baseURL}) => {
  const context = await browser.newContext({baseURL,javaScriptEnabled:false});
  try {
    const page = await context.newPage();
    await page.goto('/');
    await expect(page.getByRole('link',{name:'daily archive',exact:true})).toBeVisible();
    await expect(page.getByRole('link',{name:'daily archive',exact:true})).toHaveAttribute('href',/github.com.*\/tree\/main\/daily/);
  } finally {
    await context.close();
  }
});

test('a revealed hint survives closing and makes the existing draft assisted',async ({page}) => {
  await page.goto('/#exercise/day-008');
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('button',{name:'Reveal hint 1 of 4'}).click();
  await page.keyboard.press('Escape');
  await page.goto('/#exercise/day-008');
  const help = dialog.getByRole('combobox',{name:'Help used'});
  await expect(help).toHaveValue('hint1');
  await expect(help.locator('option[value="none"]')).toBeDisabled();
  await completeExercise(page);
  await expect(dialog).not.toBeVisible();
  await page.getByRole('link',{name:'Progress',exact:true}).click();
  await expect(page.getByText(/0 qualifying independent attempts/)).toBeVisible();
});
