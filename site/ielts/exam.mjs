import {markContext} from './mark-context.mjs';
import {partsFor,edition,priorEdition} from './editions.mjs';
import {el,p,en,block,button,card,grid,row,action,submit,note,select,screen,fold,fa,day,field,link} from '../extension/common.mjs';
import {programme,currentEvent,prepareSession,stopSession,runSession,playing} from './listening-session.mjs';
import {lessons} from './lessons.mjs';
import {forms} from './forms.mjs';
import {skills,tracks,minutes,words,clock,optionValue,grade,rubric,repairPlan} from './model.mjs';
import {state,save,schedule} from './state.mjs';
import {writingReport,speakingReport,disposeFeedback} from './feedback.mjs';
import {speaker,silence,recorder,humanPlayer} from './sound.mjs';

const sectionKey = ({form,track,skill})=>[form,track,skill].join('/');
const testUrl = record => '#test/'+sectionKey(record);
const title = r => r.form.toUpperCase()+' · '+tracks[r.track]+' · '+skills[r.skill]+(archived(r)?' · نسخهٔ قبلی':priorEdition(r)?' · سری اولیهٔ پرسش‌ها':'');
const lookup = r => forms.find(f=>f.id===r.form);
const archived = r => r.skill==='listening' && r.id && !r.programme;
const parts = r => partsFor(lookup(r),r);
const objective = r => ['reading','listening'].includes(r.skill);
let interval,recordingFor;
const clips=new Map();
export function leaveExam(page,id) {
  disposeFeedback();
  stopSession();
  if(page!=='result'||id!==recordingFor){
    clips.clear();
    recordingFor=null;
  }
}
export function cleanup(){clearInterval(interval);}

function attemptLink(record) {
  const url='#result/'+record.id;
  const outcome=objective(record)?grade(parts(record),record.answers).correct+'/40':'بازبینی کیفی';
  return action(title(record)+' · '+outcome+' · '+record.date,url);
}
export function historyList() {
  const list=card(el('h2','کارنامهٔ ماک‌های محلی'),
    p('تلاش مجدد روی همان فرم تمرین حافظه است. برای مقایسه یک فرم ناآشنا با شرایط یکسان انتخاب کن.','muted'));
  if(!state.history.length) list.append(action('شروع ماک','#mocks'));
  else list.append(grid(...state.history.map(attemptLink)));
  return list;
}

export function mocks() {
  const chooser=row();
  select(chooser,'مسیر ماک',Object.entries(tracks),state.track,t=>{state.track=t;save();mocks();});
  const weeks={a:1,b:11,c:4,d:9};
  const cards = forms.map(f=>{
    const accents=[...new Set(f.listening.map(part=>part.audio.accent).filter(a=>a!=='Not documented'))];
    const item=card(el('h2',f.title),p('هفتهٔ '+fa(weeks[f.id])+' · چهار ضبط انسانی'),en(accents.join(' · '),'muted'));
    for(const [skill,label] of Object.entries(skills)) {
      const record={form:f.id,track:state.track,skill};
      const active=state.active[sectionKey(record)];
      const previous=state.history.find(h=>!priorEdition(h)&&sectionKey(h)===sectionKey(record));
      const revised=state.history.some(h=>!archived(h)&&priorEdition(h)&&sectionKey(h)===sectionKey(record));
      const seen=state.history.some(h=>!archived(h)&&h.form===f.id&&h.skill===skill&&skill!=='reading');
      const text=label+' · '+fa(minutes[skill])+' دقیقه';
      item.append(row(action(text,testUrl(record),!!active),
        el('small',active?'ادامهٔ تلاش':previous?'انجام شد':revised?'نسخهٔ قبلی را انجام داده‌ای':seen?'محتوای مشترک قبلاً دیده شده':'')));
    }
    return item;
  });
  const running=Object.values(state.active);
  screen('mocks','ماک‌های آیلتس',el('h1','ماک‌های چهارمهارتی'),
    p('برای تمرین پیوسته Listening، Reading و Writing را به‌ترتیب و بدون استراحت انجام بده. Speaking را با هم‌تمرینی اجرا کن. زمان هر بخش با شروع همان بخش فعال می‌شود.'),
    p('در هر فرم، دو گفت‌وگو و دو تک‌گویی با صدای انسانی داری. ضبط‌ها از مکالمه‌های طبیعی و متن‌های غیرداستانی هستند. موضوع و دشواری آن‌ها با آزمون رسمی یکسان‌سازی نشده است. Listening، مقاله و Speaking بین دو مسیر همان فرم مشترک‌اند.','notice'),
    row(action('مقایسهٔ سطح چهار ماک','#validation'),action('تمرین کوتاه پیش از ماک','#coach'),action('سنجش تلفظ و آهنگ خواندن','#pronunciation'),action('منابع رسمی','#sources')),
    chooser,...(running.length?[card(el('h2','تلاش‌های باز'),row(...running.map(r=>action(title(r),testUrl(r)))) )]:[]),
    block('div','pair',...cards),historyList(),action('ماک رسمی با صدای واقعی','#sources'));
}

