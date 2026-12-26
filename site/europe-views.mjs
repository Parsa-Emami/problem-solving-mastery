import {words} from './data/europe/words.mjs';
import {starters,dictation,firstDay,greetings} from './data/europe/letters.mjs';
import {el,link,button,field,check,choice} from './dom.mjs';
import {panelCard as card,pageHeading} from './curriculum-ui.mjs';
import {actions,external,fold,status,download} from './session-view.mjs';
import {attempt,assessment,passed,queue,readEurope} from './europe-state.mjs';
import {languages,method,flemish} from './data/europe/languages.mjs';
import {levels} from './data/europe/units.mjs';
import {probes,question,solutions,synthesis,reading} from './data/europe/probes.mjs';
import {destinations,checked,journey} from './data/europe/destinations.mjs';
import {bridges} from './data/europe/bridges.mjs';
import {addDays,localDate} from './data/calendar.mjs';

const home='#academy/europe';
const repo='https://github.com/Parsa-Emami/problem-solving-mastery/';
const p=text=>el('p',text);
const box=(name,...nodes)=>{const b=el('div','',name); b.append(...nodes);return b;};
const go=(name,path='',primary=false)=>link(name,home+(path?'/'+path:''),'button '+(primary?'primary':'secondary'));
const sourceLinks=links=>actions(...links.filter(Boolean).map(row=>external(...row)));
const head=(title,detail,...links)=>pageHeading('specialization-practice-title',title,detail,...links);
const foreign=(text,lang)=>Object.assign(el('p',text,'eu-sample'),{dir:'ltr',lang});
const alert=ok=>ok?'ذخیره شد.':'فقط در این برگه نگهداری شد. نسخهٔ پشتیبان بگیر.';
const rights='اطلاعات حساس وارد نکن. یادداشت در مرورگر و نسخهٔ پشتیبان شخصی ذخیره می‌شود.';
const courses=Object.entries(languages);
const criteria=['شنیدن و بازیابی جزئیات','خواندن و تشخیص منظور','گفتار و تعامل','نوشتن منسجم','انتقال پیام به مخاطب دیگر'];

export function listen(text,lang){
  const controls=box('eng-form'),msg=status();
  const locale=field(controls,'گویش نمونه','select');
  for(const code of ({'nl-NL':['nl-NL','nl-BE'],'fr-BE':['fr-BE','fr-FR']}[lang]??[lang])) choice(locale,code,code);
  const play=rate=>{
    const synth=window.speechSynthesis;
    if(!synth||!window.SpeechSynthesisUtterance){
      msg.textContent='پخش در این مرورگر در دسترس نیست. از منبع شنیداری یا خواندن هم‌تمرین استفاده کن.';
      return;
    }
    const voice=synth.getVoices().find(v=>v.lang.replace('_','-').toLowerCase()===locale.value.toLowerCase());
    const speech=new SpeechSynthesisUtterance(text);
    speech.lang=locale.value;
    if(voice) speech.voice=voice;
    speech.rate=rate;
    speech.onerror=()=>{msg.textContent='صدا پخش نشد. از منبع شنیداری یا خواندن هم‌تمرین استفاده کن.';};
    msg.textContent=voice?'صدای مصنوعی · '+voice.name:'صدای دقیق این منطقه پیدا نشد. مرورگر ممکن است از صدای جایگزین استفاده کند.';
    synth.cancel();
    synth.speak(speech);
  };
  controls.append(actions(button('پخش طبیعی',()=>play(1)),button('پخش آهسته',()=>play(0.76)),
    button('توقف',()=>window.speechSynthesis?.cancel())),msg);
  return controls;
}

export function journal(store,id,label,english=false){
  const saved=store.value.europe[id]?.note;
  const form=box('eng-form'),msg=status();
  const note=field(form,label,'textarea',{maxLength:1800,dir:'auto',rows:4,value:saved?.text??''});
  const done=check(form,english?'I completed the task and verified the result':'تمرین عملی و بررسی نتیجه را انجام دادم',saved?.done);
  async function save(){
    const text=note.value.trim();
    if(done.checked&&text.length<12){msg.textContent=english?'Add at least 12 characters of evidence.':'برای ثبت تمرین، دست‌کم ۱۲ نویسه شواهد بنویس.';return;}
    const ok=await store.commit(s=>{
      const row=s.europe[id]??={};
      row.note={text,done:done.checked,at:Date.now()};
    },'draft');
    msg.textContent=english?(ok?'Saved.':'Tab only. Export a backup.'):alert(ok);
  }
  form.append(button(english?'Save evidence':'ذخیرهٔ یادداشت',save),msg,el('small',english?'Private browser data. Use synthetic examples only.':rights));
  return form;
}

