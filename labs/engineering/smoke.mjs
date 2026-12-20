import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { readFile,writeFile,unlink } from 'node:fs/promises';
import { join } from 'node:path';

const root = process.argv[2];
const hold = join(root,'storage/framework/lab-hold');
const browser = await chromium.launch({executablePath:process.env.MASTERY_TEST_CHROMIUM});
try {
  const page = await browser.newPage({viewport:{width:360,height:760}});
  const operations = [];
  page.on('request',r => { if (r.method() === 'POST') operations.push(r.postDataJSON().operation); });
  await page.goto('http://127.0.0.1:8196/');
  await page.getByLabel('Seats').fill('3');
  await writeFile(hold,'Hold new reservations',{flag:'wx'});
  try {
    await page.getByRole('button',{name:'Reserve'}).click();
    await page.getByRole('status').filter({hasText:'No confirmation'}).waitFor({timeout:10000});
    assert.match(await readFile(join(root,'storage/logs/laravel.log'),'utf8'),/lab.reserve.hold/);
  } finally {
    await unlink(hold);
  }
  await page.getByRole('button',{name:'Retry'}).click();
  await page.getByRole('status').filter({hasText:'Reserved 3 seats'}).waitFor({timeout:10000});
  assert.equal(operations.length,2);
  assert.ok(operations[0] && operations[0] === operations[1]);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth),true);
  await page.reload();
  await page.getByLabel('Seats').fill('4');
  await page.getByRole('button',{name:'Reserve'}).click();
  await page.getByRole('status').filter({hasText:'Insufficient seats'}).waitFor({timeout:10000});
  assert.equal(await page.getByLabel('Seats').isEnabled(),true);
  assert.notEqual(operations[1],operations[2]);
  await page.getByLabel('Seats').fill('1');
  await page.getByRole('button',{name:'Reserve'}).click();
  await page.getByRole('status').filter({hasText:'Reserved 1 seat'}).waitFor({timeout:10000});
  assert.notEqual(operations[2],operations[3]);
  console.log('PASS · Capacity refusal, editable quantity and new operation after correction');
  console.log('PASS · Laravel + React · 503, log, rollback, same operation and receipt');
} finally { await browser.close(); }
