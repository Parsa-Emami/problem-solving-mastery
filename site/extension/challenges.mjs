import {cases} from '../transfer-cases.mjs';
import {notebook,day,daysLater,route,screen,card,action,link,el,field,p,en,grid,block,fa,fold,select,note,row,submit} from './common.mjs';

const {state,save}=notebook('mastery-challenges-v1',{entries:{}});
const byId = id=>cases.find(c=>c.id===id);
const checklist = [
  ['first','اجرای اول','پیش از دیدن پاسخ، نتیجهٔ مورد انتظار و شرط شکست را بنویس. پس از اجرا نتیجه، زمان، کمک دریافتی و شناسهٔ شاهد را ثبت کن.'],
  ['peer','بازبینی مستقل','نقش بازبین، شاهدی که خودش بازتولید کرد و یک ایراد یا محدودیت را ثبت کن. نام اشخاص و دادهٔ محل کار را ننویس.'],
  ['repeat','مسئلهٔ تازه','ورودی دیده‌نشده، نتیجهٔ واقعی، مقایسه با معیار و تفاوت با بار اول را ثبت کن.'],
  ['impact','کاربرد واقعی','اثر در کار مجاز، اندازه‌گیری پیش و پس، بازهٔ زمانی و یک توضیح جایگزین برای تغییر را ثبت کن.']
];
function phase(id) {
  const entry=state.entries[id]||{};
  if(!entry.first) return 0;
  if(!entry.peer) return 1;
  if(!entry.repeat) return 2;
  if(!entry.impact) return 3;
  return 4;
}
const labels=['شروع نشده','نیاز به بازبین','نوبت بازآزمایی','نیاز به شواهد کاربرد','چهار شاهد ثبت شده'];
const status=id=>labels[phase(id)];
function list(log=false) {
  const items=log?cases.filter(c=>phase(c.id)):cases;
  const total=cases.filter(c=>phase(c.id)===4).length;
  const repeats=cases.filter(c=>phase(c.id)===2&&state.entries[c.id].due<=day());
  const hero=block('section','hero',
    block('div','',p('Mastery Lab   /   Advanced challenges','eyebrow'),el('h1',log?'پروندهٔ پیشرفت':'سنجش مستقل دوره‌ها'),
      p('از بین '+fa(cases.length)+' چالش یک مسئله انتخاب کن. ابتدا حلش کن، بازخورد بگیر و دست‌کم یک هفته بعد عملکردت را با ورودی تازه بسنج.')),
    block('div','metric',el('strong',fa(total)+' از '+fa(cases.length)),p('پرونده با چهار شاهد خوداظهاری'),p('تعداد پرونده‌ها رتبهٔ جهانی را نشان نمی‌دهد.','muted')));
  const comparison=fold('چطور هدف ۱٪ را ارزیابی کنم؟',
    p('حوزه، سطح سابقه و جمعیت مقایسه را از قبل مشخص کن. از آزمونی بیرونی با گروه مرجع نماینده، نمره‌دهی مستقل، زمان و ابزار یکسان و دادهٔ صدک استفاده کن. اگر گروه فقط شرکت‌کنندگان یک مسابقه است، نتیجه را فقط به همان گروه نسبت بده.'),
    p('روی چند فرم ناآشنا در تاریخ‌های جدا تکرار کن. حجم و تاریخ نمونه، روش رسیدگی به تساوی، عدم قطعیت و بازبینی مستقل را نگه دار. برای قضاوت مهندسی، اثر قابل‌بازتولید کار تیمی را هم جدا مستند کن.'),
    p('شاخص ۹۵ از ۱۰۰ دوره یا چهار شاهد این صفحه صدک نیست. در نبود دادهٔ نماینده، رتبه نامعلوم است.'),
    link('گزارش دامنه و محدودیت‌های بررسی','https://github.com/Parsa-Emami/problem-solving-mastery/blob/main/docs/course-audit-fa.md'));
  const filter=row();
  const search=field(filter,'جست‌وجوی موضوع','input',{type:'search',placeholder:'مثلاً Backend یا معماری'});
  const group=select(filter,'گروه دوره',[['','همهٔ گروه‌ها'],...Array.from(new Set(items.map(c=>c.group)),s=>[s,s])],'');
  const stage=select(filter,'مرحله',[['','همهٔ مراحل'],...labels.map((s,i)=>[String(i),s])],'');
  const count=el('p','','muted');
  count.setAttribute('role','status');
  const results=grid();
  function draw(){
    const visible=items.filter(c=>(!group.value||group.value===c.group)&&(!stage.value||stage.value===String(phase(c.id)))&&
      [c.id,c.title,c.gap,c.task].join(' ').toLowerCase().includes(search.value.trim().toLowerCase()));
    count.textContent=fa(visible.length)+' چالش';
    results.replaceChildren(...visible.map(c=>{
      const a=link('','#'+c.id,'card tile reading');
      a.append(el('b',c.group),Object.assign(el('h2',c.title),{dir:'auto'}),p(c.gap,'muted'),el('small',status(c.id)));
      return a;
    }));
  }
  search.oninput=group.onchange=stage.onchange=draw;
  draw();
  screen(log?'log':'all','سنجش دوره‌ها',hero,comparison,
    ...(repeats.length?[card(el('h2','موعد بازآزمایی رسیده'),row(...repeats.map(c=>action(c.title,'#'+c.id))))]:[]),
    ...(!items.length?[action('انتخاب اولین چالش','#all',true)]:[filter,count,results]));
}

