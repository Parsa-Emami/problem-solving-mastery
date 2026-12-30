import {el,button,choice,field} from '../dom.mjs';
import {checkedEdit,localEdit,sentences} from './rewrite-check.mjs';

const fa=n=>n.toLocaleString('fa-IR');
const english=s=>Object.assign(el('p',s),{dir:'ltr',lang:'en'});
const batchSize=3;
let active;
export function disposeRewrite(){
  active?.();
}

function showEdit(target,edit,index,model){
  const card=el('article','','stack');
  card.append(el('h4','جملهٔ '+fa(index+1)+' · '+(model?'پیشنهاد مدل':'پیشنهاد قاعده‌ای')),
    el('strong','عبارت تو'),english(edit.original),el('strong','بازنویسی پیشنهادی'),english(edit.revision));
  for(const {before,after,note} of edit.changes){
    const explanation=el('p');
    const pair=[before.join(' '),after.join(' ')].filter(Boolean);
    explanation.append(el('strong',!before.length?'افزوده شده‌ ':!after.length?'حذف شده‌ ':'جایگزینی '),
      Object.assign(el('bdi',pair.join(' → ')),{dir:'ltr',lang:'en'}));
    card.append(explanation,el('p',note));
  }
  if(edit.note) card.append(el('p',edit.note));
  target.append(card);
}

// Sentence-level correction, independent of Chrome Prompt API. Deliberately
// omit the question and the rest of the draft from the model's input.
export function rewriteCoach({answer,skill}={}){
  const box=el('section','','card stack rewrite');
  const parts=sentences(answer);
  const speaking=skill==='speaking';
  box.append(el('h3',speaking?'اصلاح جمله‌های گفتار':'اصلاح جمله‌های نوشته'));
  if(!parts.length){
    box.append(el('p','برای بازنویسی، جمله‌ای انگلیسی با ۳ تا ۳۰ واژه و حداکثر ۲۱۰ نویسه بنویس. جمله‌ها را با نقطه یا سطر جدید جدا کن.'));
    return box;
  }
  box.append(el('p','مدل T5 روی دستگاهت کار می‌کند. بار اول با انتخاب تو حدود ۱۰۸ مگابایت از همین سایت دریافت می‌شود. پاسخ ارسال نمی‌شود.'),
    el('p',speaking?'فقط متن بررسی می‌شود. اول آن را با صدای خودت تطبیق بده.':'هر جمله جداگانه بررسی می‌شود. درستی اطلاعات و تناسب با سؤال را خودت بررسی کن.'),
    el('p','پیشنهاد ممکن است معنی را تغییر دهد. متن اصلی و امتیازت دست‌نخورده می‌مانند.','muted'));
  const status=el('p','','muted');
  status.setAttribute('role','status');
  const result=el('div','','stack');
  const selector=field(box,'جمله‌های غیرتکراری با ۳ تا ۳۰ واژه و حداکثر ۲۱۰ نویسه','select');
  for(let i=0;i<parts.length;i+=batchSize){
    const last=Math.min(i+batchSize,parts.length);
    choice(selector,String(i),last===i+1?'جملهٔ '+fa(last):'جمله‌های '+fa(i+1)+' تا '+fa(last));
  }
  const preview=el('div','','stack');
  const offset=()=>Number(selector.value);
  const selection=()=>parts.slice(offset(),offset()+batchSize);
  function update(){
    preview.replaceChildren(...selection().map(english));
    result.replaceChildren();
    status.textContent='';
  }
  selector.addEventListener('change',update);
  update();

  function fallback(prefix=''){
    result.replaceChildren();
    selection().forEach((sentence,i)=>{
      const edit=localEdit(sentence,skill);
      if(edit) showEdit(result,edit,offset()+i,false);
    });
    status.textContent=prefix+(result.childElementCount?'چند الگوی رایج بررسی شد.':'در الگوهای محدود آفلاین پیشنهادی پیدا نشد. این نتیجه به معنی بی‌خطا بودن نیست.');
  }
  const simple=button('بررسی قاعده‌ای بدون دانلود',()=>fallback());
  const start=button('بازنویسی با مدل T5',()=>{
    if(start.disabled) return;
    disposeRewrite(); // one model per page, even when both Writing tasks are open
    const lines=selection();
    result.replaceChildren();
    start.disabled=simple.disabled=selector.disabled=true;
    cancel.hidden=false;
    status.textContent='در حال آماده‌سازی مدل روی دستگاه…';
    let worker,timeout,completed=0,withheld=0;
    const stop=message=>{
      if(active!==abort) return;
      active=null;
      worker?.terminate();
      clearTimeout(timeout);
      cancel.hidden=true;
      start.disabled=simple.disabled=selector.disabled=false;
      status.textContent=message;
    };
    const abort=()=>stop('بازنویسی لغو شد.');
    active=abort;
    const fail=()=>{
      if(active!==abort) return;
      stop('');
      fallback('دریافت یا اجرای مدل ممکن نشد. ');
    };
    try {
      worker=new Worker(new URL('./rewrite-worker.mjs',import.meta.url),{type:'module'});
      worker.onerror=worker.onmessageerror=fail;
      timeout=setTimeout(fail,180000);
      worker.onmessage=({data})=>{
        if(active!==abort) return;
        if(data?.failed) return fail();
        if(data?.done){
          if(completed!==lines.length) return fail();
          const blocked=withheld?' '+fa(withheld)+' خروجی نامطمئن کنار گذاشته شد.':'';
          stop(fa(completed)+' جمله بررسی شد.'+blocked+(result.childElementCount?'':' پیشنهادی برای نمایش نیست. این به معنی بی‌خطا بودن متن نیست.'));
          return;
        }
        if(data?.index!==completed||completed>=lines.length) return fail();
        const source=lines[completed];
        const edit=checkedEdit(source,data.revision,skill);
        if(edit) showEdit(result,edit,offset()+completed,true);
        else if(source!==data.revision) withheld++;
        completed++;
        status.textContent=fa(completed)+' از '+fa(lines.length)+' جمله بررسی شد.';
      };
      worker.postMessage(lines);
    } catch {
      fail();
    }
  });
  const cancel=button('لغو بازنویسی',disposeRewrite);
  cancel.hidden=true;
  const controls=el('div','','row');
  controls.append(start,simple,cancel);
  box.append(preview,controls,status,result);
  return box;
}
