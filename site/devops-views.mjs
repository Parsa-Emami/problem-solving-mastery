import { $,button,choice,el,field,link } from './dom.mjs';
import { drawWorkspaceFrame,devopsTrack,exerciseRow,pageHeading,panelCard,trackHref } from './curriculum-ui.mjs';
import { addDays } from './data/calendar.mjs';
import { createNetworkView,networkHref,networkCount,networkLessonsFor } from './devops-network-view.mjs';
import { devopsById,devopsDays,devopsPhases } from './data/devops/index.mjs';

const guide = 'https://github.com/Parsa-Emami/problem-solving-mastery/blob/main/docs/devops-60.md';
const dayHref = id => '#devops/exercise/'+id;
const phasesById = new Map(devopsPhases.map(phase => [phase.id,phase]));
const complete = (state,day) => Boolean(state.days[day.id]?.complete);
const phaseDays = phase => devopsDays.slice(phase.first-1,phase.last);
const passed = (state,phase) => Boolean(state.gates[phase.id]?.complete && phaseDays(phase).every(day => complete(state,day)));
const labels = {workspace:'میز تمرین',practice:'تمرین‌های روزانه',roadmap:'رودمپ و معماری DevOps',progress:'شواهد و پیشرفت DevOps'};
const paceLabel = {essential:'مسیر ضروری · ۲ تا ۳ ساعت در روز',full:'مسیر کامل · ۴ تا ۶ ساعت در روز'};

function persian(node) {
  node.lang = 'fa';
  node.dir = 'rtl';
  return node;
}

function list(items) {
  const root = el('ul','','principal-list');
  root.append(...items.map(text => el('li',text)));
  return root;
}

function sourceLinks(phase) {
  const root = el('ul','','principal-list');
  for (const doc of phase.docs) {
    const item = el('li');
    item.append(link(doc.title,doc.url,'reference-link'));
    root.append(item);
  }
  return root;
}

