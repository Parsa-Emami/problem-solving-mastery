import {partsFor} from './editions.mjs';
import {drills} from './coach-drills.mjs';
import {grade,normalize,skills,delay,recentBands} from './model.mjs';
import {assessWriting} from './writing-feedback.mjs';
import {assessSpeaking} from './speaking-feedback.mjs';

const fa=n=>n.toLocaleString('fa-IR');
const add=(day,n)=>new Date(Date.parse(day)+86400000*n).toISOString().slice(0,10);
const byId=new Map(drills.map(topic=>[topic.id,topic]));
export const topicsFor=(skill,track)=>drills.filter(t=>t.skill===skill&&(!t.track||t.track===track));
export const eligible=(previous,today)=>!previous||Boolean(previous.due&&previous.due<=today&&previous.last<today);
// Before a review is due, practise the last item again without exposing
// the next item. When all variants have been seen, label repeated content.
export function itemAt(topic,previous,today){
  const offset=(previous?.attempts||0)-(eligible(previous,today)?0:1);
  return topic.items[offset%topic.items.length];
}

// A topic advances at most once per scheduled date. Re-opening a card can never
// convert an earlier miss/guess to a successful recall on the same day.
export function mark(topic,previous,today,answer,confidence){
  const item=itemAt(topic,previous,today);
  if(!['sure','guess'].includes(confidence)) return null;
  let ok,key;
  if(item.options){
    if(!Number.isInteger(answer)||!item.options[answer]) return null;
    key=item.options[item.key];
    ok=answer===item.key;
  }else{
    if(typeof answer!=='string'||!answer.trim()) return null;
    key=item.accepted.join(' / ');
    ok=item.accepted.some(s=>normalize(s)===normalize(answer));
  }
  const tracked=eligible(previous,today);
  const outcome=ok?(confidence==='sure'?'recalled':'guess'):(confidence==='sure'?'surprise':'miss');
  const stage=outcome==='recalled'?(previous?.stage||0)+1:0;
  const entry=tracked?{
    attempts:(previous?.attempts||0)+1,correct:(previous?.correct||0)+Number(ok),
    last:today,stage,outcome,due:stage<delay.length?add(today,delay[stage]):null
  }:previous;
  return {tracked,entry,ok,outcome,key};
}

function category(skill,q){
  if(skill==='listening') return q.options?'purpose':/NUMBER|DIGIT/i.test(q.prompt)?'number':'detail';
  if(q.options?.includes('TRUE')) return 'facts';
  if(q.options?.includes('YES')) return 'claims';
  return q.options?'main':'summary';
}

// Group attempted errors. Empty items indicate missing evidence, not a wrong
// inference or a vocabulary gap. Never reveal keys or inspect active answers.
function objective(record,form){
  const {skill,track,answers}=record;
  if(skill==='listening'&&record.programme!==2) return null;
  const {sections,empty,total}=grade(partsFor(form,record),answers);
  const seen=new Map();
  for(const section of sections) for(const {q,value,ok} of section.items){
    if(!value.trim()) continue;
    const id=category(skill,q);
    if(!seen.has(id)) seen.set(id,{id,marked:0,missed:0});
    const group=seen.get(id);
    group.marked++;
    if(!ok) group.missed++;
  }
  const ranked=[...seen.values()].filter(g=>g.missed).sort((a,b)=>b.missed-a.missed||a.marked-b.marked);
  const prefix=empty?fa(empty)+' سؤال بی‌پاسخ بود. ':'';
  if(!ranked.length) return {reasons:[prefix+(empty===total?'هنوز برای تشخیص یک الگوی خطا پاسخی ندارم.':'بین پاسخ‌های ثبت‌شده خطایی پیدا نشد. این بار روی نمونهٔ دیگری کار کن.')],targets:[]};
  return {targets:ranked.map(g=>g.id),reasons:ranked.map(({id,marked,missed},i)=>
    (i?'':prefix)+byId.get(id).title+'، '+fa(missed)+' خطا از '+fa(marked)+' پاسخ ثبت‌شده در این گروه. این گروه‌بندی فقط قالب سؤال را نشان می‌دهد.')};
}

// Compare like indicators only within a task. Task 2 gets first consideration
// when equally weak. A missing score never becomes evidence of low proficiency.
function productive(record,form){
  const {track,skill}=record;
  const signals=[];
  if(skill==='writing'){
    const [task1,task2]=record.answers;
    const {tasks}=assessWriting({track,task1,task2,prompts:[form.writing[track],form.writing.task2]});
    for(const i of [1,0]){
      const ids=[i?'argument':track==='general'?'letter':'report','cohesion','precision','editing'];
      tasks[i].criteria.forEach((criterion,j)=>{
        if(Number.isFinite(criterion.score)) signals.push({id:ids[j],part:'Task '+(i+1),criterion});
      });
    }
  }else{
    for(const [part,sample] of Object.entries(record.spoken||{})){
      if(!sample?.transcript||!form.speaking[part-1]) continue;
      const report=assessSpeaking({part:+part,transcript:sample.transcript,audio:sample.metrics,prompt:form.speaking[part-1]});
      report.criteria.slice(0,3).forEach((criterion,j)=>{
        if(Number.isFinite(criterion.score)) signals.push({id:['flow','paraphrase','timeline'][j],part:'Part '+part,criterion});
      });
    }
  }
  signals.sort((a,b)=>a.criterion.score-b.criterion.score);
  const unique=signals.filter((s,i)=>signals.findIndex(other=>other.id===s.id)===i);
  if(!unique.length) return {
    targets:[],reasons:[skill==='speaking'?
      'برای انتخاب هدف از روی مصاحبه، متن بازبینی‌شده را در کارنامه ثبت کن. برای سنجش مکث‌ها صدا هم لازم است.':
      'هنوز نوشتهٔ کافی برای پیشنهاد مبتنی بر معیارها ندارم. یک تکلیف کامل بنویس و نتیجه را دوباره بررسی کن.']
  };
  return {targets:unique.map(s=>s.id),reasons:unique.map(({part,criterion:c})=>
    part+' · '+c.title+' · شاخص محلی '+fa(c.score)+' از ۹\n'+c.actions[0])};
}

