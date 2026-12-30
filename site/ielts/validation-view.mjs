import {action,block,card,el,en,fa,fold,link,row,screen,select} from '../extension/common.mjs';
import {clock,tracks} from './model.mjs';
import {forms} from './forms.mjs';
import {agreement,featureOrder} from './validation.mjs';
import {sampleProfiles,formProfile,additionalReading,referenceListening} from './form-profile.mjs';
import {pairedAudio} from './evidence-audio.mjs';
import {writingRows,previousWriting,extraWriting} from './evidence-writing.mjs';
import {speakingRows} from './evidence-speaking.mjs';
import {state} from './state.mjs';

const scoring='https://ielts.org/take-a-test/your-results/ielts-scoring-in-detail';
const design='https://ielts.org/organisations/ielts-for-organisations/how-we-develop-the-test';
const sample='https://ielts.org/take-a-test/booking-your-test/access-arrangements';
const research='https://ielts.org/cdn/Research/investigating-effect-of-interactive-videos-on-test-takers-performance-suvorov-et-al-june-2023.pdf';
const docs='https://github.com/Parsa-Emami/problem-solving-mastery/blob/main/docs/ielts-';
const fmt=n=>n===null?'—':fa(+n.toFixed(2));
const ratio=(n,total)=>fa(n)+' از '+fa(total);
const caption=(s,c='muted')=>Object.assign(el('p',s,c),{dir:'rtl'});
const source=(label,href)=>Object.assign(link(label,href),{target:'_blank',rel:'noopener noreferrer'});
const metric=(label,value)=>block('div','audit-count',el('b',value),el('small',label));
function table(label,columns,rows){
  const head=block('tr','',...columns.map(name=>Object.assign(el('th',name),{scope:'col'})));
  const body=rows.map(values=>block('tr','',...values.map((value,i)=>{
    const cell=i===0?Object.assign(el('th'),{scope:'row'}):el('td');
    cell.append(value);
    return cell;
  })));
  const panel=block('div','table-wrap',block('table','',el('caption',label),block('thead','',head),block('tbody','',...body)));
  panel.tabIndex=0;
  panel.setAttribute('role','region');
  panel.setAttribute('aria-label',label);
  return panel;
}
function writing(){
  const matched=writingRows.filter(r=>!r.approximate);
  const primary=agreement(matched),all=agreement(writingRows);
  const omitted=all.total-primary.total;
  const separate=agreement(extraWriting),joint=agreement([...matched,...extraWriting]);
  const oldExtra=agreement(extraWriting.map(r=>({...r,score:r.before})));
  const prior=agreement(writingRows.map((r,i)=>({...r,score:previousWriting[i]})).filter(r=>!r.approximate));
  const panel=card(el('h2','Writing · مقایسه با نمرهٔ ممتحن'),
    caption('هر ردیف یک تکلیف واقعی است. نمرهٔ ممتحن برای همان تکلیف با شاخص محلی مقایسه شده است. این مقایسه دقت نمرهٔ ترکیبی دو تکلیف را نشان نمی‌دهد.'),
    block('div','quad',metric('تکلیف قابل مقایسه',ratio(primary.scored,primary.total)),
      metric('میانگین قدر مطلق اختلاف',fmt(primary.mae)),metric('فاصلهٔ حداکثر نیم نمره',ratio(primary.withinHalf,primary.scored)),
      metric('بیشترین اختلاف',fmt(primary.max))),
    caption('با همان رونویسی‌ها، میانگین قدر مطلق خطای نسخهٔ قبلی '+fmt(prior.mae)+' بود. در نسخهٔ جدید این عدد به '+fmt(primary.mae)+' رسیده است. هدف کمتر از ۰٫۵ است. تغییر شیوهٔ خواندن دست‌خط می‌تواند نتیجه را عوض کند.'),
    caption('در '+fa(primary.high)+' مورد شاخص محلی بالاتر از ممتحن، در '+fa(primary.low)+' مورد پایین‌تر و در '+fa(primary.exact)+' مورد برابر بود. میانگین اختلاف جهت‌دار (محلی منهای ممتحن) '+fmt(primary.bias)+' است. از این عدد برای جابه‌جایی نمرهٔ خودت استفاده نکن.','warn'));
  const groups=[];
  for(const track of Object.keys(tracks))for(const task of [1,2]){
    const g=agreement(matched.filter(r=>r.track===track&&r.task===task));
    groups.push([en(tracks[track]+' · Task '+task),ratio(g.scored,g.total),fmt(g.mae),fmt(g.bias),fmt(g.rmse)]);
  }
  panel.append(fold('تفکیک خطا بر اساس مسیر و تکلیف',
    table('فقط نمونه‌های دارای صورت سؤال قابل تطبیق',['تکلیف','دارای شاخص','خطای مطلق میانگین','میانگین اختلاف','ریشهٔ میانگین مربع خطا'],groups),
    caption('«—» یعنی دادهٔ قابل مقایسه وجود ندارد. شاخص‌های صادرنشده در محاسبهٔ خطا وارد نمی‌شوند. چند پاسخ به یک سؤال وابسته‌اند و تعمیم این اعداد به همهٔ داوطلبان معتبر نیست.')));
  if(omitted)panel.append(caption('در '+fa(omitted)+' نمونه صورت اصلی سؤال در فایل پاسخ نبود. فقط برای بررسی حساسیت، با شرح تقریبی موضوع هم آزمایش شدند. با احتساب آن‌ها میانگین قدر مطلق اختلاف '+fmt(all.mae)+' است. این نمونه‌ها از نتیجهٔ اصلی کنار گذاشته شدند.'));
  panel.append(fold('مشاهدهٔ تک‌تک نوشته‌ها و منبع نمره',
    table('نمرات منتشرشده برای هر پاسخ و خروجی برنامه',['منبع','تکلیف','ممتحن','قبلی','جدید','اختلاف'],writingRows.map((r,i)=>[
      source(r.id+' · '+r.source,r.url),en(tracks[r.track]+' · '+r.task+(r.approximate?' *':'')),fmt(r.reference),fmt(previousWriting[i]),fmt(r.score),fmt(r.score===null?null:r.score-r.reference)])),
    caption('ستاره نشان‌دهندهٔ صورت تقریبی سؤال است. برای دیدن متن اصلی، لینک منبع را باز کن. بازخوانی دست‌خط و تبدیل تصویر به داده ممکن است خطا داشته باشد.')),
    el('h3','آزمون جداگانه با پنج نوشتهٔ دیگر'),
    caption('پس از نهایی شدن مدل، پنج پاسخ به سه پرسش دیگر را سنجیدیم. میانگین خطای مطلق از '+fmt(oldExtra.mae)+' به '+fmt(separate.mae)+' رسید. '+ratio(separate.withinHalf,separate.scored)+' پاسخ حداکثر نیم نمره با ممتحن فاصله داشت. این تعداد برای برآورد دقت مدل روی نوشته‌های تازه کافی نیست.'),
    caption('در مجموع '+fa(joint.scored)+' پاسخ با سؤال مشخص، میانگین خطای مطلق '+fmt(joint.mae)+' بود. هدف خطای کمتر از نیم نمره محقق نشد. نمونه‌های قبلی در بررسی مدل استفاده شده‌اند.','warn'),
    fold('نتایج پنج نوشتهٔ جداگانه',
      table('پنج نمونهٔ جدید با نمرهٔ ممتحن',['منبع','تکلیف','ممتحن','قبلی','جدید','اختلاف'],extraWriting.map(r=>[
        source(r.id,r.url),en(tracks[r.track]+' · '+r.task),fmt(r.reference),fmt(r.before),fmt(r.score),fmt(r.score===null?null:r.score-r.reference)])),
      source('منابع و روش بررسی پنج نمونه',docs+'writing-extra.md')),
    source('روش ارزیابی و بازتولید Writing',docs+'writing-validation.md'));
  return panel;
}
function recordings(){
  const practice=pairedAudio.filter(r=>r.origin==='practice');
  const before=agreement(practice.map(r=>({...r,score:r.before})));
  const after=agreement(practice);
  const verified=pairedAudio.filter(r=>r.origin==='examiner');
  const origin={examiner:'IELTS',practice:'تمرینی'};
  return card(el('h2','Speaking · صدای واقعی و نمرهٔ مرجع'),
    caption('صدای دو گوینده را با متن و نمرهٔ منتشرشده در IELTS.org و آرشیو IELTS China تطبیق دادیم. شاخص محلی فقط برای پاسخ‌های انتخابی بخش سوم است. مرجع به کل مصاحبه مربوط است.'),
    ...verified.map(r=>block('div','quad',metric(r.id+' · نمرهٔ رسمی',fmt(r.reference)),metric('شاخص همین قطعه',fmt(r.score)),
      metric('اختلاف',fmt(r.score-r.reference)),metric('مدت گفتار انتخاب‌شده',clock(r.seconds)))),
    caption('با دو قطعه نمی‌شود دقت نمرهٔ کل یا تلفظ را تعیین کرد. برای هیچ‌یک نمرهٔ تلفظ جداگانه نداریم.','warn'),
    caption('هشت نمونهٔ تمرینی دیگر در اصلاح قواعد استفاده شدند. روی این هشت مورد، میانگین اختلاف مطلق با برچسب دانشگاه از '+fmt(before.mae)+' به '+fmt(after.mae)+' رسید. این نتیجه ارزیابی مستقل با نمرات رسمی نیست.'),
    fold('مقایسهٔ ده ضبط بر اساس منبع',
      table('نمرهٔ مرجع و شاخص همان قطعه',['نمونه','منبع','بخش','ثانیه','مرجع','قبلی','جدید'],
        pairedAudio.map(r=>[en(r.id),origin[r.origin],fa(r.part),fa(r.seconds),fmt(r.reference),fmt(r.before),fmt(r.score)])),
      caption('سؤال‌های ممتحن و هم‌پوشانی‌های اصلی حذف شده‌اند. حذف زمان تعویض نوبت روی سنجش مکث و سرعت اثر دارد. تأییدهای کوتاه ممتحن ممکن است باقی مانده باشند.')),
    source('منبع ضبط‌ها و نحوهٔ تطبیق هر نوبت',docs+'audio-sources.md'),
    el('h3','تلفظ در تمرین روخوانی'),
    caption('روی ۲٬۵۰۰ ضبط آزمون از ۱۲۵ گوینده، خطای میانگین مطلق نسبت به نظر متخصصان از ۱۰ برای دقت تلفظ ۰٫۸۹، روانی ۰٫۷۶ و آهنگ گفتار ۰٫۷۸ بود. این داده‌ها متعلق به روخوانی انگلیسی گویشوران ماندارین است.'),
    caption('در ۶۸۳ جمله که دست‌کم یک واژه با امتیاز ۵ از ۱۰ یا پایین‌تر داشتند، واژهٔ پیشنهادی برای مرور در ۴۶۴ مورد در همین بازه بود. مدل قبلی ۴۰۹ مورد را تشخیص داد. هیچ امتیازی از این بخش به مصاحبه اضافه نمی‌شود.'),
    row(action('تمرین روخوانی','#pronunciation'),source('روش ارزیابی تلفظ',docs+'pronunciation.md')));
}
function speaking(){
  const total=agreement(speakingRows);
  const rows=['vocabulary','grammar'].map((key,i)=>{
    const r=featureOrder(speakingRows,key);
    return [i?'دستور زبان':'واژگان',fa(r.ordered),fa(r.same),fa(r.reversed)];
  });
  return card(el('h2','Speaking · مقایسهٔ متن گفتار'),
    caption('برای '+fa(total.total)+' قطعه از مصاحبه‌های رسمی، متن داوطلب از سؤال ممتحن جدا شد. نمرهٔ مرجع برای کل مصاحبه است. برای واژگان و دستور زبان نمرهٔ عددی جداگانه منتشر نشده است.'),
    caption('در این آزمایش فقط متن وارد شد و برای هیچ قطعه‌ای امتیاز ترکیبی محاسبه نشد. بخش صوتی S02 که جداگانه بررسی شد کوتاه‌تر از متن کامل این فهرست است.'),
    fold('آیا شاخص‌های متنی ترتیب داوطلبان را حفظ می‌کنند؟',
      caption('هر جفت با نمرهٔ کل متفاوت را یک بار مقایسه کردیم. «همسو» یعنی شاخص متنی بالاتر برای فرد دارای نمرهٔ کل بالاتر. این مقایسهٔ اکتشافی جایگزین سنجش دقت آن معیار نیست. جفت‌ها مستقل نیستند.'),
      table('ترتیب شاخص‌های متن در برابر نمرهٔ کل',['شاخص','همسو','برابر','معکوس'],rows)),
    fold('مشاهدهٔ همهٔ نمونه‌های Speaking',
      table('نمرهٔ کل رسمی و دو شاخص محلی متن',['نمونه','بخش','نمرهٔ کل','واژگان','دستور زبان'],speakingRows.map(r=>[r.id,fa(r.part),fmt(r.reference),fmt(r.vocabulary),fmt(r.grammar)])),
      source('ویدیو، متن و نظر ممتحن به ترتیب صفحهٔ رسمی',speakingRows[0].url)),
    source('روش ارزیابی و محدودیت‌های Speaking',docs+'speaking-validation.md'));
}
function profiles(){
  const box=card(el('h2','مقایسهٔ چهار ماک با نمونهٔ رسمی'));
  const bar=row(),content=block('div','stack');
  const distribution=(name,parts)=>[en(name),...parts.map(fa),fa(parts.reduce((sum,n)=>sum+n,0))];
  const track=select(bar,'مسیر مقایسه',Object.entries(tracks),state.track,render);
  content.setAttribute('aria-live','polite');
  function render(){
    const key=track.value;
    const sampleReading=sampleProfiles[key];
    const independent=additionalReading[key];
    const profiles=forms.map(f=>formProfile(f,key));
    const count=t=>[t.judgement,t.selection,t.response].map(fa).join(' / ');
    const cards=profiles.map(({id,reading:r,listening:l,writing:w,speaking:s,aligned},i)=>{
      const f=forms[i];
      const initial=formProfile({...f,listening:f.firstRelease,academic:f.firstAcademic},key);
      const prior=initial.reading.words;
      const difference=r.deltaWords;
      const comparison=!difference?'برابر با نمونه':fa(Math.abs(difference))+' واژه '+(difference<0?'کمتر':'بیشتر')+' از نمونه';
      return card(Object.assign(el('h3',f.title,'eyebrow'),{lang:'en',dir:'ltr'}),
        caption('ریدینگ · '+fa(r.words)+' واژه، '+comparison),
        caption('شنیداری · '+clock(l.audioSeconds)+' صدای ضبط‌شده با میانگین تقریبی '+fa(l.wpm)+' واژه در دقیقه'),
        fold('جزئیات فرم '+id.toUpperCase(),
          caption('تعداد سؤال‌های انتخابی شنیداری از '+fa(initial.listening.types.selection)+' به '+fa(l.types.selection)+' رسید. '+fa(l.types.response)+' سؤال نیاز به نوشتن پاسخ دارد. زمان کل با فرصت مرور '+fa(l.seconds/60)+' دقیقه است.'),
          caption('سرعت گفتار در چهار بخش به ترتیب '+l.partWpm.map(fa).join('، ')+' واژه در دقیقه است.'),
          caption((prior!==r.words?'طول قبلی متن‌ها '+fa(prior)+' واژه بود. ':'')+'تعداد واژه‌های سه بخش '+r.sectionWords.map(fa).join('، ')+' است.'),
          caption('نوشتن · '+fa(w.tasks)+' تکلیف در '+fa(w.minutes)+' دقیقه با حداقل '+w.minimumWords.map(fa).join(' و ')+' واژه'),
          caption('گفتار · '+fa(s.parts)+' بخش در '+fa(s.minutes)+' دقیقهٔ تمرینی'),
          caption(aligned?'ساختار هر چهار مهارت با معیارهای بررسی‌شده سازگار است.':'یک کنترل ساختاری برقرار نیست.','muted')),
        action('ورود به فرم '+id.toUpperCase(),'#test/'+id+'/'+key+'/listening'));
    });
    content.replaceChildren(
      caption('مرجع، یک مجموعهٔ رسمی با چاپ درشت است. در آن متن‌های خواندن روی هم '+fa(sampleReading.words)+' واژه و شنیداری '+fa(sampleProfiles.listening.types.selection)+' پاسخ انتخابی دارد. تفاوت تعداد واژه‌ها، قالب پاسخ و سرعت گفتار بار تمرین را نشان می‌دهد. سختی سؤال را نمی‌توان از این اعداد به‌تنهایی تعیین کرد.'),
      ...(independent?[caption('در یک آزمون تمرینی دیگر از IDP مجموع طول متن‌ها '+fa(independent.words)+' واژه است. اختلاف چهار ماک با این نمونه از '+fa(Math.min(...profiles.map(f=>f.reading.words))-independent.words)+' تا '+fa(Math.max(...profiles.map(f=>f.reading.words))-independent.words)+' واژه است. هر چهار فرم بین دو نمونه قرار دارند.'),
        source('آزمون دوم Reading از IDP',independent.url)]:[]),
      block('div','pair',...cards),
      fold('توزیع سؤال‌های انتخابی Listening',
        caption('دو آزمون واقعی که از چرخهٔ اجرا خارج شده‌اند هم بررسی شدند. در هر سه مرجع، بخش اول به نوشتن پاسخ نیاز داشت. تعداد انتخاب‌ها در بخش‌های دیگر فرق می‌کند.'),
        table('پاسخ انتخابی از ده سؤال هر بخش',['فرم','بخش ۱','بخش ۲','بخش ۳','بخش ۴','مجموع'],[
          ...referenceListening.map(r=>distribution(r.name,r.selection)),
          ...profiles.map(f=>distribution('Mock '+f.id.toUpperCase(),f.listening.selection))]),
        caption('در پژوهش آیلتس میانگین خام دو گروه روی نسخه‌های صرفاً صوتی به‌ترتیب ۳۲٫۵ و ۳۰٫۲ از ۴۰ بود. این دو گروه ماک‌های این دوره را نداده‌اند. از این اعداد نمی‌توان برای تنظیم نمرهٔ تو استفاده کرد.'),
        source('پژوهش آیلتس، جدول ۳ و پیوست اول',research+'#page=18')),
      fold('ترکیب سؤال‌های Reading',
        caption('تعداد سؤال‌ها به ترتیب قضاوت دربارهٔ متن، انتخاب یا تطبیق، و نوشتن پاسخ است.'),
        en('IELTS · Large print   '+count(sampleReading.types)),
        ...(independent?[en('IDP   '+count(independent.types))]:[]),
        ...profiles.map(({id,reading})=>en(id.toUpperCase()+'   '+count(reading.types)))));
  }
  render();
  box.append(bar,content,row(source('نمونهٔ رسمی',sample),source('جزئیات اندازه‌گیری',docs+'form-profile.md')));
  return box;
}

export function validationPage(){
  screen('validation','اعتبارسنجی و سطح ماک‌ها',
    row(action('ماک‌ها','#mocks'),action('کارنامه','#progress'),action('مربی من','#coach')),
    el('h1','اعتبارسنجی و سطح ماک‌ها'),
    caption('۳۰ دسامبر ۲۰۲۶ · مدل متن با داده‌های عمومی توسعه یافت. نمونه‌های رسمی نوشتن وارد آموزش مدل پایه نشدند. برای برآورد اختلاف سختی با آزمون اصلی هنوز دادهٔ عملکرد داوطلبان مشترک در دسترس نیست.','notice'),
    writing(),recordings(),speaking(),profiles(),
    row(source('نحوهٔ محاسبهٔ نمره‌ها در IELTS',scoring),source('روش رسمی پیش‌آزمون و هم‌ترازسازی',design)));
}
