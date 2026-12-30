// Offline, deterministic coaching. All cutoffs below are local practice rules.
// Only the four equally weighted dimensions, task weights and length instructions
// follow the IELTS framework. No conversion to a predicted or certified band.
import {words} from './model.mjs';

const half = n => Math.max(0,Math.min(9,Math.round(n*2)/2));
const fa = n => n.toLocaleString('fa-IR');
const quote = s => '«'+(s.length>105?s.slice(0,102)+'…':s)+'»';
const plain = s => typeof s==='string'?s.trim().replace(/’/g,"'").replace(/\r\n?/g,'\n'):'';
const tokens = s => s.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().match(/[a-z]+(?:['-][a-z]+)*/g)||[];
const stop = new Set(('the a an and or nor yet but for from across above after before how as at by to of under up down on through between into out in it its this that these those so than then which where what when who whom whose why there here now was did does do had has have are is will be been being were you we us our would could should your my his her theirs they their he she me them more most less some all nearly few too also just much even very many about one other others people both give first two each per think believe same own discuss views opinion write letter words example examples explain show shows compare compares main make relevant features support reasons argument please minutes table chart position summary summarise least important describe advantages disadvantages problem agree disagree extent suggest can cannot used might must any need begin new dear').split(' '));
const stem = w => w.length>4?w.replace(/ies$/,'y').replace(/(?:ing|ed|s)$/,''):w;
const content = s => tokens(s).filter(w=>w.length>2&&!stop.has(w));
const terms = s => new Set(content(s).map(stem));
const matchTerms = (prompt,bank) => [...new Set(content(prompt).filter(w=>bank.has(stem(w))))];
const find = (sentences,rx) => sentences.find(sentence=>rx.test(sentence));
const dimension = (title,value,observations,actions) =>
  ({title,score:half(value),observations,actions});
const taskTitle = 'Task achievement';

// Count covered positions, not overlapping hits. A borrowed phrase of eight words
// should count as eight, even though it contains two adjacent seven-word windows.
function overlap(answer,prompt) {
  const seen=new Set(),source=new Set();
  const input=tokens(prompt);
  const repeated=new Set(),copied=new Set();
  const group=(list,start)=>list.slice(start,start+7).join(' ');
  for(let i=0;i+7<=input.length;i++) source.add(group(input,i));
  let example='';
  for(let i=0;i+7<=answer.length;i++){
    const span=group(answer,i);
    if(seen.has(span)||source.has(span)){
      example ||= span;
      for(let k=i;k<i+7;k++){
        if(seen.has(span)) repeated.add(k);
        if(source.has(span)) copied.add(k);
      }
    }
    seen.add(span);
  }
  return {example,repeat:repeated.size/(answer.length||1),copy:copied.size/(answer.length||1)};
}

function analyse(text,prompt,kind) {
  const lines=text.split('\n').map(s=>s.trim()).filter(Boolean);
  if(kind==='letter'){
    if(/^dear\b/i.test(lines[0]||'')) lines[0]=lines[0].replace(/^dear [^,!\n]{1,45}[,!]?\s*/i,'');
    const end=lines.findIndex(l=>/^(?:yours|kind regards|best(?: wishes| regards)?|love|cheers|regards|take care)\b/i.test(l)&&words(l)<8);
    if(end>=0) lines.splice(end);
  }
  const paragraphs=lines.filter(Boolean);
  const body=paragraphs.join('\n');
  const sentences=body.split(/(?<=[.!?])\s+|\n/).filter(Boolean);
  const english=tokens(body);
  return {text,prompt,body,paragraphs,sentences,english,kind,wordCount:words(text),
    bank:terms(body),...overlap(english,prompt)};
}

function numbers(s) {
  return (s.match(/\d+(?:,\d{3})*(?:\.\d+)?/g)||[]).map(v=>Number(v.replaceAll(',','')));
}

function report({prompt,body,bank,sentences}) {
  const [header=[],...rows]=prompt.split('\n').filter(l=>l.includes('|')).map(l=>l.split('|').map(c=>c.trim()));
  const values=new Set(rows.flatMap(r=>numbers(r.slice(1).join(' '))));
  const plan=!values.size&&rows.length>0&&/floor plans?/i.test(prompt);
  const labels=plan?rows.flatMap(r=>r.slice(1)):[...header.slice(1),...rows.map(r=>r[0])];
  const mentioned=labels.filter(l=>matchTerms(l,bank).length);
  const headings=new Set(numbers([...header,...labels].join(' ')));
  const cited=[...new Set(numbers(body))];
  const direct=cited.filter(n=>values.has(n));
  const check=cited.filter(n=>!values.has(n)&&!headings.has(n));
  const compare=find(sentences,/\b(?:whereas|while|compared|contrast|than|unlike|twice|higher|lower|exceeded|outnumbered|respectively|rose from|fell from|replaced|converted|unchanged|remained|became)\b/i);
  const overview=find(sentences,/\b(?:overall|in general|on the whole|most common|least common|largest|smallest|highest|lowest|dominant|main trend|most striking|main change)\b/i);
  const speculation=find(sentences,/\b(?:because|owing to|caused by|due to|I (?:think|believe)|probably)\b/i);
  const observations=[],actions=[];
  const uniqueLabels=new Set(mentioned.map(s=>s.replace(/\d+/g,'').trim())).size;
  const related=uniqueLabels>=2||(uniqueLabels>=1&&direct.length>=2)||matchTerms(prompt.split('\n')[0],bank).length>=2;
  let detail=Math.min(2,direct.length*.5);
  if(plan) {
    const directions=find(sentences,/\b(?:north\w*|south\w*|east\w*|west\w*|corner|next to|opposite|adjacent|beside|left|right|middle)\b/i);
    const stable=find(sentences,/\b(?:unchanged|kept|same|retained|remain\w*|still|stayed)\b/i);
    detail=Number(!!directions)+Number(!!stable);
    if(directions) observations.push('توصیف موقعیت در '+quote(directions));
    else actions.push('یک تغییر را با جهت جغرافیایی و موقعیت آن نسبت به ورودی توصیف کن.');
    if(!stable) actions.push('در کنار تغییرات، مکان یک بخش ثابت را هم در هر دو نقشه بررسی کن.');
  }
  if(values.size){
    observations.push(fa(direct.length)+' مقدار متفاوت در پاسخ با مقادیر جدول مشترک است. تطابق ردیف و واحد را جدا بررسی کن.');
    if(check.length) observations.push('این عددها در جدول نیستند. اگر حاصل محاسبه‌اند، مبنا را بررسی کن. '+check.slice(0,4).join('، '));
    if(direct.length<2){
      const r=rows.find(r=>r.length>2);
      if(r) actions.push('برای یک مقایسهٔ دقیق در ردیف '+quote(r[0])+' از '+quote(header[1]+' = '+r[1])+' و '+quote(header[2]+' = '+r[2])+' کمک بگیر.');
    }
  }
  if(!related) actions.push(plan?'نام مکان، سال‌ها و موقعیت بخش‌ها را با دو نقشه تطبیق بده.':'مشخص کن جدول چه چیزی را برای کدام گروه‌ها و با چه واحدی می‌سنجد.');
  if(!overview) actions.push('یک جملهٔ مرور کلی اضافه کن و بزرگ‌ترین تفاوت یا تغییر را بدون ردیف‌کردن اعداد بگو.');
  else observations.push('این جمله را برای بیان الگوی کلی بررسی کن. '+quote(overview));
  if(!compare) actions.push(plan?'کاربری قبلی و فعلی یک محل را در یک جمله مقایسه کن.':'دو گروه را با واحد یکسان در یک جمله مقایسه کن. تفاوت درصد و واحد درصد را نگه دار.');
  else observations.push('نشانهٔ مقایسه در '+quote(compare));
  if(speculation) actions.push('در '+quote(speculation)+' بررسی کن آیا علت در داده‌ها آمده است. اگر نیامده فقط مشاهده را گزارش کن.');
  if(!actions.length) actions.push(plan?'تعداد خانه‌های متصل یک فضا را در دو سال مقایسه کن و تغییر اندازه را با متن تطبیق بده.':'دو ادعای اصلی را از روی ردیف‌ها دوباره محاسبه کن. تاریخ و واحد هر دو عدد را نیز کنترل کن.');
  const points=(related?2:0)+(overview?2:0)+(compare?2:0)+detail+
    (uniqueLabels>=2?1:0)-(speculation?1:0);
  return {rating:dimension(taskTitle,points,observations,actions),related};
}

const alternative=/\b(?:or|alternatively|another|second(?:ly)?|instead|either|if (?:not|that|this)|other option)\b/i;
const proposal=/\b(?:could|would|suggest|alternative|option|possible|instead|perhaps|available|prefer|recommend|please)\b/i;

function bulletMatch(bullet,sentences) {
  // Recognise evidence beyond a verbatim repetition of the instructions.
  let cue;
  if(/original arrangement/i.test(bullet)) cue=/\b(?:booked|reserved|originally|arranged|used to|normally|previously|every)\b/i;
  else if(/difficult.*group/i.test(bullet)) cue=/\b(?:cannot|can't|won't|unable|conflict|clash|interfere|miss|impossible|too (?:early|late)|still at|work until)\b/i;
  else if(/two ways/i.test(bullet)) return proposal.test(sentences.join(' '))&&find(sentences,alternative);
  else if(/course.*helped|found most useful/i.test(bullet)) cue=/\b(?:learned|learnt|useful|helped|taught|improved|enjoyed|showed|benefited|favourite|favorite|valuable|helpful)\b/i;
  else if(/where to stay/i.test(bullet)) cue=/\b(?:stay|hostel|hotel|accommodation|guesthouse|room|flat|apartment|rent|residence|dormitory)\b/i;
  else if(/offer to help/i.test(bullet)) cue=/\b(?:I (?:can|could|will|would)|I'll|I'd|let me know|feel free|happy to|would you like me)\b/i;
  else if(/difficulty you experienced/i.test(bullet)) cue=/\b(?:difficult\w*|trouble|delay\w*|problem|struggled|confusing|couldn't|could not|missed|unable|hard to|unclear)\b/i;
  else if(/recommend a change/i.test(bullet)) cue=/\b(?:recommend|suggest|would help|could|should|consider|proposal)\b/i;
  else if(/thank your neighbour/i.test(bullet)) cue=/\b(?:thanks?|grateful|appreciate\w*)\b/i;
  else if(/item is missing/i.test(bullet)) cue=/\b(?:missing|lost|left|forgot|can't find|couldn't find|cannot find|gone|dropped|disappeared)\b/i;
  else if(/apologise/i.test(bullet)) cue=/\b(?:sorry|apologi[sz]e|apologies|feel terrible|regret)\b/i;
  return cue?find(sentences,cue):sentences.find(s=>matchTerms(bullet,terms(s)).length>=1);
}

function letter({text,prompt,bank,sentences}) {
  const bullets=prompt.split('\n').filter(s=>/^\s*[•*-]/.test(s)).map(s=>s.replace(/^\s*[•*-]\s*/,''));
  const opening=prompt.match(/\bDear [a-z][a-z. -]{0,40}(?=,)/i)?.[0]||'Dear';
  const personal=/\b(?:a friend|your friend|your cousin|your neighbour|a neighbour)\b/i.test(prompt);
  const greeting=text.toLowerCase().startsWith(opening.toLowerCase()+(opening==='Dear'?' ':','));
  const purpose=find(sentences.slice(0,2),/\b(?:I[' ]?m writing|I am writing|I wanted|I heard|thanks?|your (?:message|letter|email)|regarding|about|glad|great|pleased|delighted|congratulations|sorry)\b/i);
  const close=personal?/^(?:best(?: wishes)?|see you|take care|cheers|love|all the best|speak soon|regards|yours)\b.{0,24}$/im: /\b(?:yours (?:faithfully|sincerely|truly)|(?:kind|best) regards|respectfully)\b/i;
  const register=find(sentences,personal?/\b(?:hereby|aforementioned|yours faithfully|I wish to inform you)\b/i:/\b(?:gonna|wanna|dude|mate|awesome|cheers|hey)\b/i);
  const observations=[],actions=[];
  let hits=0;
  for(const [i,bullet] of bullets.entries()){
    const sentence=bulletMatch(bullet,sentences);
    if(sentence){
      hits++;
      observations.push('برای بند '+fa(i+1)+' این جمله را با خواستهٔ نامه تطبیق بده. '+quote(sentence));
    } else actions.push('بند '+fa(i+1)+' را با جزئیات مشخص پوشش بده. '+quote(bullet));
  }
  if(!greeting) actions.push('طبق دستور نامه را با '+quote(opening+',')+' شروع کن.');
  if(!purpose) actions.push('در ابتدای نامه دلیل تماس را با یک جمله روشن کن.');
  if(!close.test(text)) actions.push('پایان نامه را با مخاطب هماهنگ کن. مثلاً '+(personal?'Best wishes,':/sir or madam/i.test(opening)?'Yours faithfully,':'Yours sincerely,'));
  if(/recommend a change/i.test(prompt)&&!find(sentences,/\b(?:staff|colleagues?|team|visitors?|employees?|trainees?|participants?)\b/i))
    actions.push('بگو پیشنهادت چطور به کارکنان بعدی کمک می‌کند. یک مشکل واقعی را به نتیجهٔ این تغییر وصل کن.');
  if(/apologise and say/i.test(prompt)&&!find(sentences,/\b(?:replace\w*|pay|compensate|reimburse|buy|find|look for|search|return|refund|send|order)\b/i))
    actions.push('بعد از عذرخواهی، یک راه مشخص برای پیدا کردن وسیله یا جبران خسارت پیشنهاد بده.');
  if(/where to stay and explain why/i.test(prompt)&&!find(sentences,/\b(?:because|reason|close|near|cheap\w*|quiet\w*|safe\w*|easy|affordable|convenient|central|so that)\b/i))
    actions.push('توضیح بده اقامتگاه پیشنهادی از نظر مسیر، هزینه یا امکانات چه مزیتی برای دوستت دارد.');
  if(register) actions.push('لحن عبارت '+quote(register)+' را برای '+(personal?'دوستت صمیمی‌تر کن.':'مخاطب رسمی محترمانه‌تر کن.'));
  if(!actions.length) actions.push('برای هر بند یک شاهد مستقل پیدا کن. مطمئن شو گیرنده می‌داند دقیقاً چه اقدامی از او می‌خواهی.');
  const related=matchTerms(prompt.split('•')[0],bank).length>=2||hits>=2;
  if(!related&&prompt) actions.push('موضوع و گیرنده را دوباره بررسی کن. '+quote(prompt.split('•')[0].trim()));
  observations.unshift('نشانهٔ احتمالی برای '+fa(hits)+' از '+fa(bullets.length)+' بند در نامهٔ '+(personal?'شخصی':'رسمی یا نیمه‌رسمی')+' پیدا شد.');
  const points=(greeting?1:0)+(purpose?1:0)+(close.test(text)?1:0)+(register?0:1)+(related?1:0)+
    (bullets.length?4*hits/bullets.length:0);
  return {rating:dimension(taskTitle,points,observations,actions),related};
}

function essay({prompt,sentences,bank}) {
  const topic=prompt.split(/(?:write at least|support your|give reasons|use reasons|discuss both|give your own)/i)[0];
  const matches=matchTerms(topic,bank);
  const opinion=find(sentences,/\b(?:I (?:believe|think|would|favo[u]?r|agree|disagree|argue|prefer|support|oppose|consider|see|find)|in my (?:opinion|view)|should|outweighs?|more important|better (?:than|to)|on balance|stronger case|worth the)\b/i);
  const support=find(sentences,/\b(?:because|since|as a result|lead(?:s)? to|means? that|allows?|helps?|reasons?|therefore|thus|consequently|so that|enable[sd]?|explains?|otherwise|if)\b/i);
  const example=find(sentences,/\b(?:for example|for instance|such as|suppose|imagine|consider|take the case|to illustrate|in my (?:town|city|school|experience)|when (?:I|we|a|an))\b/i);
  const contrast=find(sentences,/\b(?:but|although|whereas|while|yet|despite|conversely|however|nevertheless|on the other hand|on the one hand|admittedly|in contrast|even if|still|arguably)\b/i);
  const weigh=/outweigh/i.test(prompt);
  const discuss=/discuss both/i.test(prompt);
  const required=[];
  if(/extent do you agree/i.test(prompt)) required.push(
    ['میزان موافقت با الزام مطرح‌شده',/\b(?:agree|disagree|oppose|support|in favour|in favor|strongly|partly|largely|entirely|only if|as long as|provided|compulsory|optional|mandatory|should|must)\b/i]);
  if(/\blibraries\b/i.test(topic)) required.push(
    ['نقش مجموعهٔ کتاب‌ها',/\b(?:books?|collections?|reading|print|borrowing|titles?|novels?|volumes?|catalogue|texts?)\b/i],
    ['نقش فضای یادگیری جمعی',/\b(?:group|study|meet|together|spaces?|room|collaborat\w*|shared|workshops?|learn\w*|classes|discussion)\b/i]);
  if(weigh) required.push(
    ['پیامد سودمند',/\b(?:benefits?|advantages?|help\w*|easier|valuable|gain\w*|positive|convenien\w*|flexib\w*|improv\w*|allows?|useful|opportunit\w*)\b/i],
    ['هزینه یا زیان',/\b(?:risks?|drawbacks?|downsides?|disadvantages?|problems?|costs?|harms?|negative|loss|damage|danger|stress|suffer|worse|noise|difficult\w*|pressure)\b/i]);
  const problem=/\b(?:causes?|why|reasons?)\b/i.test(topic)&&/\b(?:solutions?|measures?|address|tackl\w*|could be done)\b/i.test(topic);
  if(problem)
    required.push(['علت مسئله',/\b(?:causes?|reasons?|because|due to|result of|stems? from)\b/i],
      ['راهکار',/\b(?:measures?|could|should|solutions?|steps?|improve|reduce|address|prevent|introduce)\b/i]);
  const observations=[],actions=[];
  const related=matches.length>=Math.min(2,terms(topic).size||2);
  if(matches.length) observations.push('واژه‌های مشترک با موضوع عبارت‌اند از '+matches.slice(0,5).join('، ')+'.');
  if(!related&&topic) actions.push('ارتباط مقدمه با '+quote(topic.trim())+' را روشن‌تر کن. اگر موضوع را با واژگان خودت بازگفته‌ای، شباهت واژگانی کم ممکن است طبیعی باشد.');
  if(!problem&&opinion) observations.push('این جمله را برای شفافیت موضع بازخوانی کن. '+quote(opinion));
  else if(!problem) actions.push('قضاوتت را مستقیم بنویس و در جمع‌بندی نشان بده چه دلیلی برایت تعیین‌کننده بود.');
  if(!support) actions.push('پس از ادعای اصلی توضیح بده چه سازوکاری آن را به پیامد مورد نظر وصل می‌کند.');
  if(example) observations.push('شاهد احتمالی برای بسط استدلال در '+quote(example));
  else actions.push('یک موقعیت مشخص با شخص، تصمیم و پیامد بنویس و توضیح بده چگونه ادعایت را پشتیبانی می‌کند.');
  if((discuss||weigh)&&!contrast) actions.push('دو سوی بحث را جدا توضیح بده و سپس با یک معیار مشترک آن‌ها را بسنج.');
  const weighing=find(sentences,/\b(?:outweighs?|on balance|greater|more|less|preferable|stronger|weaker|worth|heavier|despite)\b/i);
  if(weigh&&!weighing) actions.push('صورت سؤال وزن‌کشی می‌خواهد. بگو کدام اثر برای جامعه مهم‌تر و چرا پایدارتر است.');
  const missing=required.filter(([,pattern])=>!find(sentences,pattern));
  for(const [name] of missing) actions.push('برای '+name+' در پاسخ نشانهٔ روشنی پیدا نشد. یک جملهٔ مستقیم و سپس دلیل یا نمونه بیاور.');
  if(!actions.length) actions.push(problem?'برای هر راهکار، علت متناظر را داخل نوشته علامت بزن و توضیح بده این اقدام چطور همان علت را کم‌رنگ می‌کند.':'قوی‌ترین ایراد به موضعت را در یک جمله بیان کن. سپس نشان بده چرا شاهدت با وجود آن ایراد هنوز معتبر است.');
  const points=(related?2:0)+((problem?!missing.length:opinion)?1.5:0)+(support?1.5:0)+(example?1.5:0)+
    ((contrast||!(discuss||weigh))&&(!weigh||weighing)?1:0)+(required.length?1.5*(1-missing.length/required.length):1.5);
  return {rating:dimension('Task response',points,observations,actions),related};
}

function cohesion({paragraphs,sentences,kind,body}) {
  const observations=[],actions=[];
  const count=paragraphs.length;
  const lengths=paragraphs.map(words);
  const max=Math.max(0,...lengths);
  observations.push(fa(count)+' بند یا سطر غیرخالی در بدنه پیدا شد. طولانی‌ترین بخش '+fa(max)+' واژه دارد.');
  if(count<2) actions.push('جمله‌ای را که از ایدهٔ اول به نکتهٔ بعدی می‌رود پیدا کن و از آنجا یک بند تازه بساز.');
  if(max>130) actions.push('بند '+fa(lengths.indexOf(max)+1)+' را بررسی کن. اگر دو ادعا دارد برای هر ادعا یک بند با شاهد مستقل بنویس.');
  const bullets=/^\s*(?:[•*-]|\d+[.)])\s+/m.test(body);
  if(bullets) actions.push('فهرست را به جمله‌های کامل و پیوسته تبدیل کن. برای هر نکته ارتباطش با نکتهٔ قبل را توضیح بده.');
  const fragments=lengths.filter(n=>n<12).length;
  if(fragments>1) actions.push('چند سطر کوتاه داری. اگر یک ایده را می‌سازند، آن‌ها را در یک پاراگراف بسط بده.');
  const repeated=new Set();
  let links=0;
  for(let i=1;i<sentences.length;i++){
    const sentence=sentences[i],previous=sentences[i-1];
    const start=tokens(sentence).slice(0,2).join(' ');
    if(start&&start===tokens(previous).slice(0,2).join(' ')) repeated.add(start);
    if(matchTerms(sentence,terms(previous)).length||/^(?:this|it|they|these|that|as a result|however|while|for (?:instance|example)|in contrast|by contrast|yet|but|such|instead|overall|therefore|another)\b/i.test(sentence)) links++;
  }
  if(repeated.size) actions.push('دو جملهٔ پشت سر هم با '+quote([...repeated][0])+' شروع می‌شوند. یکی را با عبارت ارجاعی روشن بازسازی کن.');
  observations.push('در '+fa(links)+' انتقال بین جمله‌ها، واژهٔ مشترک یا نشانهٔ ارجاع دیده شد. درستی رابطه را از روی معنا بسنج.');
  if(!actions.length) actions.push('برای هر بند یک عنوان کوتاه در حاشیه بنویس. اگر دو عنوان یکسان‌اند، تفاوت کارکرد بندها را روشن کن.');
  const structure=count>1?count>2?3:2:0;
  const signal=Math.min(3,links/(Math.max(1,sentences.length-1)) * 6);
  return dimension('Coherence and cohesion',structure+signal+(max<=130?1:0)+
    (fragments<2?1:0)+(kind!=='essay'||count>=3?1:0)-repeated.size-(bullets?2:0),observations,actions);
}

// Only surface narrow, inspectable error patterns. Every hit includes the
// actual wording and a local repair, so a false positive can be dismissed.
const vocabularyChecks=[
  [/\b(?:do|did|doing) (?:a|an) mistake\b/i,'make a mistake'],
  [/\bdiscuss(?:es|ed|ing)? about\b/i,'discuss + موضوع، بدون about'],
  [/\binformations\b/i,'information یا pieces of information'],
  [/\badvices\b/i,'advice یا pieces of advice'],
  [/\bequipments\b/i,'equipment یا items of equipment'],
  [/\bon the other hands\b/i,'on the other hand'],
  [/\b(?:enviroment|environnement)\b/i,'environment'],
  [/\b(?:alot|allot of)\b/i,'a lot'],
  [/\brecieve\b/i,'receive'],
  [/\b(?:benifit|benefitt)\b/i,'benefit'],
  [/\b(?:diffrent|differnt)\b/i,'different'],
  [/\b(?:acommodation|accomodation)\b/i,'accommodation']
];
const grammarChecks=[
  [/\b(?:people|children|they|we) is\b/i,'با فاعل جمع، are'],
  [/\b(?:people|children|they|we) has\b/i,'با فاعل جمع، have'],
  [/\b(?:people|children|they|we) was\b/i,'با فاعل جمع، were'],
  [/\b(?:he|she|it) (?:have|do|go)\b/i,'برای سوم‌شخص مفرد در حال ساده، has، does یا goes'],
  [/\bthere is (?:many|several|two|three|four)\b/i,'با اسم جمع، there are'],
  [/\b(?:must|should|can|could|would|might) to \w+\b/i,'پس از فعل وجهی، شکل سادهٔ فعل بدون to'],
  [/\b(?:more better|more worse|more easier|more cheaper)\b/i,'یک نشانهٔ مقایسه کافی است. more را بردار'],
  [/\b(?:an university|an useful|an European)\b/i,'پیش از صدای آغازین /j/ از a استفاده کن'],
  [/\b(?:a hour|a honest)\b/i,'اگر h تلفظ نمی‌شود از an استفاده کن'],
  [/\b(the|a|to|of|and|is|was|are|should)\s+\1\b/i,'اگر تکرار سهوی است یکی را حذف کن']
];
function flagged(body,checks) {
  return checks.flatMap(([pattern,repair])=>{
    const found=body.match(pattern);
    return found?['در '+quote(found[0])+' این اصلاح را در بافت جمله بررسی کن. '+repair]:[];
  });
}

function lexical({body,english,repeat,copy}) {
  const actions=flagged(body,vocabularyChecks);
  const alerts=actions.length;
  // Compare local windows to avoid scoring long answers lower solely for length.
  const windows=[];
  for(let i=0;i+40<=english.length;i+=20) windows.push(new Set(english.slice(i,i+40)).size);
  const variety=windows.length?windows.reduce((x,y)=>x+y,0)/windows.length:0;
  const freq=new Map();
  const termsUsed=content(body);
  for(const w of termsUsed) freq.set(w,(freq.get(w)||0)+1);
  const [head='',n=0]=[...freq].sort((a,b)=>b[1]-a[1])[0]||[];
  const observations=[fa(freq.size)+' واژهٔ محتوایی متمایز پیدا شد.'];
  const overused=n>=5&&n>termsUsed.length*.07;
  if(head) observations.push('پرتکرارترین واژهٔ محتوایی '+quote(head)+' با '+fa(n)+' بار کاربرد است.');
  if(overused) actions.push('ببین کدام تکرار '+quote(head)+' برای دقت لازم است. فقط در صورت روشن بودن مرجع از ضمیر یا عبارت جایگزین استفاده کن.');
  if(!actions.length) actions.push(head?'ترکیب '+quote(head)+' با فعل یا صفت کنارش را در فرهنگ کاربردی بررسی کن و جمله را با یک ترکیب دقیق‌تر بازنویسی کن.':'برای ایدهٔ اصلی یک اسم دقیق و یک فعل طبیعی انتخاب کن.');
  const score=2+Math.min(5,Math.max(0,(variety-18)/3))+(freq.size>=30?1:0)+(overused?0:1)-
    Math.min(4,alerts)-Math.min(3,(copy+repeat)*5);
  return dimension('Lexical resource',score,observations,actions.slice(0,4));
}

function grammar({body,sentences}) {
  const actions=flagged(body,grammarChecks);
  const issues=actions.length;
  const complex=sentences.filter(s=>/\b(?:although|unless|because|whereas|while|which|whose|that|if|when|until|who|since|provided)\b/i.test(s)&&words(s)>=8);
  const short=sentences.filter(s=>words(s)>=5&&words(s)<=15);
  const long=sentences.find(s=>words(s)>40);
  const unclosed=sentences.find(s=>!/[.!?]["”']?$/.test(s));
  const observations=[fa(sentences.length)+' جملهٔ تقریبی و '+fa(complex.length)+' جمله با نشانهٔ احتمالی بند وابسته پیدا شد.'];
  if(complex.length) observations.push('فعل اصلی و وابسته را در این جمله مشخص کن. '+quote(complex[0]));
  if(long) actions.push('جملهٔ '+quote(long)+' بیش از ۴۰ واژه دارد. اگر جای فاعل یا رابطهٔ بندها مبهم است، آن را بشکن.');
  if(unclosed) actions.push('پایان '+quote(unclosed)+' را از نظر نقطه‌گذاری بررسی کن.');
  if(!complex.length) actions.push('دو جمله با رابطهٔ روشن را با because یا although پیوند بده. پس از خواندن دوباره مطمئن شو رابطه عوض نشده است.');
  if(!actions.length) actions.push(sentences.length?'در '+quote(sentences[0])+' زمان فعل، تطابق با فاعل و حرف تعریف را کنترل کن. سپس یک بار جمله را ساده‌تر بنویس.':'در بدنهٔ نامه دو جمله با فاعل و فعل مشخص بنویس.');
  const score=4+Math.min(2,complex.length)+(short.length?1:0)+(sentences.length>=5?1:0)+(unclosed?0:1)-
    Math.min(5,issues*1.5)-(long?0.5:0);
  return dimension('Grammatical range and accuracy',score,observations,actions.slice(0,4));
}

function gradeDraft(text,prompt,kind) {
  const data=analyse(text,prompt,kind);
  const {wordCount,copy,repeat,english,example,sentences,body}=data;
  const minimum=kind==='essay'?250:150;
  const {rating,related}=kind==='report'?report(data):kind==='letter'?letter(data):essay(data);
  const criteria=[rating,cohesion(data),lexical(data),grammar(data)];
  const reasons=[];
  if(!prompt) reasons.push('صورت سؤال در دسترس نیست.');
  if(wordCount<minimum){
    rating.observations.unshift('پاسخ حدود '+fa(wordCount)+' واژه دارد. برای رسیدن به حداقل '+fa(minimum)+' واژه حدود '+fa(minimum-wordCount)+' واژهٔ دیگر لازم است.');
    rating.actions.unshift(kind==='essay'?'یک دلیل را با شاهد و توضیح ارتباطش با موضع خودت بسط بده.':kind==='report'?'یک مقایسهٔ تازه با شاهدی از شکل یا جدول بنویس.':'برای نکتهٔ کوتاه‌تر نامه زمان، موقعیت یا اقدام مشخصی اضافه کن.');
  }
  if(words(body)<minimum*.3) reasons.push('برای محاسبهٔ محلی دست‌کم '+fa(minimum*.3)+' واژه در بدنهٔ پاسخ لازم است.');
  if(english.length<words(body)*.6||new Set(english).size<15||sentences.length<2||
      english.filter(w=>stop.has(w)).length<english.length*.08)
    reasons.push('برای تحلیل زبان، چند جملهٔ انگلیسی پیوسته و مستقل بنویس.');
  if(copy>=.35||repeat>=.35) reasons.push('بخش زیادی از متن با صورت سؤال یا قسمت دیگری از پاسخ یکسان است.');
  if(example){
    rating.observations.push('نمونهٔ عبارت تکراری یا مشترک با پرسش در بررسی هفت‌واژه‌ای '+quote(example));
    rating.actions.push('واژگان ضروری موضوع را نگه دار و جمله‌های مشترک را با زبان خودت و یک جزئیات تازه بنویس.');
  }
  if(reasons.length){
    for(const c of criteria) c.score=null;
    rating.observations.unshift('امتیاز محاسبه نشد. '+reasons.join(' '));
    if(!wordCount){
      rating.actions=['ابتدا یک پاسخ مستقل مطابق صورت سؤال بنویس.'];
      for(const c of criteria.slice(1)){
        c.observations=['هنوز متنی برای بررسی وجود ندارد.'];
        c.actions=[];
      }
    }
    return {words:wordCount,criteria,score:null};
  }

  // Apply conservative evidence ceilings across all dimensions. Otherwise an
  // unrelated polished essay or a few fluent lines could receive a high result.
  const cap=Math.min(9,related?9:4.5,half(9*Math.sqrt(wordCount/minimum)),repeat+copy>.15?6:9);
  if(cap<9) rating.observations.push('به دلیل کمبود طول، همپوشانی متن یا نبود نشانهٔ کافی از موضوع، سقف تمرینی این پاسخ '+fa(cap)+' است.');
  for(const c of criteria) c.score=Math.min(c.score,cap);
  return {words:wordCount,criteria,cap,score:half(criteria.reduce((sum,c)=>sum+c.score,0)/criteria.length)};
}

export function reviewWriting({task1,task2,track,prompts}={}) {
  const validTrack=track==='academic'||track==='general';
  const [first,second]=Array.isArray(prompts)?prompts:[];
  const tasks=[
    gradeDraft(plain(task1),validTrack?plain(first):'',track==='general'?'letter':'report'),
    gradeDraft(plain(task2),plain(second),'essay')
  ];
  const score=tasks.every(t=>t.score!==null)?half((tasks[0].score+2*tasks[1].score)/3):null;
  return {tasks,score,limitations:[
    'شاخص تمرینی محلی از ۹ است. این عدد اعتبارسنجی آزمونی ندارد و نمرهٔ رسمی IELTS را پیش‌بینی نمی‌کند.',
    'هر تکلیف میانگین چهار معیار است. در نتیجهٔ ترکیبی وزن تکلیف دوم دو برابر است و بدون هر دو تکلیف عددی نمایش داده نمی‌شود.',
    'واژگان، داده‌ها و چند الگوی دستوری به‌طور خودکار بررسی می‌شوند. تشخیص معنا، درستی استدلال، لحن و همهٔ خطاها به بازبین انسانی نیاز دارد.'
  ]};
}
