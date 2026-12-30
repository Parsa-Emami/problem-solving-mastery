import {block,row,p,button,link,select} from '../extension/common.mjs';

import {clock} from './model.mjs';

let stopPlayback,closeMic;
const disposePlayers=new Set();
export function silence() {
  stopPlayback?.();
  closeMic?.();
  for(const dispose of disposePlayers) dispose();
  disposePlayers.clear();
}
window.addEventListener('pagehide',silence);

// Speak only authored course material. Split long scripts to avoid device timeouts.
export function turns(script) {
  const cast = [];
  let speaker = 0;
  const chunks = [];
  for(const line of script.split('\n')) {
    const label = line.match(/^([A-Z][A-Za-z -]{0,22}):\s+/);
    if(label) {
      if(!cast.includes(label[1])) cast.push(label[1]);
      speaker = cast.indexOf(label[1]);
    }
    const sentence = line.slice(label?.[0].length||0);
    for(const text of sentence.match(/.{1,165}(?:\s+|$)/gu)||[]) {
      if(text.trim()) chunks.push({speaker,text:text.trim()});
    }
  }
  return chunks;
}

export function speaker(script,finished=()=>{},limited=false) {
  const synth = window.speechSynthesis;
  const fallback = 'اگر صدای انگلیسی پخش نمی‌شود، از هم‌تمرینی بخواه متن را بخواند یا از نمونه‌های صوتی رسمی در منابع استفاده کن.';
  if(!synth || !window.SpeechSynthesisUtterance) return p(fallback,'warn');
  const status = p('صدا با موتور گفتار مرورگر ساخته می‌شود. کیفیت و لهجه به دستگاه بستگی دارد.','muted');
  status.setAttribute('role','status');
  const controls = row();
  const accent = select(controls,'لهجهٔ ترجیحی',[['en-GB','UK'],['en-AU','Australia'],['en-US','US']],'en-GB');
  let speaking=false;
  const stop = () => {
    if(!speaking) return;
    speaking=false;
    stopPlayback=null;
    synth.cancel();
    play.disabled=false;
    cancel.disabled=true;
    status.textContent='پخش متوقف شد.';
  };
  const cancel = button('توقف',stop);
  cancel.disabled=true;
  const play = button('پخش انگلیسی',()=>{
    stopPlayback?.();
    const voices = synth.getVoices().filter(v=>/^en\b/i.test(v.lang));
    voices.sort((a,b)=>Number(b.lang===accent.value)-Number(a.lang===accent.value));
    const queue = turns(script);
    speaking=true;
    stopPlayback=stop;
    play.disabled=true;
    cancel.disabled=false;
    status.textContent='در حال پخش…';
    function next() {
      if(!speaking) return;
      if(!queue.length) {
        stop();
        play.disabled=limited;
        status.textContent='پخش تمام شد.';
        finished();
        return;
      }
      const {speaker,text} = queue.shift();
      const speech = new SpeechSynthesisUtterance(text);
      if(voices.length) speech.voice = voices[speaker%voices.length];
      speech.lang = speech.voice?.lang || accent.value;
      if(voices.length<2 && speaker) speech.pitch=1.12;
      speech.onend=next;
      speech.onerror=()=>{if(speaking){stop();status.textContent=fallback;}};
      synth.speak(speech);
    }
    next();
  });
  controls.append(play,cancel);
  return block('div','stack',controls,status);
}

// The recording stays in a local Blob. Clear every microphone track on navigation.
export function recorder(onClip=()=>{},busy=()=>{}) {
  if(!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder)
    return p('ضبط در این مرورگر در دسترس نیست. با ضبط‌صوت دستگاهت تمرین کن.','muted');
  const status=p('ضبط اختیاری است. فایل را پیش از خروج یا پایان زمان دانلود کن. صدا به سرور فرستاده نمی‌شود.','muted');
  status.setAttribute('role','status');
  const clips=block('div','stack');
  let active,disposed=false;
  const urls=[];
  const end=button('پایان ضبط',()=>{
    if(active?.state==='recording') active.stop();
    active?.stream.getTracks().forEach(t=>t.stop());
    end.disabled=true;
  });
  end.disabled=true;
  const start=button('ضبط پاسخ',async()=>{
    start.disabled=true;
    busy(true);
    let stream;
    try {
      stream=await navigator.mediaDevices.getUserMedia({audio:true});
      if(disposed || !clips.isConnected) {stream.getTracks().forEach(t=>t.stop());return;}
      const parts=[];
      active=new MediaRecorder(stream);
      active.ondataavailable=e=>{if(e.data.size) parts.push(e.data);};
      active.onstop=()=>{
        stream.getTracks().forEach(t=>t.stop());
        if(disposed) return;
        start.disabled=false;
        busy(false);
        end.disabled=true;
        if(!parts.length){status.textContent='فایل صدا خالی است. از ضبط‌صوت دستگاه استفاده کن.';return;}
        const file=new Blob(parts,{type:parts[0].type});
        onClip(file);
        const url=URL.createObjectURL(file);
        urls.push(url);
        const audio=Object.assign(document.createElement('audio'),{controls:true,src:url});
        const name='speaking-'+Date.now()+(/mp4/.test(file.type)?'.m4a':/ogg/.test(file.type)?'.ogg':'.webm');
        clips.append(audio,Object.assign(link('دانلود پاسخ '+urls.length,url),{download:name}));
        status.textContent='ضبط شد. پیش از تغییر صفحه فایل را دانلود کن.';
      };
      active.start();
      status.textContent='میکروفن روشن است.';
      end.disabled=false;
    } catch {
      stream?.getTracks().forEach(t=>t.stop());
      start.disabled=false;
      busy(false);
      status.textContent='اجازه یا امکان ضبط فراهم نیست. می‌توانی با دستگاه دیگری ضبط کنی.';
    }
  });
  closeMic = () => {
    disposed=true;
    end.click();
    for(const url of urls) URL.revokeObjectURL(url);
    closeMic=null;
  };
  return block('div','stack',row(start,end),status,clips);
}

