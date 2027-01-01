import {el,link,button,field,choice,check} from '../dom.mjs';
import {units,roleMap,phases,phase,pathFor,sources,training,rubric} from './course.mjs';
import {storageKey,merge,answerRecord,summary,nextStep} from './state.mjs';
import {drills} from './drills.mjs';
import {offlineKit} from '../offline-kit.mjs';

const main=document.querySelector('main');
const alert=document.querySelector('#alert');
const fa=n=>n.toLocaleString('fa-IR');
const p=(t,c='')=>el('p',t,c);
const en=(t,tag='p',c='eyebrow')=>Object.assign(el(tag,t,c),{lang:'en',dir:'ltr'});
const h=t=>el('h2',t);
const code=t=>en(t,'pre','');
const wrap=(cls,...nodes)=>{const node=el('div','',cls);node.append(...nodes);return node;};
const card=(...nodes)=>wrap('card stack',...nodes);
const row=(...nodes)=>wrap('row',...nodes);
const action=(title,url,primary=false)=>link(title,url,'action'+(primary?' primary':''));
const status=()=>{const s=p('');s.setAttribute('role','status');return s;};
const list=(items,ordered=true)=>{
  const node=el(ordered?'ol':'ul');
  for(const line of items)node.append(el('li',line));
  return node;
};
const details=(title,...nodes)=>{
  const node=el('details');node.append(el('summary',title),...nodes);return node;
};
const unitURL=(u,role)=>'#unit/'+u.id+(role?'/'+role.id:'');
const pathURL=role=>role?'#path/'+role.id:'#home';
const label=u=>u.week?'هفتهٔ '+fa(u.week):'کارگاه تخصصی';
function kitLink(){
  const widget=offlineKit();
  const a=widget.querySelector('a');
  a.textContent='دریافت بستهٔ تمرین‌ها';
  a.className='action';
  a.download='lab-kit.zip';
  const save=widget.querySelector('button');
  save.textContent='ذخیرهٔ آفلاین سایت';
  save.className='';
  const msg=widget.querySelector('[role=status]');
  msg.dir='auto';
  if(!save.disabled)msg.textContent='درس‌ها و تمرین‌ها در این دستگاه ذخیره می‌شوند. مطالعهٔ منابع بیرونی به اینترنت نیاز دارد.';
  return widget;
}
const pretty=input=>JSON.stringify(input,null,2);
const keys=()=>[...roleMap.values()];
let state=merge();
function warn(text){
  alert.hidden=false;alert.textContent=text;
}
function sync(){
  const raw=localStorage.getItem(storageKey);
  if(raw!==null)state=merge(state,JSON.parse(raw));
}
try{sync();}catch{warn('خواندن سابقه ممکن نشد. قبل از بستن صفحه خروجی بگیر.');}
function save(snapshot){
  state=merge(state,snapshot);
  try{
    sync();
    localStorage.setItem(storageKey,JSON.stringify(state));
    alert.hidden=true;
    return true;
  }catch{
    warn('ذخیرهٔ محلی ممکن نشد. کارنامه را پیش از خروج دریافت کن.');
    return false;
  }
}
function record(id,data){
  return save({course:storageKey,records:{[id]:data}});
}
document.querySelector('#export').onclick=()=>{
  const url=URL.createObjectURL(new Blob([pretty(state)],{type:'application/json'}));
  const a=link('کارنامه',url);
  a.download='security-lab.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),3000);
};