function countryLinks(){
  return actions(...Object.entries(destinations).map(([id,c])=>go(c.name,'jobs/'+id)));
}
function homePage(root,rows,today){
  root.append(head('زبان و مهاجرت کاری','سوئد، هلند، بلژیک و نروژ · از شروع زبان تا دفاع از یک تصمیم حرفه‌ای',
    go('مقایسهٔ مقصدها','jobs'),go('تمرین مهندسی','skills'),go('۴۰ مسئلهٔ مستقل','field'),link('Academy','#academy/practice','button secondary')));
  const due=courses.flatMap(([key,c])=>queue(c.lessons,key,rows,today).due.map(i=>go(c.name+' · '+i.title,key+'/'+i.n)));
  root.append(card('امروز از کجا شروع کنم؟',
    p('یک زبان اصلی انتخاب کن. اگر از صفر شروع می‌کنی، ابتدا معرفی و درخواست تکرار را تمرین کن. اگر قبلاً خوانده‌ای، بدون دیدن پاسخ‌ها آزمون سطح احتمالی را انجام بده و از اولین مهارتی شروع کن که هنوز مستقل انجام نمی‌دهی.'),
    due.length?actions(...due):actions(go('اولین درس هلندی','nl/1',true),go('اولین درس سوئدی','sv/1')),
    p('بلژیک سه زبان رسمی دارد. برای فلاندر از هلندی و نمونه‌های بلژیکی آن، برای والونی فرانسوی‌زبان از فرانسوی و برای شرق آلمانی‌زبان از آلمانی استفاده کن. در بروکسل زبان تیم را بپرس.')));
  const list=box('eng-phases');
  for(const [key,c] of courses){
    const q=queue(c.lessons,key,rows,today);
    const next=q.due[0]??q.next;
    const progress=Object.assign(el('progress','','bar'),{max:c.lessons.length,value:q.completed.length});
    progress.setAttribute('aria-label',c.name+' · درس‌های تمرین‌شده');
    list.append(card(c.name,foreign(c.native,c.locale),p(c.region),
      p(q.completed.length+' از ۲۴ واحد · '+q.due.length+' مرور امروز'),progress,
      go('واژگان · '+words[key].filter(i=>rows[key+'/w'+i.n]?.last?.due<=today).length+' مرور',key+'/words'),
      actions(go('برنامهٔ '+c.name,key),go(next?'تمرین '+next.n:'آزمون‌ها',next?key+'/'+next.n:key+'/test5',true))));
  }
  root.append(list,card('پروندهٔ شغلی',countryLinks(),p('در هر کشور یک فرصت واقعی انتخاب کن. تناسب فنی، امکان اقدام برای مجوز و نیاز به مسکن سه تصمیم جداگانه‌اند.')),
    card('برنامهٔ پیشنهادی ۲۰ ساعت در هفته',p('۱۰ ساعت مهندسی، ۶ جلسهٔ یک‌ساعتهٔ زبان، ۲ ساعت بررسی آگهی و ۲ ساعت بازخورد و جبران. زمان زبان را از سقف هفتگی کم کن. این پیشنهاد برنامهٔ فنی ذخیره‌شده را تغییر نمی‌دهد.'),
      go('هشت مسیر فنی و فردی','skills'),external('راهنما و جدول پوشش',repo+'blob/main/docs/europe.md')),
    card('روش و محدودیت',p('A0 اینجا نقطهٔ شروع پیش از A1 است. برچسب سطح نشان می‌دهد برای چه کاری تمرین می‌کنی. آزمون‌های داخلی جای مدرک رسمی یا ارزیابی مستقل را نمی‌گیرند. سرعت پیشرفت را با نمونهٔ تازه و بازخورد بسنج.'),sourceLinks(method)));
}

