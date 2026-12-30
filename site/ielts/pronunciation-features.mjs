// Shared by the browser and the offline SpeechOcean762 training pipeline.
// 16 kHz mono, 25 ms Hann window, 10 ms step, 512-point FFT.
export const bands=24;
const windowSize=400, hop=160, fftSize=512;
const vector=(n,f)=>Float64Array.from({length:n},(_,i)=>f(i));
const hann=vector(windowSize,i=>.5-.5*Math.cos(2*Math.PI*i/(windowSize-1)));
const cos=vector(fftSize,i=>Math.cos(2*Math.PI*i/fftSize));
const sin=vector(fftSize,i=>Math.sin(2*Math.PI*i/fftSize));
const reverse=vector(fftSize,i=>parseInt(i.toString(2).padStart(9,'0').split('').reverse().join(''),2));
const filter=vector(fftSize/2,i=>Math.log1p(i*16000/fftSize/700)/Math.log1p(8000/700)*(bands+1));
function spectrum(pcm,start,re,im){
  re.fill(0);
  im.fill(0);
  for(let i=0;i<windowSize;i++) {
    const j=start+i;
    re[reverse[i]]=hann[i]*(pcm[j]-.97*(pcm[j-1]||0));
  }
  for(let size=2;size<=fftSize;size*=2){
    const half=size/2;
    for(let base=0;base<fftSize;base+=size) {
      for(let i=base;i<base+half;i++) {
        const j=i+half,k=(i-base)*fftSize/size;
        const x=cos[k]*re[j]+sin[k]*im[j], y=cos[k]*im[j]-sin[k]*re[j];
        re[j]=re[i]-x;
        im[j]=im[i]-y;
        re[i]+=x;
        im[i]+=y;
      }
    }
  }
  const row=new Float32Array(bands);
  for(let i=1;i<filter.length;i++){
    const power=re[i]*re[i]+im[i]*im[i];
    const k=Math.floor(filter[i]),fraction=filter[i]-k;
    if(k>0) row[k-1]+=power*(1-fraction);
    if(k<bands) row[k]+=power*fraction;
  }
  for(let k=0;k<bands;k++) row[k]=Math.log(Math.max(1e-10,row[k]));
  return row;
}

function stats(values){
  const mean=values.reduce((s,x)=>s+x,0)/values.length;
  const sd=Math.sqrt(values.reduce((s,x)=>s+(x-mean)**2,0)/values.length);
  return [mean,sd];
}

export function extractAudio(pcm,wordCount){
  if(!pcm?.length||pcm.length<windowSize||!wordCount) return null;
  const levels=[],crossings=[];
  let clipped=0;
  for(const x of pcm){
    if(!Number.isFinite(x)) return null;
    if(Math.abs(x)>=.995) clipped++;
  }
  for(let start=0;start+windowSize<=pcm.length;start+=hop){
    let sum=0,z=0;
    for(let i=start;i<start+windowSize;i++){
      sum+=pcm[i]*pcm[i];
      if(i>start&&pcm[i]*pcm[i-1]<0) z++;
    }
    levels.push(Math.sqrt(sum/windowSize));
    crossings.push(z);
  }
  const sorted=[...levels].sort((a,b)=>a-b);
  const peak=sorted[Math.floor(.95*sorted.length)],floor=sorted[Math.floor(.1*sorted.length)];
  if(!peak) return null;
  const gate=Math.max(peak*.065,Math.min(peak*.22,floor*2.3));
  const first=levels.findIndex(x=>x>=gate),last=levels.findLastIndex(x=>x>=gate);
  if(first<0||last<=first) return null;
  const re=new Float64Array(fftSize),im=new Float64Array(fftSize);
  const frames=[],active=[],changes=[],zcr=[];
  const sum=new Float64Array(bands);
  let run=0,hold=0,longestGap=0,gapSecond=null,longestHold=0,gapCount=0,gapFrames=0;
  for(let i=first;i<=last;i++){
    const frame=spectrum(pcm,i*hop,re,im);
    frames.push(frame);
    for(let k=0;k<bands;k++) sum[k]+=frame[k];
    if(levels[i]<gate) {
      run++;
      hold=0;
    } else {
      if(run>longestGap){
        longestGap=run;
        // Approximate onset in the source recording, including leading quiet.
        gapSecond=(i-run)*hop/16000;
      }
      if(run>=15) {gapCount++;gapFrames+=run;}
      run=0;
      longestHold=Math.max(longestHold,++hold);
      active.push(Math.log(levels[i]/peak));
      zcr.push(crossings[i]);
    }
  }
  for(let i=0;i<frames.length;i++){
    const frame=frames[i];
    let change=0;
    for(let k=0;k<bands;k++){
      // Utterance-level mean subtraction reduces microphone colour and gain effects.
      frame[k]=(frame[k]-sum[k]/frames.length)/3;
      if(i>=4) change+=(frame[k]-frames[i-4][k])**2;
    }
    if(i>=4) changes.push(Math.sqrt(change/bands));
  }
  const span=frames.length/100;
  const features=[span/wordCount,active.length/100/wordCount,active.length/frames.length,
    gapCount/wordCount,gapFrames/frames.length,longestGap/100,longestHold/100,
    ...stats(active),...stats(zcr),...stats(changes.length?changes:[0])];
  return {frames,features,span,peak,floor,startSeconds:first/100,clipped:clipped/pcm.length,
    gapCount,gapSecond,longestGap:longestGap/100,activeSeconds:active.length/100};
}
