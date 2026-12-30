import {el,field,link,p,en,block,card,grid,row,action,submit,note,select,screen,route,fold,fa,day,button} from '../extension/common.mjs';
import {skills,tracks,keyOf,overall,words,recentBands} from './model.mjs';
import {state,save,schedule,review} from './state.mjs';
import {lessons,resources} from './lessons.mjs';
import {foundation,checkpoints,practice} from './plan.mjs';
import {coachPage} from './coach-view.mjs';
import {speaker,silence,recorder} from './sound.mjs';
import {pronunciationLab,leaveLab} from './pronunciation-lab.mjs';
import {mocks,testPage,result,cleanup,leaveExam,historyList} from './exam.mjs';

const done = l => !!state.lessons[keyOf(l)]?.date;
const weekLessons = week => lessons.filter(l=>l.week===week);
const next = () => lessons.find(l=>!done(l));
const due = () => Object.entries(state.reviews).filter(([,v])=>v.due && v.due<=day());
const openReviews = () => Object.values(state.reviews).filter(item=>item.due);
const go = l => '#lesson/'+keyOf(l);
const step = (n,title) => el('h2',fa(n)+' · '+title);
const reference = (title,url,note) => card(link(title,url),p(note,'muted'));

function weekNav(n) {
  const list = block('div','week');
  for(let w=1;w<=12;w++){
    const a = action(fa(w),'#week/'+w);
    if(n===w) a.setAttribute('aria-current','step');
    const count=weekLessons(w).filter(done).length;
    if(count===4) a.textContent+=' ✓';
    a.setAttribute('aria-label','هفتهٔ '+fa(w)+'، '+fa(count)+' از ۴ درس');
    list.append(a);
  }
  return list;
}

function plan() {
  const count = lessons.filter(done).length;
  const meter = Object.assign(el('progress'),{max:lessons.length,value:count});
  meter.setAttribute('aria-label','درس‌های انجام شده');
  const summary = block('div','metric',el('strong',fa(count)+' از '+fa(lessons.length)),meter,
    p('درس با تمرین ثبت‌شده','muted'),link(fa(due().length)+' مرور امروز · '+fa(openReviews().length)+' مورد باز','#progress'));
  const title = Object.assign(el('h1','IELTS · Band 9'),{dir:'ltr',lang:'en'});
  const lead = block('div','',p('۱۲ هفته   /   چهار مهارت   /   شش روز در هفته','eyebrow'),title,
    p('اول یک نمونه از عملکردت ثبت کن. بعد هر هفته چهار درس را تمرین کن و روز ششم روی محتوای تازه نتیجه را بسنج.'),
    row(action('تمرین پیشنهادی امروز','#coach',true),action('چهار ماک و بازخورد','#mocks'),action('ماک با گفت‌وگوی واقعی','#test/a/'+state.track+'/listening'),action('تلفظ و آهنگ خواندن','#pronunciation'),next()?action('ادامهٔ درس‌ها',go(next())):action('بازآزمایی نهایی','#week/12')));
  const chooser = row();
  select(chooser,'مسیر آزمون',Object.entries(tracks),state.track,t=>{state.track=t;save();plan();});
  const setup = card(el('h2','هدف و نقطهٔ شروع'),chooser,
    p('نوع آزمون را با مقصدت تطبیق بده. Reading و تکلیف اول Writing در دو مسیر متفاوت‌اند. درس‌های مشترک با تغییر مسیر باقی می‌مانند.'),
    p('هدف این برنامه تسلط در هر چهار مهارت است. سطح فعلی و زمان رسیدن به نمرهٔ ۹ را فقط با درس‌های تکمیل‌شده نمی‌شود تعیین کرد.','muted'));
  const prep = fold('اگر متن و مکالمهٔ پایه هنوز دشوار است',
    p('یک چرخهٔ دو هفته‌ای را با این چهار تمرین تکرار کن. با متن تازه، وقتی پیام اصلی، سه جزئیات، یک بند منسجم و یک دقیقه گفتار قابل‌فهم داری، تعیین سطح را از نو انجام بده.'),
    ...foundation.flatMap(([s,v])=>[el('h3',s),p(v)]));
  const routine = card(el('h2','در هر هفته چه کار کنم؟'),
    p('روزهای ۱ تا ۴ هر روز یک مهارت. ده دقیقه بازیابی از حافظه، بیست دقیقه درس و مثال، بیست دقیقه تمرین و ده دقیقه تحلیل خطا.'),
    p('روز ۵ دو خطا را بدون دیدن جواب اصلاح کن و یک نمونهٔ واقعی بخوان یا بشنو. روز ۶ آزمون هفتگی و بازخورد. روز ۷ استراحت. برای ماک جامع حدود سه ساعت جدا بگذار.'),prep);
  const tiles = Object.entries(skills).map(([skill,title])=>{
    const all=lessons.filter(l=>l.skill===skill);
    const lesson=all.find(l=>!done(l))||all.at(-1);
    const a=link('',go(lesson),'card tile '+skill);
    a.append(el('b',title),el('h3',lesson.title),el('small',fa(all.filter(done).length)+' از ۱۲ درس'));
    return a;
  });
  screen('plan','IELTS · Band 9',block('section','hero',lead,summary),block('div','quad',...tiles),
    el('h2','انتخاب هفته'),weekNav(),block('div','pair',setup,routine),
    row(action('فهرست دوره‌ها','./#courses'),action('محاسبهٔ Overall و کارنامه','#progress'),action('آزمون و صدای رسمی','#sources')));
}

