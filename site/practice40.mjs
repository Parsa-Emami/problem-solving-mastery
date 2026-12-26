const $=selector=>document.querySelector(selector);
const make=(tag,text='')=>Object.assign(document.createElement(tag),{textContent:text});
const n=value=>value.toLocaleString('fa-IR');
const bands=['baseline','boundary','conflict','recovery','transfer'];
const labels=['پایه','مرزی','تعارض','بازیابی','انتقال'];
let specs;
const current=()=>location.hash.slice(1)||'architecture';
function list(){
  const filter=$('#query').value.trim().toLowerCase();
  const keys=Object.keys(specs).filter(k=>(k+' '+specs[k].title).toLowerCase().includes(filter));
  $('#choices').replaceChildren(...keys.map(k=>{
    const a=make('a');
    a.dir='ltr';
    a.lang='en';
    a.href='#'+k;
    a.append(make('b',k),specs[k].title);
    if(current()===k)a.setAttribute('aria-current','page');
    return a;
  }));
  $('#found').textContent=n(keys.length)+' پروژه';
}
function task(focus=false){
  list();
  const key=current(),panel=$('#task');
  if(!Object.hasOwn(specs,key)){
    panel.replaceChildren(make('p','این پروژه پیدا نشد. از فهرست انتخاب کن.'));
    return;
  }
  const spec=specs[key];
  const studio=make('a','تمرین در محیط کدنویسی');
  studio.href='./studio.html?area='+key;
  const intro=make('div'),rules=make('ol');
  intro.dir='ltr';
  intro.lang='en';
  rules.append(...spec.rules.map(text=>make('li',text)));
  intro.append(make('b',key),make('h2',spec.title),make('p',spec.task),
    make('h3','Input'),make('p',spec.input),make('h3','Rules'),rules,
    make('h3','Return value'),make('p',spec.output),
    make('h3','Sample input only'),make('pre',JSON.stringify(spec.sample,null,2)));
  const label=make('label','انتخاب زبان '),lang=make('select');
  lang.append(new Option('Python','py'),new Option('JavaScript','js'));
  label.append(lang);
  const file=make('pre'),command=make('pre');
  function commands(){
    const js=lang.value==='js',args=js?' --lang js':'';
    file.textContent='attempts/'+key+'/solve.'+(js?'mjs':'py');
    command.textContent='python3 assess.py sample '+key+args+' --local\npython3 assess.py grade '+key+args+' --round 1 --local';
  }
  lang.onchange=commands;
  commands();
  panel.replaceChildren(studio,intro,make('h3','کد خودت را اجرا کن'),label,file,
    make('p','فقط کد مورد اعتمادت را به‌صورت محلی اجرا کن. فرمان دوم بانک خصوصی تمرین را لازم دارد.'),command);
  if(focus)panel.focus();
}
function renderReport(report){
  const rows=[];
  if(report.version!=='practice40-v1'||!Array.isArray(report.assessments)||
      report.selected!==report.assessments.length||report.selected<1||report.selected>40)throw Error();
  const ids=new Set();
  for(const item of report.assessments){
    if(!Object.hasOwn(specs,item.area)||ids.has(item.area)||!['practice','review'].includes(item.mode)
        ||!Array.isArray(item.rounds)||item.rounds.length<1||item.rounds.length>4)throw Error();
    ids.add(item.area);
    for(const r of item.rounds){
      const scores=bands.map(k=>r.bands[k]);
      if(!scores.every(v=>Number.isInteger(v)&&v>=0&&v<=4)||!Number.isInteger(r.form)||r.form<1||
          r.form>(item.mode==='practice'?4:2)||scores.reduce((a,b)=>a+b,0)*5!==r.points||
          typeof r.technical_target!=='boolean'||!Array.isArray(r.blockers)||
          r.technical_target!==(r.points>=95&&scores[2]===4&&scores[3]===4&&r.blockers.length===0))throw Error();
      const mode=item.mode==='practice'?'تمرین':'بازبینی';
      const status=r.technical_target?'عبور از حد فنی':'نیاز به تمرین';
      rows.push(make('p',[item.area,mode+' '+n(r.form),n(r.points)+' از ۱۰۰',status,
        ...labels.map((label,i)=>label+' '+n(scores[i])+' از ۴')].join(' · ')));
    }
  }
  $('#result').replaceChildren(...rows);
}
$('#report').onchange=async event=>{
  const file=event.target.files[0];
  if(!file)return;
  try{
    if(file.size>512000)throw Error();
    renderReport(JSON.parse(await file.text()));
  }catch{$('#result').textContent='گزارش خوانده نشد. فایل JSON تولیدشده با همین نسخه را انتخاب کن.';}
};
try{
  const response=await fetch('./practice40.json');
  specs=await response.json();
  $('#query').oninput=list;
  window.addEventListener('hashchange',()=>task(true));
  task();
}catch{$('#found').textContent='دریافت فهرست ناموفق بود. از بستهٔ آفلاین استفاده کن.';}
