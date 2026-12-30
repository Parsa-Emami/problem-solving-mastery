import {el,link,button,field,choice,check} from '../dom.mjs';
import {localDate} from '../data/calendar.mjs';
import {checkStatus,readChecks} from './retention.mjs';
import {studios} from './studios.mjs';

function list(tag,items){
  const node=el(tag);
  for(const item of items)node.append(el('li',item));
  return node;
}
export function exercise(id,course,store,today){
  const unit=studios[id];
  const root=Object.assign(el('article','','guide-exercise'),{lang:'fa',dir:'rtl'});
  root.addEventListener('input',()=>{root.dataset.editing='true';});
  const links=el('div','','guide-tools');
  links.append(link('فهرست دوره‌ها','#courses','guide-text'),link(course.title,course.href,'guide-text'));
  const header=el('header');
  header.append(links,el('h1',unit.title),el('p',unit.scenario));
  const quiz=el('section','','guide-check');
  const choices=el('fieldset');
  choices.append(el('legend',unit.question));
  const options=unit.choices.map((text,i)=>{
    const input=field(choices,text,'input',{type:'radio',name:'prediction',value:i});
    input.parentElement.prepend(input);
    input.parentElement.dir='auto';
    return input;
  });
  const confidence=field(quiz,'پیش از بررسی چقدر مطمئنی؟','select');
  for(const [key,title] of [['unsure','حدس زدم'],['likely','تا حدی'],['sure','مطمئنم']]) choice(confidence,key,title);
  quiz.prepend(choices);
  const outcome=el('div','','guide-feedback');
  outcome.setAttribute('role','status');
  const log=el('p','','muted');
  const work=el('section','','guide-check');
  work.append(el('h2','تمرین عملی'),list('ol',unit.steps),el('h3','شواهد مورد نیاز'),list('ul',unit.evidence));
  const row=()=>store.value.applied[id];
  const note=field(work,'چه چیزی را آزمودی و چه نتیجه‌ای گرفتی؟','textarea',
    {rows:4,dir:'auto',maxLength:1800,value:row()?.work?.text??''});
  const checked=check(work,'شواهد بالا را خودم بررسی کردم.',row()?.work?.checked);
  const message=el('p');
  message.setAttribute('role','status');
  const announce=saved=>saved?'ذخیره شد.':'فقط در این برگه باقی ماند. نسخهٔ پشتیبان بگیر.';
  function history(){
    const saved=row();
    if(!saved?.first){log.textContent='پاسخ اول و آخر و یادداشتت در دفتر همین مرورگر ذخیره می‌شود.';return;}
    const {due}=checkStatus(saved,localDate());
    log.textContent='پاسخ اول '+(saved.first.hit?'درست':'نادرست')+' · پاسخ آخر '+(saved.latest.hit?'درست':'نادرست')+
      ' · موعد مرور '+due+' · '+(saved.work?.checked?'شاهد با تأیید خودت':'شاهد عملی ثبت نشده');
  }
  history();
  const submit=button('بررسی پیش‌بینی',async()=>{
    const answer=options.findIndex(o=>o.checked);
    if(answer<0){outcome.textContent='اول یک گزینه را انتخاب کن.';options[0].focus();return;}
    const result={at:Date.now(),answer,confidence:confidence.value,hit:answer===unit.correct,date:localDate()};
    submit.disabled=true;
    try{
      const saved=await store.commit(state=>{
        state.applied=readChecks(state.applied,{[id]:{latest:result}});
      },'draft');
      if(!root.isConnected)return;
      outcome.replaceChildren(el('strong',result.hit?'پیش‌بینی درست بود.':'نیاز به اصلاح دارد.'),el('p',unit.explanations[answer]));
      if(!result.hit)outcome.append(el('p',result.confidence==='sure'?
        'قبل از تلاش دوباره فرضی را بنویس که با شواهد سازگار نبود.':'راه‌حل را گام به گام روی دادهٔ مسئله اجرا کن و دوباره انتخاب کن.'));
      else outcome.append(el('p','یک شرط مسئله را تغییر بده و توضیح بده کجای استدلالت عوض می‌شود.'));
      outcome.append(el('small',announce(saved)));
      history();
    }finally{submit.disabled=false;}
  },'button primary');
  choices.onchange=()=>outcome.replaceChildren();
  quiz.append(submit,outcome,log);
  const save=button('ثبت شاهد عملی',async()=>{
    const text=note.value.trim();
    if(checked.checked&&text.length<30){message.textContent='برای ثبت کار بررسی‌شده، دست‌کم ۳۰ نویسه از نتیجه بنویس.';note.focus();return;}
    const entry={at:Date.now(),text,checked:checked.checked};
    save.disabled=true;
    try{
      const saved=await store.commit(state=>{state.applied=readChecks(state.applied,{[id]:{work:entry}});},'draft');
      message.textContent=announce(saved);history();
    }finally{save.disabled=false;}
  });
  work.append(save,message,el('p','ثبت شاهد، خودارزیابی است. اطلاعات شخصی یا محرمانه ننویس. برای پاک کردن یادداشت، متن و تیک را بردار و دوباره ذخیره کن.','muted'));
  const sources=el('div','','guide-tools');
  for(const [label,href] of unit.sources){
    const a=link(label,href,'guide-text');
    a.dir='ltr';a.lang='en';a.target='_blank';a.rel='noopener noreferrer';
    sources.append(a);
  }
  root.append(header,quiz,work,el('h2','مطالعهٔ بیشتر'),sources,link('ادامهٔ دوره',course.href,'button primary'));
  return root;
}
