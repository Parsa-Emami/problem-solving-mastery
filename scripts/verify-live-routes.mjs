import { chromium } from '@playwright/test';

const [address] = process.argv.slice(2);
if (!address) throw Error('Usage: verify-live-routes.mjs <pages-url>');
const base = new URL(address.endsWith('/') ? address : address+'/');
if (base.protocol !== 'https:') throw Error('Pages URL must use HTTPS.');

const browser = await chromium.launch({executablePath:process.env.MASTERY_TEST_CHROMIUM});
try {
  const page = await browser.newPage({reducedMotion:'reduce'});
  const errors = [];
  page.on('pageerror',error => errors.push(error.message));
  const routes = ['workspace','practice','roadmap','progress'];
  for (const route of routes) {
    await page.goto(new URL('#'+route,base).href);
    await page.locator('#'+route+' [data-legacy]').waitFor({state:'visible'});
  }
  await page.getByLabel('Curriculum track').selectOption('principal-90');
  for (const route of routes) {
    await page.goto(new URL('#'+route,base).href);
    await page.locator('#principal-'+route+' h1').waitFor({state:'visible'});
  }
  await page.goto(new URL('#calibration',base).href);
  await page.locator('#calibration').getByRole('heading',{name:'Calibration Lab'}).waitFor({state:'visible'});
  await page.goto(new URL('#exercise/PSM90-DIAG-CODING',base).href);
  await page.getByRole('dialog',{name:'Diagnostic · coding'}).waitFor({state:'visible'});
  await page.goto(new URL('#interview',base).href);
  for (const route of routes) {
    if (route !== 'workspace') await page.goto(new URL('#interview/'+route,base).href);
    await page.locator('#interview-'+route+' h1').waitFor({state:'visible'});
  }
  await page.goto(new URL('#interview/exercise/algorithm-1-1',base).href);
  await page.getByRole('dialog',{name:'Reverse words'}).waitFor({state:'visible'});
  if (errors.length) throw Error(errors.join('\n'));
  console.log('Verified four public routes across three curricula, Calibration Lab and exercise deep links at '+base.pathname);
} finally {
  await browser.close();
}
