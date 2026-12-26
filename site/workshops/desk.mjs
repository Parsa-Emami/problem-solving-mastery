import {el,field,button,link} from '../dom.mjs';
import {panelCard as card,pageHeading} from '../curriculum-ui.mjs';
import {actions,code,external,fold,status,download} from '../session-view.mjs';
import {listen,journal} from '../europe-views.mjs';
import {languages} from '../data/europe/languages.mjs';
import {attempt,normalize} from '../europe-state.mjs';
import {localDate} from '../data/calendar.mjs';
import {focusAreas} from '../plan-state.mjs';
import {studyHref} from '../academy-state.mjs';
import {transferHref} from '../transfer-state.mjs';
import {reviewHref} from '../review-state.mjs';

const repo='https://github.com/Parsa-Emami/problem-solving-mastery/';
const p=text=>el('p',text);
const jump=(text,url,primary=false)=>link(text,url,'button '+(primary?'primary':'secondary'));
const go=(text,path,primary=false)=>jump(text,'#academy/europe/'+path,primary);
const head=(...args)=>pageHeading('specialization-practice-title',...args);
const sample=(text,lang)=>Object.assign(el('p',text,'eu-sample'),{dir:'ltr',lang});
const blank=()=>el('div','','eng-form');
const stored=ok=>ok?'ذخیره شد.':'فقط در همین برگه ماند. نسخهٔ پشتیبان بگیر.';

function fieldworkDesk(root,store,key,{fieldwork,fieldReport,executablePanel,finals,finalPanel}){
  root.dir='ltr';
  root.lang='en';
  const back=go('All independent cases','field');
  const c=fieldwork.find(row=>row.id===key);
  if(!c){
    const rows=store.value.europe;
    const total=fieldwork.filter(x=>rows['field/'+x.id]?.note?.done).length;
    const filter=blank(),msg=status(),list=el('div','','eng-phases');
    const search=field(filter,'Find an area or problem','input',{type:'search',maxLength:80});
    function render(){
      const q=search.value.trim().toLowerCase();
      const shown=fieldwork.filter(x=>[x.id,focusAreas[x.id],x.title,x.brief,finals[x.id].title].join(' ').toLowerCase().includes(q));
      msg.textContent=shown.length+' cases shown';
      list.replaceChildren(...shown.map(x=>card(focusAreas[x.id],p(x.title),p('Final · '+finals[x.id].title),
        el('small',(rows['field/'+x.id]?.note?.done?'Recorded':'Open')+' · Executable checks'),
        go('Open · '+x.title,'field/'+x.id))));
    }
    search.addEventListener('input',render);
    filter.append(msg);
    render();
    root.append(head('Independent cases',total+' of 40 with self-reported evidence. Keep the changed case independent.',
      jump('Start blind coding practice',new URL('../practice40.html',import.meta.url).href,true),
      jump('Course catalog','#academy/studies'),external('راهنمای فارسی تصمیم‌های مهندسی',repo+'blob/main/docs/decision-studio-fa.md')),
      card('Choose one problem',p('Start with a prediction. Run a small experiment and change one constraint. Save the observed difference. Ask a peer to reproduce it next week. Only synthetic data belongs here.'),filter),fieldReport(),list);
    return;
  }
  root.append(head(c.title,focusAreas[c.id],back,jump('Study the topic',studyHref(c.id))),
    actions(jump('Practice without answers',new URL('../practice40.html#'+c.id,import.meta.url).href,true),
      jump('Open project in studio',new URL('../studio.html?area='+c.id,import.meta.url).href)),
    card('1 · Make a prediction',p(c.brief),p(c.task),external('Primary reference',c.source)),
    card('2 · Change the conditions',p(c.change),p('Keep your original result. Identify one observation that would disprove your approach.'),
      journal(store,'field/'+c.id,'Prediction, command or method, observed output and failure boundary',true)),
    executablePanel(c.id),
    card('4 · Compare and defend',fold('Review after attempting the change',p(c.review),
      p('Run the reference and deliberately faulty versions from the extracted kit. Save a smaller counterexample.'),code('node labs/fieldwork/check.mjs '+c.id)),
      p('A recorded note is a self-assessment. Take the independent transfer test and document feedback separately.'),
      actions(jump('Transfer test',transferHref(c.id)),jump('Professional review',reviewHref(c.id)),go('Choose another case','field'))),finalPanel(c.id));
}

