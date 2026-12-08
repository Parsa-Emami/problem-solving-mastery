import { button,el,link } from './dom.mjs';
import { devopsTrack,exerciseRow,pageHeading,panelCard,trackHref } from './curriculum-ui.mjs';
import { networkById,networkingRubric,networkLessons } from './data/devops/network.mjs';

const docs = 'https://github.com/Parsa-Emami/problem-solving-mastery/blob/main/docs/devops-networking.md';
const lab = 'https://github.com/Parsa-Emami/problem-solving-mastery/tree/main/labs/devops-network';
const phaseTitles = {core:'هستهٔ شبکه برای DevOps',extension:'مسیر تکمیلی مهندسی شبکه'};
export const networkHref = (id = '') => '#devops/network'+(id ? '/'+id : '');
export const networkCount = state => networkLessons.filter(lesson => state.network[lesson.id]?.complete).length;
export const networkLessonsFor = day => networkLessons.filter(lesson => lesson.days.includes(day));

function sequence(kind,values) {
  const result = el(kind,'','principal-list');
  result.append(...values.map(value => el('li',value)));
  return result;
}

function exercisePrompt(lesson) {
  const disclosure = el('details','','principal-details');
  disclosure.append(el('summary','پس از پاسخ مستقل، معیار تصحیح را ببین'),el('p',lesson.answer));
  return panelCard('سؤال انتقال',el('p',lesson.question),disclosure);
}

export function createNetworkView(logEvidence) {
  return function draw(root,state,id) {
    const selected = id && networkById.get(id);
    if (selected) {
      const index = networkLessons.indexOf(selected);
      root.append(pageHeading('devops-roadmap-title',selected.title,
        selected.id+' · '+phaseTitles[selected.level]+' · '+selected.minutes+' دقیقهٔ پیشنهادی',
        link('همه درس‌های شبکه',networkHref(),'button secondary')));
      root.append(panelCard('مدل ذهنی',el('p',selected.model),el('p','خطای رایج: '+selected.trap,'muted')),
        panelCard('تمرین عملی',sequence('ol',selected.procedure),el('p','معیار تحویل: '+selected.evidence),
          button(state.network[selected.id]?.complete ? 'بازبینی شواهد شبکه' : 'ثبت شواهد شبکه',() => logEvidence(selected),'button primary')),
        exercisePrompt(selected));
      const readings = el('ul','','principal-list');
      selected.reading.forEach(item => {
        const row = el('li');
        row.append(link(item.label,item.url,'reference-link'));
        readings.append(row);
      });
      const days = el('ul','','principal-list');
      selected.days.forEach(day => {
        const row = el('li');
        row.append(link('تمرین روز '+day,'#devops/exercise/DEVOPS-'+String(day).padStart(2,'0'),'reference-link'));
        days.append(row);
      });
      root.append(panelCard('منابع اصلی و تمرین‌های دوره',readings,days));
      if (index+1 < networkLessons.length) {
        const next = networkLessons[index+1];
        root.append(link('درس بعد · '+next.id,networkHref(next.id),'button secondary'));
      }
      return;
    }
    root.append(pageHeading('devops-roadmap-title','آزمایشگاه شبکه · DevOps 60',
      'از مدل ذهنی و شواهد بسته تا عیب‌یابی Linux، Kubernetes و شبکه ابری.',
      link('رودمپ اصلی DevOps',trackHref(devopsTrack,'roadmap'),'button secondary')));
    if (id) root.append(el('p','این شناسهٔ درس پیدا نشد. از فهرست پایین انتخاب کن.','notice'));
    root.append(panelCard('هدف واقع‌بینانه',
      el('p','تکمیل مستقل هسته می‌تواند تو را برای عیب‌یابی جونیور در Linux، سرویس و شبکهٔ ابری آماده‌تر کند. پنج درس تکمیلی برای لایهٔ دسترسی و مسیر‌یابی هستند، نه جای تجربهٔ تجهیزات، عملیات production یا دورهٔ کامل CCNA.'),
      el('p',networkCount(state)+' / ۱۴ درس دارای شواهد خودارزیابی.'),
      link('راهنمای جامع، توپولوژی و آزمون نهایی',docs,'reference-link'),
      link('آزمایشگاه قابل اجرا در کامپیوتر خودت',lab,'reference-link')));
    for (const level of ['core','extension']) {
      const entries = el('ul','','devops-list');
      for (const item of networkLessons.filter(lesson => lesson.level === level)) {
        entries.append(exerciseRow(item.title,item.id+' · '+item.minutes+' دقیقه · '+(state.network[item.id]?.complete ? 'ثبت‌شده' : 'باز'),
          link('باز کردن '+item.id,networkHref(item.id),'button secondary')));
      }
      root.append(panelCard(phaseTitles[level],entries));
    }
    root.append(panelCard('ارزیابی نهایی، نه گواهی',
      sequence('ul',networkingRubric.map(([name,points]) => name+' · '+points+' امتیاز')),
      el('p','هدف آموزشی: ۸۰/۱۰۰ به‌علاوهٔ سه عیب‌یابی نادیده از سه لایهٔ متفاوت، بازیابی قابل‌تأیید و یک بازآزمایی در توپولوژی دیگر. بدون شاهد مستقل، نتیجه را فقط خودارزیابی بنام.')));
  };
}
