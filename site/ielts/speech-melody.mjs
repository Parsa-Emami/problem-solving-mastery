// A listening aid for spontaneous speech. Pitch range is never a grading
// feature. Keep two replay cues only and discard the contour and absolute Hz.
export function pitchCues(pcm,rate,gate){
  if(!Number.isFinite(rate)||rate<8000||rate>96000||pcm.length<rate*2||pcm.length>rate*301)return null;
  const step=Math.floor(rate/4000),hz=rate/step;
  const size=Math.round(.05*hz),low=Math.floor(hz/420),high=Math.ceil(hz/70);
  const wave=new Float32Array(size),corr=new Float32Array(high+1),peaks=[];
  // Sample every 100 ms. Average before decimation and subtract frame DC.
  for(let start=0;start+size*step<=pcm.length;start+=Math.round(rate*.1)){
    let sum=0,energy=0;
    for(let i=0;i<size;i++){
      let x=0;
      for(let j=0;j<step;j++)x+=pcm[start+i*step+j];
      wave[i]=x/step;
      sum+=wave[i];
    }
    for(let i=0;i<size;i++){
      wave[i]-=sum/size;
      energy+=wave[i]**2;
    }
    if(energy/size<Math.max(gate,.005)**2)continue;
    let max=0;
    for(let lag=low-1;lag<=high;lag++){
      let dot=0,a=0,b=0;
      for(let i=lag;i<size;i++){
        const x=wave[i],y=wave[i-lag];
        dot+=x*y;a+=x*x;b+=y*y;
      }
      const value=dot/Math.sqrt(a*b+1e-18);
      corr[lag]=value;
      if(lag>=low)max=Math.max(max,value);
    }
    for(let i=low;i<high;i++){
      if(corr[i]<Math.max(.65,.91*max)||corr[i]<corr[i-1]||corr[i]<=corr[i+1])continue;
      const denom=2*(2*corr[i]-corr[i-1]-corr[i+1]);
      const lag=i+(denom>0?(corr[i+1]-corr[i-1])/denom:0);
      const pitch=hz/lag;
      if(pitch>=70&&pitch<=420)peaks.push({time:start/rate+.025,pitch});
      break;
    }
  }
  // Reject isolated frames and abrupt octave jumps before estimating percentiles.
  function near(a,b){return b&&Math.abs(a.time-b.time)<.16&&Math.abs(Math.log2(a.pitch/b.pitch))<.22;}
  const stable=peaks.filter((p,i)=>near(p,peaks[i-1])||near(p,peaks[i+1])).sort((a,b)=>a.pitch-b.pitch);
  if(stable.length<12||stable.length<pcm.length/rate)return null;
  const a=stable[Math.floor(stable.length*.1)],b=stable[Math.floor(stable.length*.9)];
  const semitones=Math.round(120*Math.log2(b.pitch/a.pitch))/10;
  if(!Number.isFinite(semitones)||semitones>18)return null;
  return {semitones,lower:a.time,upper:b.time};
}
