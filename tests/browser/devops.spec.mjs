import { expect,test } from '@playwright/test';

test('DevOps is lazy, can save evidence, and persists pace across reloads',async ({page}) => {
  const requests = [];
  page.on('request',request => requests.push(request.url()));
  await page.goto('/#principal/workspace');
  await expect(page.getByRole('heading',{name:'Principal 90',exact:true})).toBeVisible();
  expect(requests.some(url => url.endsWith('/data/devops/index.mjs'))).toBe(false);
  await page.getByRole('tab',{name:'Principal 90',exact:true}).focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('tab',{name:'DevOps 60',selected:true})).toBeFocused();
  await expect(page.getByRole('heading',{name:'DevOps 60',exact:true})).toBeVisible();
  expect(requests.some(url => url.endsWith('/data/devops/index.mjs'))).toBe(true);
  await page.locator('#devops-workspace').getByLabel('زمان روزانه').selectOption('essential');
  await page.getByRole('button',{name:'ذخیره برنامه'}).click();
  await page.getByRole('button',{name:'Open next lab'}).click();
  await expect(page).toHaveURL(/#devops\/exercise\/DEVOPS-01$/);
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await dialog.getByRole('button',{name:'Record completion'}).click();
  await expect(dialog.getByRole('status')).toContainText('۱۲');
  await dialog.getByRole('textbox').fill('Verified Ubuntu, Git and Python versions in the disposable lab.');
  await dialog.getByRole('button',{name:'Record completion'}).click();
  await expect(dialog).not.toBeVisible();
  await page.goto('/#devops/progress');
  await expect(page.locator('#devops-progress')).toContainText('1 / ۶۰ روز');
  await page.reload();
  await expect(page.locator('#devops-progress')).toContainText('1 / ۶۰ روز');
  await page.goto('/#devops/workspace');
  await expect(page.getByLabel('زمان روزانه')).toHaveValue('essential');
});

test('all 60 days are discoverable and phase gates require the associated work',async ({page}) => {
  await page.goto('/#devops/practice');
  await expect(page.locator('#devops-practice .devops-list > li')).toHaveCount(60);
  await page.getByLabel('جست‌وجوی تمرین').fill('DEVOPS-60');
  await expect(page.locator('#devops-practice .devops-list > li')).toHaveCount(1);
  await expect(page.getByRole('link',{name:'باز کردن روز 60'})).toBeVisible();
  await page.goto('/#devops/roadmap');
  await expect(page.locator('#devops-roadmap .progress-card')).toHaveCount(10);
  await page.getByRole('button',{name:'ثبت شواهد مرحله 1',exact:true}).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('textbox').fill('The practice evidence is not complete yet.');
  await dialog.getByRole('button',{name:'Record gate evidence'}).click();
  await expect(dialog.getByRole('status')).toContainText('ابتدا');
});
