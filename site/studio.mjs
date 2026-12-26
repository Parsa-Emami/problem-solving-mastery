const $=id=>document.getElementById(id);
const el=(name,text='',cls='')=>Object.assign(document.createElement(name),{textContent:text,className:cls});
const n=value=>value.toLocaleString('fa-IR');
const opt=(select,values)=>$(select).replaceChildren(...values.map(([key,title])=>new Option(title,key)));
const hosted=document.documentElement.hasAttribute('data-hosted');
const server='https://mastery-lab-parsaaemm.solar-ant-6095.chatgpt.site';
const campus='https://parsa-emami.github.io';
const params=new URLSearchParams(location.search);
const bands={baseline:'پایه',boundary:'مرزی',conflict:'تعارض',recovery:'بازیابی',transfer:'انتقال'};
const templates={js:'export function solve(data) {\n  // Write your solution here\n  return null;\n}\n',
  py:'def solve(data):\n    # Write your solution here\n    return None\n'};
const messages={
  signin:'برای داوری، استودیوی خصوصی را با حساب خودت باز کن.',
  execution:'اجرای تابع موفق نبود. تعریف solve، نوع خروجی، چاپ اضافی و محدودیت زمان یا حافظه را بررسی کن.',
  quota:'سقف اجرا پر شده است. یک دقیقه بعد دوباره تلاش کن.',
  unavailable:'ارتباط با داور برقرار نشد. اتصال اینترنت یا ورود به حساب را بررسی کن.',
  size:'اندازهٔ ورودی یا خروجی از حد مجاز بیشتر است.',
  submission:'کد معتبر وارد کن. سقف کد ۲۴ کیبی‌بایت است.',
  bridge:'پنجرهٔ اتصال را بررسی کن. اگر اتصال برقرار نشد، کدت را کپی کن و در استودیوی خصوصی اجرا کن.',
  invalid:'ورودی دلخواه باید JSON معتبر باشد.'
};
const inform=message=>{$('status').textContent=message;};
const warn=err=>inform(messages[err.message]||messages.unavailable);
const code=$('code');
let catalog,tracks,track,idx,area,lang,historyRows=[],linked=false,busy=false,popup,token;
const pending=new Map();
const read=key=>{try{return localStorage.getItem('studio.v1.'+key);}catch{return null;}};
function save(key,value){
  try{localStorage.setItem('studio.v1.'+key,value);return true;}catch{return false;}
}
async function api(path,data){
  const response=await fetch('/api/'+path,data?{
    method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)
  }:{cache:'no-store'});
  const result=await response.json();
  if(!response.ok)throw Error(result.error);
  return result;
}

// A private top-level window keeps the login on the hosting origin. Neither code nor
// session credentials go in links. No wildcard receivers or client-chosen endpoints.
const nonce=params.get('bridge');
if(hosted&&window.opener&&/^[0-9a-f-]{36}$/.test(nonce)){
  $('bridge').hidden=false;
  const send=payload=>window.opener?.postMessage({...payload,token:nonce},campus);
  addEventListener('message',async event=>{
    if(event.origin!==campus||event.source!==window.opener||event.data?.token!==nonce)return;
    const {id,path,data}=event.data;
    if(!['sample','grade','progress'].includes(path)||typeof id!=='string')return;
    try{
      const result=await api(path,path==='progress'?undefined:data);
      send({id,result});
      if(path==='grade')await refresh();
    }catch(err){send({id,error:err.message});}
  });
  send({ready:true});
}
if(!hosted)addEventListener('message',event=>{
  if(event.origin!==server||!popup||event.source!==popup||event.data?.token!==token)return;
  const {id,ready,result,error}=event.data;
  if(ready){
    for(const job of pending.values())job.send();
    return;
  }
  const job=pending.get(id);
  if(job)job.settle(error,result);
});
function call(path,data){
  if(hosted)return api(path,data);
  return new Promise((resolve,reject)=>{
    const id=crypto.randomUUID();
    const fresh=!popup||popup.closed;
    if(fresh){
      token=crypto.randomUUID();
      const url=new URL($('direct').href);
      url.searchParams.set('bridge',token);
      popup=window.open(url.href,'_blank','popup,width=660,height=720');
      if(!popup){reject(Error('bridge'));return;}
      inform('در پنجرهٔ خصوصی وارد حساب شو و سپس به این صفحه برگرد. پنجره را باز نگه دار.');
    }
    const timer=setTimeout(()=>settle('bridge'),fresh?90000:30000);
    function settle(error,result){
      clearTimeout(timer);
      pending.delete(id);
      if(error==='bridge')popup=null;
      if(error)reject(Error(error));else resolve(result);
    }
    let sent=false;
    function send(){
      if(sent)return;
      sent=true;
      popup.postMessage({id,path,data,token},server);
    }
    pending.set(id,{send,settle});
    if(!fresh)send();
  });
}

