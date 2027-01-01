import {units,roleMap,pathFor,training,sources,rubric} from '../site/security/course.mjs';

const lines=['# مهندسی امنیت و بک‌اند','[راهنمای اجرا](docs/security-engineering-fa.md) · [تمرین‌های کدنویسی](labs/security-lab/README.md)',
  'هر هفته درس را بخوان، تمرین را با دادهٔ ساختگی اجرا کن و انتظار و نتیجهٔ واقعی را ثبت کن. پاسخ‌نامه در انتهای دفتر است.'];
const list=items=>items.map((text,i)=>(i+1)+'. '+text).join('\n');
const reading=([title,url,focus])=>'- ['+title+']('+url+') — '+focus;
lines.push('## منابع مکمل',training.map(reading).join('\n'));
for(const u of units.values()){
  lines.push('## '+(u.week?'هفتهٔ '+u.week:'کارگاه '+u.id)+' · '+u.title,u.term,u.objective,...u.lesson,
    '### نمونهٔ حل‌شده',u.example,'### آزمایش','~~~text\n'+u.fixture+'\n~~~',list(u.steps),
    '**شاهد** '+u.evidence,'**تغییر شرط** '+u.transfer,'### خودآزمایی',u.question,list(u.options),
    u.sources.map(id=>reading(sources[id])).join('\n'));
}
lines.push('## پروژه‌های پایانی','برای هر مورد زیر ۲۰ امتیاز خودارزیابی در نظر بگیر. برای ارزیابی مستقل، خروجی و آزمون‌ها را به بازبین بده.',list(rubric));
for(const r of roleMap.values()){
  lines.push('### '+r.name,'['+r.fa+']('+r.url+') · '+r.signal,
    pathFor(r.id).map(u=>u.id).join(' → '),'**'+r.project+'**',r.brief,'#### تحویل',list(r.deliverables),
    '#### آزمون پذیرش',list(r.acceptance),r.change,'**مصاحبه** '+r.interview);
}
lines.push('## پاسخ‌نامه');
for(const u of units.values())lines.push('**'+u.title+'** · '+(u.correct+1)+' · '+u.why);
for(const r of roleMap.values())lines.push('**'+r.project+'** · '+r.review);
process.stdout.write(lines.join('\n\n')+'\n');