function primer(lang,c){
  const a=starters[lang],say=s=>listen(s,c.locale),line=s=>foreign(s,c.locale);
  return fold('A0 · '+a.name+' و هجی',p(dictation),line(a.alphabet),say(a.audio),
    ...(a.extra?[line(a.extra)]:[]),line(a.ask),p(a.meaning),say(a.ask),p('سه نام را بشنو و بنویس.'),say(a.spelling),
    fold('کلید هجی',line(a.names),line(a.spelling),p(a.hint),say(a.names)),external(a.name,a.source));
}
function overview(root,lang,c,rows,today){
  const q=queue(c.lessons,lang,rows,today);
  const target=q.due[0]??q.next;
  root.append(head(c.name+' · A0 تا B2',c.region+' · '+q.completed.length+' از ۲۴ واحد تمرین شده',go('همهٔ زبان‌ها'),target?go('ادامهٔ درس '+target.n,lang+'/'+target.n,true):go('ارزیابی B2',lang+'/test5')),
    card('یک هفتهٔ تمرین',primer(lang,c),p(c.sound),go('شروع ۱۲ روزه','start/'+lang),go('تمرین مکالمه','talk/'+lang),go('واژگان و مرور · ۷۶ کارت',lang+'/words'),
      p('روز اول یک متن جدید، روز دوم بازسازی و تغییر نقش، روز سوم شنیدن یک گویندهٔ دیگر، روز چهارم خواندن و خلاصه، روز پنجم گفت‌وگو با بازخورد و روز ششم بازنویسی بدون الگو. برای هر واحد تا تسلط روی تکلیف وقت بگذار.'),
      p('روزانه ۱۰ دقیقه مرور، ۱۵ دقیقه شنیدن و تقلید، ۱۰ دقیقه خواندن، ۱۵ دقیقه صحبت و ۱۰ دقیقه نوشتن. برای شروع کوتاه، یک فایل ۳۰ثانیه‌ای را دو بار بشنو، سه عبارت را از حافظه بساز و یک پیام بفرست یا برای خودت ضبط کن.'),
      p('بعد از پاسخ درست، فاصله‌های پیشنهادی ۱، ۳، ۷، ۱۴ و ۳۰ روز است. خطا مرور را به فردا برمی‌گرداند. تمرین زودتر از موعد فاصله را افزایش نمی‌دهد.'),
      sourceLinks([c.input,c.more,c.model])));
  if(q.due.length)root.append(card('مرور امروز',actions(...q.due.map(i=>go(i.title,lang+'/'+i.n)))));
  for(const [index,l] of levels.entries()){
    const list=box('eng-list q-agenda');
    for(const item of q.list.filter(i=>i.level===l)){
      const a=link('',home+'/'+lang+'/'+item.n);
      a.dataset.complete=String(q.completed.includes(item));
      const info=box('eu-info',el('strong',item.title));
      if(item.row?.last)info.append(el('small','مرور بعدی · '+item.row.last.due));
      a.append(el('span',String(item.n)),info,el('span',q.completed.includes(item)?'✓':'←'));
      list.append(a);
    }
    const route=lang+'/test'+(index+1);
    const result=assessment(rows[route],today);
    const label=result.passed?'تمرین و بازآزمون موفق':result.done?'تمرین بیشتر':result.open?'بازآزمون آماده است':result.due?'بازآزمون از '+result.due:'آزمون مستقل';
    root.append(card(l.name,p(l.goal),p(c.path[index]),list,actions(
      go('کارگاه نوشتن · '+l.name,lang+'/write'+(index+1)),go(label+' · '+l.name,route))));
    if(lang==='nl'){
      const [,text,tip]=flemish[index];
      root.append(fold('هلندی بلژیک · '+l.name,foreign(text,'nl-BE'),listen(text,'nl-BE'),p(tip),
        sourceLinks([['Taaladvies · زمان','https://taaladvies.net/voormiddag-namiddag/'],['Taaladvies · کارت','https://taaladvies.net/bankkaart-of-bankpas-of-pinpas/'],c.more])));
    }
  }
  const mistakes=q.list.filter(i=>i.row?.miss);
  root.append(card('دفتر عبارت‌ها و خطاها',p('عبارت را ابتدا از روی معنی بازسازی کن و سپس پاسخ را باز کن. خروجی شامل یادداشت‌های شخصی است.'),
    ...mistakes.map(i=>fold(i.title,foreign(i.row.miss.answer,c.locale),foreign(i.answer,c.locale),p(i.rule))),
    button('دریافت دفتر تمرین',()=>download('language-'+lang+'.md',q.list.map(i=>[
      '## '+i.n+' · '+i.title,i.gloss,i.source,i.rule,'اولین پاسخ · '+(i.row?.first?.answer??'—'),
      'آخرین خطا · '+(i.row?.miss?.answer??'—'),'مرور بعدی · '+(i.row?.last?.due??'—'),i.row?.note?.text??'',
    ].join('\n\n')).join('\n\n'))),link('پشتیبان همهٔ مسیرها','#academy/progress','reference-link')));
}

