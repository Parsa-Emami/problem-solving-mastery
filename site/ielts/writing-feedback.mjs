// Keep rule-based evidence separate from the task-level statistical model.
// No per-criterion training labels or certified band predictions are available.
import {writingFeatures} from './writing-features.mjs';
import {writingModel} from './writing-estimator.mjs';
import {reviewWriting} from './writing-rubric.mjs';

const half=n=>Math.min(9,Math.max(0,Math.round(n*2)/2));
const fa=n=>n.toLocaleString('fa-IR');
const quote=s=>'«'+s+'»';
function estimate(values){
  let value=writingModel.intercept;
  for(let node of writingModel.trees){
    while(Array.isArray(node)) node=Math.fround(values[node[0]])<=node[1]?node[2]:node[3];
    value+=node;
  }
  const {mean,scale,bias,weights}=writingModel.linear;
  const linear=weights.reduce((v,w,i)=>v+w*Math.max(-5,Math.min(5,(values[i]-mean[i])/scale[i])),bias);
  return (value+linear)/2;
}

function gradeDraft({words,criteria,cap,score:evidenceScore},text,prompt,task){
  if(evidenceScore==null)return {words,criteria,score:null,evidenceScore:null};
  const {values,alerts,unknown,punctuation}=writingFeatures(text,prompt,task);
  // The model saw whole-task scores only. Retain the evidence ceilings even
  // if fluent, memorised or unrelated prose would otherwise score highly.
  const score=half(Math.min(cap,estimate(values)));
  if(unknown.length){
    criteria[2].observations.push('این واژه‌ها را در واژه‌نامهٔ محدود برنامه پیدا نکردم. نام‌ها و املای بریتانیایی ممکن است درست باشند. «'+unknown.slice(0,5).map(w=>w.slice(0,35)).join('، ')+'»');
    criteria[2].actions.push('ابتدا املا و سپس شکل صرفی هر واژه را در جمله بررسی کن. واژهٔ درست را فقط به دلیل نبودن در واژه‌نامه عوض نکن.');
  }
  for(const [phrase,tip] of alerts.slice(0,3)){
    const clue=quote(phrase);
    if(!criteria[3].actions.some(a=>a.includes(clue))) criteria[3].actions.push(clue+' '+tip);
  }
  if(punctuation)criteria[3].observations.push(fa(punctuation)+' مورد برای بازبینی فاصله‌گذاری، شروع جمله یا ضمیر I پیدا شد.');
  return {words,criteria,score,evidenceScore};
}

export function assessWriting(input={}){
  const {task1,task2,prompts}=input;
  const diagnostic=reviewWriting(input);
  const tasks=diagnostic.tasks.map((draft,i)=>gradeDraft(draft,i?task2:task1,prompts?.[i],i+1));
  const score=tasks.every(t=>t.score!==null)?half((tasks[0].score+2*tasks[1].score)/3):null;
  return {tasks,score,limitations:[
    'شاخص تمرینی محلی از ۹ است. این عدد اعتبارسنجی آزمونی ندارد و نمرهٔ رسمی IELTS را پیش‌بینی نمی‌کند.',
    'شاخص هر تکلیف از مدل آماری متن به دست می‌آید. چهار شاخص تشخیصی جداگانه برای تمرین هستند. در نتیجهٔ ترکیبی وزن تکلیف دوم دو برابر است و بدون هر دو تکلیف عددی نمایش داده نمی‌شود.',
    ...(input.track==='general'?['مدل آماری تکلیف اول با گزارش‌های آکادمیک آموزش دیده است. برای نامه، به بررسی لحن، درخواست‌ها و نکات سؤال بیشتر از عدد اعتماد کن.']:[]),
    'واژگان، داده‌ها و چند الگوی دستوری به‌طور خودکار بررسی می‌شوند. تشخیص معنا، درستی استدلال، لحن و همهٔ خطاها به بازبین انسانی نیاز دارد.'
  ]};
}
