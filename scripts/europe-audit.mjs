import {readFileSync} from 'node:fs';
import {profile13} from '../site/data/workshop/profile.mjs';
import {practice} from '../site/data/europe/practice.mjs';
import {launch} from '../site/data/europe/launch.mjs';
import {getSuite} from '../site/data/workshop/engine/registry.mjs';
import {stretch} from '../site/data/workshop/engine/stretch.mjs';
import {fieldwork} from '../site/data/workshop/fieldwork.mjs';
import {languages,method,flemish} from '../site/data/europe/languages.mjs';
import {levels} from '../site/data/europe/units.mjs';
import {words} from '../site/data/europe/words.mjs';
import {prompts,models} from '../site/data/europe/writing.mjs';
import {starters,dictation,firstDay,greetings} from '../site/data/europe/letters.mjs';
import {seminars} from '../site/data/europe/seminars.mjs';
import {question,solutions,synthesis,probes,reading} from '../site/data/europe/probes.mjs';
import {destinations,journey,checked} from '../site/data/europe/destinations.mjs';
import {bridges} from '../site/data/europe/bridges.mjs';
import {localDate,daysBetween} from '../site/data/calendar.mjs';

const finals=Object.assign({},...['assurance','delivery','platform'].map(name=>
  JSON.parse(readFileSync(new URL('../site/data/workshop/finals/'+name+'.json',import.meta.url),'utf8'))));
const links=rows=>rows.filter(Boolean).map(([label,url])=>'['+label+']('+url+')').join(' · ');
const matchCount=set=>Object.fromEntries(Object.entries(set).map(([id,list])=>[id,list.length]));
const courses=Object.entries(languages);
const out=['# Language and work · تمرین آفلاین','تاریخ بررسی راهنمای اشتغال '+checked,
  'هر هفته یک واحد را با شنیدن، بازگویی، متن تازه، گفت‌وگو، بازخورد و بازنویسی تمرین کن. عبارت را بپوشان و فردا دوباره بساز. پس از موفقیت در مرور، فاصله را از یک روز به ۳، ۷، ۱۴ و ۳۰ روز برسان. بعد از خطا فردا دوباره تمرین کن.',
  'در تکلیف مستقل، شنیدن، خواندن، گفت‌وگو، نوشتن و انتقال پیام را جدا بسنج. امتیاز ۰ انجام نشد، ۱ با کمک، ۲ مستقل با خطای جزئی، ۳ دقیق در موقعیت تازه. برای تمرین در هر مهارت دست‌کم ۲ و در مجموع حداقل ۱۲ از ۱۵ در دو نوبت با فاصلهٔ حداقل یک هفته هدف بگیر. مدرک رسمی نیاز به سنجش جداگانه دارد.',links(method)];