function opening(store,lang,c){
  const form=box('eng-form'),msg=status(),list=words[lang].slice(0,20),lines=greetings[lang];
  const quiz=firstDay.indexes.map(n=>{
    const item=list[n-1],input=field(form,item.hint,'input',{dir:'ltr',lang:c.locale,maxLength:160,autocomplete:'off',spellcheck:false});
    return {item,input,id:lang+'/w'+n};
  });
  form.append(button('بررسی ده پاسخ',async()=>{
    if(quiz.some(q=>!q.input.value.trim())){msg.textContent='همهٔ سؤال‌ها را پاسخ بده.';return;}
    const saved=await store.commit(s=>{
      for(const q of quiz)s.europe[q.id]=attempt(s.europe[q.id],q.input.value,q.item.word,localDate(),Date.now());
    },'draft');
    const missed=quiz.filter(q=>!store.value.europe[q.id].last.hit);
    msg.textContent=(10-missed.length)+'/10 · '+alert(saved)+' '+missed.map(q=>q.item.hint+' ← '+q.item.word).join('، ');
  }),msg);
  return fold(firstDay.intro,p(firstDay.how),foreign(lines.join('\n'),c.locale),listen(lines.join(' '),c.locale),
    fold('۲۰ واژه و عبارت',...list.map(i=>p(i.hint+' · '+i.word))),p(firstDay.quiz),form);
}

function lesson(root,store,lang,c,i){
  const id=lang+'/'+i.n;
  const review=store.value.europe[id];
  const text=fold('متن، معنی و نکتهٔ دستوری',foreign(i.source,c.locale),p(i.gloss),p(i.rule));
  const form=box('eng-form'),result=status();
  const input=field(form,'عبارت جاافتاده را از روی شنیده بازسازی کن','input',
    {maxLength:160,dir:'ltr',lang:c.locale,spellcheck:false,autocomplete:'off'});
  const save=async()=>{
    if(!input.value.trim()){result.textContent='اول پاسخت را بنویس.';return;}
    const answer=input.value;
    const ok=await store.commit(s=>{
      s.europe[id]=attempt(s.europe[id],answer,i.answer,localDate(),Date.now());
    },'draft');
    const {last}=store.value.europe[id];
    result.textContent=(last.hit?'درست است. ':'با متن نمونه فرق دارد. املا و ترتیب را مقایسه و دوباره امتحان کن. ')+
      'مرور بعدی · '+last.due+' · '+alert(ok);
    if(!last.hit)text.open=true;
  };
  form.append(button('بررسی پاسخ',save,'button primary'),result);
  if(review?.last)result.textContent=(review.last.hit?'پاسخ قبلی درست بود. ':'یک بار دیگر تلاش کن. ')+'مرور بعدی · '+review.last.due;
  const first=i.n===1;
  const next=i.n===i.level.end?'test'+(levels.indexOf(i.level)+1):String(i.n+1);
  root.append(head(i.title,c.name+' · '+i.level.name+' · واحد '+i.n+' از ۲۴',go('برنامهٔ '+c.name,lang),go('همهٔ زبان‌ها')),
    card('۱ · گوش کن',...(first?[primer(lang,c)]:[]),p(i.listen),go('تمرین واژگان',lang+'/words'),p('بار اول بدون متن، بار دوم با مکث. برای بار اول می‌توانی ابتدا معنی را بخوانی. متن صوتی مصنوعی است. برای سنجش شنیدن از گویندهٔ واقعی هم استفاده کن.'),
      listen(i.source,c.locale),text,sourceLinks([c.input,c.more,c.model])),
    ...(first?[opening(store,lang,c)]:[]),
    card('۲ · از حافظه بساز',p('متن را ببند. این تمرین عین عبارت را می‌سنجد. پاسخ‌های آزاد و تلفظ به بازخورد انسانی نیاز دارند.'),
      foreign(i.gap,c.locale),form),
    card('۳ · خودت بگو و بنویس',p(i.task),p('تغییر شرایط · '+i.change),p('هدف مرحله · '+i.level.output),
      p('با یک نفر نقش‌ها را عوض کن. بخواه فقط یک ایراد مؤثر را نشان دهد. خودت جمله را اصلاح کن و فردا بدون دیدن متن همان معنا را با مثال تازه بگو.'),
      journal(store,id,'سه عبارت تازه، پاسخ خودت و یک اصلاح با دلیل')),
    actions(first?go('فهرست درس‌ها',lang):go('درس قبلی',lang+'/'+(i.n-1)),
      go('مکالمهٔ این درس','talk/'+lang+'/'+i.n),go('کارگاه نوشتن',lang+'/write'+(levels.indexOf(i.level)+1)),
      go(next.startsWith('test')?'آزمون سطح':'درس بعد',lang+'/'+next,true)));
}

