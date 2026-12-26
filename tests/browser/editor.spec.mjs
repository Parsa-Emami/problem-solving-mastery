import {test,expect} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const press=(page,name)=>page.getByRole('button',{name,exact:true}).click();
const compact=async page=>expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
async function snapshot(page,draft,queue='Empty',copies='Empty'){
  await expect(page.locator('#draft')).toHaveText(draft);
  await expect(page.locator('#queue')).toHaveText(queue);
  await expect(page.locator('#copies')).toHaveText(copies);
  await compact(page);
}

test.beforeEach(async({page})=>{
  await page.setViewportSize({width:320,height:800});
  await page.goto('./');
  const url=await page.evaluate(()=>new URL('fieldwork-editor.html',document.querySelector('script[type=module]').src).href);
  await page.goto(url);
  await snapshot(page,'D/4 · Blue');
});

async function redTab(page){
  const opened=page.context().waitForEvent('page');
  await page.getByRole('link',{name:'open a second tab'}).click();
  const red=await opened;
  await snapshot(red,'D/4 · Blue');
  await red.getByLabel('Proposed title').fill('Red');
  return red;
}

test('a stale tab saves its conflict separately, then merges from the observed revision',async({page})=>{
  const red=await redTab(page);
  await press(page,'Save');
  await expect(page.getByRole('status')).toContainText('Saved locally at revision 5. Delivery pending.');
  await expect(page.locator('#log li')).toHaveText([
    'Read D/4 in readwrite transaction','Draft request succeeded',
    'Outbox request succeeded · D/5','Transaction complete'
  ]);
  await press(red,'Save');
  await expect(red.getByRole('status')).toContainText('Conflict copy retained');
  await expect(red.getByLabel('Proposed title')).toHaveValue('Red');
  await red.reload();
  await snapshot(red,'D/5 · Green','D/5 · Green · pending','Base 4 · Red');
  await press(page,'Reopen database');
  await snapshot(page,'D/5 · Green','D/5 · Green · pending','Base 4 · Red');
  const report=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']).analyze();
  expect(report.violations.map(v=>v.id)).toEqual([]);
  await red.getByLabel('Proposed title').fill('Red + Green');
  await press(red,'Save');
  await expect(red.getByRole('status')).toContainText('Saved locally at revision 6.');
  await page.reload();
  await snapshot(page,'D/6 · Red + Green','D/5 · Green · pending\nD/6 · Red + Green · pending','Base 4 · Red');
});

test('aborting after draft success leaves the next revision available to the other tab',async({page})=>{
  const red=await redTab(page);
  await press(page,'Force abort');
  await expect(page.getByRole('status')).toContainText('Neither write committed');
  await expect(page.locator('#log li')).toHaveText([
    'Read D/4 in readwrite transaction','Draft request succeeded','Transaction aborted'
  ]);
  await page.reload();
  await snapshot(page,'D/4 · Blue');
  await press(red,'Save');
  await snapshot(red,'D/5 · Red','D/5 · Red · pending');
  await press(page,'Reopen database');
  await snapshot(page,'D/5 · Red','D/5 · Red · pending');
  await expect(page.locator('#base')).toHaveText('base revision 4');
  await press(page,'Use latest as merge base');
  await expect(page.locator('#base')).toHaveText('base revision 5');
  await expect(page.getByLabel('Proposed title')).toHaveValue('Green');
});

test('concurrent writes have one winner and keep the other proposal recoverable',async({page})=>{
  const red=await redTab(page);
  await Promise.all([press(page,'Save'),press(red,'Save')]);
  for(const tab of [page,red])await expect(tab.getByRole('status')).toHaveText(/^(Saved locally|Conflict copy retained)/);
  await page.reload();
  await expect(page.locator('#draft')).toHaveText(/^D\/5 · (Red|Green)$/);
  const winner=(await page.locator('#draft').innerText()).split(' · ')[1];
  await snapshot(page,'D/5 · '+winner,'D/5 · '+winner+' · pending','Base 4 · '+(winner==='Green'?'Red':'Green'));
});

// Inspect the actual object stores independently of the editor's filtered UI.
const records=(page,seed=false)=>page.evaluate(write=>new Promise((resolve,reject)=>{
  const open=indexedDB.open('mastery:fieldwork:editor');
  open.onerror=()=>reject(open.error);
  open.onsuccess=()=>{
    const db=open.result;
    const tx=db.transaction(['drafts','outbox','conflicts'],write?'readwrite':'readonly');
    const drafts=tx.objectStore('drafts'),outbox=tx.objectStore('outbox'),conflicts=tx.objectStore('conflicts');
    if(write){
      drafts.add({title:'Other'},'X');
      outbox.add({key:'X/1',doc:'X'});
      conflicts.add({doc:'X',title:'Keep'});
    }
    const reads=[drafts.get('X'),drafts.get('D'),outbox.getAll(),conflicts.getAll()];
    tx.oncomplete=()=>resolve(reads.map(req=>req.result));
    tx.onabort=()=>reject(tx.error);
    db.close();
  };
}),seed);

test('reset scopes deletion to D and rejects a stale tab even after revision numbers repeat',async({page})=>{
  const red=await redTab(page);
  const before=await records(page,true);
  await press(page,'Save');
  await snapshot(page,'D/5 · Green','D/5 · Green · pending');
  await press(red,'Save');
  await snapshot(red,'D/5 · Green','D/5 · Green · pending','Base 4 · Red');
  page.once('dialog',dialog=>dialog.accept());
  await press(page,'Reset draft D');
  await snapshot(page,'D/4 · Blue');
  expect(await records(page)).toEqual([before[0],{...before[1],run:before[1].run+1},before[2],before[3]]);
  await red.getByLabel('Proposed title').fill('x'.repeat(100));
  await press(red,'Save');
  await snapshot(red,'D/4 · Blue','Empty','Base 4 · '+'x'.repeat(100));
  await page.reload();
  await snapshot(page,'D/4 · Blue','Empty','Base 4 · '+'x'.repeat(100));
});