function weekPage(week) {
  const title='هفتهٔ '+fa(week);
  const tiles=weekLessons(week).map((l,i)=>{
    const a=link('',go(l),'card tile '+l.skill);
    a.append(el('b',skills[l.skill]),el('h3',l.title),el('small',done(l)?'تمرین ثبت شد ✓':'روز '+fa(i+1)));
    return a;
  });
  const last = card(el('h2','روز ششم · سنجش مستقل'),p(checkpoints[week-1]),
    row(action('ماک‌ها','#mocks'),action('منابع رسمی','#sources')));
  note(last,'نام فرم، نتیجه و تغییر لازم برای هفتهٔ بعد',state.weekly[week],v=>{state.weekly[week]=v;save();});
  screen('week',title,el('h1',title),weekNav(week),block('div','quad',...tiles),
    card(el('h2','روز پنجم · اصلاح دو خطا'),p('از خطاهای این هفته دو نمونه انتخاب کن. جملهٔ مشکل‌دار را بدون نگاه کردن بازسازی کن. سپس قاعده را روی مثال ناآشنایی اعمال کن و نتیجه را با منبع بسنج.'),action('دفتر مرور','#progress')),
    last,week<12?action('هفتهٔ بعد','#week/'+(week+1),true):action('جمع‌بندی دوره','#progress',true));
}

function lesson(l) {
  const key=keyOf(l);
  const work=state.lessons[key]??={};
  const change=k=>v=>{work[k]=v;save();};
  const listening=l.skill==='listening';
  const speaking=l.skill==='speaking';
  const opening=card(step(1,'روش کار'),p(l.teach));
  const practice=card(step(2,'تمرین مستقل'));
  if(listening) practice.append(p(l.task),speaker(l.example),fold('متن شنیداری برای بررسی یا هم‌تمرینی',en(l.example)));
  else practice.append(en(l.example),p(l.task));
  if(speaking) practice.append(recorder(),action('آزمایشگاه تلفظ','#pronunciation'));
  const output=p('','muted');
  const input=note(practice,speaking?'پیاده‌سازی بخشی از گفتار یا یادداشت ارزیابی':'پاسخ من',work.answer,v=>{change('answer')(v);count();},{rows:5,spellcheck:false,maxLength:8000});
  function count(){output.textContent=fa(words(input.value))+' واژهٔ تقریبی';}
  count();
  practice.append(output);
  const feedback=fold('پاسخ نمونه و دلیل · پس از تلاش باز کن',p(l.solution));
  const close=card(step(3,'بازبینی و کاربرد تازه'),feedback,p(l.transfer));
  const score=select(close,'خودارزیابی تمرین از ۳', [['','انتخاب کن'],...['0','1','2','3'].map(x=>[x,fa(+x)])],work.score??'',change('score'));
  const correction=note(close,'تفاوت با نمونه و یک شاهد از تمرین تازه',work.repair,change('repair'));
  const status=p(work.date?'آخرین ثبت در '+work.date:'','muted');
  status.setAttribute('role','status');
  const finish=submit('ثبت تمرین و مرور فردا',()=>{
    if(!input.value.trim()||!correction.value.trim()||!score.value) {
      status.textContent='پاسخ، امتیاز و شاهد تمرین تازه را ثبت کن.';
      (!input.value.trim()?input:!score.value?score:correction).focus();
      return;
    }
    work.date=day();
    schedule('lesson/'+key,l.skill,l.title,go(l),work.repair);
    status.textContent='تمرین ثبت شد و فردا برای مرور برمی‌گردد.';
  });
  const following=lessons[lessons.indexOf(l)+1];
  close.append(status,row(finish,following && following.week===l.week?action('درس بعدی',go(following)):action('ارزیابی هفته','#week/'+l.week)));
  screen('week',l.title,row(link('هفتهٔ '+fa(l.week),'#week/'+l.week),el('b',skills[l.skill],'eyebrow')),el('h1',l.title),
    opening,practice,close);
}