function exam(root,store,lang,c,k,today){
  const level=levels[k],id=lang+'/test'+(k+1);
  const row=store.value.europe[id];
  const history=assessment(row,today);
  const script=probes[lang][k];
  root.append(head(c.name+' · '+level.name,'ارزیابی مهارت‌ها · '+level.output,go('برنامهٔ '+c.name,lang)),
    card('شنیدار کوتاه',p(question[k]),listen(script,c.locale),
      fold('بعد از تلاش · متن و پاسخ',foreign(script,c.locale),p(solutions[lang][k]??synthesis))));
  if(k===4) root.append(card('دو منبع، یک تصمیم',foreign(reading[lang],c.locale),
    p('پیام شفاهی را با این یادداشت مقایسه کن. در دو دقیقه نگرانی انجمن و هزینهٔ اجرایی را برای شورا خلاصه کن. در نامه‌ای ۲۵۰واژه‌ای دربارهٔ ادامه یا توقف خدمت موضع بگیر و به یک اعتراض پاسخ بده.'),
    fold('معیار بررسی',p('۱۶ ساعت کار هفتگی در روز از دست می‌رود. داوطلبان فقط راهنمایی می‌کنند و به پرونده‌ها دسترسی ندارند. برای ساعت شلوغ، مسئول تصمیم و شاخص توقف پیشنهاد کن.'))));
  root.append(card('تکلیف مستقل',p(level.exam),p('هدف · '+level.goal),
    p('از هم‌تمرین بخواه یک متن و یک فایل گفتاری استفاده‌نشده در همین سطح انتخاب کند. خواندن و شنیدن را جدا بسنج. پاسخ اول بدون راهنما باشد. تعامل را با پرسش پیش‌بینی‌نشده و انتقال نکته به مخاطب دیگر کامل کن.'),
    sourceLinks([c.model,c.input,c.more])),
    card('راهنمای امتیازدهی',p('۰ یعنی انجام نشد. ۱ یعنی با کمک یا با حذف نکتهٔ کلیدی. ۲ یعنی مستقل و قابل‌فهم با خطای جزئی. ۳ یعنی دقیق و متناسب با مخاطب حتی پس از تغییر شرایط.'),
      p('معیار تمرینی حداقل ۲ در هر مهارت و مجموع ۱۲ از ۱۵ در دو نوبت با فاصلهٔ حداقل ۷ روز است. این اعداد سیاست تمرین‌اند. برای تأیید سطح از ارزیاب واجد صلاحیت کمک بگیر.')));
  for(const [kind,label] of [['exam','ارزیابی اول'],['retest','بازآزمون']]){
    if(kind==='retest'&&!history.open){
      root.append(card(label,p(history.due?'تکلیف تازه از '+history.due+' در دسترس است.':'ابتدا ارزیابی اول را ثبت کن.')));
      break;
    }
    const before=row?.[kind];
    const form=box('eng-form'),grid=box('eng-grid'),msg=status();
    if(kind==='retest') form.append(p(level.retest),p('از منابع تازه و پرسش‌های متفاوت استفاده کن.'));
    const scores=criteria.map((label,index)=>{
      const select=field(grid,label,'select');
      choice(select,'','امتیاز');
      for(let n=0;n<=3;n++)choice(select,String(n),String(n));
      select.value=String(before?.marks[index]??'');
      return select;
    });
    form.append(grid);
    const notes=field(form,'نمونهٔ عملکرد و مهم‌ترین اصلاح برای دفعهٔ بعد','textarea',{rows:3,dir:'auto',maxLength:1500,value:before?.text??''});
    const peer=check(form,'بازخورد مستقل گرفته‌ام',before?.peer);
    if(before)msg.textContent=before.date+' · '+(passed(before.marks)?'معیار تمرین این نوبت برقرار است.':'تمرین بیشتر لازم است.');
    if(kind==='exam'&&before){
      scores.forEach(s=>s.disabled=true);
      notes.readOnly=peer.disabled=true;
      form.append(p('اولین ارزیابی به عنوان خط مبنا حفظ می‌شود. برای تمرین دوباره از بازآزمون استفاده کن.'));
    }else form.append(button('ثبت '+label,async()=>{
      if(scores.some(s=>s.value==='')||notes.value.trim().length<12){
        msg.textContent='هر پنج امتیاز و حداقل ۱۲ نویسه شاهد لازم است.';return;
      }
      const marks=scores.map(s=>Number(s.value));
      const date=localDate();
      const ok=await store.commit(s=>{
        const entry=s.europe[id]??={};
        if(kind==='exam'?entry.exam:!assessment(entry,date).open)return;
        entry[kind]={at:Date.now(),date,marks,peer:peer.checked,text:notes.value.trim()};
        s.europe[id]=readEurope({[id]:entry})[id];
      },'draft');
      examRedraw();
      function examRedraw(){
        root.replaceChildren();
        exam(root,store,lang,c,k,date);
        const output=status();
        output.textContent=alert(ok)+' '+(passed(marks)?'معیار تمرین این نوبت برقرار است.':'ضعیف‌ترین مهارت را دوباره تمرین کن.');
        root.append(output);
        output.tabIndex=-1;
        output.focus();
      }
    }));
    form.append(msg);
    root.append(card(label,form));
  }
  if(history.done)root.append(card('نتیجهٔ دو نوبت',p(history.passed?'هر دو نوبت به معیار محلی رسیدند.':'امتیاز هر مهارت را جدا مقایسه کن و پیشرفت نسبت به خط مبنا را ثبت کن.'),
    p('تعداد نوبت‌ها با بازخورد مستقل · '+[row.exam,row.retest].filter(x=>x.peer).length)));
  root.append(actions(go('برنامهٔ درس‌ها',lang),level.end<24?go('شروع مرحلهٔ بعد',lang+'/'+(level.end+1),true):go('مهاجرت کاری','jobs')));
}

