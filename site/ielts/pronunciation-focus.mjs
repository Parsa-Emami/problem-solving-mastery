// Training and browser inference share this feature map. No lexical identity,
// demographic data, ASR output, speaker ID or expert labels enter a prediction.
export function wordFeatures({wordSupport:s,wordSeconds:t,features:f},phones){
  const n=s.length;
  const lengths=phones.map(word=>word.length);
  const average=s.reduce((a,b)=>a+b,0)/n;
  const perPhone=n*f[0]/lengths.reduce((a,b)=>a+b,0);
  return s.map((support,i)=>{
    const length=lengths[i];
    const left=i===0?0:t[i]-t[i-1];
    const right=i===n-1?0:t[i+1]-t[i];
    // Relative gaps between aligned centres. They include adjacent speech
    // and pauses and are never presented as measured word durations.
    const before=(length+(lengths[i-1]??0))*.5;
    const after=(length+(lengths[i+1]??0))*.5;
    const previous=s[i-1]??average,next=s[i+1]??average;
    return [support,length,support*length,support-average,
      support-previous,support-next,previous,next,
      left,right,left/before,right/after,(left+right)/(before+after),
      left/before/perPhone,right/after/perPhone,i/(n>1?n-1:1),
      average,perPhone,f[2],f[19],f[26],f[29]];
  });
}

// Word predictions are used only to choose a location to practise.
// Tied ranks prefer the lower alignment support, then the first occurrence.
export function focusIndex(alignment,phones,model){
  const vectors=wordFeatures(alignment,phones);
  let focus=0,best=Infinity;
  vectors.forEach((values,i)=>{
    let estimate=0;
    for(let tree of model.trees){
      while(Array.isArray(tree)) tree=Math.fround(values[tree[0]])<=tree[1]?tree[2]:tree[3];
      estimate+=tree;
    }
    if(estimate<best||(estimate===best&&values[0]<vectors[focus][0])){
      focus=i;
      best=estimate;
    }
  });
  return focus;
}

const fa=n=>n.toLocaleString('fa-IR',{maximumFractionDigits:1});
const drills={
  accuracy:'یک بار واژهٔ پیشنهادی را به‌تنهایی بخوان. بار دوم آن را در عبارت بگو و از شنونده بخواه واژه را بدون دیدن متن بنویسد.',
  fluency:'مرز گروه‌های معنایی را در متن با خط مشخص کن. هر گروه را پیوسته بخوان و فقط در مرزها نفسی تازه کن.',
  prosodic:'یک بار روی مهم‌ترین واژهٔ جمله تأکید کن. سپس تأکید را عوض کن و از شنونده بپرس کدام کلمه برجسته‌تر شنیده شد.'
};

export function readingFeedback({aligned,audio,words,target,models,predict}){
  const focus=focusIndex(aligned,target.words,models.focus);
  const focusSecond=aligned.wordSeconds[focus];
  const phrase=words.slice(Math.max(0,focus-1),focus+2).join(' ');
  const dimensions=Object.fromEntries(Object.keys(drills).map(k=>[k,predict(aligned.features,models[k])]));
  const {accuracy,fluency,prosodic}=dimensions;
  const metrics={dimensions,focusIndex:focus,focusSecond};
  const observations=[
    'شاخص‌های مستقل خواندن از ۱۰ • دقت تلفظ '+fa(accuracy)+'، روانی '+fa(fluency)+'، آهنگ و تکیه '+fa(prosodic),
    'میانگین خطای مطلق روی نمونه‌های آزمون برای این سه شاخص به‌ترتیب ۰٫۸۹، ۰٫۷۶ و ۰٫۷۸ بود. این اعداد برای تمرین خواندن‌اند و به نمرهٔ مصاحبه تبدیل نمی‌شوند.',
    'مدت خواندن بدون سکوت ابتدا و انتها حدود '+fa(audio.span)+' ثانیه بود.',
    'در حوالی ثانیهٔ '+fa(focusSecond)+' به واژهٔ «'+words[focus]+'» گوش بده. مدل حتی در یک خوانش درست هم واژه‌ای برای مرور انتخاب می‌کند. لهجه و پیوند واژه‌ها بر انتخاب اثر دارند.'
  ];
  const actions=['ضبط را از حدود ثانیهٔ '+fa(Math.max(0,focusSecond-.6))+' گوش بده. عبارت «'+phrase+'» را ابتدا جدا و بعد در جمله ضبط کن.'];
  if(audio.longestGap>=.4&&Number.isFinite(audio.gapSecond)){
    metrics.gapSecond=audio.gapSecond;
    observations.push('حوالی ثانیهٔ '+fa(audio.gapSecond)+'، شدت صدا حدود '+fa(audio.longestGap)+' ثانیه پایین بود. این افت می‌تواند مکث طبیعی باشد.');
    actions.push('اگر این مکث داخل یک گروه معنایی افتاده، همان گروه را یک بار با سرعت راحت و بدون قطع صدا بخوان.');
  }
  // A suggested exercise, never a diagnosis based on small score differences.
  const ordered=Object.keys(drills).sort((a,b)=>dimensions[a]-dimensions[b]);
  actions.push(drills[dimensions[ordered[1]]-dimensions[ordered[0]]>=1?ordered[0]:'accuracy'],target.cue);
  return {metrics,observations,actions};
}
