import AxeBuilder from '@axe-core/playwright';
import { expect,test } from '@playwright/test';

test('network lab has two lesson levels and related DevOps deep links',async ({page}) => {
  await page.goto('/#devops/workspace');
  await page.getByRole('link',{name:'Networking Lab',exact:true}).click();
  await expect(page).toHaveURL(/#devops\/network$/);
  await expect(page.getByRole('heading',{name:'Networking Lab · DevOps 60',level:1})).toBeVisible();
  await expect(page.locator('#devops-roadmap .devops-list > li')).toHaveCount(14);
  await page.getByRole('link',{name:'Open NET-06',exact:true}).click();
  await expect(page).toHaveURL(/#devops\/network\/NET-06$/);
  const roadmap = page.locator('#devops-roadmap');
  await expect(roadmap.locator('details')).not.toHaveAttribute('open');
  await roadmap.locator('summary').click();
  await expect(roadmap.locator('details')).toHaveAttribute('open');
  await roadmap.getByRole('link',{name:'Day 10',exact:true}).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await expect(page.getByRole('dialog').getByRole('link',{name:/NET-06/})).toBeVisible();
  await page.getByRole('dialog').getByRole('link',{name:/NET-06/}).click();
  await expect(page.getByRole('dialog')).not.toBeVisible();
  await expect(page).toHaveURL(/#devops\/network\/NET-06$/);
});

test('network evidence persists, is included in the backup, and reflows on a phone',async ({page}) => {
  await page.setViewportSize({width:320,height:900});
  await page.goto('/#devops/network/NET-01');
  const title = page.getByRole('heading',{name:'From process to packet on Linux',level:1});
  await expect(title).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  const axe = await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze();
  expect(axe.violations.map(issue => issue.id)).toEqual([]);
  await page.getByRole('button',{name:'Record network evidence'}).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('textbox').fill('Loopback bind was observed with ss; TCP was refused on the unused test socket.');
  await dialog.getByRole('button',{name:'Record completion'}).click();
  await expect(dialog).not.toBeVisible();
  await page.reload();
  await expect(page.getByRole('button',{name:'Review network evidence'})).toBeVisible();
  await page.goto('/#devops/progress');
  await expect(page.getByRole('link',{name:'1 / 14 networking lessons with evidence'})).toBeVisible();
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button',{name:'Export progress'}).click();
  const download = await downloadPromise;
  const {readFile} = await import('node:fs/promises');
  const data = JSON.parse(await readFile(await download.path(),'utf8'));
  expect(data.devops.network['NET-01'].complete).toBe(true);
  expect(data.devops.days).toEqual({});
});
