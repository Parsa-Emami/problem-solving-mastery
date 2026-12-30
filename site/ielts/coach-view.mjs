import {el,p,en,block,card,row,action,submit,select,screen,fold,fa,day,field,link,button} from '../extension/common.mjs';
import {agenda,evidence,eligible,itemAt,mark,topicsFor} from './coach-model.mjs';
import {skills,tracks,words} from './model.mjs';
import {state,save} from './state.mjs';
import {forms} from './forms.mjs';
import {humanPlayer,recorder} from './sound.mjs';
import {rewriteCoach,disposeRewrite} from './rewrite.mjs';

const archive=new Map(forms.flatMap(form=>form.original)
  .filter(part=>part.audio).map(part=>[part.audio.file.replace('.mp3',''),part]));
const routeFor=topic=>'#coach/'+topic.skill+'/'+topic.id;
const official='https://ielts.org/take-a-test/your-results/ielts-scoring-in-detail';
const back=()=>row(link('برنامهٔ آیلتس','#plan'),link('فهرست دوره‌ها','./#courses'));
const practice=topic=>action('تمرین '+topic.title,routeFor(topic),true);
const lesson=topic=>action('درس مرتبط · هفتهٔ '+fa(topic.week),'#lesson/'+topic.week+'/'+topic.skill);
const references=()=>fold('چطور این پیشنهاد را انتخاب کردم؟',
  p('اول به سراغ کارهای باز و مرورهای موعددار برو. اگر چند مرور هم‌زمان داری، خطایی که با اطمینان مرتکب شدی زودتر پیشنهاد می‌شود. سپس شواهد آخرین تلاش و موضوع‌های تمرین‌نشده را می‌بینی. در اولویت مساوی، حداقل نمرهٔ پایین‌تر در سه ماک قابل‌مقایسهٔ ثبت‌شده و بعد تعداد تمرین کمتر، ترتیب را مشخص می‌کند.'),
  p('برای شنیدن و خواندن، تعداد پاسخ‌های غلط را در هر قالب می‌شمارم. سفیدها جدا هستند. برای نوشتن و گفتار، معیارهای قابل‌بررسی در متن و ضبط را پیشنهاد می‌دهم. کمبود شواهد به معنی ضعف نیست. دو مسیر در Listening و Speaking مشترک‌اند.'),
  p('این بررسی‌ها به سنجش تشخیص یک نکته کمک می‌کنند. انتخاب جملهٔ درست مهارت نوشتن یا صحبت‌کردن را ثابت نمی‌کند. برای ارزیابی کامل، پاسخ تازه‌ات را با چهار معیار رسمی به ارزیاب بده. نتیجهٔ این تمرین وارد Band نمی‌شود.'),
  row(link('معیارهای رسمی آیلتس',official),link('روش انتخاب و محدودیت‌ها','https://github.com/Parsa-Emami/problem-solving-mastery/blob/main/docs/ielts-coach-fa.md')));

function nextAction({active,reviews,first}){
  if(active){
    const expired=active.timed&&active.deadline<=Date.now();
    return card(el('h2','یک بخش باز داری'),
      p(skills[active.skill]+' · '+active.form.toUpperCase()+' · '+tracks[active.track]),
      p(expired?'مهلت این بخش تمام شده است. آن را باز کن تا نتیجه ثبت شود.':active.timed?'زمان در حال گذر است. پیش از تمرین به آزمون برگرد.':'پاسخ نیمه‌تمام را ادامه بده یا یک تمرین کوتاه انتخاب کن.'),
      action(expired?'ثبت بخش تمام‌شده':'بازگشت به بخش باز','#test/'+[active.form,active.track,active.skill].join('/'),true));
  }
  if(reviews) return card(el('h2','مرورهای موعددار دفتر'),
    p(fa(reviews)+' مورد برای یادآوری داری. پیش از نگاه کردن به یادداشت خودت، پاسخ را بازسازی کن.'),
    action('باز کردن دفتر مرور','#progress',true));
  if(!first) return card(el('h2','امروز بررسی کوتاه دیگری لازم نیست'),p('یک مثال ناآشنا از منابع رسمی بردار و با زمان استاندارد انجام بده.'),action('نمونه‌های رسمی','#sources'));
  const topic=first.candidate.topic;
  return card(el('b',skills[first.skill]+' · حدود پنج دقیقه','eyebrow'),el('h2',topic.title),
    p(first.reason),row(action('شروع تمرین پیشنهادی',routeFor(topic),true),lesson(topic)));
}