// Keep the timer against an absolute deadline, even after a reload or sleeping tab.
function close(record,expired=false) {
  if(!state.active[sectionKey(record)]) return;
  cleanup();
  delete state.active[sectionKey(record)];
  record.date=day();
  record.expired=expired;
  record.elapsed=Math.min(Date.now()-record.started,minutes[record.skill]*60000);
  state.history.unshift(record);
  save();
}

function promptText(text) {
  const [intro,...lines]=text.split('\n').filter(Boolean);
  if(!lines.length || !lines.every(line=>line.includes('|'))) return en(text);
  const table=el('table');
  table.dir='ltr';table.lang='en';
  table.setAttribute('aria-label','Task 1 data');
  lines.forEach((line,i)=>{
    const tr=el('tr');
    line.split('|').forEach((value,j)=>{
      const cell=el(i&&j?'td':'th',value.trim());
      if(!i||!j) cell.scope=i?'row':'col';
      tr.append(cell);
    });
    table.append(tr);
  });
  const scroll=block('div','table-wrap',table);
  scroll.dir='ltr';
  scroll.tabIndex=0;
  scroll.setAttribute('role','region');
  scroll.setAttribute('aria-label','Task 1 table');
  return block('div','stack',en(intro),scroll);
}

function prompts(record) {
  const f=lookup(record);
  return record.skill==='speaking'? f.speaking : [f.writing[record.track],f.writing.task2];
}

function writingOrSpeaking(record,update,finish) {
  const speaking=record.skill==='speaking';
  const sections=prompts(record).map((prompt,i)=>{
    const target=i===0?150:250;
    const part=card(el('h2',(speaking?'Part ':'Task ')+(i+1)),promptText(prompt));
    const count=p('','muted');
    const draw=value=>{count.textContent=fa(words(value))+' / '+fa(target)+' واژهٔ تقریبی';};
    note(part,speaking?'یادداشت اختیاری بخش '+fa(i+1):'پاسخ انگلیسی تکلیف '+fa(i+1),record.answers[i],v=>{
      update(i,v);
      if(!speaking) draw(v);
    },{rows:speaking?2:12,dir:'ltr',lang:'en',spellcheck:false,autocapitalize:'off',autocomplete:'off',maxLength:10000});
    if(!speaking){draw(record.answers[i]||'');part.append(count);}
    return part;
  });
  if(speaking) {
    recordingFor=record.id;
    const panel=card(el('h2','مصاحبه و ضبط محلی'),
      p('هر بخش را جدا ضبط کن. آخرین ضبط هر بخش تا صفحهٔ نتیجه می‌ماند. ضبط را پایان بده و سپس آزمون را ثبت کن. قبل از ترک صفحه فایل‌ها را بگیر.'));
    const part=select(panel,'بخشی که ضبط می‌کنم',[['1','Part 1'],['2','Part 2'],['3','Part 3']],'2');
    panel.append(recorder(blob=>{
      clips.delete(+part.value);
      clips.set(+part.value,blob);
    },busy=>{finish.disabled=part.disabled=busy;}));
    sections.unshift(panel);
  }
  return sections;
}