const recent=id=>historyRows.filter(a=>a.area===id);
const latest=id=>recent(id)[0];
const draft=()=>area+'.'+lang;
const lessonKey=(t,i)=>'done.'+t.id+'.'+t.lessons[i].area;
const completed=(t,i)=>read(lessonKey(t,i))==='yes';
const ratio=(x,total)=>n(x)+' از '+n(total);
function counts(row){
  const grid=el('div','','bands');
  for(const [band,title] of Object.entries(bands)){
    const box=el('div',title);
    box.append(el('span',ratio(row.bands[band],4),row.bands[band]===4?'ok':'warn'));
    grid.append(box);
  }
  return grid;
}
function state(){
  const row=latest(area);
  $('best').textContent=row?'بهترین نمره '+n(row.best)+(row.passed?' · پذیرفته‌شده':''):linked?'هنوز ارزیابی نشده':'';
  $('connection').classList.toggle('on',linked);
  $('connection').textContent=linked?'داور متصل است':hosted?'در انتظار اتصال':'ویرایش محلی';
}
async function refresh(){
  const {attempts}=await call('progress');
  historyRows=attempts;
  linked=true;
  state();
  if(!$('progress').hidden)dashboard();
}
function select(t,i,language=lang){
  track=t; idx=i; area=t.lessons[i].area;lang=language;
  const lesson=t.lessons[i], spec=catalog[area];
  opt('lesson',t.lessons.map((l,j)=>[j,n(j+1)+' · '+l.title]));
  for(const [id,value] of Object.entries({track:t.id,lesson:i,area,lang}))$(id).value=value;
  $('project').textContent=area;
  $('spec').replaceChildren(el('h2',spec.title),el('p',spec.task));
  $('lessonTitle').textContent=lesson.title;
  $('lessonText').replaceChildren(el('p',lesson.teach),el('h3','تمرین تکمیلی'),el('p',lesson.exercise),el('h3','معیار بررسی'),el('p',lesson.check));
  $('done').checked=completed(t,i);
  const rules=el('ol');
  rules.append(...spec.rules.map(r=>el('li',r)));
  $('rules').replaceChildren(el('h3','Input'),el('p',spec.input),el('h3','Rules'),rules,el('h3','Return value'),el('p',spec.output));
  $('sample').textContent=$('input').value=JSON.stringify(spec.sample,null,2);
  $('focus').textContent=t.focus;
  $('prev').disabled=i===0;
  $('next').disabled=i===t.lessons.length-1;
  $('feedback').replaceChildren(el('p','ابتدا تابع را با نمونه اجرا کن. فقط ارزیابی مخفی در نمره ثبت می‌شود.'));
  code.value=read(draft())??templates[lang];
  $('saved').textContent=read(draft())===null?'فایل تازه':'پیش‌نویس محلی';
  document.querySelector('.scroll').scrollTop=code.scrollTop=0;
  editor();
  state();
  const query=new URLSearchParams({track:t.id,area,lang});
  $('direct').href=server+'/?'+query;
  $('direct').hidden=hosted;
  if(!nonce)history.replaceState(null,'','?'+query);
  save('last',query.toString());
}
function chooseArea(id){
  const t=[track,...tracks].find(x=>x?.lessons.some(l=>l.area===id));
  select(t,t.lessons.findIndex(l=>l.area===id));
}
function editor(){
  const lines=code.value.split('\n').length;
  $('numbers').textContent=Array.from({length:lines},(_,i)=>i+1).join('\n');
  $('numbers').scrollTop=code.scrollTop;
  cursor();
}
function cursor(){
  const before=code.value.slice(0,code.selectionStart).split('\n');
  $('cursor').textContent='Ln '+before.length+' · Col '+(before.at(-1).length+1);
}
code.oninput=()=>{
  $('saved').textContent=save(draft(),code.value)?'ذخیره روی این دستگاه':'ذخیره نشد';
  editor();
};
code.onscroll=()=>{$('numbers').scrollTop=code.scrollTop;};
code.onkeyup=code.onclick=cursor;
let escape=false;
code.onkeydown=e=>{
  if(e.key==='Escape'){escape=true;return;}
  if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)){e.preventDefault();$('run').click();}
  if(e.key==='Tab'&&!escape&&!e.shiftKey){
    e.preventDefault();
    code.setRangeText(lang==='py'?'    ':'  ',code.selectionStart,code.selectionEnd,'end');
    code.oninput();
  }
  escape=false;
};
$('reset').onclick=()=>{
  if(confirm('کد همین پروژه و زبان با الگوی اولیه جایگزین شود؟')){
    code.value=templates[lang];code.oninput();
  }
};
$('track').onchange=e=>select(tracks.find(t=>t.id===e.target.value),0);
$('lesson').onchange=e=>select(track,Number(e.target.value));
$('area').onchange=e=>chooseArea(e.target.value);
$('lang').onchange=e=>select(track,idx,e.target.value);
$('prev').onclick=()=>select(track,idx-1);
$('next').onclick=()=>select(track,idx+1);
$('done').onchange=e=>{
  if(!save(lessonKey(track,idx),e.target.checked?'yes':'no')){
    e.target.checked=!e.target.checked;inform('علامت تمرین ذخیره نشد.');
  }
};

