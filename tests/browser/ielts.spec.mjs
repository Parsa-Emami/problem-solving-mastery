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
  await page.locator('input[type=text]').first().fill('NINE',{timeout:30000});
  await page.reload();
  await expect(page.locator('input[type=text]').first()).toHaveValue('NINE');
  await expect(page.getByText(/different alarm/)).toHaveCount(0);
  await page.clock.fastForward(31*60*1000);
  await expect(page.getByRole('heading',{name:/۱ از ۴۰/})).toBeVisible();
  await page.locator('summary').first().click();
  await expect(page.getByText(/different alarm/)).toBeVisible();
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
  await expect(page.locator('h1')).toHaveText('Backend Systems');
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
  await page.goto('/#courses');
  await expect(page.locator('.guide-topic')).toHaveCount(7);
  await page.goto('/#applied/architecture');
  await expect(page.locator('#guide-screen fieldset input')).toHaveCount(3);
  await page.goto('/ielts.html#coach');
  await expect(page.getByRole('link',{name:'شروع تمرین پیشنهادی'})).toBeVisible();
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
  // An interrupted attempt from before the listening upgrade keeps its old
  // keys, browser narration and deadline, even after the new bank ships.
  await page.evaluate(()=>{
    const active={'a/academic/listening':{form:'a',track:'academic',skill:'listening',
      started:Date.now(),id:'old',timed:true,deadline:Date.now()+1800000,answers:[],played:[]}};
    localStorage.setItem('mastery-ielts-v1',JSON.stringify({
      track:'academic',lessons:{},active,history:[],bands:[],reviews:{},weekly:{}
    }));
  });
  await page.reload();
  const play=page.getByRole('button',{name:'پخش انگلیسی'}).first();
  await play.click();
  await expect(play).toBeDisabled();
  const lines=await page.evaluate(()=>window.spoken);
  expect(lines.length).toBeGreaterThan(10);
  expect(lines[0][0]).toMatch(/^Low Bridge Boat Hire/);
  expect(new Set(lines.map(line=>line[1])).size).toEqual(2);
  expect(lines.every(([text])=>!/^(Sam|Rita):/.test(text))).toBe(true);
});

test('one live audio timeline schedules four tracks and a reload rejoins at the current offset',async({page})=>{
  test.setTimeout(90000);
  await page.addInitScript(()=>{
    window.scheduled=[];
    const start=AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start=function(...args){
      window.scheduled.push([this.buffer.duration,args[0]-this.context.currentTime,args[1]]);
      return start.apply(this,args);
    };
  });
  await page.goto('/ielts.html#mocks');
  await page.locator('a[href="#test/c/academic/listening"]').click();
  await page.getByRole('button',{name:/شروع زمان/}).click();
  await expect(page.getByRole('timer')).toBeVisible({timeout:30000});
  await expect(page.getByRole('button',{name:'پخش صدای انسانی'})).toHaveCount(0);
  await expect(page.getByText('متن برای هم‌تمرینی')).toHaveCount(0);
  const clips=await page.evaluate(()=>window.scheduled);
  expect(clips.length).toBe(4);
  expect(clips.every(([duration,delay,offset],i)=>duration>290&&delay>0&&offset===0&&(!i||clips[i-1][1]<delay))).toBe(true);
  await fits(page);
  await page.evaluate(elapsed=>{
    const saved=JSON.parse(localStorage.getItem('mastery-ielts-v1'));
    const record=saved.active['c/academic/listening'];
    record.started=Date.now()-Math.round(elapsed*1000);
    record.deadline=record.started+1800000;
    localStorage.setItem('mastery-ielts-v1',JSON.stringify(saved));
  },clips[1][1]+8);
  await page.reload();
  await page.getByRole('button',{name:'ادامهٔ صدا از زمان جاری'}).click();
  await expect.poll(()=>page.evaluate(()=>window.scheduled.length),{timeout:30000}).toBe(3);
  expect(await page.evaluate(()=>window.scheduled[0][2])).toBeGreaterThan(7);
  await expect(page.getByText(/بخش ۲ · پخش ضبط/)).toBeVisible();
  page.once('dialog',dialog=>dialog.accept());
  await page.getByRole('button',{name:'پایان و ثبت'}).click();
  await page.locator('summary').first().click();
  await page.getByRole('button',{name:'پخش صدای انسانی'}).first().click();
  await expect(page.getByRole('button',{name:'مکث',exact:true})).toBeVisible();
  await fits(page);
});

