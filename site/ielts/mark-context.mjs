import {el,fa,fold,link,select} from '../extension/common.mjs';
import {benchmarks,gap} from './validation.mjs';

const scoring='https://ielts.org/take-a-test/your-results/ielts-scoring-in-detail';
const caption=text=>el('p',text,'muted');
const ratio=(n,total)=>fa(n)+' از '+fa(total);

export function markContext(skill,track,correct){
  const points=benchmarks(skill,track);
  const box=fold('مقایسه با میانگین‌های رسمی',
    caption('این‌ها میانگین‌های منتشرشده برای آزمون‌های اصلی‌اند. مرز نمره با فرم تغییر می‌کند و برای این ماک برآورد Band نداریم. تعداد پاسخ‌های درستت را با یک مرجع مقایسه کن.'));
  const output=caption('');
  output.setAttribute('role','status');
  const selectPoint=select(box,'مرجع مقایسه',points.map(({band,marks})=>[String(band),'Band '+band+' · '+marks+'/40']),'7',update);
  function update(){
    const diff=gap(skill,track,Number(selectPoint.value),correct);
    output.textContent='نتیجهٔ خام '+ratio(correct,40)+' · '+(diff===0?'برابر با عدد مرجع':fa(Math.abs(diff))+' پاسخ درست '+(diff<0?'کمتر':'بیشتر')+' از عدد مرجع');
  }
  update();
  box.append(output,Object.assign(link('جدول رسمی IELTS',scoring),{target:'_blank',rel:'noopener noreferrer'}));
  return box;
}