async function execute(mode){
  if(busy)return;
  const hidden=mode==='grade';
  const data={area,lang,code:code.value};
  const out=$('feedback');
  inform('');
  if(!data.code.trim()||data.code===templates[lang]||new TextEncoder().encode(data.code).length>24576){
    inform(messages.submission);code.focus();return;
  }
  if(mode==='try'){
    try{data.input=JSON.parse($('input').value);}catch{inform(messages.invalid);return;}
  }
  busy=true;
  const controls=['run','grade','try','track','area','lesson','lang','reset','dashboard','next','prev'];
  const active=controls.map($).filter(x=>!x.disabled);
  active.forEach(x=>x.disabled=true);
  code.readOnly=true;
  out.replaceChildren(el('p','در حال اجرا…'));
  try{
    const result=await call(hidden?'grade':'sample',data);
    inform('');linked=true;state();
    if(hidden){
      const verdict=result.target?'قبول فنی':'نیاز به تمرین';
      const line=el('div',ratio(result.points,100)+' · '+verdict,'result '+(result.target?'ok':'warn'));
      out.replaceChildren(line,counts(result));
      if(!result.target)out.append(el('p','خطای اجرا یا ناپایداری هم مانع قبولی است. ورودی و خطای خصوصی نمایش داده نمی‌شوند.'));
      try{await refresh();}catch{inform('نمره ثبت شد. برای به‌روزرسانی داشبورد دوباره به بخش پیشرفت برو.');}
    }else{
      const pre=el('pre',JSON.stringify(result.output,null,2));pre.dir='ltr';
      out.replaceChildren(el('h3','خروجی تابع شما'),pre);
    }
  }catch(err){
    out.replaceChildren(el('p',messages[err.message]||messages.unavailable,'warn'));warn(err);
  }finally{
    busy=false;
    code.readOnly=false;
    active.forEach(x=>x.disabled=false);
  }
}
for(const id of ['run','grade','try'])$(id).onclick=()=>execute(id);