function skillCard({skill,topics,reason,signal,candidate,minimum,attempts,correct,due,future,finished}){
  const tile=card(el('h3',skills[skill]),p(fa(correct)+' پاسخ درست از '+fa(attempts)+' بررسی برنامه‌ریزی‌شده · '+fa(due)+' مرور امروز'),
    p(reason));
  if(minimum!==null) tile.append(p('کمترین Band ثبت‌شده در ماک‌های قابل‌مقایسه '+fa(minimum)+' است.','muted'));
  if(signal){
    const more=signal.reasons.map(s=>p(s));
    tile.append(fold('آخرین شاهد · فرم '+signal.form+' · '+signal.date,...more,action('دیدن کارنامهٔ این بخش','#result/'+signal.id)));
  }
  if(candidate) tile.append(practice(candidate.topic));
  if(future) tile.append(p('نزدیک‌ترین مرور بعدی · '+future,'muted'));
  const options=topics.map(t=>{
    const item=state.coach?.[t.id];
    const status=!item?'تازه':!item.due?'پایان چرخه':eligible(item,day())?'موعد مرور':item.due;
    return link(t.title+' · '+status,routeFor(t),'action');
  });
  tile.append(fold('همهٔ موضوع‌ها · '+fa(finished)+' چرخهٔ کامل از '+fa(topics.length),row(...options)));
  return tile;
}

function dashboard(){
  const plan=agenda(state,forms,day());
  const header=block('div','stack',p('راهنمای روزانه · '+day(),'eyebrow'),el('h1','امروز چه تمرینی انجام بدهم؟'));
  select(header,'مسیر پیشنهادها',Object.entries(tracks),state.track,value=>{state.track=value;save();dashboard();});
  const details=fold('داده‌های شخصی این تمرین',p('پاسخ و صدای این بخش در دفتر ذخیره نمی‌شوند. فقط تعداد، نتیجهٔ انتخابی، زمان مرور و وضعیت آخرین تمرین هر موضوع روی همین دستگاه و در خروجی شخصی می‌ماند.'),
    button('پاک کردن سابقهٔ بررسی‌های کوتاه',()=>{
      if(!confirm('فقط سابقه و زمان مرور بررسی‌های کوتاه حذف می‌شود. ادامه می‌دهی؟')) return;
      delete state.coach;
      save();
      dashboard();
    }));
  screen('coach','مربی روزانهٔ آیلتس',back(),header,nextAction(plan),
    el('h2','تمرین هر مهارت'),block('div','pair',...plan.rows.map(skillCard)),references(),details,
    row(action('ماک‌های چهارمهارتی','#mocks'),action('امتیاز تلفظ در بلندخوانی','#pronunciation'),action('سوابق و دفتر مرور','#progress')));
}

function produce(topic){
  const speaking=topic.skill==='speaking';
  const box=card(el('h2','حالا خودت پاسخ بساز'),p(topic.transfer));
  if(!speaking&&topic.skill!=='writing') return box;
  if(speaking) box.append(recorder(),p('پیش از خروج فایل را دریافت کن. برای بررسی تلفظ یک جمله، تمرین بلندخوانی را جدا باز کن.','muted'));
  const input=field(box,speaking?'متن پیاده‌شده از گفتار خودت':'نوشتهٔ کوتاه خودت','textarea',
    {rows:4,maxLength:1600,dir:'ltr',lang:'en',spellcheck:false});
  const summary=p('','muted');
  summary.setAttribute('role','status');
  const edits=block('div','stack');
  input.oninput=()=>{disposeRewrite();edits.replaceChildren();summary.textContent='';};
  const run=button('بازبینی متن تمرین',()=>{
    disposeRewrite();
    const answer=input.value.trim();
    if(!answer){
      input.focus();
      summary.textContent='اول پاسخ انگلیسی خودت را بنویس.';
      return;
    }
    summary.textContent=fa(words(answer))+' واژهٔ تقریبی. متن را با هدف این تمرین تطبیق بده. فقط خودت و ارزیاب معنای پاسخ را بررسی می‌کنید.';
    edits.replaceChildren(rewriteCoach({answer,skill:topic.skill}));
  });
  box.append(row(run,...(speaking?[action('بلندخوانی یک جمله','#pronunciation')]:[])),summary,edits,
    p('این متن فقط تا زمانی که صفحه باز است در دسترس توست.','muted'));
  return box;
}

function question(topic,item,container){
  if(item.clip){
    const source=archive.get(item.clip);
    container.append(p('پاسخ در ابتدای ضبط انسانی بانک پیشین است. پرسش را بخوان، به حدود یک دقیقهٔ اول گوش بده و بعد پخش را متوقف کن.'),
      humanPlayer(source.audio));
  }
  if(item.context) container.append(en(item.context));
  const prompt=en(item.prompt);
  prompt.id='tutor-prompt';
  container.append(prompt);
  if(item.options){
    const group=block('div','stack');
    group.dir='ltr';
    group.lang='en';
    group.setAttribute('role','group');
    group.setAttribute('aria-labelledby',prompt.id);
    const choices=item.options.map((label,i)=>field(group,String.fromCharCode(65+i)+'  '+label,'input',
      {type:'radio',name:'mini-answer',value:String(i)}));
    container.append(group);
    return {answer:()=>choices.findIndex(c=>c.checked),inputs:choices};
  }
  const input=field(container,'پاسخ انگلیسی کوتاه','input',{type:'text',dir:'ltr',maxLength:100,autocomplete:'off',spellcheck:false});
  input.setAttribute('aria-describedby',prompt.id);
  return {answer:()=>input.value,inputs:[input]};
}

