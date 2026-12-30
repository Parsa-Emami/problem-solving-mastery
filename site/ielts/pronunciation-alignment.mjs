// Inference for a quantised 1D convolutional CTC network (blank followed by 39 phones).
export const inventory='AA AE AH AO AW AY B CH D DH EH ER EY F G HH IH IY JH K L M N NG OW OY P R S SH T TH UH UW V W Y Z ZH'.split(' ');
export function unpack(blocks){
  return blocks.map(({width,stride,bias,scale,data})=>{
    const bytes=atob(data);
    const n=bytes.length/bias.length;
    const weights=Float32Array.from(bytes,(ch,i)=>
      ((ch.charCodeAt(0)<<24)>>24)*scale[Math.floor(i/n)]);
    return {width,stride,bias,weights};
  });
}

function convolve(frames,{width,stride,bias,weights},relu){
  const n=frames[0].length,out=bias.length;
  const result=[];
  for(let t=0;t<frames.length;t+=stride){
    const center=t-Math.floor(width/2);
    const start=Math.max(0,-center),end=Math.min(width,frames.length-center);
    const frame=new Float32Array(out);
    for(let k=0;k<out;k++){
      let x=bias[k],index=(width*k+start)*n;
      for(let i=start;i<end;i++){
        const input=frames[center+i];
        for(let j=0;j<n;j++) x+=input[j]*weights[index++];
      }
      frame[k]=relu?Math.max(0,x):x;
    }
    result.push(frame);
  }
  return result;
}

function stats(values){
  const mean=values.reduce((s,x)=>s+x,0)/values.length;
  const sd=Math.sqrt(values.reduce((s,x)=>s+(x-mean)**2,0)/values.length);
  return [mean,sd];
}

export function alignSpeech(audio,words,network){
  const phones=words.flat(),states=[0];
  for(const phone of phones) states.push(phone,0);
  if(!phones.length||Math.ceil(audio.frames.length/4)<phones.length) return null;
  let frames=audio.frames;
  network.forEach((block,i)=>{frames=convolve(frames,block,i<network.length-1);});
  const confidence=[],blank=[],best=[];
  for(const frame of frames){
    let peak=-Infinity,total=0;
    for(const x of frame) peak=Math.max(peak,x);
    for(const x of frame) total+=Math.exp(x-peak);
    const logTotal=peak+Math.log(total);
    for(let i=0;i<frame.length;i++) frame[i]-=logTotal;
    best.push(peak-logTotal);
    confidence.push(Math.exp(peak-logTotal));
    blank.push(Math.exp(frame[0]));
  }
  // Viterbi forced alignment. A repeated phone requires an intervening blank.
  const last=states.length-1,back=[];
  let scores=new Float64Array(states.length).fill(-Infinity);
  scores[0]=0;
  for(const frame of frames){
    const row=new Float64Array(states.length),step=new Uint8Array(states.length);
    for(let j=0;j<=last;j++){
      let k=j;
      if(j>0&&scores[j-1]>scores[k]) k=j-1;
      if(j>=2&&states[j]&&states[j]!==states[j-2]&&scores[j-2]>scores[k]) k=j-2;
      row[j]=scores[k]+frame[states[j]];
      step[j]=j-k;
    }
    scores=row;
    back.push(step);
  }
  let current=scores[last]>scores[last-1]?last:last-1;
  const score=scores[current];
  if(!Number.isFinite(score)) return null;
  const peaks=phones.map(()=>-Infinity),margins=phones.map(()=>-Infinity),positions=[];
  for(let t=frames.length-1;t>=0;t--){
    if(current%2){
      const i=(current-1)/2,x=frames[t][phones[i]];
      if(x>peaks[i]) {peaks[i]=x;positions[i]=t;}
      margins[i]=Math.max(x-best[t],margins[i]);
    }
    current-=back[t][current];
  }
  // Approximate replay positions only. The CTC output is not a precise word boundary.
  const wordSeconds=[];
  let offset=0;
  const wordSupport=words.map(word=>{
    const segment=peaks.slice(offset,offset+word.length);
    const middle=positions[offset+Math.floor(word.length/2)];
    wordSeconds.push((audio.startSeconds??0)+middle*.04+.0125);
    offset+=word.length;
    return stats(segment)[0];
  });
  const features=[...audio.features,phones.length/audio.span,phones.length/audio.activeSeconds,
    ...stats(confidence),...stats(blank),score/phones.length,
    (score-best.reduce((s,x)=>s+x,0))/phones.length,...stats(peaks),...stats(margins),
    ...stats(wordSupport),Math.min(...wordSupport),Math.min(...peaks),
    margins.filter(x=>x>-.01).length/phones.length];
  return {features,wordSupport,wordSeconds};
}
