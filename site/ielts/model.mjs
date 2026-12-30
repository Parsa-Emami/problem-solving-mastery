export const tracks = {academic:'Academic',general:'General Training'};
export const skills = {listening:'Listening',reading:'Reading',writing:'Writing',speaking:'Speaking'};
export const minutes = {listening:30,reading:60,writing:60,speaking:14};
export const keyOf = item => item.week+'/'+item.skill;
export const words = input => (input.match(/[\p{L}\p{N}]+(?:[’'-][\p{L}\p{N}]+)*/gu)||[]).length;

export function overall(bands) {
  if(!Array.isArray(bands) || bands.length!==4 ||
      !bands.every(n=>Number.isInteger(n*2) && Number.isFinite(n) && n>=0 && n<=9)) return null;
  return Math.round(bands.reduce((sum,b)=>sum+b,0)/2)/2;
}

export function normalize(text) {
  return text.trim().replace(/\s+/g,' ').toLowerCase().replace(/’/g,"'").replace(/[‐‑]/g,'-');
}
export function optionValue(option) {
  return option.match(/^([A-Z])\s/)?.[1] || option;
}
export function grade(parts,answers) {
  let total=0,correct=0,empty=0;
  const sections=parts.map(part=>{
    const items = part.questions.map(q=>{
      const index = total++;
      const value = answers[index] || '';
      const ok = q.answer.some(a=>normalize(a)===normalize(value));
      if(ok) correct++;
      if(!value.trim()) empty++;
      return {index,value,ok,q};
    });
    return {items,correct:items.filter(item=>item.ok).length};
  });
  return {sections,total,correct,empty};
}

export function clock(seconds) {
  const positive = Math.max(0,Math.ceil(seconds));
  return [Math.floor(positive/60),positive%60].map(n=>String(n).padStart(2,'0')).join(':');
}

// Intervals are a practice schedule. Only the final successful recall retires the card.
export function recall(record,success) {
  return success ? Math.min(4,(record.stage||0)+1) : 0;
}
export const delay = [1,3,7,14];

export function rubric(skill,track) {
  const language = [
    ['Lexical resource','سه واژه یا ترکیب دقیق را با بافتشان نقل کن. اگر ترکیبی ترجمهٔ لفظی است جایگزین طبیعی آن را بنویس.'],
    ['Grammatical range and accuracy','یک بند وابسته و یک جملهٔ ساده را پیدا کن. زمان، حرف تعریف و تطابق را بررسی کن. آیا خطا در چند بافت تکرار می‌شود؟']
  ];
  if(skill==='speaking') return [
    ['Fluency and coherence','در یک دقیقه از فایل، مکث‌های جست‌وجوی واژه را از مکث برای شکل‌دادن ایده جدا کن. کجا جواب را بسط دادی؟'],
    ...language,
    ['Pronunciation','از یک شنونده بخواه ۳۰ ثانیه را پیاده کند. روی هجاهای تکیه‌دار، پیوستگی، آهنگ و بخش‌هایی که به بازشنوی نیاز دارند کار کن.']
  ];
  return [
    ['Task achievement · Task 1',track==='academic'
      ? 'مرور کلی و دو مقایسهٔ عددی را مشخص کن. داده‌ها، واحدها و استثناها را با جدول تطبیق بده. علت اختراع نکن.'
      : 'هدف نامه، پوشش هر سه نکته و تناسب لحن با مخاطب را با یک جمله برای هر مورد نشان بده.'],
    ['Task response · Task 2','برای هر خواستهٔ سؤال یک جملهٔ پاسخ پیدا کن. موضع، دلیل و مثالت را تا نتیجه دنبال کن. کجا باید ادعا را محدود کنی؟'],
    ['Coherence and cohesion','در هر دو نوشته، کار هر پاراگراف را در پنج کلمه بگو. ضمیرهای مبهم و رابط‌های مکانیکی را پیدا کن.'],
    ...language
  ];
}

// Route a missed question to practice on its format. This does not infer the cause of the mistake.
export function repairPlan(skill,sections) {
  const mistakes=new Map();
  for(const section of sections) for(const {q,ok} of section.items) {
    if(ok) continue;
    let week;
    if(skill==='listening') week=q.options?(/plan|corner|gate|entrance/i.test(q.prompt)?3:4):/NUMBER|DIGIT/i.test(q.prompt)?2:7;
    else if(q.options?.includes('TRUE')) week=2;
    else if(q.options?.includes('YES')) week=4;
    else if(/heading/i.test(q.prompt)) week=3;
    else week=q.options?11:6;
    mistakes.set(week,(mistakes.get(week)||0)+1);
  }
  return [...mistakes].sort((a,b)=>b[1]-a[1]);
}

export function recentBands(records,track) {
  const seen=new Set();
  const comparable=records.filter(record=>{
    if(record.track!==track || record.sourceType!=='practice' || !record.fresh || !record.timed) return false;
    const key=normalize(record.label);
    if(seen.has(key)) return false;
    seen.add(key);
    return true;
  }).slice(0,3);
  const summary=Object.keys(skills).map((skill,i)=>{
    const scores=comparable.map(record=>record.scores[i]);
    return {skill,scores,minimum:scores.length?Math.min(...scores):null};
  });
  return {comparable,summary};
}