export function evidence(record,forms){
  const form=forms.find(f=>f.id===record?.form);
  if(!form||!Array.isArray(record.answers)||!Object.hasOwn(skills,record.skill)||!['academic','general'].includes(record.track)) return null;
  const report=['listening','reading'].includes(record.skill)?objective(record,form):productive(record,form);
  return report&&{...report,id:record.id,form:form.id.toUpperCase(),date:record.date,skill:record.skill,track:record.track};
}
const sameTrack=(r,track)=>r.track===track||['listening','speaking'].includes(r.skill);
const dueFirst=(a,b)=>a.entry.due.localeCompare(b.entry.due)||
  Number(b.entry.outcome==='surprise')-Number(a.entry.outcome==='surprise')||a.entry.stage-b.entry.stage;

function focus(skill,state,forms,today,minimum){
  const data=state.coach||{};
  const topics=topicsFor(skill,state.track);
  const choices=topics.map(topic=>({topic,entry:data[topic.id]}));
  const due=choices.filter(c=>c.entry&&eligible(c.entry,today)).sort(dueFirst);
  const entry=state.history.find(r=>r.skill===skill&&sameTrack(r,state.track)&&(skill!=='listening'||r.programme===2));
  const signal=evidence(entry,forms);
  const fresh=choices.filter(c=>!c.entry);
  const target=signal?.targets.find(id=>fresh.some(c=>c.topic.id===id));
  const attempts=choices.reduce((n,c)=>n+(c.entry?.attempts||0),0);
  const correct=choices.reduce((n,c)=>n+(c.entry?.correct||0),0);
  const finished=choices.filter(c=>c.entry&&!c.entry.due).length;
  let candidate,reason,priority;
  if(due.length){
    candidate=due[0];
    const last={surprise:'پاسخ قبلی اشتباه بود و به آن اطمینان داشتی.',guess:'پاسخ قبلی با تردید درست بود.',miss:'پاسخ قبلی اشتباه بود.',recalled:'زمان یادآوری دوباره رسیده است.'};
    reason=last[candidate.entry.outcome]+' موعد تمرین '+candidate.entry.due+' است.';
    priority=3;
  }else if(target){
    candidate=fresh.find(c=>c.topic.id===target);
    reason='فرم '+signal.form+' · '+signal.date+'\n'+signal.reasons[signal.targets.indexOf(target)];
    priority=2;
  }else{
    candidate=fresh[0];
    reason=candidate?(attempts?'یک موضوع تمرین‌نشده را امتحان کن.':'یک بررسی کوتاه انجام بده تا برای این مهارت شاهدی داشته باشی.'):
      finished===choices.length?'چرخهٔ مرور کامل شد. عملکردت را روی یک نمونهٔ مستقل بسنج.':'تا موعد بعدی، نتیجهٔ تازه را با یک تمرین مستقل بررسی کن.';
    priority=candidate?1:0;
  }
  const future=choices.map(c=>c.entry?.due).filter(d=>d&&d>today).sort()[0];
  return {skill,topics,candidate,priority,minimum,reason,signal,attempts,correct,due:due.length,finished,future};
}

export function agenda(state,forms,today,now=Date.now()){
  const {summary}=recentBands(state.bands,state.track);
  const rows=summary.map(({skill,minimum})=>focus(skill,state,forms,today,minimum));
  // A timed section remains live when the learner changes the dashboard
  // track. An expired section or free practice must not hide a ticking clock.
  const pending=Object.values(state.active).filter(r=>Object.hasOwn(skills,r.skill)&&(r.timed||sameTrack(r,state.track)));
  const urgency=r=>!r.timed?2:r.deadline>now?0:1;
  const active=pending.sort((a,b)=>urgency(a)-urgency(b)||(a.deadline??Infinity)-(b.deadline??Infinity))[0];
  const reviews=Object.values(state.reviews).filter(v=>v.due&&v.due<=today).length;
  const [first]=[...rows].sort((a,b)=>{
    if(a.priority!==b.priority) return b.priority-a.priority;
    if(a.priority===3) return dueFirst(a.candidate,b.candidate);
    return (a.minimum??10)-(b.minimum??10)||a.attempts-b.attempts;
  });
  return {rows,active,reviews,first:first.priority?first:null};
}