function reviews() {
  const list=card(el('h2','مرور فاصله‌دار'),
    p('فردای ثبت، سپس ۳، ۷ و ۱۴ روز پس از هر موفقیت برگرد. پیش از باز کردن یادداشت، یک نمونهٔ تازه را بدون کمک حل کن. در صورت خطا فاصله به یک روز برمی‌گردد.','muted'));
  const queue=due();
  if(!queue.length) list.append(p('مروری برای امروز باقی نمانده است.'));
  for(const [,entry] of queue) {
    const item=fold(skills[entry.skill]+' · '+entry.label,p(entry.comment||'پاسخ قبلی و دلیل آن را مرور کن.'),
      action('بررسی تمرین',entry.url),
      row(button('نیاز به تکرار',()=>{review(entry,false);progress();}),submit('نمونهٔ تازه را حل کردم',()=>{review(entry,true);progress();})));
    list.append(item);
  }
  const future=openReviews().filter(v=>v.due>day()).sort((a,b)=>a.due.localeCompare(b.due));
  if(future.length) list.append(fold('مرورهای بعدی · '+fa(future.length),...future.map(v=>p(v.due+' · '+v.label))));
  return list;
}

function trend() {
  const {summary,comparable}=recentBands(state.bands,state.track);
  const box=card(el('h2','ثبات در سه ماک اخیر · '+tracks[state.track]),
    p('فقط ماک‌های همین مسیر با نام مستقل، ارزیاب، فرم ناآشنا و زمان استاندارد شمرده می‌شوند. موارد را به ترتیب اجرا ثبت کن. این قاعده تمرینی است و نتیجهٔ آزمون را پیش‌بینی نمی‌کند.','muted'));
  box.append(p(fa(comparable.length)+' از ۳ ثبت واجد شرایط'));
  if(comparable.length){
    const tiles=block('div','quad');
    for(const {skill,scores,minimum} of summary) {
      const tile=link('','#lesson/12/'+skill,'card tile '+skill);
      tile.append(el('b',skills[skill]),en(scores.join(' / ')),el('small','کمترین نمره '+fa(minimum)+' · سنجش نهایی'));
      tiles.append(tile);
    }
    box.append(p('از جدید به قدیم','muted'),tiles);
    const target=comparable.filter(r=>overall(r.scores)===9).length;
    const all=comparable.filter(r=>r.scores.every(n=>n===9)).length;
    box.append(p('تعداد نمرهٔ کل ۹ در این ماک‌ها '+fa(target)+' است. در '+fa(all)+' مورد هر چهار مهارت ۹ بوده‌اند.'));
  }
  return box;
}

