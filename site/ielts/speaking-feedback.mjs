// Descriptive coaching for an English sample, not a population-calibrated IELTS score.
const half=n=>Math.min(9,Math.max(0,Math.round(n*2)/2));
const fa=n=>n.toLocaleString('fa-IR',{maximumFractionDigits:1});
const english=s=>s.toLowerCase().match(/[a-z]+(?:['’][a-z]+)*/g)||[];
const ratio=(n,d)=>d?n/d:0;
const common=new Set('the was her has and his you your how are that this with all have from one for more because than they which about what were would could will can like part did people our there why think'.split(' '));

// Use 20 ms RMS frames and a relative noise gate. Pauses are low-energy spans,
// not a diagnosis of hesitation. Leading and trailing silence never count as pauses.
export function measureAudio(pcm,rate=16000) {
  if(!pcm?.length || !(rate>0)) return null;
  const width=Math.max(1,Math.round(rate*.02)),levels=[];
  let clipped=0;
  for(let offset=0;offset+width<=pcm.length;offset+=width) {
    let energy=0;
    for(let j=offset;j<offset+width;j++) {
      const v=pcm[j];
      energy+=v*v;
      if(Math.abs(v)>=.995) clipped++;
    }
    levels.push(Math.sqrt(energy/width));
  }
  const sorted=levels.slice().sort((a,b)=>a-b);
  const at=p=>sorted[Math.floor(p*sorted.length)]||0;
  const peak=at(.95);
  if(peak<.003 || peak<at(.1)*1.42) return null;
  const gate=Math.max(.002,Math.min(peak*.22,Math.max(peak*.065,at(.1)*2.3)));
  const first=levels.findIndex(x=>x>=gate),last=levels.findLastIndex(x=>x>=gate);
  if(first<0 || last<=first) return null;
  const gaps=[];
  let low=0,voiced=0;
  for(let i=first;i<=last;i++) {
    if(levels[i]<gate){low++;continue;}
    if(low>=40) gaps.push({time:(i-low)*.02,length:low*.02});
    voiced++;low=0;
  }
  const span=(last-first+1)*.02;
  if(voiced<100) return null;
  return {span,seconds:pcm.length/rate,active:voiced*.02,clipped:clipped/pcm.length,
    lowLevel:peak<.012,count:gaps.length,gapSeconds:gaps.reduce((a,b)=>a+b.length,0),
    gaps:gaps.sort((a,b)=>b.length-a.length).slice(0,4)};
}

// Guard against grading an unrelated but fluent recording. This is a lexical
// cross-check only. Paraphrase can defeat it, in which case withhold the total.
const incidental=new Set('long turn prepare minute minutes speak short follow interview discussion describe explain have other about something where should would could different often prefer think makes there might answers questions using usually example really first'.split(' '));
const base=w=>w.length>=6?w.replace(/(?:ing|ed|s)$/,''):w;
const patterns=[
  [/\b(?:he|she|it)\s+(?:don't|do not)\b/i,"doesn't + base verb"],
  [/\b(?:they|we|you)\s+(?:is|was)\b/i,"they/we/you + are/were"],
  [/\bdid(?:n't| not)?\s+(?:went|had|did|saw|took|knew)\b/i,'did + base verb'],
  [/\b(?:more better|most best|very unique)\b/i,'better / best / unique'],
  [/\b(?:informations|advices|equipments|furnitures)\b/i,'a piece of + uncountable noun'],
  [/\b(?:can|should|must|could) to\b/i,'modal + base verb'],
  [/\b(?:depend of|interested on|discuss about)\b/i,'depend on / interested in / discuss + object']
];

function movingDiversity(tokens) {
  const width=32;
  let sum=0,n=0;
  for(let start=0;start+width<=tokens.length;start+=8){
    sum+=new Set(tokens.slice(start,start+width)).size/width;
    n++;
  }
  return ratio(sum,n);
}

export function assessSpeaking({transcript='',audio=null,prompt='',part=2}) {
  if(audio&&(![audio.span,audio.count,audio.gapSeconds,audio.clipped].every(Number.isFinite)||
    audio.span<=0||audio.gapSeconds<0||audio.gapSeconds>audio.span||audio.count<0||
    audio.clipped<0||audio.clipped>1)) audio=null;
  const t=transcript.trim().replaceAll('’',"'");
  const tokens=english(t),n=tokens.length;
  const enough=n>=40 && ratio(n,(t.match(/[\p{L}]+/gu)||[]).length)>.65;
  const typeRatio=movingDiversity(tokens);
  const repeat=[...t.matchAll(/\b([a-z]+(?: [a-z]+){0,2})[ ,]+\1\b/ig)];
  const fillers=[...t.matchAll(/\b(uh+|um+|erm+|er+|you know|sort of|i mean)\b/ig)];
  const links=new Set((t.toLowerCase().match(/\b(because|since|when|although|while|whereas|if|unless|even though|in case|who|which|that|as soon as|despite)\b/g)||[]));
  const evidence=t.match(/\b(for example|for instance|such as|in my case|one time|once|last year|in particular)\b/ig)||[];
  const issues=patterns.flatMap(([rx,fix])=>{const hit=t.match(rx);return hit?[hit[0]+' → '+fix]:[];});
  const frequent=new Map();
  for(const word of tokens.filter(w=>w.length>=4&&!common.has(w))) frequent.set(word,(frequent.get(word)||0)+1);
  const ranked=[...frequent].sort((a,b)=>b[1]-a[1]);
  const topics=[...new Set(english(prompt).filter(w=>w.length>=4&&!common.has(w)&&!incidental.has(w)))];
  const stems=new Set(tokens.map(base));
  const anchors=topics.filter(w=>stems.has(base(w))).slice(0,5);
  const warnings=[];
  const wpm=audio&&n?Math.round(n*60/audio.span):null;
  if(enough&&topics.length&&!anchors.length) warnings.push('با تطبیق واژه‌ها ارتباط روشنی با پرسش پیدا نشد. شاید از تعبیر دیگری استفاده کرده باشی. ارتباط پاسخ را با یک شنونده بررسی کن. امتیاز ترکیبی نمایش داده نمی‌شود.');
  if(!audio) warnings.push('برای سنجش پیوستگی و بررسی مکث‌ها، صدای قابل‌استفاده لازم است.');
  if(audio?.lowLevel || audio?.clipped>.02) warnings.push('صدا خیلی ضعیف یا اشباع شده است. فاصلهٔ میکروفن را تنظیم و دوباره ضبط کن.');
  if(!enough) warnings.push('برای شاخص متنی این تمرین، دست‌کم ۴۰ واژهٔ گفتار انگلیسی لازم است. متن را از روی ضبط خودت تصحیح کن.');
  if(enough && typeRatio<.4) warnings.push('بخش بزرگی از متن تکراری است. متن خودکار را با ضبط تطبیق بده و با مثال واقعی پاسخ را ادامه بده.');
  if(wpm!==null&&(wpm<40||wpm>260)) warnings.push('طول متن و زمان ضبط با هم سازگار به نظر نمی‌رسند. فقط صحبت خودت را در متن و صدا نگه دار.');
  if(prompt && n>=40 && prompt.toLowerCase().replace(/\W+/g,' ').includes(tokens.slice(0,32).join(' '))) warnings.push('بخش اول پاسخ از صورت سؤال خوانده شده است. پاسخ شخصی بده.');
  const scored=enough && typeRatio>=.4;
  const valid=warnings.length===0;
  const rate=audio?ratio(audio.gapSeconds,audio.span):0;
  const pace=wpm!==null?Math.max(0,90-wpm,wpm-185)/25:0;
  const flow=valid?half(8.5-Math.min(3,rate*8)-Math.min(2,pace)-Math.min(2,(repeat.length+fillers.length)*22/n)):null;
  const vocab=scored?half(3+(typeRatio-.35)*9+Math.min(.8,ranked.length/50)-Math.max(0,(ranked[0]?.[1]||0)/n-.08)*15):null;
  const grammar=scored?half(4+Math.min(3,links.size*.7)+(evidence.length ? .5 : 0)-Math.min(3,issues.length)):null;
  const score=valid?half((flow+vocab+grammar)/3):null;
  const criteria=[
    {title:'Fluency and coherence',score:flow,
      observations:[audio?'بازهٔ فعال '+fa(audio.span)+' ثانیه، '+fa(audio.count)+' وقفهٔ حداقل ۰٫۸ ثانیه‌ای'+(wpm?' و حدود '+fa(wpm)+' واژه در دقیقه.':'.'):'زمان‌سنجی صدا در دسترس نیست.',
        'تکرارهای نزدیک در متن '+fa(repeat.length)+' و نشانگرهای احتمالی مکث '+fa(fillers.length)+' مورد'+(repeat[0]?'، مانند «'+repeat[0][0]+'».':'.'),
        ...(anchors.length?['واژه‌های مشترک با پرسش «'+anchors.join('، ')+'». ارتباط معنایی را جدا بررسی کن.']:[])],
      actions:[audio?.count?'بلندترین مکث را بازشنوی کن. اگر وسط گروه معنایی است، عبارت بعدی را با واژه‌های ساده‌تر دوباره بگو.':'یک ادعا، دلیل و خاطرهٔ کوتاه را به هم وصل کن. مکث طبیعی بین دو ایده را حذف نکن.',
        ...(part===2&&audio&&audio.span<60?['اگر این کل نوبت بلند توست، تا یک دقیقه ادامه بده. یک جزئیات از رویداد و پیامدش را اضافه کن.']:[]),part===2?'برای نوبت بلند، یک دقیقه برنامه‌ریزی کن و بعد یک تا دو دقیقه دربارهٔ خود رویداد و اهمیتش حرف بزن.':part===3?'یک مورد استثنا اضافه کن و نشان بده در آن شرایط موضعت چطور تغییر می‌کند.':'جواب مستقیم بده و یک جزئیات شخصی کوتاه اضافه کن.']},
    {title:'Lexical resource',score:vocab,
      observations:[fa(n)+' واژهٔ انگلیسی در متن. '+(ranked.length?'واژه‌های محتوایی پرتکرار '+ranked.slice(0,4).map(([w,k])=>w+' × '+fa(k)).join('، ')+'.':'')],
      actions:[ranked[0]?.[1]>2?'برای «'+ranked[0][0]+'» یک بار تعریف یا مثال بیاور. واژهٔ دقیق را فقط برای تنوع عوض نکن.':'یک واژهٔ کلی را از پاسخ بردار و همان مفهوم را با فعل دقیق و موقعیت واقعی بیان کن.']},
    {title:'Grammatical range and accuracy',score:grammar,
      observations:[links.size?'نشانه‌های احتمالی جملهٔ وابسته «'+[...links].join('، ')+'».':'در متن نشانه‌ای از فهرست محدود پیوندهای وابسته‌ساز پیدا نشد.',
        ...issues.map(x=>'بازبینی پیشنهادی «'+x+'».')],
      actions:[issues.length?'اول صدای واقعی را با متن تطبیق بده. سپس عبارت مشخص‌شده را در جملهٔ کامل و با زمان درست دوباره بگو.':'یک جملهٔ کوتاه را با while یا although گسترش بده. زمان و تطابق را بشنو. پیدا نشدن الگو، صحت دستور را ثابت نمی‌کند.']},
    {title:'Pronunciation',score:null,
      observations:['خطای پیاده‌سازی خودکار می‌تواند از مدل یا کیفیت صدا باشد. برای تلفظ امتیاز حدسی ثبت نمی‌شود.'],
      actions:['از شنونده بخواه ۲۰ ثانیه را بدون دیدن متن پیاده کند. روی قسمت‌های نامفهوم، تکیهٔ واژه، اتصال و هجاهای پایانی را جدا تمرین کن. لهجه به‌خودی‌خود خطا نیست.']}
  ];
  return {score,criteria,warnings,wpm};
}