function challenge(c) {
  const entry=state.entries[c.id]??={draft:''};
  const source=c.href.startsWith('./studio.html')?new URL('../'+c.href.slice(2),import.meta.url).href:c.href;
  const top=row(link('همهٔ چالش‌ها','#all'),action('باز کردن دوره',source),link('پروندهٔ من','#log'));
  const proof=card(el('h2',status(c.id)),p('این دفتر شخصی است. صحت بازبینی و اثر کار را سامانه تأیید نمی‌کند. فقط شواهد غیرحساس بنویس.','muted'));
  for(const [key,label] of checklist){
    if(entry[key]) proof.append(fold(label+' · '+entry[key].date,p(entry[key].text),p(entry[key].outcome,'muted')));
  }
  const current=checklist[phase(c.id)];
  if(current) {
    const [key,label,hint]=current;
    proof.append(el('h3',label));
    if(key==='repeat' && day()<entry.due) {
      proof.append(p('از تاریخ '+entry.due+' می‌توانی نتیجهٔ بازآزمایی را ثبت کنی.','warn'));
    } else {
      const text=note(proof,hint,entry.draft,v=>{entry.draft=v;save();},{rows:5});
      const options = key==='first'?['بدون کمک','با کمک یا راهنما']:key==='peer'?['بازبینی شد','بازبینی با ایراد باز']:key==='repeat'?['معیار برقرار بود','معیار برقرار نبود']:['اثر مشاهده شد','اثر قطعی نبود'];
      const outcome=select(proof,'وضعیت اجرا',[['','انتخاب کن'],...options.map(s=>[s,s])],'');
      const message=p('','warn');message.setAttribute('role','status');
      proof.append(message,submit('ثبت شاهد',()=>{
        if(!text.value.trim()||!outcome.value) {message.textContent='شاهد و وضعیت را وارد کن.';return;}
        entry[key]={date:day(),text:text.value.trim(),outcome:outcome.value};
        if(key==='first') entry.due=daysLater(day(),7);
        entry.draft='';
        save();challenge(c);
      }));
    }
  }
  if(entry.first) {
    const extra=fold('اصلاحیه یا نتیجهٔ اجرای بعدی',p('اصل شواهد برای مقایسه باقی می‌ماند.'));
    for(const item of entry.changes||[]) extra.append(p(item.date+' · '+item.text));
    const text=note(extra,'تغییر، علت و نتیجهٔ تازه',entry.amend,v=>{entry.amend=v;save();});
    extra.append(submit('افزودن اصلاحیه',()=>{
      if(!text.value.trim()) return text.focus();
      (entry.changes??=[]).push({date:day(),text:text.value.trim()});
      entry.amend='';save();challenge(c);
    }));
    proof.append(extra);
  }
  const instructions=block('div','stack',
    card(el('h2','آنچه هنوز باید بسنجی'),p(c.gap),el('h2','تمرین'),p(c.task)),
    fold('معیار و شاهد مورد انتظار',p(c.evidence)),
    fold('تغییر برای اجرای دوم',p(c.retest),p('از بازبین بخواه مصداق تازه‌ای انتخاب کند و تا زمان اجرا آن را به تو نشان ندهد.','muted')));
  const related=cases.find(other=>other.id===(c.id.startsWith('studio-')?c.id.slice(7):'studio-'+c.id));
  if(related) instructions.append(action('چالش مرتبط · '+related.title,'#'+related.id));
  screen('all',c.title,top,p(c.group,'eyebrow'),Object.assign(el('h1',c.title),{dir:'auto'}),block('div','pair',instructions,proof));
}

route(id=>byId(id)?challenge(byId(id)):list(id==='log'));