function jobs(root,store,id,today){
  root.append(external('برنامهٔ ۲۴ هفته‌ای و مقایسهٔ کارفرماها',repo+'blob/main/docs/relocation-workshop-fa.md'));
  const c=Object.hasOwn(destinations,id)?destinations[id]:null;
  root.append(head(c?.name??'مقایسهٔ مقصدها',c?.route??'سوئد، هلند، بلژیک و نروژ',go('همهٔ مسیرها'),go('مقایسهٔ مقصدها','jobs')),
    countryLinks(),p('مرور آموزشی مسیر متداول استخدام نیروی متخصص از خارج اروپا · تاریخ بررسی '+checked+' · تابعیت، اقامت، نوع قرارداد و تاریخ مؤثر را با مرجع رسمی تطبیق بده. اطلاعات این صفحه تصمیم حقوقی یا تضمین صدور مجوز نیست.'));
  if(today>addDays(checked,7))root.append(p('بیش از یک هفته از تاریخ بررسی گذشته است. ارقام و استثناها را از پیوندهای رسمی دوباره بخوان.'));
  if(c) root.append(card('فرصت مناسب',p(c.focus),actions(...c.languages.map(k=>go(languages[k].name,k)))),
    card('بررسی مجوز و پیشنهاد',...c.steps.map(p),sourceLinks(c.links)),
    card('تمرین گفت‌وگو با استخدام‌کننده',foreign(c.question,'en'),p(c.challenge),fold('مقایسه با تحلیل نمونه',p(c.key)),
      journal(store,'jobs/'+id,'شناسهٔ ساختگی شغل، تاریخ منبع، حمایت از مجوز، مسکن و مهم‌ترین ابهام')));
  else root.append(box('eng-phases',...Object.entries(destinations).map(([key,item])=>card(item.name,foreign(item.route,'en'),p(item.focus),go('جزئیات '+item.name,'jobs/'+key)))));
  root.append(fold('الگوی بررسی چهار پیشنهاد',...journey.map(([name,value])=>box('eu-step',el('strong',name),p(value)))),
    link('Backend 90 · weekly role screen','#backend/day/1','button secondary'));
}
function skills(root,store,key,series){
  const track=series??(Object.hasOwn(bridges,key)?bridges[key]:null);
  root.dir='ltr';root.lang='en';
  root.append(head(track?.name??'Engineering & personal development',track?.route??'Start with one problem. Submit a change, a check and a limitation.',
    go('Europe'),go('All paths','skills'),external('Lab instructions',repo+'tree/main/labs/europe'),external('Six-month plan',repo+'blob/main/docs/europe.md')));
  if(['skills','growth','career48','principal'].includes(key))root.append(go('Professional evidence · Q1 2027','profile13'));
  if(series)root.append(sourceLinks(track.sources));
  else root.append(actions(go('Database · 16 weeks','db16'),go('Architecture · 24 weeks','design24'),go('Career · 48 hours','career48')));
  if(key==='docker')root.append(external('کارگاه سه‌روزه و برنامهٔ هشت‌هفته‌ای',repo+'blob/main/docs/docker-practicum-fa.md'));
  if(key==='db16'||key==='database')root.append(external('Transaction and rollback lab',repo+'tree/main/labs/engine-matrix'));
  if(key==='docker')root.append(external('Laravel Compose · three-day lab',repo+'tree/main/labs/europe/laravel'));
  if(!track){
    root.append(box('eng-phases',...Object.entries(bridges).map(([k,b])=>card(b.name,p(b.route),
      p(b.units.filter((_,i)=>store.value.europe[k+'/'+(i+1)]?.note?.done).length+' / '+b.units.length+' practiced'),go('Open '+b.name,k)))));
    return;
  }
  for(const [i,[name,idea,task,check]] of track.units.entries()){
    const note=journal(store,key+'/'+(i+1),'Evidence · changes, outcome and one limit',true);
    root.append(card((i+1)+' · '+name,p(idea),el('strong','Try it'),p(task),fold('Compare after your attempt',p(check)),note));
  }
  root.append(link('Continue in the main course',track.next,'button primary'));
}

