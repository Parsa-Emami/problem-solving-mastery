import {test, expect} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import {readFile} from 'node:fs/promises';

const tracks=JSON.parse(await readFile(new URL('../../site/data/workshop/studio/courses.json',import.meta.url),'utf8'));
const toFa=value=>value.toLocaleString('fa-IR');
const fits=async(page,label)=>expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),label).toBe(true);
async function audit(page){
  const report=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']).analyze();
  expect(report.violations.map(v=>[v.id,v.nodes.map(n=>n.target)])).toEqual([]);
}
async function open(page,query){
  const {assets}=await (await page.request.get('/release.json')).json();
  expect(assets).toMatch(/^assets\/[0-9a-f]{16}$/);
  await page.goto('/'+assets+'/studio.html?'+query);
  await expect(page.locator('#work')).toBeVisible();
}
test.beforeEach(async({page,context,baseURL})=>{
  await page.setViewportSize({width:320,height:820});
  // Even an unexpected popup must stay inside the local test server.
  await context.route('**/*',r=>new URL(r.request().url()).origin===new URL(baseURL).origin?r.continue():r.abort());
});

test('public editor covers every studio lesson on a narrow phone',async({page})=>{
  test.setTimeout(60000);
  await open(page,'track=missing&area=missing&lang=missing');
  await expect(page.locator('#connection')).toHaveText('ویرایش محلی');
  await expect(page.locator('#lang')).toHaveValue('js');
  await expect(page.locator('#track')).toHaveValue(tracks[0].id);
  await expect(page.locator('#track option')).toHaveCount(tracks.length);
  await expect(page.locator('#area option')).toHaveCount(40);
  const seen=new Set();
  for(const track of tracks){
    await page.locator('#track').selectOption(track.id);
    await expect(page.locator('#prev')).toBeDisabled();
    await expect(page.locator('#lesson option')).toHaveCount(track.lessons.length);
    for(const [i,lesson] of track.lessons.entries()){
      if(i)await page.locator('#next').click();
      await expect(page.locator('#lesson')).toHaveValue(String(i));
      await expect(page.locator('#area')).toHaveValue(lesson.area);
      await expect(page.locator('#lessonTitle')).toHaveText(lesson.title);
      await expect(page.locator('#lessonText')).toContainText(lesson.exercise);
      await expect(page.locator('#lessonText')).toContainText(lesson.check);
      await expect(page.locator('#spec h2')).not.toBeEmpty();
      await expect(page.locator('#rules ol')).not.toBeEmpty();
      const sample=JSON.parse(await page.locator('#sample').textContent());
      expect(JSON.parse(await page.locator('#input').inputValue())).toEqual(sample);
      await fits(page,track.id+'/'+lesson.area);
      seen.add(lesson.area);
    }
    await expect(page.locator('#next')).toBeDisabled();
    await page.locator('#prev').click();
    await expect(page.locator('#lesson')).toHaveValue(String(track.lessons.length-2));
  }
  expect(seen.size).toBe(40);
  await audit(page);
});

test('public drafts follow the project and language, survive reload and never appear in links',async({page})=>{
  await page.addInitScript(()=>{window.open=url=>{window.lastStudioPopup=url;return null;};});
  await open(page,'track=backend&area=backend&lang=py');
  const code=page.getByLabel('کد راه‌حل');
  const original=await code.inputValue();
  expect(original).toContain('def solve(data)');
  await page.locator('#grade').click();
  await expect(page.locator('#status')).toContainText('کد معتبر');
  expect(await page.evaluate(()=>window.lastStudioPopup)).toBeUndefined();
  const draft='def solve(data):\n    return ["private-note"]';
  await code.fill(draft);
  await code.press('End');
  await code.press('Tab');
  await expect(code).toHaveValue(draft+'    ');
  await expect(page.locator('#numbers')).toHaveText('1\n2');
  await expect(page.locator('#cursor')).toContainText('Ln 2');
  await code.press('Escape');
  await code.press('Tab');
  await expect(page.locator('#run')).toBeFocused();
  await page.locator('#done').check();
  await page.locator('#lang').selectOption('js');
  await expect(code).toHaveValue(/export function solve/);
  const js='export function solve(data) { return ["js-draft"]; }';
  await code.fill(js);
  await page.locator('#area').selectOption('craft');
  await expect(code).not.toHaveValue(js);
  await expect(page.locator('#done')).not.toBeChecked();
  await page.locator('#area').selectOption('backend');
  await expect(code).toHaveValue(js);
  await page.locator('#lang').selectOption('py');
  await page.reload();
  await expect(code).toHaveValue(draft+'    ');
  await expect(page.locator('#done')).toBeChecked();
  await expect(page.locator('#saved')).toContainText('پیش‌نویس');
  await page.locator('.custom summary').click();
  await page.locator('#input').fill('{invalid');
  await page.locator('#try').click();
  await expect(page.locator('#status')).toContainText('JSON معتبر');
  expect(await page.evaluate(()=>window.lastStudioPopup)).toBeUndefined();
  await page.locator('#run').click();
  await expect(page.locator('#status')).toContainText('پنجره');
  await expect(code).toBeEditable();
  const direct=new URL(await page.locator('#direct').getAttribute('href'));
  const popup=new URL(await page.evaluate(()=>window.lastStudioPopup));
  expect(popup.origin).toBe(direct.origin);
  expect(popup.searchParams.get('bridge')).toMatch(/^[0-9a-f-]{36}$/);
  expect([...popup.searchParams.keys()].sort()).toEqual(['area','bridge','lang','track']);
  expect([popup.href,direct.href,page.url()].join(' ')).not.toContain('private-note');
  page.once('dialog',d=>d.dismiss());
  await page.locator('#reset').click();
  await expect(code).toHaveValue(draft+'    ');
  page.once('dialog',d=>d.accept());
  await page.locator('#reset').click();
  await page.reload();
  await expect(code).toHaveValue(original);
  await page.locator('#lang').selectOption('js');
  await expect(code).toHaveValue(js);
  await fits(page,'draft');
});

