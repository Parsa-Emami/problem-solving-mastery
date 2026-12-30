import {block,el,card,p,en,link,action,button,submit,field,select,screen,day,row,fa} from '../extension/common.mjs';
import {state,save} from './state.mjs';
import {recorder} from './sound.mjs';
import {pronunciationPrompts} from './pronunciation-prompts.mjs';

let release,dictionary;

// Keep references out of URLs and requests. A past transcript is a source
// for a fresh reading, never the acoustic sample for the new task.
function fromInterview(attempt){
  const unique=new Set();
  for(const part of Object.values(attempt?.spoken||{})){
    for(const sentence of part.transcript.split(/[.!?\n]+/)){
      const text=sentence.trim().replace(/\s+/g,' ');
      if(text.length<=140 && /^[a-z]+(?:['’][a-z]+)*(?:,? [a-z]+(?:['’][a-z]+)*){4,9}$/i.test(text)) unique.add(text+'.');
    }
  }
  return [...unique].slice(0,30);
}

async function loadDictionary(){
  if(dictionary) return dictionary;
  const response=await fetch(new URL('./pronunciation-dictionary.json',import.meta.url));
  if(!response.ok) throw Error('Dictionary unavailable');
  const data=await response.json();
  if(!data.groups) throw Error('Invalid dictionary');
  dictionary=data;
  return dictionary;
}
export function leaveLab(){
  release?.();
  release=null;
}
window.addEventListener('pagehide',leaveLab);