function writingPage(root,store,lang,c,n,{prompts,models,wordCount,edits}){
  const {task,check,change,min,max}=prompts[n-1],example=models[lang][n-1];
  const level=levels[n-1].name,rows=store.value.europe;
  const fields=[],msg=status(),output=box('eu-revision');
  function editor(key,title,feedback=false){
    const id=lang+'/'+key+n,form=box('eng-form'),value=rows[id]?.note?.text??'';
    const input=field(form,title,'textarea',{value,rows:feedback?3:n+3,maxLength:4000,
      dir:feedback?'auto':'ltr',lang:feedback?'fa':c.locale});
    fields.push({input,id,title,value,feedback});
    if(!feedback){
      const count=el('small');
      const update=()=>{
        const size=wordCount(input.value);
        count.textContent=size+' واژه · '+(size<min?'کمتر از هدف':size>max?'بیشتر از هدف':'در بازهٔ تمرین');
      };
      input.addEventListener('input',update);
      update();
      form.append(count);
    }
    input.addEventListener('input',()=>{
      output.replaceChildren();
      msg.textContent='تغییر ذخیره نشده است.';
    });
    return form;
  }
  function compare(){
    const [a,b]=fields.filter(x=>!x.feedback).map(x=>x.input.value.trim());
    if(!a||!b){output.replaceChildren(p('هر دو نسخه را وارد کن.'));return;}
    const diff=edits(a,b);
    if(!diff){output.replaceChildren(p('متن طولانی است. دو نسخه را در کادرها مقایسه کن.'));return;}
    const sample=foreign('',c.locale);
    for(const {op,text} of diff)sample.append(el(op==='keep'?'span':op,text),' ');
    output.replaceChildren(p('حذف با خط روی واژه و افزودن با زیرخط دیده می‌شود.'),sample);
  }
  async function save(){
    const changes=fields.filter(x=>x.input.value.trim()!==x.value.trim())
      .map(x=>({field:x,text:x.input.value.trim()}));
    if(!changes.length){msg.textContent='تغییر تازه‌ای برای ذخیره وجود ندارد.';return;}
    const ok=await store.commit(s=>{
      for(const {field,text} of changes)s.europe[field.id]={note:{at:Date.now(),text}};
    },'draft');
    for(const {field,text} of changes)field.value=text;
    msg.textContent=fields.some(x=>x.input.value.trim()!==x.value.trim())?'تغییر تازه را ذخیره کن.':alert(ok);
  }
  root.append(head('کارگاه نوشتن · '+c.name+' · '+level,min+' تا '+max+' واژه · تمرین با داده‌های ساختگی',go('برنامهٔ '+c.name,lang)),
    card('۱ · از حافظه بنویس',p(task),p('اول مستقل بنویس. شمارش تقریبی واژه‌ها کیفیت متن را نمی‌سنجد. پیش از خروج ذخیره کن. '+rights),
      editor('draft','پیش‌نویس اول')),
    card('۲ · مقایسه و بازخورد',p(check),
      fold('پس از نوشتن · یک پاسخ ممکن',...example.split('\n\n').map(s=>foreign(s,c.locale)),listen(example,c.locale)),
      p('از یک گوینده بخواه برداشت خود را بگوید. یک نقطهٔ ابهام پیدا کن. نمونه را ببند و جمله را با واژه‌های خودت اصلاح کن.'),
      editor('feedback','بازخورد و دلیل یک اصلاح',true)),
    card('۳ · بازنویسی',editor('revision','نسخهٔ بازنویسی‌شده'),
      actions(button('مقایسهٔ دو نسخه',compare),button('ذخیرهٔ نوشته‌ها',save,'button primary'),
        button('دریافت هر دو نسخه',()=>download(lang+'-'+level+'.md',
          [task,...fields.map(x=>'## '+x.title+'\n\n'+x.input.value)].join('\n\n')))),msg,output),
    card('۴ · فردا بدون الگو',p(change),go('ارزیابی '+level,lang+'/test'+n)));
}

