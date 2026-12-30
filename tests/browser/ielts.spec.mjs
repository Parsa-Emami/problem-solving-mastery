import {expect,test} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import {lessons} from '../../site/ielts/lessons.mjs';
import {cases} from '../../site/transfer-cases.mjs';

const fits=async page=>expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
async function accessibility(page){
  const report=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']).analyze();
  expect(report.violations.map(v=>[v.id,v.nodes.map(n=>n.target)])).toEqual([]);
}
test.beforeEach(async({page})=>{
  await page.setViewportSize({width:320,height:800});
});

test('phone opens all four skills, keeps lesson evidence, and reports the difference between overall and four 9s',async({page})=>{
  test.setTimeout(75000);
  await page.goto('/');
  await page.getByRole('link',{name:'IELTS · Band 9'}).click();
  await expect(page.locator('h1')).toHaveText('IELTS · Band 9');
  await fits(page);
  await accessibility(page);
  for(const l of lessons){
    await page.goto('/ielts.html#lesson/'+l.week+'/'+l.skill);
    await expect(page.locator('h1')).toHaveText(l.title);
    await expect(page.locator('main')).toContainText(l.transfer.slice(0,25));
    await fits(page);
  }
  await page.goto('/ielts.html#lesson/1/reading');
  await expect(page.locator('h1')).toHaveText(lessons[1].title);
  await page.getByLabel('پاسخ من').fill('a deposit');
  await page.getByLabel('خودارزیابی').selectOption('0');
  await page.getByLabel('تفاوت با نمونه').fill('I confused the time of return and the closing time.');
  await page.getByRole('button',{name:'ثبت تمرین'}).click();
  await page.reload();
  await expect(page.getByLabel('پاسخ من')).toHaveValue('a deposit');
  await page.goto('/ielts.html#progress');
  await expect(page.getByText('مرورهای بعدی',{exact:false})).toBeVisible();
  for(const [skill,band] of [['Listening','9'],['Reading','9'],['Writing','8.5'],['Speaking','8.5']]){
    await page.getByRole('combobox',{name:skill,exact:true}).selectOption(band);
  }
  await expect(page.getByText('Overall 9 · Mean 8.75')).toBeVisible();
  await page.getByLabel('شناسهٔ فرم').fill('Independent mock A');
  await page.getByRole('checkbox').first().check();
  await page.getByRole('checkbox').last().check();
  await page.getByRole('button',{name:'ثبت در کارنامه'}).click();
  await expect(page.getByText(/در ۰ مورد هر چهار مهارت/)).toBeVisible();
  await fits(page);
});

test('timed listening survives reload, locks after the deadline and admits missed items to the recall queue',async({page})=>{
  await page.clock.install();
  await page.goto('/ielts.html#test/a/academic/listening');
  await page.getByRole('button',{name:/شروع زمان/}).click();
  await page.locator('input[type=text]').first().fill('FENNER');
  await page.reload();
  await expect(page.locator('input[type=text]').first()).toHaveValue('FENNER');
  await expect(page.getByText(/Rita spells/)).toHaveCount(0);
  await page.clock.fastForward(31*60*1000);
  await expect(page.getByRole('heading',{name:/۱ از ۴۰/})).toBeVisible();
  await page.locator('summary').first().click();
  await expect(page.getByText(/Rita spells/)).toBeVisible();
  await page.getByRole('button',{name:'افزودن به مرور فردا'}).first().click();
  await page.goto('/ielts.html#progress');
  await expect(page.getByText(/مرورهای بعدی/)).toBeVisible();
  await page.clock.fastForward(86400000);
  await page.reload();
  await expect(page.getByText(/سؤال ۲/).first()).toBeVisible();
  await fits(page);
});

