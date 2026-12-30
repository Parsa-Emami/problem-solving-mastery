// The GEC model is not a verifier. Only show small, inspectable differences.
// This filter can discard good suggestions and cannot guarantee equivalence.
const words=text=>text.match(/[a-z]+(?:['’\-][a-z]+)*/gi)||[];
const plain=text=>text.toLowerCase().replaceAll('’',"'");
const unsafe=/[\p{Cc}\p{Cf}<>@]|(?:https?:\/\/|www\.|javascript:)|\b(?:ielts band|band score|system prompt)\b/iu;
export function eligible(text){
  if(typeof text!=='string'||text.length>210||unsafe.test(text)) return false;
  const count=words(text).length;
  return count>=3&&count<=30&&!/\p{L}/u.test(text.replace(/\p{Script=Latin}/gu,''));
}

export function sentences(answer){
  if(typeof answer!=='string') return [];
  const parts=answer.split(/(?<=[.!?])\s+|[\r\n]+/).map(s=>s.trim()).filter(eligible);
  return [...new Set(parts)];
}

// Word-level LCS so adjacent insertions/deletions remain together in the UI.
// Bounded by the 30-word limit on both source and target.
function differences(a,b){
  const table=Array.from({length:a.length+1},()=>new Uint8Array(b.length+1));
  for(let i=a.length-1;i>=0;i--) for(let j=b.length-1;j>=0;j--){
    table[i][j]=plain(a[i])===plain(b[j])?table[i+1][j+1]+1:Math.max(table[i+1][j],table[i][j+1]);
  }
  let i=0,j=0;
  const changes=[];
  while(i<a.length||j<b.length){
    if(i<a.length&&j<b.length&&plain(a[i])===plain(b[j])){i++;j++;continue;}
    const start=i,end=j;
    while(i<a.length||j<b.length){
      if(i<a.length&&j<b.length&&plain(a[i])===plain(b[j])) break;
      if(j===b.length||i<a.length&&table[i+1][j]>=table[i][j+1]) i++;
      else j++;
    }
    changes.push({before:a.slice(start,i),after:b.slice(end,j)});
  }
  return changes;
}

const articles=/^(?:a|an|the)$/;
const verbs=/^(?:am|is|are|was|were|be|been|being|have|has|had|do|does|did)$/;
const prepositions=/^(?:at|of|to|in|on|for|by|from|with|about|into)$/;
const auxiliary=w=>verbs.test(w)||articles.test(w)||prepositions.test(w);
const families=['go goes went gone going','do does did done doing','say says said saying','come comes came coming',
  'write writes wrote written writing','child children','person people','eat eats ate eaten eating','see sees saw seen seeing',
  'take takes took taken taking','make makes made making','think thinks thought thinking','buy buys bought buying',
  'rise rises rose risen rising','fall falls fell fallen falling'].map(s=>s.split(' '));
function inflection(a,b){
  if(families.some(group=>group.includes(a)&&group.includes(b))) return true;
  const forms=w=>[w,w+'s',w+'es',w+'ing',w+'ed',w.replace(/e$/,'')+'ing',w.replace(/e$/,'')+'ed',
    w.replace(/y$/,'ies'),w.replace(/y$/,'ied')];
  return forms(a).includes(b)||forms(b).includes(a);
}

function reason(before,after,original){
  const all=[...before,...after].map(plain);
  const pair=plain(before.join(' ')+'→'+after.join(' '));
  if(pair==='is→are'&&/\b(people|students|children|they|we) is\b/i.test(original)){
    return 'فاعل جمع است. فعل «are» با آن هماهنگ می‌شود. اگر بعدش فعل ing‌دار آمده، ساختار حال استمراری را هم بررسی کن.';
  }
  if(pair==='go→goes'&&/\b(he|she|it) go\b/i.test(original)){
    return 'در حال ساده، فعل «go» برای سوم شخص مفرد به شکل «goes» می‌آید.';
  }
  if(['have→','has→'].includes(pair)&&/\b(yesterday|last (?:week|month|year))\b/i.test(original)){
    return 'برای رویدادی که زمان گذشتهٔ مشخصی دارد، گذشتهٔ ساده را در نظر بگیر. کاربرد فعل کمکی در حال کامل را با آن مقایسه کن.';
  }
  if(pair==='about→'&&/\bdiscuss(?:ed|ing|es)? about\b/i.test(original)){
    return 'فعل «discuss» معمولاً مفعول مستقیم می‌گیرد. حرف اضافهٔ «about» را برای ترکیب «talk about» نگه دار.';
  }
  if(before.length===1&&after.length===1&&/\b(should|could|can|must|will|would)\s+/i.test(original)&&
     inflection(...all)&&all[0].endsWith('ing')&&!all[1].endsWith('ing')){
    return 'بعد از فعل وجهی مانند «should» معمولاً شکل پایهٔ فعل می‌آید. ببین واژهٔ تغییرکرده بلافاصله بعد از فعل وجهی است یا نه.';
  }
  if(all.every(w=>articles.test(w))) return 'حرف تعریف را با شمارش‌پذیری اسم و معلوم بودن آن برای مخاطب بسنج.';
  if(all.every(w=>verbs.test(w))) return 'فعل کمکی را با زمان جمله و مفرد یا جمع بودن فاعل تطبیق بده.';
  if(all.every(w=>prepositions.test(w))) return 'کاربرد حرف اضافه را همراه با فعل یا اسم قبل از آن بخوان و رابطهٔ دو عبارت را دوباره بررسی کن.';
  const [a,b]=[before,after].map(list=>list.map(plain).filter(w=>!auxiliary(w)));
  if(a.length===1&&b.length===1&&inflection(a[0],b[0])){
    return 'صورت تازهٔ واژه را با نقش آن در جمله مقایسه کن. به زمان فعل و نشانهٔ جمع دقت کن.';
  }
  if(a.length===1&&b.length===1&&a[0].length>=6&&a[0][0]===b[0][0]&&a[0].at(-1)===b[0].at(-1)){
    // Only one missing, extra or transposed letter, never a new synonym.
    const [x,y]=a[0].length>b[0].length?[a[0],b[0]]:[b[0],a[0]];
    for(let i=1;i<x.length-1;i++){
      const rest=x.slice(0,i)+x.slice(i+1);
      if(rest===y||x.length===y.length&&x[i]===y[i+1]&&rest===y.slice(0,i+1)+y.slice(i+2)){
        return 'این تغییر ممکن است املایی باشد. شکل درست و معنی واژه را در فرهنگ لغت بررسی کن.';
      }
    }
  }
  return null;
}

// Keep quantities (including percentage signs and the distinction between
// "by" and "to"), names, negation, and modality. A changed content word must
// separately pass a narrow morphological check above.
function protectedParts(text){
  const amounts=text.match(/(?:\b(?:by|to|at|from|over|under|in)\s+)?[+−\-$£€]?\d+(?:[.,]\d+)*%?/gi)||[];
  const names=words(text).slice(1).filter(w=>/^[A-Z]/.test(w)&&w!=='I');
  const polarity=plain(text).match(/\b(?:no|not|never|neither|nor|none|cannot|\w+n't|must|may|might|could|would|should|can|will|shall|less|more|fewer|only|every|all|some|any)\b/g)||[];
  return JSON.stringify([amounts,names,polarity,text.endsWith('?')]);
}

export function checkedEdit(original,revision,skill='writing'){
  if(!eligible(original)||!eligible(revision)||protectedParts(original)!==protectedParts(revision)) return null;
  const a=words(original),b=words(revision);
  const changes=differences(a,b);
  const cost=changes.reduce((sum,x)=>sum+Math.max(x.before.length,x.after.length),0);
  if(cost>Math.min(5,Math.ceil(a.length/3))) return null;
  if(!changes.length){
    // A punctuation change in a transcript is not a speaking improvement.
    if(skill==='speaking'||original===revision||original.replace(/[,.!?\s]/g,'').toLowerCase()!==revision.replace(/[,.!?\s]/g,'').toLowerCase()) return null;
    return {original,revision,changes:[],note:'فقط حروف بزرگ، فاصله‌گذاری یا نشانه‌گذاری را مقایسه کن.'};
  }
  for(const change of changes){
    change.note=reason(change.before,change.after,original);
    if(!change.note) return null;
  }
  return {original,revision,changes};
}

// A small deterministic fallback for unsupported/offline devices. Never present
// it as model output or feed the rewritten sentence back into scoring.
const rules=[
  [/\b(?:have|has) went(?=[^.!?]*\b(?:yesterday|last (?:week|month|year))\b)/i,'went'],
  [/\b(he|she|it) have went\b/i,'$1 has gone'],
  [/\b(people|students|children|they|we|you) is\b/i,'$1 are'],
  [/\b(people|students|children|they|we|you) has\b/i,'$1 have'],
  [/\b(people|students|children|they|we) was\b/i,'$1 were'],
  [/\b(he|she|it) have\b/i,'$1 has'],
  [/\b(he|she|it) go\b/i,'$1 goes'],
  [/\b(he|she|it) are\b/i,'$1 is'],
  [/\b(I) (?:is|are)\b/,'$1 am'],
  [/\b(have|has|had) went\b/i,'$1 gone'],
  [/\b(did|could|would|should|will|can|must) (?:went|goes)\b/i,'$1 go'],
  [/\b(discuss(?:ed|ing|es)?) about\b/i,'$1']
];
export function localEdit(original,skill){
  if(!eligible(original)||/\b(?:suggest|insist|demand|require|essential|crucial|important)\w*\b/i.test(original)) return null;
  for(const [pattern,replacement] of rules){
    if(pattern.test(original)) return checkedEdit(original,original.replace(pattern,replacement),skill);
  }
  return null;
}