export function createEuropeViews(store,writing,seminars){
  return {draw(view,target,state,today,{route}){
    const root=Object.assign(box('eu-course'),{lang:'fa',dir:'rtl'});
    target.replaceChildren(root);
    const [,key,part,extra]=route.split('/');
    const rows=store.value.europe;
    if(extra===undefined&&Object.hasOwn(languages,key)){
      const c=languages[key];
      if(writing&&/^write[1-5]$/.test(part))return writingPage(root,store,key,c,+part.at(-1),writing);
      if(part==='words')return vocabulary(root,store,key,c,today);
      if(/^[1-9]\d?$/.test(part)&&c.lessons[+part-1])return lesson(root,store,key,c,c.lessons[+part-1]);
      if(/^test[1-5]$/.test(part))return exam(root,store,key,c,+part.at(-1)-1,today);
      return overview(root,key,c,rows,today);
    }
    if(seminars&&Object.hasOwn(seminars,key))return skills(root,store,key,seminars[key]);
    if(key==='jobs')return jobs(root,store,part,today);
    if(key==='skills'||Object.hasOwn(bridges,key))return skills(root,store,key);
    homePage(root,rows,today);
  }};
}

function vocabulary(root,store,lang,c,today){
  const deck=words[lang];
  const key=n=>lang+'/w'+n;
  const lookup=n=>store.value.europe[key(n)]?.last;
  const session=box('eng-form');
  const next=()=>deck.find(i=>lookup(i.n)?.due<=today)??deck.find(i=>!lookup(i.n))??deck.find(i=>!lookup(i.n)?.hit);
  function draw(i){
    session.replaceChildren();
    if(!i){
      session.append(p('همهٔ کارت‌ها تمرین شده‌اند. برای مرور اضافه یک گروه را باز کن.'));
      return;
    }
    const reveal=fold('پاسخ و صدا',foreign(i.word,c.locale),listen(i.word,c.locale));
    const input=field(session,i.n+' · '+i.hint,'input',{dir:'ltr',lang:c.locale,autocomplete:'off',maxLength:160,spellcheck:false});
    const msg=status();
    const verify=async()=>{
      const answer=input.value.trim();
      if(!answer){msg.textContent='قبل از بررسی چیزی بنویس.';return;}
      const ok=await store.commit(s=>{
        s.europe[key(i.n)]=attempt(s.europe[key(i.n)],answer,i.word,localDate(),Date.now());
      },'draft');
      const last=lookup(i.n);
      reveal.open=true;
      msg.textContent=(last.hit?'درست است. ':'با الگو مقایسه کن. ')+'مرور بعدی · '+last.due+' · '+alert(ok);
    };
    session.append(actions(button('بررسی کارت',verify,'button primary'),button('کارت بعدی',()=>{
      const scheduled=next();
      draw(scheduled===i?deck[i.n%deck.length]:scheduled);
      session.querySelector('input')?.focus();
    })),msg,reveal);
  }
  draw(next());
  root.append(head('واژگان '+c.name,'۷۶ کارت · ابتدا از فارسی بازسازی کن، بعد یک جملهٔ متفاوت بساز.',go('برنامهٔ '+c.name,lang)),
    card('کارت امروز',p('اول مرورهای سررسیدشده و بعد واژهٔ تازه نمایش داده می‌شود. روزی ۵ تا ۸ عبارت تازه کافی است. ارزیابی املای همین الگو را می‌سنجد. مثال‌های اسمی را همراه حرف تعریف نوشته‌شده تمرین کن.'),session));
  for(const [start,end,title] of [[1,14,'آشنایی'],[15,33,'عدد'],[34,44,'روز و زمان'],[45,62,'زندگی روزمره'],[63,76,'کار و استدلال']]){
    root.append(fold(title,...deck.slice(start-1,end).map(i=>button(i.hint+' · '+i.word,()=>{
      draw(i);session.querySelector('input').focus();
    }))));
  }
}