function dashboard(){
  const ids=Object.keys(catalog);
  const solved=ids.filter(id=>latest(id)?.passed).length;
  const total=ids.reduce((s,id)=>s+(latest(id)?.total||0),0);
  const done=tracks.reduce((s,t)=>s+t.lessons.filter((_,i)=>completed(t,i)).length,0);
  const cards=[['پروژهٔ پذیرفته‌شده',ratio(solved,ids.length)],['تلاش ثبت‌شده',n(total)],
    ['تمرین خودارزیابی',ratio(done,tracks.flatMap(t=>t.lessons).length)]];
  $('summary').replaceChildren(...cards.map(([title,value],i)=>{
    const box=el('div',title);
    box.prepend(el('strong',!linked&&i<2?'—':value,'stat'));return box;
  }));
  $('tracks').replaceChildren(...tracks.map(t=>{
    const box=el('section','','entry');
    const tests=t.lessons.filter(l=>latest(l.area)?.passed).length;
    const marked=t.lessons.filter((l,i)=>completed(t,i)).length;
    const label=el('h3',t.label);label.dir='ltr';
    const bar=el('progress');bar.max=t.lessons.length;bar.value=tests;
    bar.setAttribute('aria-label',t.label);
    const button=el('button','ادامهٔ مسیر');
    button.onclick=()=>{
      const i=t.lessons.findIndex((l,j)=>!completed(t,j)||!latest(l.area)?.passed);
      select(t,Math.max(i,0));view(false);
    };
    box.append(label,el('p','آزمون '+(linked?ratio(tests,t.lessons.length):'—')+' · تمرین '+ratio(marked,t.lessons.length)),bar,button);
    return box;
  }));
  const filtered=ids.filter(id=>{
    const r=latest(id);
    return {all:true,todo:!r?.passed,passed:r?.passed,retry:r&&!r.passed}[$('filter').value];
  });
  $('projects').replaceChildren(...filtered.map(id=>{
    const r=latest(id),box=el('section','','entry');
    const label=el('h3',catalog[id].title);label.dir='ltr';box.append(label);
    const button=el('button',r?.passed?'مرور پروژه':'تمرین پروژه');
    button.onclick=()=>{chooseArea(id);view(false);};
    if(!r)box.append(el('p',linked?'هنوز ارزیابی نشده':'در انتظار دریافت سابقه'));
    else{
      box.append(el('p',(r.passed?'پذیرفته‌شده':'نیاز به تمرین')+' · بهترین '+n(r.best)+' · '+n(r.total)+' تلاش'),
        el('p','آخرین نمره '+ratio(r.points,100)),counts(r));
      const details=el('details');details.append(el('summary','تا پنج تلاش اخیر'));
      for(const a of recent(id)){
        const time=new Date(a.created).toLocaleString('fa-IR');
        details.append(el('p',time+' · '+a.lang+' · '+n(a.points)+(a.target?' · قبول':'')));
      }
      box.append(details);
    }
    box.append(button);return box;
  }));
  if(!filtered.length)$('projects').append(el('p','پروژه‌ای با این وضعیت پیدا نشد.'));
}
function view(progress){
  $('progress').hidden=!progress;
  $('work').hidden=progress;
  $('workspace').setAttribute('aria-pressed',String(!progress));
  $('dashboard').setAttribute('aria-pressed',String(progress));
  $('title').textContent=progress?'پیشرفت من':'استودیوی کدنویسی';
  window.scrollTo(0,0);
  if(progress)dashboard();
}
$('filter').onchange=dashboard;
$('workspace').onclick=()=>view(false);
$('dashboard').onclick=async()=>{
  if(!catalog||busy)return;
  view(true);
  try{await refresh();inform('');}catch(err){warn(err);}
};
async function get(file){
  const response=await fetch('./'+file);
  if(!response.ok)throw Error();
  return response.json();
}
try{
  [catalog,tracks]=await Promise.all([get('practice40.json'),get('data/workshop/studio/courses.json')]);
  opt('area',Object.entries(catalog).map(([k,v])=>[k,k+' · '+v.title]));
  opt('track',tracks.map(t=>[t.id,t.label]));
  const query=params.has('area')||params.has('track')?params:new URLSearchParams(read('last')||'');
  const id=query.get('area');
  const t=tracks.find(t=>t.id===query.get('track')&&(!id||t.lessons.some(l=>l.area===id)))||
    tracks.find(t=>t.lessons.some(l=>l.area===id))||tracks[0];
  select(t,Math.max(0,t.lessons.findIndex(l=>l.area===id)),query.get('lang')==='py'?'py':'js');
  view(false);
  if(hosted){
    try{await refresh();}catch(err){warn(err);}
  }
}catch{inform('بارگیری تمرین‌ها انجام نشد. صفحه را دوباره باز کن.');}
