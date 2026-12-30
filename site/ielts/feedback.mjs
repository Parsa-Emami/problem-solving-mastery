import {action,el,field,block,button,card,en,fa,fold,note,p,row,select,submit} from '../extension/common.mjs';
import {rewriteCoach,disposeRewrite} from './rewrite.mjs';
import {save} from './state.mjs';
import {clock} from './model.mjs';
import {reviewWriting} from './writing-rubric.mjs';
import {assessSpeaking,measureAudio} from './speaking-feedback.mjs';
import {suggestions,disposeSuggestions} from './suggestions.mjs';

function localIndex(label,score,details){
  const panel=fold('نمایش شاخص تمرینی و محدودیت آن',p(label+' · '+scoreLabel(score)),...details);
  panel.classList.add('local-index');
  return panel;
}

const scoreLabel=score=>score==null?'شواهد کافی نیست':fa(score)+' از ۹';
function breakdown(criteria){
  return criteria.map(({title,score,observations,actions})=>{
    const label=title+' · '+(title==='Pronunciation'?'ارزیابی انسانی':scoreLabel(score));
    return fold(label,...observations.map(s=>p(s)),
      ...(actions.length?[el('b','تمرین بعدی','eyebrow'),...actions.map(s=>p(s))]:[]));
  });
}

export function writingReport(record,prompts) {
  const [task1,task2]=record.answers;
  const input={task1,task2,prompts,track:record.track};
  const panel=card(el('h2','بازخورد خودکار Writing'),
    p('مدل هنوز می‌تواند بیش از نیم نمره با ممتحن اختلاف داشته باشد. ابتدا شاهد و راه اصلاح هر معیار را بررسی کن. تصمیم دربارهٔ Band به ارزیابی مستقل نیاز دارد.','warn'),
    action('خطای مشاهده‌شده در نوشته‌های واقعی','#validation'));
  const pending=el('p','در حال بارگذاری مدل محلی متن…','muted');
  pending.setAttribute('role','status');
  panel.append(pending);
  import('./writing-feedback.mjs').then(({assessWriting})=>{
    if(!panel.isConnected)return;
    const {tasks,score,limitations}=assessWriting(input);
    pending.replaceWith(localIndex('شاخص تمرینی ترکیبی',score,[
      ...tasks.map(({score},i)=>p('Task '+(i+1)+' · '+scoreLabel(score))),
      ...limitations.map(s=>p(s,'muted'))]));
    describeDrafts(panel,record,prompts,tasks);
  },()=>{
    if(!panel.isConnected)return;
    pending.textContent='مدل بارگذاری نشد. تمرین‌های چهار معیار در دسترس‌اند و شاخص تکلیف محاسبه نشد.';
    describeDrafts(panel,record,prompts,reviewWriting(input).tasks);
  });
  return panel;
}

function describeDrafts(panel,record,prompts,tasks){
  tasks.forEach(({words,criteria},i)=>{
    const answer=record.answers[i]||'';
    const section=block('section','stack',el('h3','Task '+(i+1)+' · '+fa(words)+' واژه'),
      ...breakdown(criteria));
    section.querySelector('details').open=true;
    if(words) section.append(rewriteCoach({answer,prompt:prompts[i],skill:'writing'}),suggestions({answer,prompt:prompts[i],skill:'writing'}));
    panel.append(section);
  });
}

let cleanupAudio;
export function disposeFeedback() {
  disposeSuggestions();disposeRewrite();
  cleanupAudio?.();
  cleanupAudio=null;
}
window.addEventListener('pagehide',disposeFeedback);