function questions(record,update) {
  let number=0;
  return parts(record).map((part,index)=>{
    const group=card(el('h2',(index+1)+' · '+part.title));
    const list=block('div','stack');
    list.dir='ltr';list.lang='en';
    const exam=record.timed;
    if(record.skill==='listening') {
      if(exam&&record.programme) group.append(p(index%2?'تک‌گویی · پخش خودکار':'گفت‌وگوی دو نفره · پخش خودکار','muted'));
      else if(exam && record.played[index]) group.append(p('پخش این بخش انجام شد.'));
      else if(part.audio) {
        record.positions??=[];
        group.append(humanPlayer(part.audio,{
          limited:exam,offset:record.positions[index]||0,
          checkpoint:t=>{record.positions[index]=t;save();},
          finish:()=>{record.played[index]=true;save();}
        }));
      } else group.append(speaker(part.script,()=>{record.played[index]=true;save();},exam));
      if(!exam) group.append(fold('متن برای هم‌تمرینی',en(part.script)));
      group.append(list);
    } else {
      const reading=en(part.text,'reading-text');
      reading.tabIndex=0;
      group.append(block('div','paper',reading,list));
      list.parentNode.dir='ltr';
    }
    for(const q of part.questions) {
      const i=number++;
      const label=(i+1)+'. '+q.prompt;
      if(q.options) {
        const set=block('div','question',en(label));
        set.setAttribute('role','group');
        set.setAttribute('aria-label',label);
        for(const option of q.options) {
          const value=optionValue(option);
          const input=Object.assign(el('input'),{type:'radio',name:'q'+i,value,checked:record.answers[i]===value});
          input.onchange=()=>update(i,value);
          set.append(block('label','option',input,option));
        }
        list.append(set);
      } else {
        const input=field(list,label,'input',{type:'text',value:record.answers[i]||'',maxLength:100,spellcheck:false,autocomplete:'off'});
        input.oninput=()=>update(i,input.value);
      }
    }
    return group;
  });
}

function rehearsal(record) {
  const message=p('زمان با ترک صفحه ادامه دارد. در پایان، آخرین پاسخ ثبت‌شده ملاک است. در تمرین آزاد محدودیت زمانی وجود ندارد.');
  const intro=card(el('h2','پیش از شروع'),message);
  const listening=record.skill==='listening';
  if(listening) {
    const sessions=parts(record);
    const sequence=programme(sessions);
    const duration=Math.round(sessions.reduce((n,part)=>n+part.audio.seconds,0));
    intro.append(p('در حالت زمان‌دار، صدا بعد از مهلت خواندن به‌طور خودکار و فقط یک بار پخش می‌شود. صفحه را باز نگه دار. بازگشت به صفحه از زمان جاری آزمون ادامه می‌یابد.'),
      p('زمان گفتار '+clock(duration)+'، زمان خواندن و مرور بین بخش‌ها '+clock(1680-duration)+' و دو دقیقه برای بازبینی پایانی. کل آزمون ۳۰ دقیقه است.'),
      p('نام گوینده‌ها و متن راهنما در تمرین آزاد و کارنامه نمایش داده می‌شود. در گفت‌وگوها ممکن است تپق یا هم‌پوشانی بشنوی.'),
      fold('برنامهٔ پخش',...sequence.filter(e=>e.type==='speech').map(e=>
        p('بخش '+fa(e.index+1)+' · شروع گفتار در '+clock(e.start)+' · '+(e.index%2?'تک‌گویی':'گفت‌وگو')))),
      p('صدا را پیش از شروع امتحان کن. این نمونه از بانک قدیمی است.','muted'),
      humanPlayer(forms[2].original[0].audio,{sample:true}));
  }
  if(record.skill==='speaking') intro.append(p('تقسیم تمرینی زمان شامل پنج دقیقه گفت‌وگو، یک دقیقه آماده‌سازی، دو دقیقه پاسخ بلند، یک دقیقه پیگیری و پنج دقیقه بحث است. در صورت ضبط، فایل را پیش از خروج بگیر.'));
  if(record.skill==='writing') intro.append(p('تکلیف اول حداقل ۱۵۰ واژه و حدود ۲۰ دقیقه، تکلیف دوم حداقل ۲۵۰ واژه و حدود ۴۰ دقیقه. تکلیف دوم دو برابر وزن دارد.'));
  function begin(timed) {
    silence();
    const started=Date.now();
    state.active[sectionKey(record)]={...record,id:String(started),started,timed,
      ...(listening?{programme:2}:{}),...(objective(record)?{edition}:{}),
      deadline:timed?started+minutes[record.skill]*60000:null,answers:[],played:[]};
    save();
    testPage(record.form,record.track,record.skill);
  }
  const messageAudio=p('','muted');
  messageAudio.setAttribute('role','status');
  const timed=submit('شروع زمان‌دار · '+fa(minutes[record.skill])+' دقیقه',async()=>{
    if(!listening) return begin(true);
    silence();
    timed.disabled=practice.disabled=true;
    messageAudio.textContent='دریافت و بررسی چهار فایل پیش از شروع زمان…';
    try {
      if(await prepareSession(parts(record))) begin(true);
    } catch {
      messageAudio.textContent='آزمون شروع نشد. اتصال و پشتیبانی پخش صدا را بررسی کن یا تمرین آزاد را انتخاب کن.';
      timed.disabled=practice.disabled=false;
    }
  });
  const practice=button('تمرین آزاد',()=>begin(false));
  intro.append(row(timed,practice),messageAudio);
  screen('mocks',title(record),link('ماک‌ها','#mocks'),el('h1',title(record)),intro);
}

