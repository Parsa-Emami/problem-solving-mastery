// One 30-minute clock for both tracks. The final two minutes are for checking.
// Reading and review intervals are part of the task, never padded into an MP3.
export const totalSeconds=1800;
export const finalCheck=120;

export function programme(parts){
  const speech=parts.reduce((sum,p)=>sum+p.audio.seconds,0);
  if(parts.length!==4 || !Number.isFinite(speech) || speech<1200 || speech>1480)
    throw Error('Invalid four-part listening duration');
  const perPart=(totalSeconds-finalCheck-speech)/4;
  const preview=Math.round(perPart*.7);
  const events=[];
  let time=0;
  function add(index,type,seconds) {
    events.push({index,type,start:time,end:time+seconds});
    time+=seconds;
  }
  parts.forEach(({audio},i)=>{
    add(i,'preview',preview);
    add(i,'speech',audio.seconds);
    add(i,'review',perPart-preview);
  });
  events.at(-1).end=totalSeconds-finalCheck;
  events.push({type:'check',start:totalSeconds-finalCheck,end:totalSeconds});
  return events;
}

export const currentEvent=(events,elapsed)=>events.find(e=>e.start<=elapsed&&elapsed<e.end);
export function scheduleFrom(events,elapsed) {
  return events.filter(e=>e.type==='speech'&&elapsed<e.end).map(e=>({
    index:e.index,delay:Math.max(0,e.start-elapsed),offset:Math.max(0,elapsed-e.start)
  }));
}

// Prepare the audio before starting the clock. Schedule on the audio thread, so
// layout, user input and timer throttling do not introduce gaps between parts.
let session;
export function stopSession(){
  const previous=session;
  session=null;
  if(!previous) return;
  previous.controller.abort();
  previous.context.onstatechange=null;
  previous.context.close().catch(()=>{});
}

export async function prepareSession(parts){
  stopSession();
  const context=new AudioContext({sampleRate:16000});
  const controller=new AbortController();
  const own={context,controller,events:programme(parts)};
  session=own;
  try {
    await context.resume();
    own.buffers=await Promise.all(parts.map(async({audio})=>{
      const response=await fetch(new URL('./audio/'+audio.file,import.meta.url),{signal:controller.signal});
      if(!response.ok) throw Error('Missing track');
      const buffer=await context.decodeAudioData(await response.arrayBuffer());
      if(Math.abs(buffer.duration-audio.seconds)>.25) throw Error('Wrong recording length');
      return buffer;
    }));
    if(session!==own) return false;
    if(context.state!=='running') throw Error('Audio unavailable');
    return true;
  } catch(error) {
    if(session!==own) return false;
    stopSession();
    throw error;
  }
}

export function playing(){
  return !!session?.buffers&&session.context.state==='running';
}
export function runSession(started){
  if(!playing()) return false;
  const {context,events,buffers}=session;
  const now=context.currentTime;
  const elapsed=Math.max(0,(Date.now()-started)/1000);
  for(const cue of scheduleFrom(events,elapsed)){
    const buffer=buffers[cue.index];
    if(cue.offset>=buffer.duration) continue;
    const source=context.createBufferSource();
    source.buffer=buffer;
    source.connect(context.destination);
    source.start(now+cue.delay,cue.offset);
  }
  // A suspended device must rejoin the wall clock at its current position.
  context.onstatechange=()=>{if(context.state!=='running'&&session?.context===context) stopSession();};
  return true;
}
