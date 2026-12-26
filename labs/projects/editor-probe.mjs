import { chromium, expect } from '@playwright/test';

const [port, mode] = process.argv.slice(2);
if(!/^\d+$/.test(port)||!['abort','race'].includes(mode)) throw Error('Use test_editor.py');
const browser=await chromium.launch({executablePath:process.env.MASTERY_TEST_CHROMIUM});
try{
  const context=await browser.newContext();
  const a=await context.newPage(), b=await context.newPage();
  for(const tab of [a,b]){
    await tab.goto('http://127.0.0.1:'+port+'/fieldwork-editor.html');
    await expect(tab.locator('#draft')).toHaveText('D/4 · Blue');
  }
  await b.locator('#title').fill('Red');
  await a.locator(mode==='abort'?'#abort':'#save').click();
  await expect(a.locator('#notice')).toHaveText(mode==='abort'?/^Aborted/:/^Saved locally/);
  await b.locator('#save').click();
  await expect(b.locator('#notice')).toHaveText(mode==='abort'?/^Saved locally/:/^Conflict/);
  await a.close();
  await b.reload();
  const color=mode==='abort'?'Red':'Green';
  await expect(b.locator('#draft')).toHaveText('D/5 · '+color);
  await expect(b.locator('#queue')).toHaveText('D/5 · '+color+' · pending');
  await expect(b.locator('#copies')).toHaveText(mode==='abort'?'Empty':'Base 4 · Red');
}finally{
  await browser.close();
}