export function testPage(form,track,skill) {
  if(!forms.some(f=>f.id===form)||!Object.hasOwn(tracks,track)||!Object.hasOwn(skills,skill)) return mocks();
  const key=sectionKey({form,track,skill});
  const record=state.active[key];
  if(!record) return rehearsal({form,track,skill});
  const timer=el('time');
  timer.dir='ltr';
  timer.setAttribute('role','timer');
  const status=el('small');
  const guided=skill==='listening'&&record.timed&&record.programme===2;
  const events=guided?programme(parts(record)):[];
  const stage=p('','muted');
  const retry=button('ادامهٔ صدا از زمان جاری',async()=>{
    retry.disabled=true;
    try {
      if(await prepareSession(parts(record))) runSession(record.started);
    } catch {stage.textContent='صدا بارگذاری نشد. دوباره تلاش کن.';}
    retry.disabled=false;
  });
  const jump=button('پرسش‌های بخش جاری',()=>{
    const event=currentEvent(events,(Date.now()-record.started)/1000);
    if(event?.index!==undefined){
      const heading=body[event.index].querySelector('h2');
      heading.tabIndex=-1;
      heading.focus({preventScroll:true});
      heading.scrollIntoView({block:'center'});
    }
  });
  const banner=block('div','stack',stage,row(jump,retry));
  if(guided) runSession(record.started);
  const answerCount=()=>record.answers.filter(v=>v?.trim()).length;
  function progress(){
    if(objective(record)) status.textContent=fa(answerCount())+' از ۴۰';
  }
  function expired(){return record.timed && Date.now()>=record.deadline;}
  const show=()=>{location.hash='result/'+record.id;};
  const finish=submit('پایان و ثبت',()=>{
    const left=objective(record)?40-answerCount():skill==='writing'?2-answerCount():0;
    if(left && !confirm(fa(left)+' پاسخ خالی است. ثبت شود؟')) return;
    close(record,expired());show();
  });
  function tick() {
    const elapsed=(Date.now()-record.started)/1000;
    timer.textContent=clock(record.timed?(record.deadline-Date.now())/1000:elapsed);
    if(guided){
      const event=currentEvent(events,elapsed);
      if(event) {
        const label={preview:'خواندن سؤال‌ها',speech:'پخش ضبط',review:'مرور پاسخ‌ها',check:'بازبینی پایانی'}[event.type];
        const part=event.type==='check'?'':('بخش '+fa(event.index+1)+' · ');
        stage.textContent=part+label+' · '+clock(event.end-elapsed);
        jump.hidden=event.type==='check';
        if(!jump.hidden) jump.textContent='سؤال‌های '+fa(event.index*10+1)+' تا '+fa((event.index+1)*10);
        retry.hidden=playing()||event.type==='check';
        if(!retry.hidden) stage.textContent+=' · برای شنیدن ادامه، صدا را فعال کن. زمان آزمون ادامه دارد.';
      }
    }
    if(skill==='speaking') status.textContent=elapsed<300?'مصاحبه':elapsed<360?'آمادگی':elapsed<480?'گفتار بلند':elapsed<540?'پیگیری':'بحث';
    if(skill==='writing') status.textContent=elapsed<1200?'پیشنهاد · Task 1':'پیشنهاد · Task 2';
    if(expired()){
      close(record,true);
      if(skill!=='speaking') return show();
      // Do not destroy an in-memory recording just before the learner can download it.
      document.querySelectorAll('main textarea').forEach(input=>{input.disabled=true;});
      status.textContent='زمان تمام شد. ضبط را پایان بده و دریافت کن.';
      finish.textContent='مشاهدهٔ نتیجه';
    }
  }
  function update(i,v) {
    if(expired()) return tick();
    record.answers[i]=v;
    progress();save();
  }
  progress();
  const body=objective(record)?questions(record,update):writingOrSpeaking(record,update,finish);
  screen('mocks',title(record),el('h1',title(record)),
    block('div','row clock spread',timer,status,...(guided?[banner]:[]),finish),...body,action('بازگشت به ماک‌ها','#mocks'));
  interval=setInterval(tick,500);
  tick();
}