export function pronunciationLab(id){
  const attempt=state.history.find(h=>h.id===id&&h.skill==='speaking');
  const home=attempt?'#result/'+attempt.id:'#mocks';
  const heading='تمرین تلفظ و آهنگ خواندن';
  const panel=card(el('h2','یک جمله، یک ضبط'),
    p('یک جمله را با سرعت طبیعی بخوان. فقط صدای خودت را ضبط کن. برای فایل آماده، همان جمله را انتخاب کن.'),
    p('مدل روی خواندن انگلیسی زبان‌آموزان چینی‌زبان آموزش دیده و روی فارسی‌زبانان اعتبارسنجی نشده است. در آزمون روی دادهٔ مستقل، خطای مطلق به‌طور میانگین ۰٫۸۷ از ۱۰ بود. گاهی خوانش ضعیف امتیاز بالایی گرفت. تغییر کوچک امتیاز به‌تنهایی نشانهٔ پیشرفت نیست.','notice'));
  const ref=en('');
  const saved=fromInterview(attempt);
  const choices=pronunciationPrompts.map((s,i)=>[String(i),String(i+1)+' · '+s]);
  choices.push(['own','جملهٔ خودم'],...saved.map((text,i)=>['past'+i,'Speaking · '+text]));
  if(attempt) panel.append(p(saved.length?
    'جمله‌های کوتاه متن ثبت‌شدهٔ مصاحبه‌ات در انتهای فهرست‌اند. یکی را انتخاب کن و دوباره بخوان.':
    'برای تمرین از متن مصاحبه، گزینهٔ «جملهٔ خودم» را انتخاب کن و یک عبارت کوتاه بنویس.'));
  const source=select(panel,'جملهٔ مرجع',choices,'0',reset);
  const custom=block('div','stack',
    p('۵ تا ۱۰ واژهٔ انگلیسی بنویس. عددها را با حروف بنویس. واژه‌نامه برای هر کلمه یک خوانش آمریکایی را در نظر می‌گیرد. نام‌های خاص و بعضی واژه‌ها پوشش ندارند. اعتبارسنجی جداگانه‌ای روی جمله‌های شخصی انجام نشده است.','muted'));
  const own=field(custom,'متن برای بلندخوانی','input',{dir:'ltr',lang:'en',maxLength:140,autocomplete:'off'});
  own.oninput=reset;
  panel.append(custom);
  const upload=block('div','stack');
  const file=field(upload,'فایل خواندن جمله','input',{type:'file',accept:'audio/*'});
  const preview=Object.assign(el('audio'),{controls:true,hidden:true});
  preview.setAttribute('aria-label','بازشنوی نمونهٔ انتخابی');
  const status=p('','muted');
  status.setAttribute('role','status');
  const feedback=block('div','stack');
  const history=card();
  let sample,worker,url,timeout,serial=0,recording=false;
  function stop(){
    serial++;
    clearTimeout(timeout);
    worker?.terminate();
    worker=null;
    cancel.disabled=true;
    analyse.disabled=recording||!sample;
  }
  function dispose(){
    stop();
    preview.pause();
    preview.removeAttribute('src');
    if(url) URL.revokeObjectURL(url);
    sample=url=null;
    preview.hidden=true;
  }
  release=dispose;
  function reset(){
    dispose();
    file.value='';
    const value=source.value;
    custom.hidden=Number.isInteger(Number(value));
    if(value.startsWith('past')) own.value=saved[+value.slice(4)];
    own.readOnly=value!=='own';
    ref.textContent=custom.hidden?pronunciationPrompts[+value]:own.value.trim().replace(/\s+/g,' ');
    feedback.replaceChildren();
    status.textContent='صدای همین جمله را انتخاب کن.';
    analyse.disabled=true;
    log();
  }
  function use(blob){
    dispose();
    feedback.replaceChildren();
    if(!blob?.size||blob.size>5*1024*1024){
      status.textContent='یک فایل معتبر تا پنج مگابایت انتخاب کن.';
      analyse.disabled=true;
      return;
    }
    sample=blob;
    url=URL.createObjectURL(blob);
    preview.src=url;
    preview.hidden=false;
    status.textContent='پیش از ارزیابی یک بار نمونه را گوش کن.';
    analyse.disabled=recording;
  }
  const mic=recorder(blob=>{file.value='';use(blob);},busy=>{
    recording=busy;
    if(busy) stop();
    file.disabled=source.disabled=own.disabled=busy;
    analyse.disabled=busy||!sample;
  });
  file.onchange=()=>{if(file.files[0]) use(file.files[0]);};
  const cancel=button('لغو ارزیابی',()=>{stop();status.textContent='ارزیابی لغو شد.';});
  function log(){
    const saved=(state.readAloud||[]).filter(entry=>entry.reference===ref.textContent);
    history.replaceChildren(el('h2','اجرای قبلی همین جمله'),
      p('با ثبت اختیاری، فقط جمله، شاخص و تاریخ در مرورگر و خروجی دفترت می‌ماند. برای مقایسه از شرایط ضبط یکسان استفاده کن.','muted'));
    if(!saved.length) history.append(p('هنوز نمونه‌ای ذخیره نکرده‌ای.'));
    for(const entry of saved.slice(0,10)) history.append(row(p(entry.date+' · '+fa(entry.score)+' از ۱۰'),button('حذف این نتیجه',()=>{
      state.readAloud=state.readAloud.filter(x=>x!==entry);save();log();
    })));
  }
  const analyse=submit('ارزیابی تلفظ با صدا',async()=>{
    if(!sample||recording) return;
    stop();
    const token=serial;
    const reference=ref.textContent;
    preview.pause();
    analyse.disabled=true;
    cancel.disabled=false;
    feedback.replaceChildren();
    status.textContent='بررسی فایل و آماده‌سازی مدل محلی…';
    function fail(){
      if(serial!==token) return;
      stop();
      status.textContent='ارزیابی انجام نشد. دسترسی به مدل و فرمت فایل را بررسی کن. یک ضبط کوتاه WAV یا MP3 هم می‌توانی امتحان کنی.';
    }
    try{
      const context=new OfflineAudioContext(1,1,16000);
      const decoded=await context.decodeAudioData(await sample.arrayBuffer());
      if(token!==serial) return;
      if(decoded.duration<.6||decoded.duration>15){
        stop();
        status.textContent='یک بار خواندن جمله را در یک فایل حداکثر ۱۵ ثانیه‌ای ضبط کن.';
        return;
      }
      const pcm=new Float32Array(decoded.length);
      for(let i=0;i<decoded.numberOfChannels;i++){
        const channel=decoded.getChannelData(i);
        for(let j=0;j<channel.length;j++) pcm[j]+=channel[j]/decoded.numberOfChannels;
      }
      if(!pcm.some(x=>Math.abs(x)>.005)){
        stop();status.textContent='صدای کافی در این فایل نیست. میکروفن را بررسی کن.';return;
      }
      timeout=setTimeout(fail,180000);
      let lexicon;
      if(!custom.hidden){
        const [data,{customReference}]=await Promise.all([loadDictionary(),import('./pronunciation.mjs')]);
        if(token!==serial) return;
        if(!customReference(reference,data)){
          stop();
          status.textContent='متن در واژه‌نامه پیدا نشد یا قالب معتبر نیست. بین ۵ تا ۱۰ واژهٔ رایج انگلیسی انتخاب کن. نام و رقم را حذف کن یا یکی از جمله‌های آماده را امتحان کن.';
          return;
        }
        lexicon=data;
      }
      worker=new Worker(new URL('./transcribe-worker.mjs',import.meta.url),{type:'module'});
      worker.onerror=e=>{e.preventDefault();fail();};
      worker.onmessage=async({data})=>{
        if(token!==serial) return;
        if(data.status==='failed') return fail();
        if(data.status!=='done'){status.textContent='تطبیق خواندن با جملهٔ مرجع…';return;}
        try {
          const {assessPronunciation}=await import('./pronunciation.mjs');
          if(token!==serial) return;
          const result=assessPronunciation({pcm,rate:decoded.sampleRate,reference,transcript:data.text,dictionary:lexicon});
          const ok=Number.isFinite(result.score);
          status.textContent=ok?'شاخص تمرینی خواندن · '+fa(result.score)+' از ۱۰':'نمونه برای امتیازدهی کافی نیست.';
          feedback.append(el('h3','آنچه مدل گفتار شنید'),en(data.text||'—'),
            p('تشخیص واژه فقط برای تطبیق نمونه است. واژه‌ای که مدل اشتباه می‌شنود به‌تنهایی شاهد تلفظ نادرست نیست.','muted'),
            ...result.warnings.map(s=>p(s,'warn')),...result.observations.map(s=>p(s)),...(ok?[el('h3','تمرین بعدی')]:[]),
            ...result.actions.map(s=>p(s)));
          if(ok){
            const add=button('ثبت شاخص خواندن',()=>{
              state.readAloud??=[];
              state.readAloud.unshift({date:day(),score:result.score,reference});
              save();log();
              add.textContent='ثبت شد';add.disabled=true;
            });
            const replayAt=second=>{
              preview.currentTime=Math.max(0,second-.6);
              preview.play().catch(()=>{status.textContent='برای بازشنوی از پخش‌کنندهٔ نمونه استفاده کن.';});
            };
            const controls=row(button('بازشنوی عبارت پیشنهادی',()=>replayAt(result.metrics.focusSecond)));
            if(Number.isFinite(result.metrics.gapSecond)){
              controls.append(button('بازشنوی محل افت صدا',()=>replayAt(result.metrics.gapSecond)));
            }
            controls.append(add);
            feedback.append(controls);
          }
          stop();
        } catch {fail();}
      };
      worker.postMessage({samples:pcm});
    } catch {fail();}
  });
  reset();
  panel.append(ref,mic,upload,preview,
    p('پردازش صدا روی دستگاه انجام می‌شود. اولین ارزیابی به دریافت مدل گفتار و وزن‌های مدل تلفظ نیاز دارد، حدود ۵۴ مگابایت. جملهٔ شخصی به حدود ۱٫۵ مگابایت واژه‌نامه هم نیاز دارد.','muted'),
    row(analyse,cancel),status,feedback);
  screen('mocks',heading,link('بازگشت',home),el('h1',heading),panel,history,link('روش اندازه‌گیری، منابع و محدودیت‌ها','https://github.com/Parsa-Emami/problem-solving-mastery/blob/main/docs/ielts-pronunciation.md'),action('ادامهٔ تمرین',home));
}
