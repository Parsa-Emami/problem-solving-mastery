import { readFile } from 'node:fs/promises';
import { chromium } from '@playwright/test';

const [address] = process.argv.slice(2);
if (!address) throw Error('Usage: verify-live-routes.mjs <pages-url>');
const base = new URL(address.endsWith('/') ? address : address+'/');
if (base.protocol !== 'https:') throw Error('Pages URL must use HTTPS.');

const browser = await chromium.launch({executablePath:process.env.MASTERY_TEST_CHROMIUM});
try {
  const page = await browser.newPage({reducedMotion:'reduce'});
  const errors = [];
  page.on('pageerror',error => errors.push(error.message));
  const routes = ['workspace','practice','roadmap','progress'];
  const tracks = [
    ['Problem Solving & Algorithms','mastery-24','Problem Solving & Algorithms'],
    ['Principal Engineering','principal-90','Principal Engineering'],
    ['Technical Interviews','interview-90','Technical Interviews'],
  ];
  await page.goto(new URL('#courses',base).href);
  await page.locator('.guide-topic').first().waitFor();
  if(await page.locator('.guide-topic').count()!==7)throw Error('Directory incomplete');
  await page.locator('.guide-topic[data-group="languages"]').click();
  await page.locator('.guide-tile').first().waitFor();
  if(await page.locator('.guide-tile').count()!==5)throw Error('Language library incomplete');
  await page.locator('a[href="#languages/nl/1"]').click();
  await page.locator('#language-nav').waitFor();
  await page.locator('#language-nav a[href="#applied/nl"]').click();
  await page.locator('#guide-screen fieldset input').first().waitFor();
  await page.goto(new URL('#workspace',base).href);
  await page.locator('#workspace-coach .guide-title').waitFor();
  console.log('Verified directory, dedicated language course, applied practice and study coach');
  for (const [label,track,title] of tracks) {
    await page.locator('#track-picker > summary').click();
    await page.getByRole('tab',{name:label,exact:true}).click();
    await page.locator('html[data-curriculum="'+track+'"]').waitFor();
    for (const route of routes) {
      const name = route[0].toUpperCase()+route.slice(1);
      await page.getByRole('link',{name,exact:true}).click();
      await page.getByRole('heading',{name:route === 'workspace' ? title : name,level:1,exact:true}).waitFor();
    }
  }
  await page.getByRole('link',{name:'Practice',exact:true}).click();
  await page.getByRole('link',{name:'Calibration Lab',exact:true}).click();
  await page.locator('#calibration').getByRole('heading',{name:'Calibration Lab'}).waitFor();
  await page.goto(new URL('#exercise/PSM90-DIAG-CODING',base).href);
  await page.getByRole('dialog',{name:'Diagnostic · coding'}).waitFor();
  await page.keyboard.press('Escape');
  await page.goto(new URL('#interview/exercise/algorithm-1-1',base).href);
  await page.getByRole('dialog',{name:'Reverse words'}).waitFor();
  await page.keyboard.press('Escape');
  for (const [hash,title] of [
    ['#academy/europe','زبان و مهاجرت کاری'],
    ['#academy/europe/profile13','Professional evidence'],
    ['#academy/europe/start/nl/1','روز 1'],
    ['#academy/europe/talk/sv/24','مکالمه'],
    ['#academy/europe/field/craft','rounding complaint'],
    ['#academy/europe/nl/1','اولین برخورد'],
    ['#academy/europe/sv/test5','B2'],
    ['#academy/europe/nl/write5','کارگاه نوشتن'],
    ['#academy/europe/fr/write2','کارگاه نوشتن'],
    ['#academy/europe/db16','Relational databases'],
    ['#academy/europe/design24','Software architecture'],
    ['#academy/europe/career48','European engineering profile'],
    ['#academy/europe/jobs/be','بلژیک'],
    ['#academy/europe/docker','Dockerize'],
    ['#academy/europe/java','Java & Spring'],
    ['#academy/europe/fullstack','Full-stack project'],
    ['#academy/review','Professional reviews'],
    ['#academy/review/craft','Measure a change without rewarding busywork'],
    ['#academy/project/evaluation','Price an AI-assisted engineering pilot'],
    ['#academy/studies','Project workshops'],
    ['#academy/course/mastery-24/5','Defend a solution under a changed resource limit'],
    ['#academy/course/web300/21','Deliver a review that survives a new release'],
    ['#academy/course/archlab/34','Defend an architecture under combined failure'],
    ['#academy/transfer','Transfer labs'],
    ['#academy/transfer/craft','Rebuild concurrency from a trace'],
    ['#academy/course/craft/16','Lead a handoff you can leave'],
    ['#academy/course/ceh/28','Defend a cross-control assurance report'],
    ['#academy/course/ai300/8','Decide whether to expand an AI pilot'],
    ['#academy/course/ceh/1','Set an assessment boundary'],
    ['#academy/course/ai300/4','Rehearse a controlled shutdown'],
    ['#academy/course/cloudlab/4','Survive the loss of a zone'],
    ['#q1/course/architecture','Software Architecture'],
    ['#q1/course/design','System Design'],
    ['#q1/course/fullstack','Full Stack Software Engineer'],
    ['#q1/day/1','Turn goals into constraints'],
    ['#q1/day/2','Estimate peak demand'],
    ['#q1/day/90','Full-stack hiring panel'],
    ['#node/session/1','Runtime, modules and npm'],
    ['#backend/day/1','Predict BFA-002'],
    ['#backend/day/90','Make the readiness decision'],
    ['#security/course/appsec/1','Trace trust boundaries'],
    ['#security/course/agents/8','Evaluate before release'],
    ['#social/week/01','Permission, trust and human factors'],
    ['#devops/network/NET-06','DNS, DHCP'],
    ['#red-readiness/week/08','Validate a measurement'],
    ['#reverse/week/01','Memory model'],
  ]) {
    await page.goto(new URL(hash,base).href);
    await page.getByRole('heading',{level:1,name:new RegExp(title)}).waitFor();
    if (hash === '#academy/europe/field/craft') {
      await page.getByRole('button',{name:'Run reference checks',exact:true}).click();
      await page.getByText(/^Reference passed ·/).waitFor();
      await page.getByText('python3 labs/projects/run.py craft',{exact:true}).waitFor();
      await page.getByRole('link',{name:'Open project guide'}).waitFor();
      await page.getByText('python3 labs/finals/run.py craft --report tests.json',{exact:true}).waitFor();
      await page.getByRole('button',{name:'Download final brief'}).waitFor();
      await page.getByText('Top 1% target · practice rubric',{exact:true}).click();
      await page.getByLabel('Practice level · Team leadership').selectOption('3');
      await page.getByText(/^Practice estimate · 15\/100/).waitFor();
      console.log('Verified live fieldwork reference, defect comparison, integration project and final rubric');
      await page.getByRole('link',{name:'Practice without answers'}).click();
      await page.getByRole('heading',{name:'Reconcile a weighted payout ledger'}).waitFor();
      if(await page.locator('#choices a').count()!==40)throw Error('Missing coding exam');
      const url=await page.locator('header a[download]').evaluate(a=>a.href);
      const download=await page.request.get(url);
      if(!download.ok()||(await download.body()).readUInt32LE(0)!==0x04034b50)throw Error('Missing practice ZIP');
      console.log('Verified 40 answer-free exams and live practice ZIP');
      await page.getByRole('link',{name:'تمرین در محیط کدنویسی'}).click();
      await page.locator('#area option[value="craft"]').waitFor({state:'attached'});
      if(await page.locator('#area').inputValue()!=='craft'||await page.locator('#area option').count()!==40||
         await page.locator('#track option').count()!==17)throw Error('Incomplete online workspace');
      await page.locator('#lang').selectOption('py');
      if(!(await page.locator('#code').inputValue()).includes('def solve'))throw Error('Missing Python template');
      await page.locator('#direct').waitFor();
      console.log('Verified live coding studio, 17 learning tracks, 40 projects and language switching');
    }
    if (hash === '#academy/europe/nl/1') await page.getByText(/^A0-01 ·/).waitFor();
    if (hash === '#academy/europe/docker') await page.getByRole('link',{name:'Laravel Compose · three-day lab'}).waitFor();
    if (hash === '#security/course/appsec/1') await page.getByRole('button',{name:'Run 5 checks'}).waitFor();
    if (hash.startsWith('#social/')) await page.getByLabel('Confidence before deciding').waitFor();
  }
  await page.goto(new URL('#devops/exercise/DEVOPS-49',base).href);
  await page.getByRole('dialog').getByRole('button',{name:'Check selection'}).waitFor();
  await page.keyboard.press('Escape');
  await page.locator('#study-plan > summary').click();
  await page.getByRole('button',{name:'Save weekly plan'}).waitFor();
  await page.goto(new URL('ielts.html',base).href);
  await page.getByRole('heading',{level:1,name:'IELTS · Band 9'}).waitFor();
  await page.goto(new URL('ielts.html#validation',base).href);
  await page.getByRole('heading',{level:1,name:'اعتبارسنجی و سطح ماک‌ها'}).waitFor();
  await page.getByRole('heading',{name:'Speaking · صدای واقعی و نمرهٔ مرجع'}).waitFor();
  await page.getByLabel('مسیر مقایسه').selectOption('general');
  await page.locator('a[href="#test/d/general/listening"]').waitFor();
  console.log('Verified IELTS evidence and four-form comparison');
  await page.goto(new URL('ielts.html#coach',base).href);
  await page.getByRole('link',{name:'شروع تمرین پیشنهادی'}).click();
  await page.getByRole('button',{name:'بررسی پاسخ و دلیل'}).waitFor();
  console.log('Verified adaptive IELTS coach and diagnostic activity');
  await page.goto(new URL('ielts.html#week/12',base).href);
  await page.locator('a.tile.speaking').waitFor();
  await page.goto(new URL('ielts.html#test/c/academic/listening',base).href);
  await page.getByRole('button',{name:'تمرین آزاد'}).click();
  await page.getByRole('button',{name:'پخش صدای انسانی'}).first().click();
  await page.getByRole('button',{name:'مکث',exact:true}).waitFor();
  await page.goto(new URL('ielts.html#test/d/general/speaking',base).href);
  await page.getByRole('button',{name:'تمرین آزاد'}).click();
  await page.getByRole('button',{name:'پایان و ثبت'}).click();
  // Credited course speech only. Exercise actual same-origin model loading,
  // decoding and transcription after deployment without microphone permissions.
  const sample=await readFile(new URL('../site/ielts/audio/c2.mp3',import.meta.url));
  await page.locator('input[type=file]').setInputFiles({
    name:'sample.mp3',mimeType:'audio/mpeg',buffer:sample.subarray(0,50000)
  });
  await page.getByRole('button',{name:'تبدیل صدا به متن در دستگاه'}).click();
  await page.getByText(/متن آماده است/).waitFor({timeout:120000});
  const transcript=await page.getByLabel('متن انگلیسی بازبینی‌شدهٔ گفتار').inputValue();
  if (!/weather|change|distance/i.test(transcript)) throw Error('Check published speech recognition');
  await page.getByRole('button',{name:'تحلیل و ثبت بازخورد'}).click();
  await page.getByText('Pronunciation · ارزیابی انسانی').waitFor();
  console.log('Verified recorded listening, local speech recognition and feedback');
  await page.goto(new URL('ielts.html#test/a/academic/writing',base).href);
  await page.getByRole('button',{name:'تمرین آزاد'}).click();
  await page.locator('textarea').first().fill('Many people is using the library today.');
  await page.locator('textarea').last().fill('Other people prefer a quiet place to read.');
  await page.getByRole('button',{name:'پایان و ثبت'}).click();
  await page.locator('details.local-index').waitFor();
  const coach=page.locator('.rewrite').first();
  await coach.getByRole('button',{name:'بازنویسی با مدل T5'}).click();
  await coach.getByText(/پیشنهاد مدل/).waitFor({timeout:185000});
  await coach.getByText('Many people are using the library today.',{exact:true}).waitFor();
  await page.goto(new URL('ielts.html#pronunciation',base).href);
  await page.getByRole('button',{name:'ارزیابی تلفظ با صدا'}).waitFor();
  const ready=await page.evaluate(async()=>{
    const root=document.querySelector('script[src*="ielts/app.mjs"]').src;
    const {assessPronunciation,pronunciationPrompts,customReference}=await import(new URL('./pronunciation.mjs',root));
    const reference=pronunciationPrompts[0];
    const dictionary=await (await fetch(new URL('./pronunciation-dictionary.json',root))).json();
    if(customReference('I often study in the local library.',dictionary)?.words.length!==7) return false;
    const silence=assessPronunciation({pcm:new Float32Array(30000),reference,transcript:reference});
    return pronunciationPrompts.length===12&&silence.score===null&&silence.warnings.length>0;
  });
  if(!ready) throw Error('Published read-aloud assessment failed');
  console.log('Verified live T5 inference, pronunciation module and silence rejection');
  await page.goto(new URL('challenges.html#all',base).href);
  await page.locator('a.tile').first().waitFor();
  if (await page.locator('a.tile').count() < 86) throw Error('Missing advanced challenges');
  if (errors.length) throw Error(errors.join('\n'));
  console.log('Verified all twelve curriculum tabs, the networking lab, calibration, exercise deep links and planner at '+base.pathname);
} finally {
  await browser.close();
}
