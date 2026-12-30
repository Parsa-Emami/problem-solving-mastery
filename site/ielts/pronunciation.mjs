import {readingFeedback} from './pronunciation-focus.mjs';
import {detail} from './pronunciation-detail.mjs';
import {extractAudio} from './pronunciation-features.mjs';
import {alignSpeech,inventory,unpack} from './pronunciation-alignment.mjs';
import {blocks,regression} from './pronunciation-weights.mjs';
import {references} from './pronunciation-prompts.mjs';
export {pronunciationPrompts} from './pronunciation-prompts.mjs';

let network;
const tokens=text=>String(text??'').toLowerCase().replaceAll('’',"'").replace(/\b7\b/g,'seven').replace(/\b9\b/g,'nine').match(/[a-z]+(?:'[a-z]+)?/g)||[];

// Entries share a three-character prefix. Lowercase suffixes are followed by one
// uppercase, numeric or punctuation code per phone. See pronunciation-dictionary.mjs.
const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#';
function lookup(word,groups){
  const group=groups[word.slice(0,3)],suffix=word.slice(3);
  if(typeof group!=='string') return null;
  for(const item of group.split(' ')){
    if(!item.startsWith(suffix)||!alphabet.includes(item[suffix.length])) continue;
    const values=Array.from(item.slice(suffix.length),ch=>alphabet.indexOf(ch)+1);
    return values.every(n=>n>0&&n<=inventory.length)?values:null;
  }
  return null;
}

export function customReference(text,dictionary){
  if(typeof text!=='string'||text.length>512||/[^A-Za-z'’,.!? ]/.test(text)||!dictionary?.groups) return null;
  const phrase=text.trim().replaceAll('’',"'");
  if(!/^[A-Za-z]+(?:'[A-Za-z]+)?(?:,? +[A-Za-z]+(?:'[A-Za-z]+)?){4,9}[.!?]?$/.test(phrase)) return null;
  const names=tokens(phrase);
  const words=names.map(word=>lookup(word,dictionary.groups));
  if(words.some(word=>!word?.length)) return null;
  const index=words.findIndex(word=>word.includes(inventory.indexOf('TH')+1));
  const longest=words.reduce((i,word,j)=>word.length>words[i].length?j:i,0);
  const cue=index>=0?
    'برای تمرین «'+names[index]+'» روی صدای بی‌واک th تمرکز کن. نوک زبان را به‌آرامی بین دندان‌ها بگذار و هوا را بدون لرزش حنجره عبور بده. سپس واژه را در جمله بگو.':
    'واژهٔ «'+names[longest]+'» را یک بار آهسته و بار دیگر در جمله با سرعت طبیعی بگو. در بازشنوی، ابتدا و انتهای واژه را در هر دو ضبط مقایسه کن.';
  return {words,cue};
}

// Edit distance checks the task only. Recogniser mistakes never deduct points.
function overlap(words,heard){
  if(!heard.length||heard.length>2*words.length) return 0;
  let previous=Array.from({length:heard.length+1},(_,j)=>j);
  words.forEach((word,i)=>{
    const row=[i+1];
    heard.forEach((value,j)=>{
      row.push(Math.min(previous[j]+Number(word!==value),row[j]+1,previous[j+1]+1));
    });
    previous=row;
  });
  return 1-previous.at(-1)/Math.max(words.length,heard.length);
}

export function predictReading(features,model=regression){
  let estimate=model.mean;
  for(let node of model.trees){
    while(Array.isArray(node)) node=Math.fround(features[node[0]])<=node[1]?node[2]:node[3];
    estimate+=node;
  }
  return Math.round(Math.min(10,Math.max(0,estimate))*10)/10;
}

export function qualityIssue(audio,words){
  if(!audio||audio.peak<.005||audio.clipped>.02)
    return 'صدا ضعیف، نامعتبر یا اشباع است. در محیطی آرام، با فاصلهٔ مناسب از میکروفن دوباره بخوان.';
  const [levelSD,crossings,crossingSD,change]=audio.features.slice(8,12);
  if(audio.floor>audio.peak*.4||levelSD<.25||crossings<8||crossings>175||crossingSD<2||change<.18)
    return 'تغییرات گفتاری کافی از پس‌زمینه تشخیص داده نشد. موسیقی و نویز را حذف کن و دوباره ضبط کن.';
  if(audio.activeSeconds<.75||words/audio.span>5||words/audio.span<.55)
    return 'زمان گفتار با طول جمله سازگار نیست. فقط همین جمله را یک بار و با سرعت طبیعی بخوان.';
  return null;
}

export function assessPronunciation({pcm,rate=16000,reference,transcript,dictionary}={}){
  const result={score:null,warnings:[],observations:[],actions:[],metrics:{seconds:0,overlap:0}};
  const stop=message=>{
    result.warnings.push(message);
    return result;
  };
  const target=references.get(reference)??customReference(reference,dictionary);
  if(!target) return stop('یکی از جمله‌های تمرین یا جمله‌ای انگلیسی با ۵ تا ۱۰ واژهٔ موجود در واژه‌نامه انتخاب کن.');
  if(rate!==16000||!(pcm instanceof Float32Array||Array.isArray(pcm))||pcm.length<rate*.6||pcm.length>rate*15)
    return stop('یک ضبط تک‌کانالهٔ ۰٫۶ تا ۱۵ ثانیه‌ای با نرخ ۱۶ کیلوهرتز لازم است.');
  const words=tokens(reference);
  result.metrics.seconds=pcm.length/rate;
  result.metrics.overlap=overlap(words,tokens(transcript));
  if(result.metrics.overlap<.7)
    return stop('رونوشت با جملهٔ انتخابی هم‌خوانی کافی ندارد. خطای بازشناسی هم ممکن است. ضبط و متن را بررسی کن و دوباره بخوان.');
  const audio=extractAudio(pcm,words.length);
  const issue=qualityIssue(audio,words.length);
  if(issue) return stop(issue);
  if(!blocks.length||!regression) return stop('مدل صوتی هنوز آماده نیست.');
  network??=unpack(blocks);
  const aligned=alignSpeech(audio,target.words,network);
  if(!aligned) return stop('هم‌ترازی آواهای جمله با ضبط ممکن نشد. یک بار دیگر روشن و پیوسته بخوان.');
  result.score=predictReading(aligned.features);
  const feedback=readingFeedback({aligned,audio,words,target,models:detail,predict:predictReading});
  Object.assign(result.metrics,feedback.metrics);
  result.observations.push(...feedback.observations);
  result.actions.push(...feedback.actions);
  return result;
}
