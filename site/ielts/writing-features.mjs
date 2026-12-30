import {lexicon} from './writing-lexicon.mjs';
import {probe} from './writing-lookup.mjs';

const mean=a=>a.length?a.reduce((s,n)=>s+n,0)/a.length:0;
const sd=a=>{const m=mean(a);return Math.sqrt(mean(a.map(n=>(n-m)**2)));};
const words=s=>s.toLowerCase().match(/[a-z]+(?:'[a-z]+)*/g)||[];
const count=(s,re)=>s.match(re)?.length??0;
const british='colour favourite neighbour behaviour labour honour humour harbour centre metre litre theatre travelling travelled traveller organised organising organisation organise realise recognise analyse practise defence offence licence programme maths whilst amongst learnt burnt cancelled grey petrol queue towards'.split(' ');
function known(w){
  if(w.length<4||w.includes("'")||probe(w,lexicon)||british.includes(w))return true;
  const head=w.replace(/(?:s|es|ies|ing|ed|er|est|ly|ness|ment)$/,'');
  const options=[w.replace(/our(?=s?$)/,'or'),w.replace(/is(e[ds]?|ation|ing)$/,'iz$1'),w.replace(/re(s?)$/,'er$1')];
  if(head!==w&&head.length>=3)options.push(head,head+'e',head+'y',head.replace(/(.)\1$/,'$1'));
  return options.some(x=>x!==w&&probe(x,lexicon));
}
const patterns=[
  [/\b(?:people|children|they|we|these|those) (?:is|has|was|does)\b/gi,'تطابق فاعل جمع و فعل را بررسی کن.'],
  [/\b(?:he|she|it) (?:are|were|have|do|go|need|want|seem|think|make|depend|mean|cause)\b/gi,'صورت فعل سوم‌شخص مفرد را در این جمله بررسی کن.'],
  [/\b(?:can|may|must|might|should|could|will|would) (?:to|has|is|are|was|were|been|being|does|makes|goes|takes|needs)\b/gi,'پس از فعل وجهی معمولاً شکل پایهٔ فعل می‌آید.'],
  [/\b(?:many|several|these|those|various|both) (?:reason|advantage|effect|child|person|change|country|student|thing|problem|year|month|way)\b/gi,'اگر این اسم هستهٔ گروه اسمی است، صورت جمع آن را بررسی کن.'],
  [/\b(?:much people|less children|a children|a people|an useful|a important|a example|a other|a advice|a information|a lot people|informations|childs|childern|advices|equipments|peoples are|more better|more worse|more easier|more cheaper|depend of|discuss about|according with|in the other hand|despite of|in my point of view|in conclusion of|for an example|on nowadays|now a days|I am agree|I am disagree|is depend|is consist|did not went|can able to)\b/gi,'ترکیب واژه‌ها و شکل اسم یا فعل را با یک مثال معتبر مقایسه کن.'],
  [/\b(the|is|to|of|a|are|was|and|or|it|will|have|with)\s+\1\b/gi,'بررسی کن که واژه سهواً تکرار نشده باشد.']
];

export function writingFeatures(text,prompt,task){
  const s=text.trim().replaceAll('’',"'");
  const items=words(s),n=Math.max(1,items.length);
  const lines=s.split(/\n+/).filter(l=>words(l).length>2);
  const sentences=s.split(/(?<=[.?!])\s+(?!\d)|\n+/).filter(t=>words(t).length);
  const lengths=sentences.map(t=>words(t).length);
  const types=new Set(items),promptWords=new Set(words(prompt));
  const candidates=[...new Set((s.match(/\b[a-z]{4,}\b/g)||[]).filter(w=>!promptWords.has(w)))];
  const unknown=candidates.filter(w=>!known(w));
  const alerts=patterns.flatMap(([regex,tip])=>[...s.matchAll(regex)].map(m=>[m[0],tip]));
  const punctuation=count(s,/[a-z][,.!?][A-Za-z]|[a-z] +[,.!?](?=\s)|[.!?]\s+[a-z]|\bi\b/g);
  const windows=[];
  for(let i=0;i+40<=n;i+=10)windows.push(new Set(items.slice(i,i+40)).size);
  const r=(re)=>count(s,re)/n;
  const grams=k=>new Set(items.slice(k-1).map((_,i)=>items.slice(i,i+k).join(' '))).size/Math.max(1,n-k+1);
  const lengthsOf=items.map(w=>w.length);
  const links=/\b(?:whereas|although|if|unless|since|because|while|which|when|whenever|that|despite|however|therefore|thus|hence|who|whose|whom|also|furthermore|additionally|consequently|moreover|nevertheless|yet|once|though|until|whether|rather|instead)\b/gi;
  const explicit=s.match(links)||[];
  const relative=n/(task===2?250:150);
  const signature=items.filter(w=>w.length>=4&&!promptWords.has(w));
  const counts=[
    task,relative,Math.min(1,relative),types.size,types.size/Math.sqrt(n),types.size/n,
    grams(2),grams(3),mean(windows),sd(windows),
    mean(lengthsOf),sd(lengthsOf),items.filter(w=>w.length>6).length/n,
    new Set(signature).size/n,signature.length/n,
    unknown.length/n,Math.min(8,unknown.length),alerts.length/n,punctuation/n,
    sentences.length,mean(lengths),sd(lengths),Math.max(0,...lengths),
    lengths.filter(n=>n<6||n>45).length/Math.max(1,lengths.length),
    lines.length,lines.filter(l=>words(l).length>=35).length,
    explicit.length/n,new Set(explicit.map(x=>x.toLowerCase())).size,
    r(/[,]/g),r(/[;:]/g),r(/\d+/g),r(/\b(?:a|an|the)\b/gi),
    r(/\b(?:and|but|or|so|also)\b/gi),r(/\b(?:in|on|for|with|from|by|of|to|at)\b/gi),
    r(/\b(?:I|my|you|your|we|our|me|us)\b/gi),r(/\b(?:is|are|was|were|be|been|am)\b/gi),
    r(/\b(?:has|have|had|will|would|must|could|can|should|shall|might|may)\b/gi),
    r(/\b\w+(?:tion|ment|ity|ance|ism|ness|able|ive|ise|ize|ous|al|ial)s?\b/gi),
    r(/\b\w+ly\b/gi),r(/\b\w+ed\b/gi),r(/\b\w+ing\b/gi),
    r(/\b(?:very|really|good|bad|lot|lots|many|much|always|every|things?|get|big|nice|just|more|some)\b/gi),
    r(/\b(?:is|are|was|were|be|been|being)\s+\w+(?:ed|en)\b/gi),
    r(/\b(?:at|to|by|from|than|of|over|around|about|nearly|approximately)\s+\d/gi),
    unknown.length/Math.max(1,candidates.length),count(s,/\b[a-z]+ [,.]/g)/n,
    (alerts.length+punctuation+unknown.length)*100/n
  ];
  return {values:counts,alerts,unknown,punctuation};
}