function answerReview(r) {
  const group=parts(r);
  const {correct,empty,sections}=grade(group,r.answers);
  const box=card(el('h2','نتیجهٔ خام · '+fa(correct)+' از ۴۰'),p(fa(empty)+' بی‌پاسخ · '+fa(40-correct-empty)+' پاسخ نادرست'),
    p('این امتیاز تبدیل ثابت به Band ندارد. بزرگی حروف و فاصله‌های اضافی نادیده گرفته می‌شوند. اگر پاسخ جایگزین معتبری می‌بینی، با متن و سقف کلمات بازبینی کن.','muted'));
  const repairs=repairPlan(r.skill,sections);
  if(repairs.length) {
    box.append(el('h3','پیشنهاد تمرین بر اساس نوع سؤال‌های از دست‌رفته'),
      p('این دسته‌بندی علت خطا را مشخص نمی‌کند. برای دو خطای اول، قرینهٔ درست و دلیل انتخاب قبلی را بنویس.','muted'));
    const links=row();
    for(const [week,count] of repairs){
      const lesson=lessons.find(l=>l.week===week&&l.skill===r.skill);
      links.append(action(lesson.title+' · '+fa(count)+' مورد','#lesson/'+week+'/'+r.skill));
    }
    box.append(links);
    note(box,'علت خطا و اصلاح در مثال تازه',r.repair,v=>{r.repair=v;save();});
  } else box.append(p('برای بررسی پایداری، با فرم رسمی ناآشنا و شرایط استاندارد دوباره اجرا کن.'));
  sections.forEach((section,i)=>{
    const part=group[i];
    const detail=fold(part.title+' · '+section.correct+'/'+section.items.length,
      fold(part.script?'متن شنیداری':'متن اصلی',en(part.script||part.text)));
    const player=part.audio?humanPlayer(part.audio):null;
    if(player) detail.append(player,en(part.audio.title,'muted'),
      p('متن راهنمای شنیدن ممکن است خطای پیاده‌سازی داشته باشد. پاسخ را با ضبط تطبیق بده.','muted'));
    for(const {index,value,ok,q} of section.items){
      const item=block('div','stack',el('hr'),en((index+1)+'. '+q.prompt,ok?'ok':'warn'));
      if(q.options) item.append(en(q.options.join('\n'),'muted'));
      item.append(en((ok?'Correct':'Review')+' · Your answer — '+(value||'∅')+'\nKey — '+q.answer.join(' / ')),en(q.why));
      const cue=q.why.match(/^\[(\d+):(\d+)\]/);
      if(cue&&player) item.append(button('شنیدن شاهد از حوالی '+cue[1]+':'+cue[2],()=>player.replayAt(+cue[1]*60 + +cue[2])));
      if(!ok) {
        const key=r.id+'/'+index;
        const add=button('افزودن به مرور فردا',()=>{
          schedule(key,r.skill,'سؤال '+fa(index+1)+' · '+title(r),'#result/'+r.id,q.prompt+'\n'+q.why);
          add.textContent='ثبت شد';add.disabled=true;
        });
        if(state.reviews[key]){add.textContent='در دفتر مرور';add.disabled=true;}
        item.append(add);
      }
      detail.append(item);
    }
    box.append(detail);
  });
  if(priorEdition(r))box.append(p('این نتیجه با کلید فرم اولیه محاسبه شده است و با نسخهٔ بازنگری‌شده قابل ادغام نیست.','warn'));
  else box.append(markContext(r.skill,r.track,correct));
  box.append(action('سطح ماک‌ها و روش مقایسه','#validation'));
  return box;
}