for(const [key,c] of courses){
  const a=starters[key];
  out.push('## '+c.name+' · '+c.native,c.region,'### '+a.name,dictation,a.alphabet,a.extra,a.ask,a.meaning,
    a.spelling,a.names,a.hint,c.sound,links([[a.name,a.source],c.input,c.more,c.model]),'### واژگان و عبارت‌ها',
    words[key].map(item=>'- '+item.hint+' — '+item.word).join('\n'));
  out.push('### شروع ۱۲ روزه','۳ دقیقه مرور، ۴ دقیقه شنیدن از هم‌تمرین، ۴ دقیقه نقش‌آفرینی و ۳ دقیقه بازسازی. برای مرور بعدی تاریخ و آخرین اشتباه را کنار هر روز بنویس.');
  for(const [n,d] of launch[key].entries())out.push('#### '+(n+1)+' · '+d.title,d.prompt,d.line,d.meaning,d.tip);
  const initial=firstDay.indexes.map(n=>words[key][n-1]);
  out.push('### '+firstDay.intro,firstDay.how,...greetings[key],firstDay.quiz,
    initial.map((item,i)=>(i+1)+'. '+item.hint).join('\n'),'کلید پاسخ',initial.map(i=>i.word).join(' · '));
  for(const [i,l] of levels.entries()){
    out.push('### '+l.name,l.goal,c.path[i],l.output);
    for(const item of c.lessons.filter(row=>row.level===l))out.push('#### '+item.n+' · '+item.title,
      item.listen,item.gap,item.task,item.change,'**پاسخ و تحلیل**',item.source,item.gloss,item.rule,
      '**مکالمه**',practice[key][item.n-1].cue,'پیش از مقایسه پاسخ بده. سپس یک جزئیات را عوض کن و دوباره پاسخ بده.',
      practice[key][item.n-1].answer,practice[key][item.n-1].tip);
    if(key==='nl')out.push('**هلندی بلژیک**',...flemish[i].slice(1));
    const w=prompts[i];
    out.push('#### کارگاه نوشتن · '+l.name+' · '+w.min+'–'+w.max+' واژه',w.task,
      'پیش از خواندن نمونه یک پیش‌نویس مستقل بنویس.',models[key][i],w.check,
      'بازخورد بگیر، متن را بازنویسی کن و دلیل یک اصلاح را بنویس.',w.change);
    out.push('#### سنجش '+l.name,question[i],probes[key][i]);
    if(i===4)out.push(reading[key],'دو منبع را مقایسه کن، هزینه و مسئول تصمیم را مشخص کن و یک نامهٔ ۲۵۰واژه‌ای بنویس.');
    out.push(l.exam,'بازآزمون · '+l.retest,'کلید شنیدار · '+(solutions[key][i]??synthesis));
  }
}
out.push('## پروندهٔ شغلی','اطلاعات آموزشی است. مسیر، حقوق و تاریخ اجرا را پیش از اقدام در منابع اصلی دوباره بررسی کن.');
for(const [title,task] of journey)out.push('### '+title,task);
for(const d of Object.values(destinations))out.push('### '+d.name,d.route,d.focus,...d.steps,d.question,d.challenge,d.key,links(d.links));
for(const t of Object.values({...bridges,...seminars,profile13})){
  out.push('## '+t.name,t.route,links(t.sources??[]));
  for(const [name,example,task,answer] of t.units)out.push('### '+name,example,task,'**Review after your attempt**',answer);
}
out.push('## Independent fieldwork','Record a prediction, run or trace it, change the case and compare with the review. Preserve independent evidence before opening the reference.');
for(const c of fieldwork)out.push('### '+c.title+' · '+c.id,c.brief,c.task,c.change,
  '**Integration project**', '`python3 labs/projects/run.py '+c.id+'`', '[Project setup and evidence](labs/projects/README.md)',
  '**Executable contract**',getSuite(c.id).contract,
  '`node labs/fieldwork/check.mjs --contract '+c.id+'`',
  'Implement the function in labs/fieldwork/student.mjs. Run `node labs/fieldwork/check.mjs --mine '+c.id+'`.',
  '**Independent challenge · day 7**',stretch[c.id],
  '**Day 30** · Have a peer change the input and reproduce the result from a clean copy. Record the first failure and your correction.',
  '**Review**',c.review,'[Source]('+c.source+')');
out.push('## Final projects','[Start here](labs/finals/README.md) · [Lead a team](labs/finals/leadership-fa.md) · [Rehearse a release](labs/finals/production-fa.md)');
for (const {id} of fieldwork){
  const {title,mission,deliverable,metric,handoff,incident,rollback,defense}=finals[id];
  out.push('### '+title+' · '+id,mission,'**Final deliverable**',deliverable,'**Acceptance metric**',metric,
    '**Handoff**',handoff,'**Incident**',incident,'**Recovery**',rollback,'**Defense**',defense,
    '`python3 labs/finals/run.py '+id+' --report tests.json`');
}
if(process.argv.includes('--book')) console.log(out.join('\n\n'));
else console.log(JSON.stringify({checked,ageDays:daysBetween(checked,localDate()),
  languages:courses.map(([id,c])=>({id,lessons:c.lessons.length,cards:words[id].length,assessments:probes[id].length,sources:[c.input,c.more,c.model].filter(Boolean)})),
  profile:profile13.units.length,fieldwork:fieldwork.length,dialogues:matchCount(practice),starts:matchCount(launch),
  writing:Object.fromEntries(courses.map(([id])=>[id,models[id].length])),
  alphabet:Object.fromEntries(courses.map(([id])=>[id,starters[id].source])),
  series:Object.fromEntries(Object.entries(seminars).map(([id,t])=>[id,{sessions:t.units.length,sources:t.sources}])),
  sources:method,destinations:Object.entries(destinations).map(([id,d])=>({id,sources:d.links})),
  bridges:Object.fromEntries(Object.entries(bridges).map(([id,t])=>[id,t.units.length]))},null,2));