// Exercise the hosted UI only against local fixtures. No answer bank, user data or
// private endpoints are involved, and the test never executes the sample source.
test('hosted editor handles sample, custom input and grade separately, then restores progress',async({page})=>{
  const calls=[];
  const attempts=[];
  let gradeCount=0;
  await page.route(/\/studio\.html(?:\?|$)/,async route=>{
    const response=await route.fetch();
    const body=(await response.text()).replace('<html ','<html data-hosted ');
    await route.fulfill({response,body});
  });
  await page.route('**/api/*',async route=>{
    const request=route.request();
    const path=new URL(request.url()).pathname;
    if(path==='/api/progress')return route.fulfill({json:{attempts}});
    const data=request.postDataJSON();
    calls.push({path,data});
    if(path==='/api/sample'){
      return route.fulfill({json:{output:data.input??['<marker>']}});
    }
    if(path!=='/api/grade')return route.abort();
    gradeCount++;
    if(gradeCount===3)return route.fulfill({status:429,json:{error:'quota'}});
    const passed=gradeCount===2;
    const record={area:data.area,lang:data.lang,created:'2026-01-01T00:00:00Z',total:gradeCount,
      passed,target:passed,points:passed?100:95,best:passed?100:95,
      bands:{baseline:4,boundary:4,conflict:passed?4:3,recovery:4,transfer:4}};
    attempts.unshift(record);
    return route.fulfill({json:record});
  });
  await open(page,'area=craft&lang=js');
  await expect(page.locator('#connection')).toHaveText('داور متصل است');
  await expect(page.locator('#direct')).toBeHidden();
  const code=page.locator('#code');
  const source='export function solve(data) { return ["local-test"]; }';
  await code.fill(source);
  expect(calls).toHaveLength(0);
  await code.press('Control+Enter');
  await expect(page.locator('#feedback pre')).toContainText('<marker>');
  await expect(page.locator('#feedback marker')).toHaveCount(0);
  await page.locator('.custom summary').click();
  await page.locator('#input').fill('{"a":42}');
  await page.locator('#try').click();
  await expect(page.locator('#feedback pre')).toContainText('"a": 42');
  await expect(page.locator('#best')).toHaveText('هنوز ارزیابی نشده');
  await page.locator('#grade').click();
  await expect(page.locator('#feedback .result')).toContainText('۹۵ از ۱۰۰ · نیاز به تمرین');
  await expect(page.locator('#feedback .bands div')).toHaveCount(5);
  await expect(page.locator('#feedback .bands .warn')).toHaveText('۳ از ۴');
  const data={area:'craft',lang:'js',code:source};
  expect(calls).toEqual([{path:'/api/sample',data},{path:'/api/sample',data:{...data,input:{a:42}}},{path:'/api/grade',data}]);
  await page.locator('#dashboard').click();
  await page.locator('#filter').selectOption('retry');
  await expect(page.locator('#projects .entry')).toHaveCount(1);
  await page.locator('#projects button').click();
  await page.locator('#grade').click();
  await expect(page.locator('#feedback .result')).toContainText('۱۰۰ از ۱۰۰ · قبول فنی');
  await expect(page.locator('#best')).toContainText('پذیرفته‌شده');
  await page.locator('#grade').click();
  await expect(page.locator('#feedback')).toContainText('سقف اجرا');
  await expect(code).toBeEditable();
  await expect(page.locator('#grade')).toBeEnabled();
  await page.locator('#done').check();
  await page.reload();
  await expect(page.locator('#connection')).toHaveText('داور متصل است');
  await page.locator('#dashboard').click();
  await expect(page.locator('#dashboard')).toHaveAttribute('aria-pressed','true');
  const total=tracks.reduce((sum,t)=>sum+t.lessons.length,0);
  await expect(page.locator('#summary strong')).toHaveText(['۱ از ۴۰','۲','۱ از '+toFa(total)]);
  await expect(page.locator('#tracks progress')).toHaveCount(tracks.length);
  await expect(page.locator('#projects .entry')).toHaveCount(40);
  await page.locator('#filter').selectOption('todo');
  await expect(page.locator('#projects .entry')).toHaveCount(39);
  await page.locator('#filter').selectOption('passed');
  await expect(page.locator('#projects .entry')).toHaveCount(1);
  await page.locator('#projects summary').click();
  await expect(page.locator('#projects details p')).toHaveCount(2);
  await fits(page,'hosted dashboard');
  await audit(page);
});