function bands() {
  const box=card(el('h2','محاسبهٔ Overall از چهار Band'),
    p('نمره‌های یک کارنامه یا یک ماک ارزیابی‌شده را وارد کن. میانگین به نزدیک‌ترین نیم‌نمره گرد می‌شود. مثلاً ۹، ۹، ۸٫۵، ۸٫۵ میانگین ۸٫۷۵ و نمرهٔ کل ۹ می‌دهد.','muted'));
  const items=[['','—'],...Array.from({length:19},(_,i)=>[String(i/2),String(i/2)])];
  const group=block('div','quad');
  const result=p('هر چهار مقدار را انتخاب کن.','ok');
  result.setAttribute('role','status');
  function values(){return inputs.map(input=>input.value===''?null:Number(input.value));}
  function update() {
    const ns=values(), score=overall(ns);
    result.textContent=score===null?'هر چهار مقدار را انتخاب کن.':'Overall '+score+' · Mean '+ns.reduce((a,b)=>a+b)/4;
    add.disabled=score===null;
  }
  const inputs=Object.values(skills).map(s=>select(group,s,items,'',update));
  box.append(group,result);
  const source=select(box,'منبع نمره‌ها',[['practice','تمرین با ارزیاب'],['report','کارنامهٔ آزمون'],['self','تخمین شخصی']],'practice');
  const label=note(box,'شناسهٔ فرم و تاریخ آزمون بدون اطلاعات هویتی','',()=>{},{rows:1,maxLength:120});
  const fresh=field(box,'این فرم را پیش‌تر ندیده بودم','input',{type:'checkbox'});
  const timed=field(box,'هر چهار بخش را با زمان استاندارد انجام دادم','input',{type:'checkbox'});
  const add=submit('ثبت در کارنامه',()=>{
    if(!label.value.trim()){result.textContent='نام فرم و تاریخ را وارد کن.';label.focus();return;}
    const scores=values();
    state.bands.unshift({scores,track:state.track,fresh:fresh.checked,timed:timed.checked,sourceType:source.value,source:source.selectedOptions[0].textContent,label:label.value.trim(),date:day()});
    save();progress();
  });
  update();
  box.append(add);
  for(const record of state.bands) {
    const {track,scores,source,label}=record;
    const weak = Object.keys(skills).filter((_,i)=>scores[i]===Math.min(...scores));
    const section=fold(label+' · '+tracks[track]+' · '+source+' · Overall '+overall(scores),
      en(Object.values(skills).map((v,i)=>v+' '+scores[i]).join(' · ')),
      p(Math.min(...scores)===9?'روی موضوع تازه تکرار کن.':'اولویت دور بعد، تمرین مهارت‌های زیر است.'));
    if(Math.min(...scores)!==9) section.append(row(...weak.map(skill=>action(skills[skill],go(lessons.find(l=>l.skill===skill&&!done(l))||lessons.find(l=>l.skill===skill))))));
    section.append(button('حذف این ردیف',()=>{if(confirm('این کارنامه حذف شود؟')){state.bands.splice(state.bands.indexOf(record),1);save();progress();}}));
    box.append(section);
  }
  return box;
}

function progress() {
  const title='نتایج و مرور';
  screen('progress',title,el('h1',title),row(action('تمرین کوتاه با توجه به نتایج','#coach'),action('اعتبارسنجی نمره‌ها','#validation')),reviews(),trend(),bands(),historyList(),
    p('فایل خروجی این صفحه شامل پاسخ‌ها، نوشته‌ها و یادداشت‌های شخصی است. فایل صوتی را جدا دریافت کن. خروجی این بخش از نسخهٔ پشتیبان سایر دوره‌ها جداست.','muted'));
}

function sources() {
  const known=new Set(practice.map(([,url])=>url));
  const more=resources.filter(r=>!known.has(r.url));
  screen('sources','منابع رسمی',el('h1','منابع و آزمون‌های رسمی'),
    p('بازبینی در ۳۰ دسامبر ۲۰۲۶ · متن تمرین‌های این دوره مستقل است. منابع زیر ممکن است به اینترنت، حساب کاربری، رزرو یا خرید نیاز داشته باشند.'),
    grid(...practice.map(r=>reference(...r)),...more.map(r=>reference(r.title,r.url,r.note))));
}

route((page,a,b,c)=>{
  cleanup();
  leaveLab();
  silence();
  leaveExam(page,a);
  const item=lessons.find(l=>l.week===Number(a)&&l.skill===b);
  if(page==='week') weekPage(checkpoints[+a-1]?+a:1);
  else if(page==='lesson'&&item) lesson(item);
  else if(page==='validation'){
    const hash=location.hash;
    screen('validation','اعتبارسنجی',p('در حال آماده کردن مقایسه…'));
    import('./validation-view.mjs').then(({validationPage})=>{
      if(location.hash===hash)validationPage();
    }).catch(()=>{
      if(location.hash===hash)screen('validation','اعتبارسنجی',p('مقایسه بارگذاری نشد. صفحه را دوباره باز کن.'),action('ماک‌ها','#mocks'));
    });
  }
  else if(page==='coach') coachPage(a,b);
  else if(page==='pronunciation') pronunciationLab(a);
  else if(page==='mocks') mocks();
  else if(page==='test') testPage(a,b,c);
  else if(page==='result') result(a);
  else if(page==='progress') progress();
  else if(page==='sources') sources();
  else plan();
});
