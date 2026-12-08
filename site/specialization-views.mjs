import { button,el,field,link } from './dom.mjs';
import { drawWorkspaceFrame,exerciseRow,pageHeading,panelCard,trackHref } from './curriculum-ui.mjs';
import { validSpecializationWeek } from './specialization-state.mjs';

const format = new Intl.NumberFormat('fa');
const idFor = index => String(index+1).padStart(2,'0');
const sourceRoot = 'https://github.com/Parsa-Emami/problem-solving-mastery';
const weekHref = (track,id) => trackHref(track,'week/'+id);
const recorded = (state,id) => Object.hasOwn(state,id);

function list(items,ordered = false) {
  const root = el(ordered ? 'ol' : 'ul','','principal-list');
  root.append(...items.map(item => {
    const row = el('li');
    if (typeof item === 'string') row.textContent = item;
    else row.append(item);
    return row;
  }));
  return root;
}

export function createSpecializationViews(track,course,store,workbench,notify) {
  const refs = keys => list(keys.map(key => link(...course.resources[key],'reference-link')));
  const detail = id => course.weeks[Number(id)-1];
  const heading = (view,title,description,...actions) => pageHeading('specialization-'+view+'-title',title,description,...actions);
  const curriculumLink = link('راهنمای تمرین و پروژه',sourceRoot+'/blob/main/docs/specializations-90.md','reference-link status-link');

  function editEvidence(id) {
    const existing = store.value.specializations[track][id];
    const content = workbench.show(detail(id)[0],course.title+' · '+id);
    const form = el('form','','devops-evidence');
    form.lang = 'fa';
    form.dir = 'rtl';
    form.append(el('p','فقط شناسهٔ فیکسچر، نتیجه و خلاصهٔ بی‌نام را ثبت کن. دادهٔ حساس یا فایل باینری اینجا وارد نکن.'));
    const evidence = field(form,'شواهد و نتیجهٔ تمرین','textarea',{required:true,minLength:20,maxLength:2000,rows:6,value:existing?.evidence ?? ''});
    const score = field(form,'امتیاز خودارزیابی از ۱۰۰ (اختیاری)','input',{type:'number',min:0,max:100,step:1,value:existing?.score ?? ''});
    const submit = el('button','ذخیرهٔ شواهد','button primary');
    submit.type = 'submit';
    form.append(submit,button('انصراف',workbench.dismiss));
    form.addEventListener('submit',async event => {
      event.preventDefault();
      const note = evidence.value.trim();
      if (note.length < 20) {
        notify('حداقل ۲۰ نویسه شامل نتیجه و شاهد بنویس.');
        evidence.focus();
        return;
      }
      submit.disabled = true;
      const saved = await store.commit(state => {
        state.specializations[track][id] = {evidence:note,score:score.value === '' ? null : Number(score.value),updatedAt:Date.now()};
      });
      workbench.dismiss();
      notify(saved ? 'شواهد ثبت شدند؛ این امتیاز خودارزیابی است.' : 'شواهد در این نشست باقی ماندند؛ از Progress پشتیبان بگیر.');
    });
    content.append(form);
  }

  function weekList(root,state,roadmap) {
    for (const [phase,title] of course.stages.entries()) {
      const entries = el('ul','','devops-list');
      for (const [index,week] of course.weeks.entries()) {
        if (Math.floor(index/4) !== phase) continue;
        const id = idFor(index);
        const title = 'هفتهٔ '+format.format(index+1)+' · '+week[0];
        const subtitle = (recorded(state,id) ? 'شواهد ثبت شده · ' : '')+(roadmap ? week[1] : week[4]);
        entries.append(exerciseRow(title,subtitle,link('باز کردن هفتهٔ '+format.format(index+1),weekHref(track,id),'button secondary')));
      }
      root.append(panelCard(title,entries));
    }
  }

  function lesson(root,state,id) {
    const [title,model,build,verify,artifact,question,answer,sources] = detail(id);
    const index = Number(id);
    const reveal = el('details','','principal-details');
    reveal.append(el('summary','بعد از پاسخ مستقل، توضیح را ببین'),el('p',answer));
    const previous = index > 1 ? [link('هفتهٔ قبل',weekHref(track,idFor(index-2)),'button secondary')] : [];
    const next = index < 12 ? [link('هفتهٔ بعد',weekHref(track,idFor(index)),'button secondary')] : [];
    const evidenceButton = button(recorded(state,id) ? 'ویرایش شواهد' : 'ثبت شواهد',() => editEvidence(id),'button primary');
    evidenceButton.dataset.dialogReturn = track+'-week-'+id;
    root.append(heading('practice','هفتهٔ '+format.format(index)+' · '+title,course.title,
      link('همهٔ تمرین‌ها',trackHref(track,'practice'),'button secondary')),
      panelCard('درس و محدوده',el('p',model),el('p',course.scope,'muted')),
      panelCard('تمرین عملی',list([build,verify],true),el('p','تحویل و معیار: '+artifact),
        evidenceButton),
      panelCard('بازیابی فعال',el('p',question),reveal),
      panelCard('منابع اصلی همین هفته',refs(sources)),
      ...previous,...next);
  }

  return {
    draw(view,target,state,today,{route}) {
      target.replaceChildren();
      if (view === 'workspace') {
        const count = Object.keys(state).length;
        const next = course.weeks.findIndex((_,index) => !recorded(state,idFor(index)));
        drawWorkspaceFrame({title:course.hero[0],accent:course.hero[1],context:'12 weeks · Evidence-based practice',
          description:course.intro,
          action:{label:next < 0 ? 'Review the roadmap' : 'Open next week',
            run:() => { location.hash = next < 0 ? trackHref(track,'roadmap') : weekHref(track,idFor(next)); }},
          stats:[
            {label:'Weeks',value:12,detail:'سه مرحلهٔ چهار هفته‌ای',destination:'roadmap'},
            {label:'Practice hours',value:'96–120',detail:'۸ تا ۱۰ ساعت در هفته',destination:'practice'},
            {label:'Evidence recorded',value:count+'/12',detail:'ثبت شواهد، نه تأیید مهارت',destination:'progress',meter:{total:12,completed:count}},
          ]},track,today);
        document.querySelector('#hero-note').lang = 'fa';
        document.querySelector('#hero-note').dir = 'auto';
        target.append(panelCard('شروع از هفتهٔ ۱',el('p',course.intro),el('p',course.scope),el('p',course.prerequisites),
          el('p','این ۹۰ روز شامل ۱۲ هفتهٔ تمرین و ۶ روز شناور برای جبران و بازبینی است. قبولی آموزشی، Senior شدن یا قرار گرفتن در ۵٪ برتر جهان را اثبات نمی‌کند.'),
          curriculumLink,
          link('گرفتن خط پایه',weekHref(track,'01'),'button secondary')));
        return;
      }
      if (view === 'practice') {
        const id = route.startsWith('week/') ? route.slice(5) : '';
        if (validSpecializationWeek(id)) return lesson(target,state,id);
        target.append(heading(view,'تمرین‌های هفتگی · '+course.title,'۲ تمرین، ۱ سؤال انتقال و ۱ خروجی قابل بازبینی در هر هفته.'));
        if (id) target.append(el('p','این هفته پیدا نشد؛ از فهرست زیر انتخاب کن.','notice'));
        weekList(target,state,false);
        return;
      }
      if (view === 'roadmap') {
        target.append(heading(view,'نقشهٔ راه · '+course.title,'۱۲ هفته، ۳ دروازهٔ ارزیابی و ۶ روز ذخیره.'),
          panelCard('برنامهٔ هفتگی',list(['۲ ساعت مطالعهٔ منابع اصلی و آزمون کوتاه خط پایه.',
            '۴ ساعت ساخت یا تحلیل آفلاین. تشخیص را قبل از دیدن توضیح ثبت کن.',
            '۲ ساعت اندازه‌گیری و ضدنمونه؛ در صورت دسترسی ۱ تا ۲ ساعت بازبینی همتا.',
            'بازآزمایی با ورودی تازه در ۱، ۷ و ۲۱ روز؛ حفظ پاسخ قبلی امتیاز انتقال نیست.'],true),el('p',course.tools),curriculumLink),
          panelCard('ارزیابی نهایی',list(course.rubric.map(([name,points]) => name+' · '+format.format(points))),
            el('p','هدف: ۸۰/۱۰۰ و حداقل یک بازتولید مستقل. امتیاز ثبت‌شدهٔ مرورگر صرفاً خودارزیابی است.'),
            link('باز کردن پروژهٔ نهایی',weekHref(track,'12'),'button secondary')));
        weekList(target,state,true);
        target.append(panelCard('کتابخانهٔ منابع اصلی',refs(Object.keys(course.resources))));
        return;
      }
      target.append(heading(view,'شواهد و پیشرفت · '+course.title,'اطلاعات روی همین مرورگر می‌مانند؛ از ابزار پشتیبان مشترک استفاده کن.'),
        panelCard('وضعیت دروازه‌ها',list([4,8,12].map(week => {
          const id = idFor(week-1);
          const record = state[id];
          const label = 'هفتهٔ '+format.format(week)+(record
            ? ' · شواهد ثبت شده'+(record.score === null ? '' : ' · '+format.format(record.score)+'/۱۰۰ (خودارزیابی)')
            : ' · بدون شواهد');
          return link(label,weekHref(track,id),'reference-link');
        })),el('p','ثبت شواهد معادل قبولی نیست؛ نتیجهٔ همتا، تاریخ و محدودیت را جدا در گزارش بنویس.')),
        panelCard('ردپای شواهد',list(course.weeks.map(([title],index) => {
          const id = idFor(index);
          const record = state[id];
          return link(format.format(index+1)+' · '+title+(record ? ' · ثبت شده' : ' · باز'),weekHref(track,id),'reference-link');
        }))));
    },
  };
}