// Fetch complete, same-origin MP3s on demand. Blob playback works with the
// existing offline cache even on browsers that use byte-range media requests.
export function humanPlayer(source,{limited=false,sample=false,offset=0,checkpoint=()=>{},finish=()=>{}}={}) {
  const media=new Audio();
  const abort=new AbortController();
  const status=p('','muted');
  status.setAttribute('role','status');
  const elapsed=p('','muted');
  elapsed.dir='ltr';
  let url,ended=false,pending=false,last=offset,requested=false;
  const duration=sample?3:Math.round(source.seconds);
  const label=()=>sample?'آزمایش صدای ضبط‌شده':offset?'ادامهٔ پخش':'پخش صدای انسانی';
  function time(v) {
    elapsed.textContent=clock(v)+' / '+clock(duration);
  }
  time(offset);
  function pause(){
    requested=false;
    media.pause();
    if(stopPlayback===pause) stopPlayback=null;
    if(ended) return;
    if(!sample && url && media.currentTime>0) {
      offset=media.currentTime;
      if(limited) checkpoint(offset);
    }
    if(sample&&url) media.currentTime=0;
    play.textContent=label();
  }
  function complete() {
    if(ended) return;
    ended=true;
    pause();
    time(duration);
    play.disabled=limited;
    play.textContent=sample?label():'پخش دوباره';
    offset=0;
    status.textContent='پخش تمام شد.';
    finish();
  }
  media.ontimeupdate=()=>{
    if(ended||!requested) return;
    const t=media.currentTime;
    time(t);
    if(sample&&t>=3) complete();
    if(limited&&t-last>=2){last=t;checkpoint(t);}
  };
  media.onended=complete;
  const play=button(label(),async()=>{
    if(pending) return;
    if(requested){pause();return;}
    stopPlayback?.();
    stopPlayback=pause;
    requested=true;
    pending=true;
    ended=false;
    status.textContent='در حال آماده‌سازی صدا…';
    play.disabled=true;
    try {
      if(!url){
        const res=await fetch(new URL('./audio/'+source.file,import.meta.url),{signal:abort.signal});
        if(!res.ok) throw Error();
        const blob=await res.blob();
        if(abort.signal.aborted) return;
        url=URL.createObjectURL(blob);
        media.src=url;
      }
      if(!requested) return;
      media.currentTime=offset;
      await media.play();
      if(requested){
        status.textContent='';
        play.textContent=sample?'قطع آزمایش':'مکث';
      }
    } catch {
      if(requested){
        pause();
        status.textContent='صدا پخش نشد. اتصال و پشتیبانی MP3 را بررسی و دوباره تلاش کن.';
        if(url) URL.revokeObjectURL(url);
        url=null;
      }
    } finally {
      pending=false;
      play.disabled=ended&&limited;
    }
  });
  disposePlayers.add(()=>{
    abort.abort();
    pause();
    media.removeAttribute('src');
    media.load();
    if(url) URL.revokeObjectURL(url);
  });
  const controls=row(play,elapsed);
  if(!limited&&!sample) {
    controls.append(button('۱۰ ثانیه عقب',()=>{
      if(!url||ended) return;
      offset=Math.max(0,media.currentTime-10);
      media.currentTime=offset;
      time(offset);
    }));
  }
  if(sample) return block('div','stack',controls,status);
  const dialogue=source.source.startsWith('Open Yap');
  const legacy=!source.file.includes('/');
  const credits='https://github.com/Parsa-Emami/problem-solving-mastery/blob/main/docs/'+(legacy?'listening-credits':dialogue?'ielts-listening':'ielts-monologues')+'.md';
  const widget=block('div','stack',p(source.reader+' · '+source.accent,'muted'),controls,status,
    row(link('ضبط، گوینده و مجوز',credits),...(legacy?[link('LibriSpeech · CC BY 4.0','https://www.openslr.org/12/')]:dialogue?[link('Open Yap · CC BY 4.0',source.evidence)]:[])));
  if(!limited) widget.replayAt=position=>{
    if(pending) return;
    pause();
    offset=Math.max(0,position-3);
    play.click();
  };
  return widget;
}