function conversation(root,store,key,c,n,today,{practice}){
  const path='talk/'+key;
  const rows=store.value.europe;
  const saved=(part,no)=>rows[key+'/'+part+no]?.note?.text??'';
  if(!n){
    const revised=c.lessons.filter(i=>saved('retry',i.n)&&saved('talk',i.n)&&normalize(saved('retry',i.n))!==normalize(saved('talk',i.n)));
    root.append(head('تمرین مکالمه · '+c.name,revised.length+' از ۲۴ پاسخ بازنویسی شده است. کیفیت گفتار را با هم‌تمرین بسنج.',go('برنامهٔ زبان',key)),
      card('نقش‌ها را عوض کنید',p('هم‌تمرین جملهٔ آغازین را می‌گوید. بدون نگاه به نمونه جواب بده و یک سؤال پیگیری بپرس. بعد نقش‌ها را برعکس کن. در نوبت آخر یک جزئیات را تغییر بده و بخواه طرف مقابل توافق را بازگو کند.'),
        ...c.lessons.map(i=>go(i.level.name+' · '+i.n+' · '+i.title+(revised.includes(i)?' · بازنویسی شد':''),path+'/'+i.n))));
    return;
  }
  const lesson=c.lessons[n-1],item=practice[key][n-1],form=blank(),msg=status();
  const first=field(form,'پاسخ اول من','textarea',{rows:3,maxLength:4000,dir:'ltr',lang:c.locale,value:saved('talk',n)});
  const model=fold('یک پاسخ ممکن و نکتهٔ دستوری',sample(item.answer,c.locale),listen(item.answer,c.locale),p(item.tip));
  form.append(model,p('نمونه را ببند. جزئیات تازه‌ای مثل رقم، زمان، دلیل یا مخاطب انتخاب کن. به همان منظور با جمله‌بندی خودت پاسخ بده.'));
  const retry=field(form,'پاسخ تازهٔ من','textarea',{rows:3,maxLength:4000,dir:'ltr',lang:c.locale,value:saved('retry',n)});
  form.addEventListener('input',()=>{msg.textContent='پیش از خروج ذخیره کن.';});
  async function save(){
    const a=first.value.trim(),b=retry.value.trim();
    if(b&&!a){msg.textContent='پاسخ اولت را هم بنویس تا دو نوبت را مقایسه کنی.';return;}
    const ok=await store.commit(s=>{
      const at=Date.now();
      for(const [part,text] of [['talk',a],['retry',b]])s.europe[key+'/'+part+n]={note:{at,text}};
    },'draft');
    msg.textContent=stored(ok)+' '+(!b?'نوبت دوم را بعد از بازخورد انجام بده.':normalize(a)===normalize(b)?'دو پاسخ یکسان‌اند. یک جزئیات را تغییر بده.':'دو پاسخ ثبت شد. از هم‌تمرین بخواه تفاوت را توضیح بدهد.');
  }
  form.append(actions(button('ذخیرهٔ مکالمه',save,'button primary'),button('دریافت تمرین',()=>{
    download('dialogue-'+key+'-'+n+'.md',['# '+lesson.title,item.cue,'## نوبت اول',first.value,'## نوبت دوم',retry.value,'## نمونه',item.answer,item.tip].join('\n\n'));
  })),msg);
  root.append(head('مکالمه · '+lesson.title,c.name+' · '+lesson.level.name+' · '+n+' از ۲۴',go('درس اصلی',key+'/'+n),go('همهٔ مکالمه‌ها',path)),
    card('۱ · اول گوش کن',p(lesson.change),listen(item.cue,c.locale),fold('متن طرف مقابل',sample(item.cue,c.locale)),
      p('بار دوم یک واژهٔ کلیدی را یادداشت کن و پاسخ را بلند بگو. صدا مصنوعی است. برای بازخورد تلفظ، با گویندهٔ واقعی تمرین کن.')),
    card('۲ · بازگویی و اصلاح',p('دو پاسخ را با اطلاعات ساختگی بنویس. یادداشت‌ها روی مرورگر و در نسخهٔ پشتیبان می‌مانند. صدای تو ضبط نمی‌شود.'),form),
    actions(go('شروع ۱۲ روزه','start/'+key),n<24?go('مکالمهٔ بعد',path+'/'+(n+1),true):go('سنجش B2',key+'/test5',true)));
}