function reading([name,url,focus]){
  const a=Object.assign(link(name,url),{target:'_blank',rel:'noopener noreferrer',lang:'en',dir:'ltr'});
  return wrap('reading',a,p(focus,'muted'));
}
function unitLink(u,role){
  const a=link('',unitURL(u,role),'unit');
  const s=summary(u,state.records[u.id]);
  const flag=s.review?'مرور امروز':s.done?'ثبت شد':s.passed?'شاهد لازم است':s.recorded?'آزمون باقی است':state.records[u.id]?.quiz?'تلاش دوباره':'';
  a.append(el('b',u.week?String(u.week).padStart(2,'0'):'＋'),wrap('',el('strong',u.title),en(u.term,'small','')),el('span',flag,'status'));
  return a;
}
function syllabus(path,role){
  const group=wrap('stack');
  for(const [i,title] of phases.entries()){
    const items=path.filter(u=>phase(u)===i);
    if(items.length)group.append(h(title),wrap('card shelf',...items.map(u=>unitLink(u,role))));
  }
  return group;
}
function overview(role){
  const path=pathFor(role?.id);
  const {count,next,due}=nextStep(path,state);
  const bar=Object.assign(el('progress'),{max:path.length,value:count});
  bar.setAttribute('aria-label','درس‌های ثبت‌شده');
  const metric=wrap('metric',el('strong',fa(count)+' از '+fa(path.length)),bar,
    p('درس با پاسخ درست و شاهد خودارزیابی‌شده','muted'),
    p(due.length?fa(due.length)+' مرور سررسیده':'مرور سررسیده نداری.'));
  const title=role?.fa??'مهندسی امنیت و بک‌اند';
  const intro=role?.focus??'از ردیابی یک درخواست تا تصمیم انتشار امن، با داده‌های ساختگی تمرین کن و برای نقش دلخواهت یک پروژهٔ قابل دفاع بساز.';
  const started=path.some(u=>state.records[u.id]);
  const prompt=next?.review?'مرور':started?'ادامه':'شروع';
  const nextLink=next?action(prompt+' · '+next.unit.title,unitURL(next.unit,role),true)
    :action('انتخاب پروژه',role?'#project/'+role.id:'#roles',true);
  const countText=role?fa(role.weeks.length)+' هفتهٔ منتخب و '+fa(path.length-role.weeks.length)+' کارگاه':
    '۲۴ هفته، ۸ کارگاه تکمیلی و ۷ پروژهٔ شغلی';
  const buttons=row(nextLink,role?action('پروژهٔ نهایی','#project/'+role.id):action('انتخاب مسیر شغلی','#roles'));
  main.append(wrap('hero',wrap('',en(role?.name??'Security Engineering & Backend'),el('h1',title),p(intro),p(countText,'muted'),buttons),metric));
  if(role){
    main.append(card(h('انتظار این نقش'),p(role.signal),row(link('شرح شغل نمونه',role.url),
      link('تمرین اجرایی این نقش','#practice/'+role.id),link('مقایسهٔ مسیرها','#roles'))));
  }else{
    main.append(details('از کجا شروع کنم؟',p('اگر با HTTP، شرط و حلقه و SELECT آشنا نیستی، از درس‌های مقدماتی بخش منابع شروع کن. برای تعیین سطح، تمرین ورودی و یک آزمون از هر بخش را بدون نگاه به نمونهٔ حل‌شده انجام بده. هرجا نتوانستی علت را توضیح بدهی، همان هفته را کامل کار کن.'),
      p('در هفته سه نوبت ۶۰، ۱۲۰ و ۶۰ دقیقه‌ای برای درس، اجرای تمرین و دفاع از تصمیم کنار بگذار. برای هر کارگاه تکمیلی دو ساعت و برای یک پروژهٔ نهایی حدود ۱۶ ساعت زمان اضافه در نظر بگیر. برنامهٔ کامل با یک پروژه حدود ۱۲۸ ساعت است.'),
      p('آزمون کوتاه و ثبت شاهد دو کار مستقل‌اند. پس از خطا فردا و پس از یادآوری درست یک هفته بعد مرور کن. دادهٔ واقعی، اطلاعات کاربر، کلید یا رمز وارد نکن.'),
      row(link('تمرین ورودی','./#applied/security-lab'),link('درس‌های پیش‌نیاز','#resources')),kitLink()));
  }
  const picker=wrap('row');
  const select=field(picker,'مسیر یادگیری','select',{dir:'auto'});
  choice(select,'','همهٔ درس‌ها');
  for(const r of keys())choice(select,r.id,r.name);
  select.value=role?.id??'';
  select.onchange=()=>{location.hash=pathURL(roleMap.get(select.value));};
  const query=field(picker,'جست‌وجوی درس','input',{type:'search',dir:'auto',maxLength:64,placeholder:'مثلاً مجوز، AWS یا API'});
  const found=status();
  const results=wrap('stack',syllabus(path,role));
  const normalize=t=>t.normalize('NFKC').toLowerCase().replace(/[ ‌-]/g,'').replaceAll('ي','ی').replaceAll('ك','ک');
  query.oninput=()=>{
    const q=normalize(query.value.trim());
    const filtered=path.filter(u=>normalize([u.title,u.term,u.objective,...u.sources.map(i=>sources[i][0])].join(' ')).includes(q));
    found.textContent=q?fa(filtered.length)+' درس پیدا شد.':'';
    results.replaceChildren(syllabus(filtered,role));
  };
  main.append(picker,found,results);
  if(role)main.append(row(action('آزمایش تصمیم','#practice/'+role.id),action('دفاع از پروژه','#project/'+role.id,true)));
}
function chooseRoles(practice){
  main.append(en(practice?'Decision lab':'Career paths'),el('h1',practice?'تمرین‌های کدنویسی':'انتخاب مسیر شغلی'),
    p(practice?'ابتدا نتیجه را پیش‌بینی کن. برای آزمودن کد خودت، بسته را بگیر و فایل تمرین را روی دستگاهت تکمیل کن.':'شش مسیر با شش آگهی بررسی‌شده در ۱ ژانویهٔ ۲۰۲۷ تطبیق دارند. بک‌اند مستقل هم برای تمرین عمیق‌تر اضافه شده است. شرح وظایف ممکن است تغییر کنند.'),
    wrap('grid',...keys().map(r=>wrap('card lane',en(r.name,'h2',''),p(practice?drills[r.id].title:r.focus),
      p(practice?fa(drills[r.id].cases.length)+' حالت آزمون':r.project,'muted'),
      row(action(practice?'باز کردن تمرین':'درس‌های پیشنهادی',(practice?'#practice/':'#path/')+r.id,true),link('پروژه','#project/'+r.id))))));
  if(practice)main.append(kitLink(),link('راهنمای اجرای محلی','https://github.com/Parsa-Emami/problem-solving-mastery/tree/main/labs/security-lab'));
}
function quiz(u){
  const box=card(h('تصمیم تو'));
  const choices=el('fieldset');
  choices.append(el('legend',u.question));
  const radios=u.options.map((t,i)=>{
    const radio=field(choices,t,'input',{type:'radio',name:'answer',value:i});
    radio.parentElement.prepend(radio);return radio;
  });
  const response=status(),history=p('','muted');
  const showHistory=()=>{
    const q=state.records[u.id]?.quiz;
    if(!q)return;
    const result=a=>a===u.correct?'درست':'نیازمند اصلاح';
    const date=new Date(summary(u,state.records[u.id]).due).toLocaleDateString('fa-IR');
    history.textContent='پاسخ اول '+result(q.first)+' · آخرین پاسخ '+result(q.answer)+' · مرور '+date;
  };
  showHistory();
  box.append(choices,button('بررسی پاسخ',()=>{
    const index=radios.findIndex(x=>x.checked);
    if(index<0){response.textContent='یک گزینه انتخاب کن.';return;}
    record(u.id,{quiz:answerRecord(state.records[u.id]?.quiz,index)});
    response.className=index===u.correct?'ok':'warn';
    response.textContent=(index===u.correct?'درست است. ':'پاسخ را بازبینی کن. ')+u.why;
    showHistory();
  },'primary'),response,history);
  return box;
}
function evidence(id,project=false){
  const old=state.records[id]?.work;
  const box=card(h(project?'دفاع و خودارزیابی پروژه':'ثبت شاهد عملی'),
    p('انتظار، نتیجهٔ واقعی و دلیل اختلاف را با دادهٔ ساختگی بنویس. دست‌کم ۴۰ نویسه برای تأیید لازم است. نوشته‌ها فقط با دکمهٔ ثبت ذخیره می‌شوند.','muted'));
  const notes=field(box,'گزارش من','textarea',{rows:6,dir:'auto',maxLength:5000,value:old?.text??''});
  const checks=(project?rubric:['خروجی تمرین و حالت تغییر‌یافته را خودم بررسی کردم.']).map((line,i)=>check(box,line,old?.marks[i]??false));
  const msg=status();
  const score=()=>{
    const n=state.records[id]?.work?.marks.filter(Boolean).length??0;
    return project?'امتیاز خودارزیابی '+fa(n*20)+' از ۱۰۰. '+(n===5?'شواهد را برای بازبینی مستقل آماده کن.':'موارد باقی‌مانده را دوباره تمرین کن.'):n?'شاهد تأیید شد.':'یادداشت در حالت پیش‌نویس است.';
  };
  if(old)msg.textContent=score();
  box.append(button('ثبت گزارش',()=>{
    const marks=checks.map(c=>c.checked);
    if(notes.value.trim().length<40&&marks.some(Boolean)){
      msg.textContent='برای تأیید، حداقل ۴۰ نویسه بنویس یا تیک‌ها را بردار و پیش‌نویس را ذخیره کن.';return;
    }
    const ok=record(id,{work:{at:Date.now(),text:notes.value,marks}});
    msg.textContent=(ok?'ذخیره شد. ':'ثبت موقت در همین صفحه. ')+score();
  },'primary'),msg);
  if(project)box.append(p('هر معیار ۲۰ امتیاز دارد. این امتیاز خوداظهاری است. قبولی مستقل به بازبینی شواهد و اجرای آزمون‌های پذیرش نیاز دارد.','muted'));
  return box;
}
function lesson(u,role){
  const path=pathFor(role?.id);
  const i=path.indexOf(u);
  const next=path[i+1];
  const nav=row(link('بازگشت به مسیر',pathURL(role)));
  if(i>0)nav.append(link('درس قبل',unitURL(path[i-1],role)));
  if(next)nav.append(action('درس بعد · '+next.title,unitURL(next,role),true));
  else nav.append(action('انتخاب پروژه',role?'#project/'+role.id:'#roles',true));
  main.append(link('← '+(role?.fa??phases[phase(u)]),pathURL(role)),en(u.term),el('h1',label(u)+' · '+u.title),p(u.objective,'callout'),
    wrap('flow',wrap('stack',
      card(h('درس'),...u.lesson.map(t=>p(t)),details('نمونهٔ حل‌شده',p(u.example))),
      card(h('کارگاه عملی'),code(u.fixture),list(u.steps),h('خروجی قابل بررسی'),p(u.evidence),h('اگر شرایط تغییر کند'),p(u.transfer)),
      quiz(u),evidence(u.id)),
      wrap('stack',card(h('مطالعهٔ هدفمند'),...u.sources.map(id=>reading(sources[id]))),
        card(h('تمرین مرتبط'),...keys().filter(r=>pathFor(r.id).includes(u)).map(r=>wrap('',en(r.name,'small',''),link(drills[r.id].title,'#practice/'+r.id)))))),
    nav);
}
function project(r){
  main.append(link('بازگشت به درس‌های مسیر','#path/'+r.id),en(r.name),el('h1',r.project),p(r.brief,'callout'),
    wrap('pair',card(h('تحویل‌های پروژه'),list(r.deliverables)),card(h('آزمون‌های پذیرش'),list(r.acceptance))),
    details('بعد از اجرای اول · تغییر شرط',p(r.change)),card(h('جلسهٔ مصاحبه'),p(r.interview),
      p('در سه دقیقه انتخابت را با یک عدد، یک محدودیت و یک اقدام بعدی توضیح بده.','muted'),details('راهنمای بازبین',p(r.review))),
    evidence('project-'+r.id,true),row(action('تمرین اجرایی','#practice/'+r.id),link('مقایسهٔ مسیرها','#roles')));
}
function practice(r){
  const d=drills[r.id];
  const form=card(h('پیش‌بینی و اجرا'));
  const pick=field(form,'انتخاب نمونه','select');
  d.cases.forEach((_,i)=>choice(pick,String(i),'نمونهٔ '+fa(i+1)));
  const input=field(form,'ورودی قابل ویرایش JSON','textarea',{dir:'ltr',className:'code',rows:9,maxLength:8192,spellcheck:false});
  const answer=field(form,'پیش‌بینی خروجی بدون گیومه','input',{dir:'ltr',maxLength:80,autocomplete:'off',spellcheck:false});
  const msg=status(),reason=p('','muted');
  msg.id='prediction';
  const clear=()=>{msg.textContent='';reason.textContent='';};
  pick.onchange=()=>{input.value=pretty(d.cases[pick.value].input);answer.value='';clear();};
  pick.onchange();input.oninput=clear;answer.oninput=clear;
  form.append(row(button('اجرای مدل مرجع',()=>{
    clear();
    if(!answer.value.trim()){msg.textContent='اول نتیجه را پیش‌بینی کن.';return;}
    let data;
    try{data=JSON.parse(input.value);}catch{msg.textContent='ساختار JSON معتبر نیست. نمونه را بازنشانی کن یا خطا را اصلاح کن.';return;}
    const value=d.run(data);
    const hit=answer.value.trim()===value;
    msg.className=hit?'ok':'warn';
    msg.textContent=(hit?'درست پیش‌بینی کردی. ':'با پیش‌بینی فرق داشت. ')+'خروجی مدل '+value;
    const example=d.cases.find(c=>JSON.stringify(c.input)===JSON.stringify(data));
    reason.textContent=example?.reason??'برای ورودی دلخواه، شرط تعیین‌کنندهٔ خروجی را از قرارداد استخراج کن و فقط یک فیلد را تغییر بده.';
  },'primary'),button('بازنشانی نمونه',pick.onchange,'')),msg,reason);
  const cli=card(h('کد خودت را آزمایش کن'),p('بسته را استخراج کن و در فایل student.mjs در پوشهٔ labs/security-lab تابع این نقش را بنویس. از ریشهٔ بسته با Node.js 24 اجرا کن.'),
    kitLink(),code('node labs/security-lab/check.mjs '+r.id+' --mine'),
    p('در حالت مرجع، پاسخ‌های منتشرشده را با همهٔ ورودی‌های نقش مقایسه کن. این موارد آموزشی و قابل مشاهده‌اند.'),
    code('node labs/security-lab/check.mjs '+r.id+' --reference'),
    link('راهنمای ارزیاب','https://github.com/Parsa-Emami/problem-solving-mastery/tree/main/labs/security-lab'));
  main.append(link('همهٔ تمرین‌ها','#practice'),en(r.name),el('h1',d.title),p(d.task,'callout'),
    wrap('pair',form,cli),row(link('مسیر شغلی','#path/'+r.id),action('پروژهٔ پایانی','#project/'+r.id,true)));
}
function resources(){
  main.append(en('Reading room'),el('h1','دوره‌ها و منابع مرجع'),
    p('بازبینی در ۱ ژانویهٔ ۲۰۲۷ انجام شد. محتوای درسی و داده‌ها در بستهٔ آفلاین هستند. منابع بیرونی اینترنت می‌خواهند و برخی دوره‌های فروشنده به حساب سازمانی نیاز دارند. برای تمرین‌های داخلی خرید یا حساب ابری لازم نیست.'),
    h('مطالعهٔ مکمل'),wrap('grid',...training.map(entry=>card(reading(entry)))),
    h('راهنمای مطالعهٔ هر درس'));
  for(const u of units.values())main.append(details(label(u)+' · '+u.title,
    link('باز کردن درس',unitURL(u)),...u.sources.map(id=>reading(sources[id]))));
}
function portfolio(){
  const {count,due}=nextStep(pathFor(),state);
  const logs=[...units.values()].filter(u=>state.records[u.id]);
  const report=card(h('ادغام پشتیبان'),p('این دفتر مستقل از تمرین ورودی فهرست است. فایل خروجی شامل یادداشت‌ها و نتیجهٔ آزمون‌هاست. جدیدترین گزارش و آخرین پاسخ هر درس جداگانه حفظ می‌شوند.'),
    p('برای پاک کردن یک گزارش، تیک‌ها را بردار و متن خالی ثبت کن. پیش از انتقال فایل، محتوای آن را بررسی کن.','muted'));
  const input=field(report,'فایل security-lab.json','input',{type:'file',accept:'.json,application/json'});
  const msg=status();
  report.append(button('ادغام کارنامه',async()=>{
    const file=input.files[0];
    if(!file||file.size>1500000){msg.textContent='یک پشتیبان حداکثر ۱٫۵ مگابایتی انتخاب کن.';return;}
    try{
      const ok=save(merge(JSON.parse(await file.text())));
      render();
      document.querySelector('#import-result').textContent=ok?'پشتیبان ادغام شد.':'ادغام فقط در این صفحه انجام شد.';
    }catch{msg.textContent='این فایل پشتیبان معتبر دوره نیست. داده‌های فعلی حفظ شدند.';}
  },'primary'),msg);
  msg.id='import-result';
  main.append(en('Evidence portfolio'),el('h1','کارنامه و مرور'),
    p(fa(count)+' از '+fa(units.size)+' درس با پاسخ درست و شاهد ثبت شده‌اند. تکمیل این مراحل جای ارزیابی مستقل پروژه را نمی‌گیرد.'),
    h('مرورهای سررسیده'),due.length?wrap('card shelf',...due.map(s=>unitLink(s.unit))):p('هنوز مروری سررسید نشده است.'),
    h('سابقهٔ درس‌ها'),logs.length?wrap('card shelf',...logs.map(u=>unitLink(u))):p('هنوز پاسخی ثبت نشده است.'),
    h('پروژه‌ها'),wrap('grid',...keys().map(r=>{
      const w=state.records['project-'+r.id]?.work;
      return card(en(r.name,'h3',''),p(w?'خودارزیابی '+fa(w.marks.filter(Boolean).length*20)+' از ۱۰۰':'هنوز ارزیابی نشده'),link(r.project,'#project/'+r.id));
    })),report);
}
function render(){
  const [section,key,scope]=location.hash.slice(1).split('/');
  if(section==='main'&&main.querySelector('h1')){main.focus();return;}
  const r=roleMap.get(key);
  const u=units.get(key);
  main.replaceChildren();
  let tab='home';
  if(section==='unit'&&u){
    const role=roleMap.get(scope);
    lesson(u,role&&pathFor(role.id).includes(u)?role:null);
  }else if(section==='roles'){tab=section;chooseRoles(false);}
  else if(section==='path'&&r){tab='roles';overview(r);}
  else if(section==='project'&&r){tab='roles';project(r);}
  else if(section==='practice'){tab=section;r?practice(r):chooseRoles(true);}
  else if(section==='resources'){tab=section;resources();}
  else if(section==='progress'){tab=section;portfolio();}
  else overview();
  for(const a of document.querySelectorAll('nav a')){
    if(a.hash==='#'+tab)a.setAttribute('aria-current','page');
    else a.removeAttribute('aria-current');
  }
  document.title=main.querySelector('h1').textContent+' · Mastery Lab';
  main.focus({preventScroll:true});
  window.scrollTo(0,0);
}
document.querySelector('.skip').onclick=e=>{e.preventDefault();main.focus();};
window.addEventListener('hashchange',render);
render();