export function createDevopsViews(store,workbench,notify) {
  let filters = {query:'',phase:'all',status:'all'};
  function evidenceDialog({id,title,criterion,kind,canPass = () => true}) {
    const current = store.value.devops[kind][id];
    const root = workbench.show(title,kind === 'gates' ? 'DevOps 60 · Phase gate' : id);
    const form = persian(el('form','','devops-evidence'));
    form.append(el('p',criterion),el('p','دستور یا تست انجام‌شده، نتیجهٔ قابل بررسی و مسیر فایل یا شناسهٔ کامیت را بنویس. رمز، توکن و دادهٔ واقعی وارد نکن.','muted'));
    const notes = field(form,'شواهد و یادداشت','textarea',{value:current?.notes ?? '',maxLength:3000,dir:'auto'});
    const status = el('p','','muted');
    status.setAttribute('role','status');
    const actions = el('div','','utility-actions');
    async function save(mark,ev) {
      const text = notes.value.trim();
      if (mark && text.length < 12) { status.textContent = 'برای ثبت نتیجه حداقل ۱۲ نویسه شواهد بنویس.'; notes.focus(); return; }
      if (mark && !canPass(store.value.devops)) {
        status.textContent = 'ابتدا تمرین‌های این مرحله را همراه با شواهد ثبت کن.';
        return;
      }
      ev.currentTarget.disabled = true;
      const saved = await store.commit(state => {
        state.devops[kind][id] = {notes:text,complete:mark && canPass(state.devops),updatedAt:Date.now()};
      });
      workbench.dismiss();
      notify(saved ? (mark ? 'شواهد ثبت شد.' : 'پیش‌نویس ذخیره شد.') : 'در این تب ذخیره شد؛ ذخیرهٔ محلی مرورگر در دسترس نیست.');
    }
    actions.append(button(current?.complete ? 'Reopen and save draft' : 'Save draft',event => save(false,event)),button(kind === 'gates' ? 'Record gate evidence' : 'Record completion',event => save(true,event),'button primary'));
    form.addEventListener('submit',event => event.preventDefault());
    form.append(status,actions);
    root.append(form);
    notes.focus();
  }

  const showNetwork = createNetworkView(lesson => evidenceDialog({id:lesson.id,kind:'network',title:lesson.title,criterion:lesson.evidence}));

  function open(id) {
    const day = devopsById.get(id);
    if (!day) return;
    evidenceDialog({id,kind:'days',title:'روز '+day.day+' · '+day.title,criterion:day.evidence});
    const related = networkLessonsFor(day.day);
    if (related.length) {
      const links = persian(el('ul','','principal-list'));
      for (const item of related) {
        const li = el('li');
        li.append(link(item.id+' · '+item.title,networkHref(item.id),'reference-link'));
        links.append(li);
      }
      const aside = persian(el('aside'));
      aside.append(el('h3','درس‌های مرتبط شبکه'),links);
      $('#dialog-body').append(aside);
    }
  }

  function settingsCard(state) {
    const form = el('form','','devops-controls');
    const pace = field(form,'زمان روزانه','select');
    for (const id of ['essential','full']) choice(pace,id,paceLabel[id]);
    pace.value = state.settings.pace;
    const start = field(form,'تاریخ شروع دلخواه','input',{type:'date',value:state.settings.start});
    const save = el('button','ذخیره برنامه','button secondary');
    save.type = 'submit';
    form.append(save);
    form.addEventListener('submit',async event => {
      event.preventDefault();
      const saved = await store.commit(value => {
        value.devops.settings = {start:start.value,pace:pace.value,updatedAt:Date.now()};
      });
      notify(saved ? 'برنامهٔ DevOps ذخیره شد.' : 'در این تب ذخیره شد؛ ذخیرهٔ محلی در دسترس نیست.');
      $('#devops-workspace')?.querySelector('button[type=submit]')?.focus();
    });
    return panelCard(labels.workspace,el('p','مسیر آفلاین و آزمایشگاهی است؛ هدف توانایی عملی است، نه ادعای تجربهٔ production.'),form);
  }

  function workspace(root,state,today) {
    const next = devopsDays.find(day => !complete(state,day));
    const total = devopsDays.filter(day => complete(state,day)).length;
    const gates = devopsPhases.filter(phase => passed(state,phase)).length;
    drawWorkspaceFrame({
      title:'DevOps',accent:'60',context:'Build · Break · Recover',
      description:'Build one local platform from Linux to GitOps. Rehearse failure and record evidence that recovery worked.',
      action:{label:next ? 'Open next lab' : 'Review evidence',run:() => { location.hash = next ? dayHref(next.id) : trackHref(devopsTrack,'progress'); }},
      stats:[
        {label:'DevOps days',value:total+' / 60',detail:'Completed with learner evidence',destination:'progress',meter:{completed:total,total:60}},
        {label:'Phase gates',value:gates+' / 9',detail:'Self-assessed checkpoints',destination:'roadmap'},
        {label:'Track pace',value:state.settings.pace === 'full' ? '4–6 h' : '2–3 h',detail:'Suggested daily budget',destination:'workspace'},
      ],
    },devopsTrack,today);
    root.append(settingsCard(state),panelCard('آزمایشگاه تخصصی شبکه',
      el('p','۱۴ درس و تمرین تکمیلی برای عیب‌یابی شبکه، همراه با آزمایشگاه محلی و ارزشیابی مستقل.'),
      link('Networking Lab',networkHref(),'button primary')));
    if (next) {
      const planned = state.settings.start ? ' · تاریخ پیشنهادی '+addDays(state.settings.start,next.day-1) : '';
      root.append(panelCard('تمرین بعدی · روز '+next.day,el('p',next.title+planned),el('p','خروجی: '+next.evidence),link('باز کردن تمرین',dayHref(next.id),'button primary')));
    }
    root.append(panelCard('یک پروژه، از سرویس تا پاسخ به رخداد',list([
      'FastAPI، PostgreSQL و Redis را روی Linux و با Nginx شروع کن؛ بعد با Docker Compose تکرارپذیرش کن.',
      'تست و ساخت را در GitHub Actions و CI محلی یکسان کن؛ زیرساخت آزمایشگاهی را با OpenTofu و Ansible مستند کن.',
      'kind، Helm و Argo CD را برای استقرار تمرینی به کار ببر؛ Prometheus، Grafana و OpenTelemetry را به شواهد خرابی وصل کن.',
    ]),link('راهنمای کامل فارسی و نمونه‌ها',guide,'reference-link')));
  }

  function practice(root,state) {
    const header = pageHeading('devops-practice-title',labels.practice,'موضوع، هفته یا وضعیت را فیلتر کن و شواهد هر تمرین را همان‌جا ثبت کن.');
    root.append(header);
    const controls = el('div','','card library-controls devops-controls');
    const q = field(controls,'جست‌وجوی تمرین','input',{type:'search',maxLength:120,value:filters.query,dir:'auto'});
    const phase = field(controls,'مرحله','select');
    choice(phase,'all','همهٔ مراحل');
    for (const p of devopsPhases) choice(phase,p.id,p.title);
    phase.value = filters.phase;
    const status = field(controls,'وضعیت','select');
    for (const [id,label] of [['all','همه'],['todo','باز'],['done','ثبت‌شده']]) choice(status,id,label);
    status.value = filters.status;
    const count = el('p','','muted');
    count.setAttribute('role','status');
    const results = el('ul','','devops-list');
    const update = () => {
      filters = {query:q.value,phase:phase.value,status:status.value};
      const pattern = q.value.trim().toLocaleLowerCase();
      const matched = devopsDays.filter(day =>
        (phase.value === 'all' || day.phase === phase.value) &&
        (status.value === 'all' || complete(state,day) === (status.value === 'done')) &&
        [day.id,day.title,day.evidence,phasesById.get(day.phase).title].some(value => value.toLocaleLowerCase().includes(pattern)));
      count.textContent = matched.length+' تمرین پیدا شد.';
      results.replaceChildren(...matched.map(day => exerciseRow('روز '+day.day+' · '+day.title,day.id+' · '+(complete(state,day) ? 'شواهد ثبت شد' : 'باز'),
        link('باز کردن روز '+day.day,dayHref(day.id),'button secondary'))));
    };
    controls.addEventListener('input',update);
    root.append(controls,count,results);
    update();
  }

  function roadmap(root,state) {
    root.append(pageHeading('devops-roadmap-title',labels.roadmap,'۶۰ روز، ۹ مرحله و یک آزمایشگاه قابل بازسازی.',
      link('Networking Lab',networkHref(),'button primary'),
      link('راهنمای کامل فارسی',guide,'button secondary')));
    const architecture = el('pre','Linux/systemd → Nginx → FastAPI → PostgreSQL / Redis\nGitHub Actions → registry → Argo CD → Helm / kind\nAPI / DB signals → Prometheus / Grafana / OpenTelemetry');
    architecture.dir = 'ltr';
    root.append(panelCard('معماری پروژه تمرینی',architecture,el('p','فقط با دادهٔ ساختگی و محیط جداگانه کار کن. قبل از cleanup، context و workspace را بررسی کن. اجرای ابری واقعی پیش‌نیاز نیست.'),
      list(['ضروری: خروجی روز و روش تأییدش را انجام بده.','مسیر کامل: خرابی کنترل‌شده و بازیابی مستند اضافه کن.','بعد از روز ۶۰: on-call واقعی، ظرفیت و هزینهٔ ابری یا چندکلاستری.'])));
    for (const phase of devopsPhases) {
      const done = phaseDays(phase).filter(day => complete(state,day)).length;
      const total = phase.last-phase.first+1;
      const heading = 'روز '+phase.first+' تا '+phase.last+' · '+phase.title;
      root.append(panelCard(heading,el('p',phase.outcome),el('p','معیار عبور: '+phase.gate),
        el('p',done+' / '+total+' تمرین · '+(passed(state,phase) ? 'شواهد مرحله ثبت شده' : 'مرحله باز است'),'muted'),
        sourceLinks(phase),
        button('ثبت شواهد مرحله '+(devopsPhases.indexOf(phase)+1),() => evidenceDialog({
          id:phase.id,title:phase.title,criterion:phase.gate,kind:'gates',
          canPass:current => phaseDays(phase).every(day => complete(current,day)),
        }))));
    }
  }

  function progress(root,state) {
    const days = devopsDays.filter(day => complete(state,day));
    const gates = devopsPhases.filter(phase => passed(state,phase));
    root.append(pageHeading('devops-progress-title',labels.progress,'این اعداد بر اساس شواهدی‌اند که خودت ثبت کرده‌ای، نه گواهی یا تجربهٔ کاری.'),
      panelCard('جمع‌بندی',el('p',days.length+' / ۶۰ روز · '+gates.length+' / ۹ مرحله با شواهد'),
        el('p','نسخهٔ پشتیبان مشترک همین صفحه، یادداشت‌ها و تنظیمات این مسیر را هم شامل می‌شود.'),
        link(networkCount(state)+' / ۱۴ درس شبکه با شواهد',networkHref(),'reference-link')),
      panelCard('تحویل نهایی',
        list(['روز ۵۷: راه‌اندازی از clone تازه و README خودت.','روز ۵۸: تمرین رخداد با تشخیص، شواهد، بازیابی و پیشگیری.','روز ۵۹: مصاحبهٔ عملی و تحلیل سناریوهای عیب‌یابی.','روز ۶۰: پروژه، دیاگرام، ADR، شواهد restore، چهار runbook و دو postmortem.']),
        link('معیارهای کامل پذیرش',guide,'reference-link')));
    if (days.length) {
      const history = el('ul','','devops-list');
      const recent = [...days].sort((a,b) => state.days[b.id].updatedAt-state.days[a.id].updatedAt).slice(0,8);
      history.append(...recent.map(day => exerciseRow(day.title,day.id,link('شواهد روز '+day.day,dayHref(day.id),'button secondary'))));
      root.append(panelCard('آخرین تمرین‌های ثبت‌شده',history));
    }
  }

  return {open,draw(view,root,state,today,{route} = {}) {
    persian(root).classList.add('devops-flow');
    root.replaceChildren();
    if (view === 'workspace') workspace(root,state,today);
    if (view === 'practice') practice(root,state);
    if (view === 'roadmap') {
      if (route === 'network' || route?.startsWith('network/')) showNetwork(root,state,route.split('/')[1]);
      else roadmap(root,state);
    }
    if (view === 'progress') progress(root,state);
  }};
}