function start(root,store,key,c,n,today,{launch}){
  const items=launch[key],path='start/'+key,id=i=>key+'/start'+i;
  const entry=i=>store.value.europe[id(i)];
  const days=items.map((item,i)=>({...item,n:i+1,last:entry(i+1)?.last}));
  const due=days.filter(x=>x.last?.due<=today).sort((a,b)=>a.last.due.localeCompare(b.last.due));
  const next=due[0]??days.find(x=>!x.last);
  const home=go('همهٔ روزها',path);
  if(!n){
    root.append(head('شروع ۱۲ روزه · '+c.name,'هر روز ۱۲ تا ۱۵ دقیقه · ابتدا مرورهای سررسیدشده و سپس یک موقعیت جدید',go('درس‌ها و الفبا',key)),
      card('جلسهٔ امروز',p('۳ دقیقه مرور از حافظه، ۴ دقیقه شنیدن و تکرار، ۴ دقیقه بازی نقش و ۳ دقیقه بازسازی از روی معنی. پاسخ ناموفق فردا دوباره می‌آید. پس از پاسخ درست در موعد، فاصله به ترتیب ۱، ۳، ۷، ۱۴ و ۳۰ روز می‌شود.'),
        next?go('ادامه · روز '+next.n,path+'/'+next.n,true):go('تمرین مکالمه','talk/'+key,true)),
      card('از معرفی تا محیط کار',...days.map(x=>go(x.n+' · '+x.title+(x.last?' · '+(x.last.hit?'مرور ':'اصلاح ')+x.last.due:''),path+'/'+x.n))));
    if(key==='nl')root.append(dutchQuiz());
    return;
  }
  const item=days[n-1],form=blank(),msg=status();
  const input=field(form,'عبارت شنیده‌شده','input',{maxLength:160,dir:'ltr',lang:c.locale,spellcheck:false,autocomplete:'off'});
  const model=fold('متن، معنی و نکته',sample(item.line,c.locale),p(item.meaning),p(item.tip));
  const earlier=entry(n)?.miss?.answer;
  const check=async()=>{
    const answer=input.value.trim();
    if(!answer){msg.textContent='اول حدست را بنویس.';return;}
    const ok=await store.commit(s=>{s.europe[id(n)]=attempt(s.europe[id(n)],answer,item.line,localDate(),Date.now());},'draft');
    model.open=true;
    const last=entry(n).last;
    msg.textContent=(last.hit?'با الگو مطابق است. ':'با الگو فرق دارد. یک تفاوت را اصلاح کن. ')+'مرور بعدی · '+last.due+' · '+stored(ok);
  };
  form.append(button('بررسی بازسازی',check,'button primary'),msg,model);
  if(earlier)form.append(fold('آخرین تلاش نامطابق',sample(earlier,c.locale)));
  root.append(head('روز '+n+' · '+item.title,c.name+' · A0',home,go('الفبا و تلفظ',key)),
    card('گوش کن و از حافظه بنویس',p(item.prompt),listen(item.line,c.locale),
      p('پاسخ را با نشانه‌گذاری نمونه بازسازی کن. این بررسی فقط مطابقت نوشتاری را می‌سنجد. جملهٔ متفاوت هم ممکن است درست باشد.'),form),
    card('با یک تغییر تکرار کن',p('متن را ببند. یک نام، زمان یا تعداد را عوض کن و جمله را بلند بگو. هم‌تمرینت باید تغییر را تشخیص بدهد. فقط دادهٔ ساختگی به کار ببر.'),
      actions(go('دفتر واژگان',key+'/words'),n<12?go('روز بعد',path+'/'+(n+1),true):go('شروع مکالمه','talk/'+key+'/1',true))));
}

function dutchQuiz(){
  const numbers='nul een twee drie vier vijf zes zeven acht negen tien elf twaalf dertien veertien vijftien zestien zeventien achttien negentien twintig'.split(' ');
  const prompts=[['سلام','hallo'],['صبح بخیر','goedemorgen'],['اسم من نور است · Ik … Noor','heet'],['من در روتردام زندگی می‌کنم · Ik … in Rotterdam','woon'],
    ['من اهل ایران هستم · Ik kom … Iran','uit'],['ملیت هلندی · de … nationaliteit','Nederlandse'],...[0,7,13,20].map(x=>[String(x),numbers[x]])];
  const form=blank(),msg=status();
  const inputs=prompts.map(([label],i)=>field(form,(i+1)+' · '+label,'input',{dir:'ltr',lang:'nl',maxLength:45,autocomplete:'off',spellcheck:false}));
  form.append(button('بررسی ۱۰ پاسخ',()=>{
    const mistakes=prompts.flatMap(([q,a],i)=>normalize(inputs[i].value)===normalize(a)?[]:[q+' ← '+a]);
    msg.textContent=(10-mistakes.length)*10+' از ۱۰۰ · '+(mistakes.length<=2?'به مکالمه برو. ':'موارد زیر را تمرین کن. ')+mistakes.join(' · ');
  }),msg);
  return card('سنجش کوتاه هلندی',p('۱۰ مورد، هدف تمرین ۸۰ از ۱۰۰. امتیاز این تمرین موقت است. برای هر جای خالی فقط یک واژه بنویس.'),
    fold('اعداد صفر تا بیست',sample(numbers.map((x,i)=>i+' · '+x).join('\n'),'nl'),listen(numbers.join(', '),'nl-NL')),
    fold('نمونهٔ معرفی',sample('Hallo! Goedemorgen. Ik heet Noor. Ik woon in Rotterdam. Ik kom uit Iran. Ik heb de Nederlandse nationaliteit.','nl')),form);
}

export function createDesk(store,materials){
  return {draw(view,target,state,today,{route}){
    const root=Object.assign(el('div','','eu-course'),{lang:'fa',dir:'rtl'});
    target.replaceChildren(root);
    const [,mode,key,part,extra]=route.split('/');
    if(mode==='field'&&!part)return fieldworkDesk(root,store,key,materials);
    const n=part===undefined?0:/^[1-9]\d?$/.test(part)?Number(part):-1;
    if(!Object.hasOwn(languages,key)||extra!==undefined||n<0||n>(mode==='start'?12:24)||mode==='field'){
      root.append(head('مسیر پیدا نشد','دوباره از فهرست دوره‌ها انتخاب کن.',jump('فهرست دوره‌ها','#academy/europe')));
      return;
    }
    (mode==='start'?start:conversation)(root,store,key,languages[key],n,today,materials);
  }};
}