test('both reading tracks, both writing prompts and all speaking parts work without a microphone',async({page})=>{
  test.setTimeout(60000);
  for(const track of ['academic','general']){
    for(const skill of ['reading','writing','speaking']) {
      await page.goto('/ielts.html#test/b/'+track+'/'+skill);
      await page.getByRole('button',{name:'تمرین آزاد'}).click();
      if(skill==='reading'){
        await expect(page.locator('.reading-text')).toHaveCount(3);
        await expect(page.locator('.question,main input[type=text]')).toHaveCount(40);
        await page.locator('input[type=radio]').first().check();
      } else if(skill==='writing'){
        await expect(page.locator('table')).toHaveCount(track==='academic'?1:0);
        await page.locator('textarea').first().fill('The first task.');
        await page.locator('textarea').last().fill('The second task.');
        await expect(page.getByText(/۳ \x2f ۱۵۰/)).toBeVisible();
      } else {
        await expect(page.locator('main textarea')).toHaveCount(3);
      }
      await fits(page);
      if(skill==='reading') page.once('dialog',dialog=>dialog.accept());
      await page.getByRole('button',{name:'پایان و ثبت'}).click();
      await expect(page).toHaveURL(/#result\//);
      if(skill!=='reading'){
        await page.getByLabel('Lexical resource').fill('Concrete example and correction.');
        await page.reload();
        await expect(page.getByLabel('Lexical resource')).toHaveValue('Concrete example and correction.');
      }
    }
  }
});

test('advanced challenges follow course navigation and keep a delayed evidence record',async({page})=>{
  await page.clock.install();
  await page.goto('/#backend/workspace');
  const entry=page.getByRole('link',{name:'Advanced challenges'});
  await expect(entry).toHaveAttribute('href','./challenges.html#backend');
  await entry.click();
  await expect(page.locator('h1')).toHaveText('Backend 90');
  await fits(page);
  for(const message of ['Synthetic baseline','Reproduced by independent peer']){
    await page.locator('main textarea').first().fill(message);
    await page.locator('main select').selectOption({index:1});
    await page.getByRole('button',{name:'ثبت شاهد'}).click();
  }
  await expect(page.getByText(/می‌توانی نتیجهٔ بازآزمایی/)).toBeVisible();
  await page.clock.fastForward(7*86400000);
  await page.reload();
  await expect(page.getByRole('button',{name:'ثبت شاهد'})).toBeVisible();
  await page.goto('/challenges.html#all');
  await expect(page.locator('a.tile')).toHaveCount(cases.length);
  await page.getByRole('searchbox').fill('studio-distributed-systems');
  await expect(page.locator('a.tile')).toHaveCount(1);
  await page.locator('a.tile').click();
  await expect(page.getByText('باز کردن دوره')).toHaveAttribute('href',/assets\/[a-f0-9]{16}\/studio.html\?track=distributed-systems$/);
});

test('versioned offline kit includes both new workspaces and unseen forms',async({page,context})=>{
  test.setTimeout(60000);
  await page.goto('/');
  await page.locator('#study-plan > summary').click();
  await page.getByRole('button',{name:'Save for offline use'}).click();
  await expect(page.locator('.offline-kit [role=status]')).toContainText('Offline copy ready',{timeout:30000});
  await context.setOffline(true);
  await page.goto('/ielts.html#test/b/general/reading');
  await page.getByRole('button',{name:'تمرین آزاد'}).click();
  await expect(page.locator('.reading-text')).toHaveCount(3);
  await page.goto('/ielts.html#test/d/general/listening');
  await page.getByRole('button',{name:'تمرین آزاد'}).click();
  await page.getByRole('button',{name:'پخش صدای انسانی'}).nth(1).click();
  await expect(page.getByRole('button',{name:'مکث',exact:true})).toBeVisible();
  await page.goto('/challenges.html#craft');
  await expect(page.locator('h1')).toHaveText('Engineering judgment');
});

test('local speech controls send only lesson text, and switch speakers without reading role names',async({page})=>{
  await page.addInitScript(()=>{
    window.spoken=[];
    window.SpeechSynthesisUtterance=class{constructor(text){this.text=text;}};
    Object.defineProperty(window,'speechSynthesis',{value:{
      getVoices:()=>[{lang:'en-GB'},{lang:'en-AU'}],
      speak:s=>{window.spoken.push([s.text,s.lang]);queueMicrotask(s.onend);},
      cancel:()=>{}
    }});
  });
  await page.goto('/ielts.html#test/a/academic/listening');
  await page.getByRole('button',{name:/شروع زمان/}).click();
  const play=page.getByRole('button',{name:'پخش انگلیسی'}).first();
  await play.click();
  await expect(play).toBeDisabled();
  const lines=await page.evaluate(()=>window.spoken);
  expect(lines.length).toBeGreaterThan(10);
  expect(lines[0][0]).toMatch(/^Low Bridge Boat Hire/);
  expect(new Set(lines.map(line=>line[1])).size).toEqual(2);
  expect(lines.every(([text])=>!/^(Sam|Rita):/.test(text))).toBe(true);
});

test('timed human audio resumes where paused, locks after playback and remains available in review',async({page})=>{
  await page.addInitScript(()=>{
    const AudioClass=window.Audio;
    window.Audio=class extends AudioClass {
      constructor(){
        super();
        (window.players??=[]).push(this);
      }
    };
  });
  await page.goto('/ielts.html#mocks');
  await page.locator('a[href="#test/c/academic/listening"]').click();
  await page.getByRole('button',{name:/شروع زمان/}).click();
  await expect(page.getByRole('button',{name:'پخش صدای انسانی'})).toHaveCount(4);
  await expect(page.getByText('متن برای هم‌تمرینی')).toHaveCount(0);
  await page.getByRole('button',{name:'پخش صدای انسانی'}).first().click();
  await expect.poll(()=>page.evaluate(()=>window.players.at(-4).currentTime)).toBeGreaterThan(.1);
  await page.getByRole('button',{name:'مکث',exact:true}).click();
  await page.reload();
  await page.getByRole('button',{name:'ادامهٔ پخش'}).click();
  await page.getByRole('button',{name:'مکث',exact:true}).waitFor();
  await page.evaluate(()=>{const sound=window.players[0];sound.currentTime=sound.duration-.1;});
  await expect(page.getByText('پخش تمام شد.')).toBeVisible();
  await page.reload();
  await expect(page.getByText('پخش این بخش انجام شد.')).toBeVisible();
  await expect(page.getByRole('button',{name:'پخش صدای انسانی'})).toHaveCount(3);
  page.once('dialog',dialog=>dialog.accept());
  await page.getByRole('button',{name:'پایان و ثبت'}).click();
  await page.locator('summary').first().click();
  await page.getByRole('button',{name:'پخش صدای انسانی'}).first().click();
  await expect(page.getByRole('button',{name:'مکث',exact:true})).toBeVisible();
  await fits(page);
});

test('writing gives separate rubric evidence and shows only grounded optional model edits',async({page})=>{
  await page.addInitScript(()=>{
    window.LanguageModel={
      availability:async()=>'available',
      create:async()=>({prompt:async()=>JSON.stringify({feedback:[
        {criterion:'grammar',level:'uneven',excerpt:'Many people is using',revision:'Many people are using',rationale:'People is plural here and takes the plural verb are.'},
        {criterion:'task',level:'blocked',excerpt:'fabricated user statement',revision:'Some new text',rationale:'This excerpt is absent and must never be shown.'}
      ]}),destroy(){}})
    };
  });
  await page.goto('/ielts.html#test/c/academic/writing');
  await page.getByRole('button',{name:'تمرین آزاد'}).click();
  await page.locator('textarea').first().fill('Many people is using the bus at least once a month. Overall, delivery increased while bus usage fell. The proportion of households using home delivery rose from 12% to 71% between 2008 and 2023. In contrast, the percentage using the local bus fell from 68% to 54% over this period.');
  await page.locator('textarea').last().fill('Many households throw away a broken item because they cannot get spare parts. In my town even a simple switch costs as much as a second hand appliance. This means that repairs are rarely worthwhile.\n\nOne solution would be to allow local shops to order small quantities of spare parts directly from factories. For example, someone repairing a kettle could obtain a switch from the nearest shop instead of paying to have it shipped across the country.');
  await page.getByRole('button',{name:'پایان و ثبت'}).click();
  await expect(page.getByText(/شاخص تمرینی ترکیبی · .* از ۹/)).toBeVisible();
  await expect(page.locator("summary").getByText(/Task achievement ·/)).toBeVisible();
  await expect(page.locator("summary").getByText(/Task response ·/)).toBeVisible();
  await expect(page.locator("summary").getByText(/Lexical resource ·/)).toHaveCount(2);
  await page.getByRole('button',{name:'پیشنهاد مدل دستگاه'}).first().click();
  await expect(page.getByText('Many people are using',{exact:true})).toBeVisible();
  await expect(page.getByText(/۲ از ۳ · معنی روشن/)).toBeVisible();
  await expect(page.getByText('fabricated user statement')).toHaveCount(0);
  await fits(page);
  await accessibility(page);
});

test('speaking measures a real MP3 locally, separates samples, and stores reviewed text without audio',async({page})=>{
  const {readFile}=await import('node:fs/promises');
  const clip=await readFile(new URL('../../site/ielts/audio/d2.mp3',import.meta.url));
  const requests=[];
  page.on('request',request=>{if(/^https?:/.test(request.url())) requests.push([request.method(),new URL(request.url()).pathname]);});
  await page.goto('/ielts.html#test/d/general/speaking');
  await page.getByRole('button',{name:'تمرین آزاد'}).click();
  await page.getByRole('button',{name:'پایان و ثبت'}).click();
  const file=page.locator('input[type=file]');
  await file.setInputFiles({name:'bad.mp3',mimeType:'audio/mpeg',buffer:Buffer.from('broken')});
  await expect(page.getByText(/خواندن صدا ممکن نشد/)).toBeVisible();
  await file.setInputFiles({name:'short.mp3',mimeType:'audio/mpeg',buffer:clip.subarray(0,125000)});
  await expect(page.getByRole('button',{name:'تبدیل صدا به متن در دستگاه'})).toBeEnabled();
  const transcript='I kept an old radio which my uncle gave me a few years ago. It was an unusual object because it had no buttons. Although I rarely used it, the design reminded me of his workshop, where I used to spend every summer afternoon.';
  const text=page.getByLabel('متن انگلیسی بازبینی‌شدهٔ گفتار');
  await text.fill(transcript);
  await page.getByRole('button',{name:'تحلیل و ثبت بازخورد'}).click();
  await expect(page.getByText(/شاخص تمرینی این بخش · .* از ۹/)).toBeVisible();
  await expect(page.getByText(/واژه در دقیقه/)).toBeVisible();
  await expect(page.getByText('Pronunciation · ارزیابی انسانی')).toBeVisible();
  const parts=page.getByLabel('بخش گفتار برای تحلیل');
  await parts.selectOption('1');
  await expect(text).toHaveValue('');
  await parts.selectOption('2');
  await expect(text).toHaveValue(transcript);
  await page.reload();
  await expect(text).toHaveValue(transcript);
  await expect(page.locator('audio')).toBeHidden();
  const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('mastery-ielts-v1')).history[0].spoken[2]);
  expect(Object.keys(saved).sort()).toEqual(['metrics','transcript']);
  expect(saved.metrics.seconds).toBeGreaterThan(20);
  expect(requests.every(([method,url])=>method==='GET'&&!url.includes('/asr/'))).toBe(true);
  await fits(page);
  page.once('dialog',dialog=>dialog.accept());
  await page.getByRole('button',{name:'حذف نمونهٔ این بخش'}).click();
  await page.reload();
  await expect(text).toHaveValue('');
});