function renderDrill(topic,signal){
  const previous=state.coach?.[topic.id];
  const opened=day();
  const item=itemAt(topic,previous,opened);
  const title=topic.title;
  const status=p('','warn');
  status.setAttribute('role','status');
  const problem=card(el('h2','بررسی کوتاه'));
  const {answer,inputs}=question(topic,item,problem);
  const confidence=select(problem,'چقدر به پاسخ اطمینان داری؟',[['','انتخاب کن'],['sure','مطمئنم'],['guess','مردد یا در حال حدس']],'');
  const after=block('div','stack');
  const origin=signal?card(el('h2','دلیل انتخاب از کارنامهٔ '+signal.form),
    p(signal.reasons[0]),action('بازگشت به همین نتیجه','#result/'+signal.id)):null;
  const submitAnswer=submit('بررسی پاسخ و دلیل',()=>{
    if(submitAnswer.disabled) return;
    const today=day();
    if(item!==itemAt(topic,previous,today)){
      status.textContent='روز تمرین عوض شد. برای دیدن پرسش تازه صفحه را بازخوانی کن. پاسخی ثبت نشد.';
      return;
    }
    const result=mark(topic,previous,today,answer(),confidence.value);
    if(!result){
      if(!confidence.value){status.textContent='درجهٔ اطمینانت را انتخاب کن.';confidence.focus();}
      else{status.textContent='پاسخت را مشخص کن.';inputs[0].focus();}
      return;
    }
    for(const input of [...inputs,submitAnswer,confidence]) input.disabled=true;
    const {ok,key,outcome,entry,tracked}=result;
    if(tracked){
      state.coach??={};
      state.coach[topic.id]=entry;
      save();
    }
    status.textContent='';
    const message={
      miss:'اول شاهد را پیدا کن و بعد یک بار به سؤال بدون گزینه‌ها پاسخ بده.',
      surprise:'از پاسخ اشتباهت مطمئن بودی. دقیقاً بنویس کدام نشانه برداشتت را تغییر می‌دهد.',
      guess:'با تردید پاسخ درست دادی. دلیل را از حافظه بازگو کن و در نوبت بعدی بسنج.',
      recalled:'دلیل انتخابت را با شاهد مقایسه کن. سپس همان روش را روی یک نمونهٔ متفاوت اجرا کن.'
    }[outcome];
    const heading=el('h2',ok?'پاسخ درست است':'این پاسخ به اصلاح نیاز دارد');
    heading.tabIndex=-1;
    const feedback=card(heading,el('b','پاسخ پذیرفته‌شده','eyebrow'),en(key),p(item.why),p(message),
      el('h3','روش تمرین'),p(topic.method));
    if(item.clip){
      const part=archive.get(item.clip);
      feedback.append(fold('متن ضبط برای بازبینی',en(part.script)));
    }
    feedback.append(p(!tracked?'تمرین آزاد بود و برنامهٔ مرور قبلی حفظ شد.':
      entry.due?'مرور بعدی با نمونهٔ دیگر · '+entry.due:'چرخهٔ این موضوع تمام شد. عملکردت را با یک فرم ناآشنا بررسی کن.','ok'));
    after.append(feedback,produce(topic),row(action('انتخاب تمرین بعدی','#coach',true),lesson(topic),action('نمونه‌های رسمی','#sources')));
    heading.focus();
  });
  problem.append(status,submitAnswer);
  const notice=!eligible(previous,day())?'تمرین آزاد · موعد مرور هنوز نرسیده یا چرخه کامل شده است. نتیجه در سابقه و زمان مرور اثری ندارد.':
    previous?.attempts>=topic.items.length?'این نمونه را قبلاً دیده‌ای. روش پاسخ را بدون کمک به یاد بیاور. برای سنجش مستقل نمونهٔ دیگری انتخاب کن.':
    'در بررسیِ مطمئن و درست، فاصلهٔ مرور ۳، ۷ و سپس ۱۴ روز می‌شود. با خطا یا تردید، فردا برمی‌گردی.';
  screen('coach',title,row(link('مربی روزانه','#coach'),link('برنامهٔ آیلتس','#plan')),
    p(skills[topic.skill]+' · '+tracks[signal?.track||topic.track||state.track],'eyebrow'),el('h1',title),
    ...(origin?[origin]:[]),p(notice,'muted'),problem,after);
}

export function coachPage(section,id){
  if(section==='result'){
    const signal=evidence(state.history.find(r=>r.id===id),forms);
    if(signal){
      const options=topicsFor(signal.skill,signal.track);
      const target=options.find(t=>t.id===signal.targets[0])||
        options.find(t=>eligible(state.coach?.[t.id],day()))||options[0];
      return renderDrill(target,signal);
    }
  }
  if(Object.hasOwn(skills,section)){
    const topic=topicsFor(section,state.track).find(t=>t.id===id);
    if(topic) return renderDrill(topic);
  }
  dashboard();
}
