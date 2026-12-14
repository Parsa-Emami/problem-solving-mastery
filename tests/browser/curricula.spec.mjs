import AxeBuilder from '@axe-core/playwright';
import { expect,test } from '@playwright/test';

const tracks = [
  {label:'Problem Solving',theme:'mastery-24',route:'mastery',title:'Problem Solving Mastery',color:'rgb(183, 161, 255)'},
  {label:'Principal 90',theme:'principal-90',route:'principal',title:'Principal 90',color:'rgb(255, 146, 153)'},
  {label:'DevOps 60',theme:'devops-60',route:'devops',title:'DevOps 60',color:'rgb(255, 218, 112)'},
  {label:'Red Team Readiness',theme:'red-readiness-90',route:'red-readiness',title:'Red Team Readiness',color:'rgb(255, 154, 213)'},
  {label:'Reverse Engineering 90',theme:'reverse-90',route:'reverse',title:'Reverse Engineering 90',color:'rgb(129, 236, 197)'},
  {label:'Social Engineering',theme:'social-90',route:'social',title:'Social Engineering Defense',color:'rgb(114, 224, 244)'},
  {label:'Interview 90',theme:'interview-90',route:'interview',title:'Interview Mastery 90',color:'rgb(138, 197, 255)'},
];

const tab = (page,index) => page.getByRole('tab',{name:tracks[index].label,exact:true});
const active = page => page.getByRole('tab',{selected:true});

test('curriculum tabs use the keyboard, preserve the section and follow browser history',async ({page}) => {
  await page.goto('/#mastery/practice');
  await expect(active(page)).toHaveText('Problem Solving');
  await tab(page,0).focus();
  await page.keyboard.press('ArrowRight');
  await expect(active(page)).toHaveText('Principal 90');
  await expect(active(page)).toBeFocused();
  await expect(page).toHaveURL(/#principal\/practice$/);
  await page.keyboard.press('End');
  await expect(active(page)).toHaveText('Interview 90');
  await expect(page).toHaveURL(/#interview\/practice$/);
  await page.keyboard.press('Tab');
  await expect(page.getByLabel('Study budget')).toBeFocused();
  await page.goBack();
  await expect(active(page)).toHaveText('Principal 90');
  await page.goBack();
  await expect(active(page)).toHaveText('Problem Solving');
  await expect(page.getByRole('heading',{name:'Practice',level:1})).toBeVisible();
  await tab(page,0).focus();
  await page.keyboard.press('ArrowLeft');
  await expect(active(page)).toHaveText('Interview 90');
  await expect(active(page)).toBeFocused();
  await page.keyboard.press('Home');
  await expect(active(page)).toHaveText('Problem Solving');
  await expect(active(page)).toBeFocused();
});

test('the shared workspace and accent cover every track at desktop and small widths',async ({page}) => {
  for (const width of [320,1440]) {
    await page.setViewportSize({width,height:900});
    for (const [index,track] of tracks.entries()) {
      await page.goto('/#'+track.route+'/workspace');
      await expect(tab(page,index)).toHaveAttribute('aria-selected','true');
      const workspace = page.locator('#workspace');
      await expect(workspace.getByRole('heading',{name:track.title,level:1,exact:true})).toBeVisible();
      await expect(workspace.locator('.hero .status-dot')).toHaveCSS('background-color',track.color);
      await expect(workspace.locator('#workspace-stats .stat')).toHaveCount(3);
      const [documentWidth,viewport] = await page.evaluate(() => [document.documentElement.scrollWidth,innerWidth]);
      expect(documentWidth).toBeLessThanOrEqual(viewport);
      if (width === 320) {
        const results = await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']).analyze();
        expect(results.violations.map(issue => [issue.id,issue.nodes.map(node => node.target)])).toEqual([]);
      }
    }
  }
});

test('the opening route loads its own catalog and rapid switching ignores stale loads',async ({page}) => {
  const requested = new Set();
  page.on('request',request => requested.add(new URL(request.url()).pathname));
  const pathFor = track => '/data/'+track+'/index.mjs';
  const loaded = track => [...requested].some(path => path.endsWith(pathFor(track)));
  let resume;
  const wait = new Promise(resolve => { resume = resolve; });
  await page.route('**/data/interview/index.mjs',async route => {
    await wait;
    await route.continue();
  });
  try {
    await page.goto('/#mastery/workspace');
    await expect(page.getByRole('heading',{name:'Problem Solving Mastery',exact:true})).toBeVisible();
    expect(loaded('principal')).toBe(false);
    expect(loaded('interview')).toBe(false);

    await tab(page,6).click();
    await expect(page.getByText('Loading curriculum…')).toBeVisible();
    await tab(page,0).click();
    await expect(page.getByRole('heading',{name:'Problem Solving Mastery',exact:true})).toBeVisible();
    const arrived = page.waitForResponse(response => response.url().endsWith(pathFor('interview')));
    resume();
    await arrived;
    await expect(active(page)).toHaveText('Problem Solving');
    await expect(page.getByRole('heading',{name:'Interview Mastery 90',exact:true})).toHaveCount(0);

    await page.goto('/#interview/exercise/algorithm-1-1');
    await expect(page.getByRole('dialog',{name:'Reverse words'})).toBeVisible();
    expect(loaded('interview')).toBe(true);
    expect(loaded('principal')).toBe(false);
  } finally {
    resume();
  }
});