// Only a reviewed transcript and aggregate measurements are saved per part.
// The selected clip, URL, decoded buffers and worker live only on this page.
export function speakingReport(record,prompts,clips) {
  const panel=card(el('h2','بازخورد خودکار Speaking'),
    p('برای هر بخش یک نمونه فقط از صدای خودت انتخاب کن. فایل تا ۵ دقیقه و ۲۰ مگابایت پذیرفته می‌شود. می‌توانی فقط متن را هم بررسی کنی.'),
    p('شاخص تمرینی از میانگین سه معیار قابل‌بررسی در این نمونه ساخته می‌شود. این عدد Band نیست. پیوستگی معنا و تلفظ را با شنونده بررسی کن.','muted'));
  panel.append(action('نتیجهٔ بررسی متن‌های نمره‌دار','#validation'),action('تمرین جداگانه و امتیاز تلفظ از ۱۰','#pronunciation/'+record.id),
    p('برای خواندن دوبارهٔ جمله‌های کوتاه، اول متن بازبینی‌شده را ثبت کن. اگر اینجا ضبط تازه داری، قبل از رفتن به تمرین تلفظ، آن را از پخش‌کننده ذخیره کن. صدای موقت با رفتن به صفحهٔ دیگر پاک می‌شود.','muted'));
  const options=prompts.map((_,i)=>[String(i+1),'Part '+(i+1)+(clips.has(i+1)?' · ضبط تازه':'')]);
  const defaultPart=[...clips.keys()].at(-1)??record.lastSample??2;
  const choose=select(panel,'بخش گفتار برای تحلیل',options,String(defaultPart),()=>openPart());
  const area=block('div','stack');
  panel.append(area);
  const drafts=new Map();
  let player,url,pcm,metrics,worker,generation=0;
  function stop(){
    worker?.terminate();
    worker=null;
  }
  function reset(){
    stop();
    generation++;
    player?.pause();
    if(url) URL.revokeObjectURL(url);
    pcm=metrics=url=null;
  }
  cleanupAudio=reset;
  function openPart() {
    reset();
    disposeSuggestions();disposeRewrite();
    const part=Number(choose.value);
    const stored=record.spoken?.[part];
    const prompt=prompts[part-1];
    const inputBlock=block('div','stack');
    const file=field(inputBlock,'فایل صدای خودم','input',{type:'file',accept:'audio/*'});
    player=Object.assign(el('audio'),{controls:true,hidden:true});
    player.setAttribute('aria-label','بازشنوی پاسخ');
    const status=p('','muted');
    status.setAttribute('role','status');
    const buttons=row();
    const edit=block('div','stack');
    const report=block('div','stack');
    const text=note(edit,'متن انگلیسی بازبینی‌شدهٔ گفتار',drafts.get(part)??stored?.transcript,()=>{
      drafts.set(part,text.value);
      report.replaceChildren();
      disposeSuggestions();disposeRewrite();
    },{dir:'ltr',lang:'en',spellcheck:false,rows:6,maxLength:10000});
    const progress=p('','muted');
    progress.setAttribute('role','status');
    const cancel=button('لغو تبدیل',()=>{
      stop();
      unlock();
      progress.textContent='تبدیل لغو شد.';
    });
    const transcribe=button('تبدیل صدا به متن در دستگاه',()=>{
      if(!pcm||worker) return;
      if(text.value.trim()&&!confirm('متن فعلی پس از تبدیل موفق جایگزین شود؟')) return;
      const fail=()=>{
        stop();
        unlock();
        progress.textContent='تبدیل ممکن نشد. دسترسی به مدل یا توان دستگاه را بررسی کن یا متن را دستی بنویس.';
      };
      try {
        worker=new Worker(new URL('./transcribe-worker.mjs',import.meta.url),{type:'module'});
        progress.textContent='آماده‌سازی مدل محلی. در اجرای اول ممکن است چند دقیقه طول بکشد.';
        text.disabled=transcribe.disabled=run.disabled=true;
        cancel.disabled=false;
        worker.onerror=e=>{e.preventDefault();fail();};
        worker.onmessage=({data})=>{
          if(data.status==='failed') return fail();
          if(data.status==='done'){
            stop();
            unlock();
            if(!data.text){progress.textContent='واژه‌ای تشخیص داده نشد. متن را دستی بنویس.';return;}
            text.value=data.text.slice(0,text.maxLength);
            drafts.set(part,text.value);
            report.replaceChildren();
            disposeSuggestions();disposeRewrite();
            progress.textContent='متن آماده است. صدا را با متن مقایسه کن و خطاهای مدل را پیش از تحلیل اصلاح کن.';
            return;
          }
          progress.textContent='در حال پیاده‌سازی گفتار روی این دستگاه…';
        };
        worker.postMessage({samples:pcm});
      } catch {fail();}
    });
    buttons.append(transcribe,cancel);
    function unlock(){
      text.disabled=run.disabled=false;
      transcribe.disabled=!pcm;
      cancel.disabled=true;
    }
    function draw(transcript) {
      const result=assessSpeaking({transcript,audio:metrics,prompt,part});
      const criteria=breakdown(result.criteria);
      criteria[0].open=true;
      report.replaceChildren(p('فقط برای دو گوینده نمرهٔ رسمی در دسترس بود. شاخص این بخش نمرهٔ کامل مصاحبه یا تلفظ نیست.','warn'),
        ...result.warnings.map(s=>p(s,'warn')),
        localIndex('شاخص تمرینی این بخش',result.score,[p('شاخص تنها از سه معیار محلی تشکیل می‌شود. نمرهٔ کل مصاحبه به هر چهار معیار نیاز دارد.')]),
        ...criteria);
      if(url&&metrics?.melody&&metrics.melody.semitones>=1){
        const buttons=row();
        for(const [name,second] of [['بم‌تر',metrics.melody.lower],['زیرتر',metrics.melody.upper]]){
          if(!Number.isFinite(second)||second<0||second>metrics.seconds)continue;
          buttons.append(button('شنیدن بخش '+name+' · '+clock(Math.floor(second)),()=>{
            player.currentTime=Math.max(0,second-1);
            player.play().catch(()=>{status.textContent='برای شنیدن، پخش دستی را امتحان کن.';});
          }));
        }
        report.append(p('تغییر آهنگ صدا را در بافت جمله گوش کن. این دو نقطه تقریبی‌اند و در نمره اثر ندارند.','muted'),buttons);
      }
      if(metrics?.gaps?.length) {
        const jumps=row();
        for(const gap of metrics.gaps) {
          const label=clock(Math.floor(gap.time))+' · '+fa(+gap.length.toFixed(1))+' ثانیه';
          if(!url){jumps.append(p(label));continue;}
          jumps.append(button('شنیدن مکث '+label,()=>{
            player.currentTime=Math.max(0,gap.time-1.5);
            player.play().catch(()=>{status.textContent='برای شنیدن، پخش دستی را امتحان کن.';});
          }));
        }
        report.append(p('طولانی‌ترین بازه‌های کم‌صدا، به ترتیب طول مکث'),jumps);
      }
      if(transcript) report.append(rewriteCoach({answer:transcript,prompt,skill:'speaking'}),suggestions({answer:transcript,prompt,skill:'speaking'}));
    }
    const run=submit('تحلیل و ثبت بازخورد',()=>{
      const transcript=text.value.trim();
      if(!transcript){text.focus();progress.textContent='متن گفتار را وارد کن.';return;}
      record.spoken??={};
      record.lastSample=part;
      record.spoken[part]={transcript,metrics};
      save();
      disposeSuggestions();disposeRewrite();
      draw(transcript);
      progress.textContent='تحلیل این بخش انجام شد. برای دیدن شاهد و پیشنهاد، هر معیار را باز کن.';
    });
    const remove=button('حذف نمونهٔ این بخش',()=>{
      if(!confirm('متن، اندازه‌گیری‌ها و ضبط موقت این بخش حذف شوند؟')) return;
      if(record.spoken) delete record.spoken[part];
      clips.delete(part);
      drafts.delete(part);
      choose.selectedOptions[0].textContent='Part '+part;
      save();
      openPart();
    });
    area.replaceChildren(fold('پرسش بخش '+fa(part),en(prompt)),inputBlock,player,status,
      p('تبدیل خودکار انگلیسی اختیاری است. در اجرای اول حدود ۵۳ مگابایت برای Whisper دریافت می‌شود. صدا در مرورگر پردازش می‌شود.','muted'),
      buttons,edit,p('با ثبت تحلیل، متن و اندازه‌گیری‌ها در دفتر همین مرورگر و خروجی آن ذخیره می‌شوند. صدای خام با خروج از کارنامه از دسترس خارج می‌شود.','muted'),
      row(run,remove),progress,report);
    async function load(blob,returning=false){
      reset();
      const current=generation;
      disposeSuggestions();disposeRewrite();
      progress.textContent='';
      if(!returning){text.value='';drafts.set(part,'');}
      report.replaceChildren();
      player.hidden=true;
      player.removeAttribute('src');
      unlock();
      if(blob.size>20*1024*1024 || !blob.size){
        clips.delete(part);
        status.textContent='فایل خالی یا بزرگ‌تر از ۲۰ مگابایت است.';
        return;
      }
      clips.set(part,blob);
      choose.selectedOptions[0].textContent='Part '+part+' · ضبط تازه';
      url=URL.createObjectURL(blob);
      player.src=url;
      player.hidden=false;
      status.textContent='در حال سنجش صدا…';
      run.disabled=true;
      try {
        const context=new OfflineAudioContext(1,1,16000);
        const audio=await context.decodeAudioData(await blob.arrayBuffer());
        if(generation!==current) return;
        if(audio.duration>301){
          status.textContent='این فایل بیشتر از پنج دقیقه است. یک بخش کوتاه‌تر انتخاب کن.';
          return;
        }
        const samples=new Float32Array(audio.length);
        for(let i=0;i<audio.numberOfChannels;i++){
          const channel=audio.getChannelData(i);
          for(let j=0;j<samples.length;j++) samples[j]+=channel[j]/audio.numberOfChannels;
        }
        metrics=measureAudio(samples,audio.sampleRate);
        if(!metrics){status.textContent='صدای متغیر کافی تشخیص داده نشد. سطح میکروفن و سکوت ضبط را بررسی کن.';return;}
        pcm=samples;
        if(returning&&stored?.transcript===text.value&&stored.metrics) draw(text.value);
        status.textContent='مدت ضبط '+clock(audio.duration)+' · '+fa(metrics.count)+' مکث بلند. حالا متن را دستی بنویس یا تبدیل خودکار را اجرا کن.';
      } catch {
        if(current===generation) status.textContent='خواندن صدا ممکن نشد. یک فایل MP3 یا WAV دیگر انتخاب کن یا متن را بنویس.';
      } finally {
        if(current===generation) unlock();
      }
    }
    file.onchange=()=>{if(file.files[0]) load(file.files[0]);};
    unlock();
    if(clips.has(part)) {
      load(clips.get(part),true);
    } else if(stored) {
      metrics=stored.metrics;
      status.textContent='بازخورد ذخیره‌شده. با انتخاب صدای جدید، متن همان صدا را وارد کن.';
      if(stored.transcript===text.value) draw(stored.transcript);
    }
  }
  openPart();
  return panel;
}
