import {test,expect} from '@playwright/test';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';

// Exercise actual browser cross-origin window messaging. Intercept both hosts
// with local build files and a synthetic examiner. No sign-in or network.
test('public editor sends source only to its linked private window and receives a score',async({page,context})=>{
  const campus='https://parsa-emami.github.io';
  const grader='https://mastery-lab-parsaaemm.solar-ant-6095.chatgpt.site';
  const {assets}=JSON.parse(await readFile('dist/release.json'));
  const attempts=[],calls=[];
  await context.route('**/*',async route=>{
    const req=route.request(),url=new URL(req.url());
    if(![campus,grader].includes(url.origin))return route.abort();
    if(url.pathname.startsWith('/api/')){
      expect(url.origin).toBe(grader);
      if(url.pathname==='/api/progress')return route.fulfill({json:{attempts}});
      const data=req.postDataJSON();
      calls.push([url.pathname,data]);
      const result={target:true,points:100,bands:{baseline:4,boundary:4,conflict:4,recovery:4,transfer:4}};
      attempts.push({...result,created:Date.now(),area:data.area,lang:data.lang,total:1,best:100,passed:true});
      return route.fulfill({json:result});
    }
    const name=url.pathname.slice(1)||'studio.html';
    if(!['studio.html','studio.css','studio.mjs','role-projects/bridge.mjs','practice40.json','data/workshop/studio/courses.json'].includes(name))return route.abort();
    const file=await readFile(join('dist',assets,name),'utf8');
    const body=url.origin===grader&&name==='studio.html'?file.replace('<html ','<html data-hosted '):file;
    const contentType=name.endsWith('html')?'text/html':name.endsWith('css')?'text/css':name.endsWith('json')?'application/json':'text/javascript';
    return route.fulfill({body,contentType:contentType+'; charset=utf-8'});
  });
  await page.goto(campus+'/studio.html?area=craft');
  const code='function solve(d){return "marker-only"}';
  await page.locator('#code').fill(code);
  const popup=page.waitForEvent('popup');
  await page.locator('#grade').click();
  const peer=await popup;
  await expect(peer.locator('#bridge')).toBeVisible();
  expect(peer.url()).not.toContain('marker-only');
  await expect(page.locator('#feedback')).toContainText('قبول فنی');
  await expect(page.locator('#best')).toContainText('۱۰۰');
  expect(calls).toEqual([['/api/grade',{area:'craft',lang:'js',code}]]);
  await page.locator('#dashboard').click();
  await expect(page.locator('#summary strong').first()).toHaveText('۱ از ۴۰');
});