function productiveReview(r) {
  const review=card(el('h2','بازخورد ارزیاب'),p('برای هر معیار، یک شاهد و یک اصلاح مشخص از ارزیاب بگیر. امتیازدهی این بخش انسانی است.','muted'),link('معیارهای رسمی','#sources'));
  const writing=r.skill==='writing';
  prompts(r).forEach((prompt,i)=>{
    const answer=r.answers[i]||'';
    const length=words(answer);
    review.append(fold((writing?'Task ':'Part ')+(i+1)+(writing?' · '+fa(length)+' واژهٔ تقریبی':''),promptText(prompt),en(answer||'—'),
      ...(writing&&length<(i?250:150)?[p('کمتر از حداقل واژهٔ لازم','warn')]:[])));
  });
  r.notes??={};
  rubric(r.skill,r.track).forEach(([label,hint],i)=>{
    const part=block('div','',p(hint));
    note(part,label,r.notes[i],v=>{r.notes[i]=v;save();});
    review.append(part);
  });
  note(review,writing?'بازنویسی پس از بازخورد':'خلاصهٔ اجرای مجدد و زمان بخش اصلاح‌شده',r.revision,v=>{r.revision=v;save();},{rows:5,maxLength:10000});
  const again=button('برنامه‌ریزی برای مرور',()=>{
    schedule(r.id,r.skill,title(r),'#result/'+r.id,Object.values(r.notes).join('\n'));
    again.textContent='در دفتر مرور ثبت شد';
  });
  review.append(again);
  return review;
}

export function result(id) {
  const r=state.history.find(record=>record.id===id);
  if(!r) return mocks();
  const next={listening:'reading',reading:'writing',writing:'speaking'}[r.skill];
  screen('mocks',title(r),el('h1',title(r)),p([r.date,r.expired?'پایان زمان':r.timed?'زمان‌دار':'تمرین آزاد',clock(r.elapsed/1000)].join(' · ')),
    row(...(next?[action('بخش بعدی · '+skills[next],testUrl({...r,skill:next}),true)]:[]),action('کارنامه','#progress'),action('همهٔ ماک‌ها','#mocks'),
      ...(!archived(r)?[action('تمرین اختصاصی این نتیجه','#coach/result/'+r.id)]:[])),
    ...(r.skill==='speaking'?[p('پیش از خروج، فایل ضبط تازه را دریافت کن. باز کردن تمرین اختصاصی صدای موقت را پاک می‌کند.','muted')]:[]),
    ...(objective(r)?[answerReview(r)]:[
      r.skill==='writing'?writingReport(r,prompts(r)):speakingReport(r,prompts(r),clips),
      productiveReview(r)
    ]));
}