test('failed audio preparation does not consume time or create a silent exam',async({page})=>{
  await page.route('**/audio/full/d2.mp3',r=>r.abort());
  await page.goto('/ielts.html#test/d/general/listening');
  await page.getByRole('button',{name:/شروع زمان/}).click();
  await expect(page.getByText(/آزمون شروع نشد/)).toBeVisible({timeout:15000});
  await page.reload();
  await expect(page.getByRole('button',{name:/شروع زمان/})).toBeEnabled();
  await expect(page.getByRole('timer')).toHaveCount(0);
});

test('read-aloud is separate, loads no model until requested and rejects silent audio',async({page})=>{
  const weights=[];
  page.on('request',r=>{if(/pronunciation-weights|\/asr\//.test(r.url())) weights.push(r.url());});
  await page.goto('/ielts.html#pronunciation');
  const list=page.getByLabel('جملهٔ مرجع');
  await expect(list.locator('option')).toHaveCount(13);
  await list.selectOption('1');
  const silent=await page.evaluate(()=>{
    const bytes=new Uint8Array(44+32000);
    const view=new DataView(bytes.buffer);
    const tag=(i,s)=>bytes.set(new TextEncoder().encode(s),i);
    tag(0,'RIFF');tag(8,'WAVEfmt ');tag(36,'data');
    for(const [offset,value] of [[4,32036],[16,16],[24,16000],[28,32000],[40,32000]]) view.setUint32(offset,value,true);
    for(const [offset,value] of [[20,1],[22,1],[32,2],[34,16]]) view.setUint16(offset,value,true);
    return Array.from(bytes);
  });
  await page.locator('input[type=file]').setInputFiles({name:'empty.wav',mimeType:'audio/wav',buffer:Buffer.from(silent)});
  await page.getByRole('button',{name:'ارزیابی تلفظ با صدا'}).click();
  await expect(page.getByText(/صدای کافی در این فایل نیست/)).toBeVisible();
  await list.selectOption('2');
  await expect(page.getByRole('button',{name:'ارزیابی تلفظ با صدا'})).toBeDisabled();
  expect(weights).toEqual([]);
  await fits(page);
  await accessibility(page);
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
  const assets=[];
  page.on('request',r=>{if(/^https?:/.test(r.url()))assets.push([r.method(),new URL(r.url())]);});
  await page.goto('/ielts.html#test/c/academic/writing');
  await page.getByRole('button',{name:'تمرین آزاد'}).click();
  expect(assets.some(([,url])=>url.pathname.endsWith('writing-estimator.mjs'))).toBe(false);
  await page.locator('textarea').first().fill('Many people is using the bus at least once a month. Overall, delivery increased while bus usage fell. The proportion of households using home delivery rose from 12% to 71% between 2008 and 2023. In contrast, the percentage using the local bus fell from 68% to 54% over this period.');
  await page.locator('textarea').last().fill('Many households throw away a broken item because they cannot get spare parts. In my town even a simple switch costs as much as a second hand appliance. This means that repairs are rarely worthwhile.\n\nOne solution would be to allow local shops to order small quantities of spare parts directly from factories. For example, someone repairing a kettle could obtain a switch from the nearest shop instead of paying to have it shipped across the country.');
  await page.getByRole('button',{name:'پایان و ثبت'}).click();
  await expect(page.getByText(/شاخص تمرینی ترکیبی · .* از ۹/)).toBeHidden();
  await page.locator('details.local-index > summary').click();
  await expect(page.getByText(/شاخص تمرینی ترکیبی · .* از ۹/)).toBeVisible();
  expect(assets.some(([,url])=>url.pathname.endsWith('writing-estimator.mjs'))).toBe(true);
  expect(assets.every(([method,url])=>method==='GET'&&url.origin===new URL(page.url()).origin&&!url.search)).toBe(true);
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
  await expect(page.getByText(/شاخص تمرینی این بخش · .* از ۹/)).toBeHidden();
  await page.locator('details.local-index > summary').click();
  await expect(page.getByText(/شاخص تمرینی این بخش · .* از ۹/)).toBeVisible();
  await expect(page.getByText(/واژه در دقیقه/)).toBeVisible();
  await page.getByRole('button',{name:/شنیدن بخش بم‌تر/}).click();
  await expect(page.getByRole('button',{name:/شنیدن بخش زیرتر/})).toBeVisible();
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

test('a reviewed interview offers short references for a new take without disclosing the transcript',async({page})=>{
  const requests=[];
  page.on('request',r=>requests.push(r.url()));
  await page.goto('/ielts.html#test/b/general/speaking');
  await page.getByRole('button',{name:'تمرین آزاد'}).click();
  await page.getByRole('button',{name:'پایان و ثبت'}).click();
  const sentence='We often visit the local library.';
  await page.getByLabel('متن انگلیسی بازبینی‌شدهٔ گفتار').fill('Hello. '+sentence+' '+sentence);
  await page.getByRole('button',{name:'تحلیل و ثبت بازخورد'}).click();
  await page.getByRole('link',{name:/تمرین جداگانه و امتیاز تلفظ/}).click();
  const source=page.getByLabel('جملهٔ مرجع');
  await expect(source.locator('option')).toHaveCount(14);
  await source.selectOption('past0');
  const own=page.getByLabel('متن برای بلندخوانی');
  await expect(own).toHaveValue(sentence);
  await expect(own).not.toBeEditable();
  await source.selectOption('own');
  await own.fill('How can we save more water?');
  await expect(page.getByRole('button',{name:'ارزیابی تلفظ با صدا'})).toBeDisabled();
  await fits(page);
  await accessibility(page);
  expect(requests.some(url=>/library|dictionary|pronunciation-weights/.test(url))).toBe(false);
  await page.getByRole('link',{name:'بازگشت',exact:true}).click();
  await expect(page.getByLabel('متن انگلیسی بازبینی‌شدهٔ گفتار')).toHaveValue('Hello. '+sentence+' '+sentence);
});

// Optional offline reproduction using the downloaded, unmodified test corpus.
// No learner or corpus recordings belong in the repository or browser traces.
if(process.env.MASTERY_SPEECHOCEAN) test('real read-aloud recordings reach the local acoustic model through Whisper',async({page})=>{
  test.setTimeout(360000);
  const {join}=await import('node:path');
  const requests=[];
  page.on('request',r=>{if(/^https?:/.test(r.url())) requests.push([r.method(),new URL(r.url()).origin]);});
  await page.goto('/ielts.html#pronunciation');
  const source=page.getByLabel('جملهٔ مرجع');
  const computer='SPEAKER0157/001570212.WAV';
  for(const [id,path,expected] of [['10',computer,'۸٫۲'],['11','SPEAKER0457/004570256.WAV','۸'],['own',computer,'۸٫۲']]){
    await source.selectOption(id);
    if(id==='own') await page.getByLabel('متن برای بلندخوانی').fill('I want to buy a new computer!');
    await page.locator('input[type=file]').setInputFiles(join(process.env.MASTERY_SPEECHOCEAN,'WAVE',path));
    await page.getByRole('button',{name:'ارزیابی تلفظ با صدا'}).click();
    await expect(page.getByText('شاخص تمرینی خواندن · '+expected+' از ۱۰')).toBeVisible({timeout:115000});
    await expect(page.getByText(/دقت تلفظ .*روانی .*آهنگ و تکیه/)).toBeVisible();
    await page.getByRole('button',{name:'بازشنوی عبارت پیشنهادی'}).click();
    await page.getByRole('button',{name:'ثبت شاخص خواندن'}).click();
    await fits(page);
  }
  await page.reload();
  await source.selectOption('10');
  await page.getByRole('button',{name:'حذف این نتیجه'}).click();
  const entries=await page.evaluate(()=>JSON.parse(localStorage.getItem('mastery-ielts-v1')).readAloud);
  expect(entries).toHaveLength(2);
  expect(Object.keys(entries[0]).sort()).toEqual(['date','reference','score']);
  expect(requests.every(([method,origin])=>method==='GET'&&origin==='http://127.0.0.1:4173')).toBe(true);
});

test('an earlier listening result keeps its own key without marking the replacement as seen',async({page})=>{
  await page.goto('/ielts.html#mocks');
  await page.getByRole('heading',{name:'ماک‌های چهارمهارتی'}).waitFor();
  await page.evaluate(()=>localStorage.setItem('mastery-ielts-v1',JSON.stringify({
    track:'academic',lessons:{},active:{},bands:[],reviews:{},weekly:{},
    history:[{id:'1234',form:'a',skill:'listening',track:'academic',timed:false,elapsed:5000,
      date:'2026-12-28',answers:['Fenner'],played:[]}]
  })));
  await page.reload();
  await expect(page.getByText('انجام شد',{exact:true})).toHaveCount(0);
  await page.locator('a[href="#result/1234"]').click();
  await expect(page.getByRole('heading',{name:/۱ از ۴۰/})).toBeVisible();
  await page.locator('summary').first().click();
  await expect(page.getByText(/Key — Fenner/)).toBeVisible();
  await page.goto('/ielts.html#test/a/academic/listening');
  await page.getByRole('button',{name:'تمرین آزاد'}).click();
  await expect(page.getByText(/The traveller got up at/)).toBeVisible();
});
