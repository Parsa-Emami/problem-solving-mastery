import {openPicker} from './picker.mjs';
import {test,expect} from '@playwright/test';
import {ids} from '../../site/data/workshop/engine/registry.mjs';

const studio=async page=>{
  const app=await page.locator('script[src$="/app.mjs"]').evaluate(el=>el.src);
  expect(new URL(app).pathname).toMatch(/\/assets\/[0-9a-f]{16}\/app\.mjs$/);
  return new URL('studio.html',app).href;
};

test.beforeEach(async({page})=>page.setViewportSize({width:320,height:820}));

test('all twelve course tabs keep a versioned link to their own studio track',async({page})=>{
  await page.goto('/#mastery/workspace');
  const target=await studio(page);
  await openPicker(page);
  const tabs=page.getByRole('tab');
  await expect(tabs).toHaveCount(12);
  const entry=page.getByRole('link',{name:'Open coding studio',exact:true});
  for(const tab of await tabs.all()){
    const key=await tab.getAttribute('data-curriculum');
    await tab.click();
    await expect(tab).toHaveAttribute('aria-selected','true');
    await expect(entry).toBeVisible();
    await expect(entry).toHaveJSProperty('href',target+'?track='+(key==='interview-90'?'interview':key));
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),key).toBe(true);
  }
});

test('all forty cases and their independent briefs share the same studio destination',async({page})=>{
  test.setTimeout(60000);
  await page.goto('/#academy/europe/field');
  const target=await studio(page);
  const field=page.getByRole('link',{name:'Open project in studio',exact:true});
  for(const key of ids){
    await page.goto('/#academy/europe/field/'+key);
    await expect(field).toHaveJSProperty('href',target+'?area='+key);
    await expect(field).toBeVisible();
  }
  await page.getByRole('link',{name:'Practice without answers',exact:true}).click();
  const entry=page.getByRole('link',{name:'تمرین در محیط کدنویسی',exact:true});
  for(const key of ids){
    await page.evaluate(id=>{location.hash=id;},key);
    await expect(entry).toHaveJSProperty('href',target+'?area='+key);
    await expect(entry).toBeVisible();
  }
});
