import {block,row,p,button,link,select} from '../extension/common.mjs';

let stopPlayback,closeMic;
export function silence() {
  stopPlayback?.();
  closeMic?.();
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
export function recorder() {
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
        end.disabled=true;
        if(!parts.length){status.textContent='فایل صدا خالی است. از ضبط‌صوت دستگاه استفاده کن.';return;}
        const file=new Blob(parts,{type:parts[0].type});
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
