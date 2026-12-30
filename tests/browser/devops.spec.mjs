import {openPicker} from './picker.mjs';
import { expect,test } from '@playwright/test';

test('DevOps is lazy, can save evidence, and persists pace across reloads',async ({page}) => {
  const requests = [];
  page.on('request',request => requests.push(request.url()));
  await page.goto('/#principal/workspace');
  await expect(page.getByRole('heading',{name:'Principal Engineering',exact:true})).toBeVisible();
  expect(requests.some(url => url.endsWith('/data/devops/index.mjs'))).toBe(false);
  await openPicker(page);
  await page.getByRole('tab',{name:'Principal Engineering',exact:true}).focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('tab',{name:'DevOps & Reliability',selected:true})).toBeFocused();
  await expect(page.getByRole('heading',{name:'DevOps & Reliability',exact:true})).toBeVisible();
  expect(requests.some(url => url.endsWith('/data/devops/index.mjs'))).toBe(true);
  await page.locator('#devops-workspace').getByLabel('Daily pace').selectOption('essential');
  await page.getByRole('button',{name:'Save plan'}).click();
  await page.getByRole('button',{name:'Open next lab'}).click();
  await expect(page).toHaveURL(/#devops\/exercise\/DEVOPS-01$/);
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await dialog.getByRole('button',{name:'Record completion'}).click();
  await expect(dialog.getByRole('status')).toContainText('12');
  await dialog.getByRole('textbox').fill('Verified Ubuntu, Git and Python versions in the disposable lab.');
  await dialog.getByRole('button',{name:'Record completion'}).click();
  await expect(dialog).not.toBeVisible();
  await page.goto('/#devops/progress');
  await expect(page.locator('#devops-progress')).toContainText('1 / 60 days');
  await page.reload();
  await expect(page.locator('#devops-progress')).toContainText('1 / 60 days');
  await page.goto('/#devops/workspace');
  await expect(page.getByLabel('Daily pace')).toHaveValue('essential');
});

test('all 60 days are discoverable and phase gates require the associated work',async ({page}) => {
  await page.goto('/#devops/practice');
  await expect(page.locator('#devops-practice .devops-list > li')).toHaveCount(60);
  await page.getByLabel('Search labs').fill('DEVOPS-60');
  await expect(page.locator('#devops-practice .devops-list > li')).toHaveCount(1);
  await expect(page.getByRole('link',{name:'Open day 60'})).toBeVisible();
  await page.goto('/#devops/roadmap');
  await expect(page.locator('#devops-roadmap .progress-card')).toHaveCount(10);
  await page.getByRole('button',{name:'Record phase 1',exact:true}).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('textbox').fill('The practice evidence is not complete yet.');
  await dialog.getByRole('button',{name:'Record gate evidence'}).click();
  await expect(dialog.getByRole('status')).toContainText('First record');
});
