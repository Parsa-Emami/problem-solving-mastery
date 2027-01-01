import {test,expect} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {projects} from '../../site/role-projects/contracts.mjs';

test('capstone drafts, workload downloads and keyboard access survive project and language changes',async({page})=>{
  const {assets}=JSON.parse(await readFile('dist/release.json'));
  await page.setViewportSize({width:320,height:780});
  await page.goto('/'+assets+'/final.html?final=unknown');
  await expect(page.locator('#project')).toHaveValue('backend');
  await expect(page.locator('#brief')).toHaveAttribute('href',/security.html#project\/backend$/);
  const editor=page.locator('#code');
  await editor.fill('function solve(d){return 42}');
  await editor.press('Tab');
  await expect(page.locator('#fixture')).toBeFocused();
  await page.locator('#lang').selectOption('py');
  await editor.fill('def solve(data): return 21');
  await page.locator('#project').selectOption('stores');
  await expect(editor).toHaveValue(/return None/);
  await page.locator('#project').selectOption('backend');
  await expect(editor).toHaveValue('def solve(data): return 21');
  await page.reload();
  await expect(editor).toHaveValue('function solve(d){return 42}');
  await page.locator('#fixture').selectOption('custom');
  await page.locator('#input').fill('{');
  await page.locator('#run').click();
  await expect(page.locator('#status')).toContainText('valid JSON');
  await page.locator('#fixture').selectOption('benchmark');
  const saving=page.waitForEvent('download');
  await page.locator('#batch').click();
  const batch=JSON.parse(await readFile(await (await saving).path()));
  expect(batch.transfers).toHaveLength(60);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  const result=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa','wcag22aa']).analyze();
  expect(result.violations.map(v=>[v.id,v.nodes.map(n=>n.target)])).toEqual([]);
});

test('capstone bridge separates demo, custom execution, grading, saved attempts and reference unlock',async({page,context})=>{
  const {assets}=JSON.parse(await readFile('dist/release.json'));
  const campus='https://parsa-emami.github.io',host='https://mastery-lab-parsaaemm.solar-ant-6095.chatgpt.site';
  const seen=[],attempts=[],score={points:100,target:true,bands:{baseline:4,boundary:4,conflict:4,recovery:4,transfer:4}};
  await context.route('**/*',async route=>{
    const req=route.request(),url=new URL(req.url());
    if(![campus,host].includes(url.origin))return route.abort();
    if(url.pathname.startsWith('/api/')){
      expect(url.origin).toBe(host);
      if(url.pathname==='/api/progress')return route.fulfill({json:{attempts}});
      const data=req.postDataJSON();
      seen.push([url.pathname,data]);
      if(url.pathname==='/api/grade'){
        attempts.push({...score,area:data.area,lang:data.lang,total:1,passed:true,best:100,created:Date.now()});
        return route.fulfill({json:score});
      }
      if(url.pathname==='/api/reference')return route.fulfill({json:{code:'reference test'}});
      return route.fulfill({json:{output:url.pathname==='/api/demo'?projects.backend.expected:data.input}});
    }
    const file=url.pathname.slice(1);
    if(!/^(final\.html|role-projects\/[a-z]+\.(mjs|css))$/.test(file))return route.abort();
    let body=await readFile(join('dist',assets,file),'utf8');
    if(file==='final.html'&&url.origin===host)body=body.replace('<html ','<html data-hosted ');
    const contentType=file.endsWith('html')?'text/html':file.endsWith('css')?'text/css':'text/javascript';
    await route.fulfill({body,contentType:contentType+'; charset=utf-8'});
  });
  await page.goto(campus+'/final.html?final=backend');
  const code='export function solve(d){return d}';
  await page.locator('#code').fill(code);
  const popup=page.waitForEvent('popup');
  await page.locator('#demo').click();
  const peer=await popup;
  expect(peer.url()).not.toContain('solve');
  await expect(page.locator('#status')).toContainText('Reference · Public check passed');
  expect(seen[0][1]).not.toHaveProperty('code');
  await expect(page.locator('#reference')).toBeHidden();
  await page.locator('#fixture').selectOption('custom');
  await page.locator('#input').fill('{"result":999}');
  await page.locator('#code').press('Control+Enter');
  await expect(page.locator('#output')).toContainText('999');
  await page.locator('#grade').click();
  await expect(page.locator('#status')).toContainText('100/100 · Passed');
  await expect(page.locator('#record')).toContainText('1/7 projects passed');
  expect(seen[2]).toEqual(['/api/grade',{area:'role-backend',lang:'js',code}]);
  const saving=page.waitForEvent('download');
  await page.locator('#reference').click();
  expect((await saving).suggestedFilename()).toBe('backend-reference.mjs');
  await expect(page.locator('#code')).toHaveValue(code);
  await page.locator('#next').click();
  await expect(page.locator('#project')).toHaveValue('stores');
  await expect(page.locator('#reference')).toBeHidden();
});
