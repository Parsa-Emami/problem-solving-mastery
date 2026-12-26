// A reset can reuse an old revision number without making old tabs current.
import {chromium, expect} from '@playwright/test';

const [port] = process.argv.slice(2);
if (!/^\d+$/.test(port) || Number(port) < 1 || Number(port) > 65535) throw Error('Use test_platform.py');
const url = 'http://127.0.0.1:' + port + '/fieldwork-editor.html';
const browser = await chromium.launch({executablePath: process.env.MASTERY_TEST_CHROMIUM});
try {
  const context = await browser.newContext();
  const stale = await context.newPage();
  const current = await context.newPage();
  for (const page of [stale, current]) {
    await page.goto(url);
    await expect(page.locator('#draft')).toHaveText('D/4 · Blue');
  }
  await stale.locator('#title').fill('Copper');
  await current.locator('#save').click();
  await expect(current.locator('#queue')).toHaveText('D/5 · Green · pending');
  current.once('dialog', dialog => dialog.accept());
  await current.locator('#reset').click();
  await expect(current.locator('#notice')).toHaveText(/^Draft D reset/);
  await expect(current.locator('#draft')).toHaveText('D/4 · Blue');
  await expect(current.locator('#queue')).toHaveText('Empty');

  await stale.locator('#save').click();
  await expect(stale.locator('#notice')).toHaveText(/^Conflict/);
  await expect(stale.locator('#copies')).toHaveText('Base 4 · Copper');
  await expect(stale.locator('#draft')).toHaveText('D/4 · Blue');
  await expect(stale.locator('#queue')).toHaveText('Empty');
  await stale.locator('#merge').click();
  await expect(stale.locator('#notice')).toHaveText(/^Base updated/);
  await stale.locator('#title').fill('Blue and Copper');
  await stale.locator('#save').click();
  await expect(stale.locator('#notice')).toHaveText(/^Saved locally at revision 5/);
  await stale.locator('#title').fill('Cobalt');
  await stale.locator('#save').click();
  await expect(stale.locator('#notice')).toHaveText(/^Saved locally at revision 6/);
  await stale.close();
  await current.close();

  const witness = await context.newPage();
  await witness.goto(url);
  await expect(witness.locator('#draft')).toHaveText('D/6 · Cobalt');
  await expect(witness.locator('#queue')).toHaveText('D/5 · Blue and Copper · pending\nD/6 · Cobalt · pending');
  await expect(witness.locator('#copies')).toHaveText('Base 4 · Copper');
} finally {
  await browser.close();
}
