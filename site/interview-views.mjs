import { $,button,choice,el,field,link } from './dom.mjs';
import { drawWorkspaceFrame,exerciseRow,interviewTrack,pageHeading,panelCard,trackHref } from './curriculum-ui.mjs';
import { addDays,isDate,localDate } from './data/calendar.mjs';
import { algorithmTopics,bankTargets,benchmarks,byId,checkpointSkills,exercises,firstDayRehearsal,mockFormats,schedules,sections,weeks } from './data/interview/index.mjs';
import { checkpointAvailable,dayOf,dueReviews,helpOptions,interviewReport,qualifies,score } from './interview-model.mjs';
import { createInterviewWorkbench } from './interview-workbench.mjs';

const targets = {
  15:'Build an independent foundation and consolidate the weakest skills.',
  25:'Recommended balance for independent practice and timed interview rehearsal.',
  35:'Use extra time for fresh variants, full mocks and deeper verification.',
};
const budgets = [
  ['Algorithms',6,'Coding, new problems and recall'],
  ['Backend and system design',5,'Architecture, persistence and trade-offs'],
  ['Security engineering',4,'Threat modeling, defensive controls and verification'],
  ['Technical English',4.5,'Daily speaking and integrated English explanations'],
  ['Mock and behavioral',3,'Structured interviews, HR and portfolio defense'],
  ['Review and repair',2.5,'Mistake journal, retrieval and timed retests'],
];
const scale = [[20,'Limited evidence'],[40,'Guidance needed'],[60,'Independent on familiar tasks'],
  [80,'Independent on new tasks'],[90,'Consistent under pressure'],[100,'Deep, verified reasoning']];
const size = 12;

const heading = (view,title,description,...controls) => pageHeading('interview-'+view+'-title',title,description,...controls);
const card = panelCard;

function details(title) {
  const panel = el('details','','principal-details');
  panel.append(el('summary',title));
  return panel;
}

function items(lines) {
  const list = el('ul','','principal-list');
  list.append(...lines.map(line => el('li',line)));
  return list;
}

function status(text) {
  const node = el('p',text,'muted');
  node.setAttribute('role','status');
  return node;
}

function formSubmit(form,label) {
  const submit = el('button',label,'button primary');
  submit.type = 'submit';
  form.append(submit);
  return submit;
}

export function createInterviewViews(store,workbench,notify) {
  const interview = createInterviewWorkbench(store,workbench,notify);
  let planDay = null;
  let filter = {text:'',kind:'all',difficulty:'all',page:0};
  let reviewLimit = 6;

  const open = interview.open;
  const jump = (day,today,root,focus) => {
    planDay = day;
    drawWorkspace(root,store.value.interview,today);
    root.querySelector(focus)?.focus({preventScroll:true});
  };

  function row(item,report,title = item.title) {
    const attempt = report.first.get(item.id)?.[1];
    const effort = attempt ? (qualifies(attempt) ? 'Independent pass' : helpOptions[attempt.help]) : null;
    const caption = [sections[item.kind],item.difficulty ?? item.topic,item.minutes+' min',effort].filter(Boolean).join(' · ');
    const action = button('Open',() => open(item));
    action.setAttribute('aria-label','Open '+title);
    action.dataset.dialogReturn = item.id;
    return exerciseRow(title,caption,action);
  }

  function drawWorkspace(root,state,today) {
    const report = interviewReport(state);
    const currentDay = dayOf(state,today);
    const schedule = schedules.get(state.settings.budget);
    const day = schedule[(planDay ?? currentDay)-1];
    const chart = el('section','','card progress-card interview-agenda');
    chart.append(el('h2','Day '+day.day+' of 90 · '+day.focus),
      el('p',day.phase+(state.settings.start ? ' · '+addDays(state.settings.start,day.day-1) : ''),'muted'));
    const controls = el('div','','interview-days');
    const previous = button('Previous day',() => jump(day.day-1,today,root,'[data-day-next="previous"]'));
    previous.dataset.dayNext = 'previous';
    previous.disabled = day.day === 1;
    const next = button('Next day',() => jump(day.day+1,today,root,'[data-day-next="next"]'));
    next.dataset.dayNext = 'next';
    next.disabled = day.day === 90;
    const dayPicker = field(controls,'Plan day','select');
    for (const entry of schedule) choice(dayPicker,entry.day,'Day '+entry.day+(entry.rest ? ' · Rest' : ''));
    dayPicker.value = day.day;
    dayPicker.addEventListener('change',() => jump(Number(dayPicker.value),today,root,'.interview-days select'));
    controls.append(previous,next,button('Today',() => jump(null,today,root,'.interview-days select'),'text-button'));
    chart.append(controls);
    if (day.rest) chart.append(el('p','Rest day. Take the day off or use the optional speaking prompt when you want a short warm-up.'));
    const agenda = el('ul','','exercise-list interview-list');
    for (const item of day.items) agenda.append(row(item,report));
    if (agenda.childElementCount) chart.append(agenda);
    if (day.reviewMinutes) {
      chart.append(el('p',day.reviewMinutes+' min for recall, logging mistakes and choosing a repair exercise.'+
        (day.remaining ? ' '+day.remaining+' min available for breaks, follow-up or a weak skill.' : ''),'muted'));
    }
    if (day.optional) {
      const optional = button('Optional English prompt',() => open(day.optional),'text-button');
      optional.dataset.dialogReturn = 'optional-english';
      chart.append(optional);
    }

    const start = card('Start date');
    start.id = 'interview-start';
    const form = el('form','','form interview-form');
    const input = field(form,'Start date (Tehran calendar)','input',{type:'date',required:true,max:'9999-09-30',value:state.settings.start || today});
    const startButton = formSubmit(form,state.settings.start ? 'Update start date' : 'Start Interview Mastery');
    form.addEventListener('submit',async event => {
      event.preventDefault();
      planDay = null;
      const date = input.value;
      if (!isDate(date)) return;
      startButton.disabled = true;
      const saved = await store.commit(snapshot => {
        snapshot.interview.settings = {...snapshot.interview.settings,start:date,updatedAt:Date.now()};
      });
      $('#hero-title').focus({preventScroll:true});
      notify(saved ? 'Interview start date saved.' : 'Start date is set in this tab. Export a backup to keep it.');
    });
    const activeDays = schedule.filter(item => !item.rest).length;
    start.append(el('p',state.settings.budget+' hours per week · '+Math.round(activeDays*state.settings.budget/6)+' hours across the plan.'),
      el('p',targets[state.settings.budget],'muted'),form);
    const reviews = dueReviews(state,today,report.first);
    const quick = card('Your next review');
    quick.append(el('p',reviews.length ? reviews.length+' exercises due for recall.' : 'Record an attempt to schedule a delayed review.'),
      link('Open review queue',trackHref(interviewTrack,'reviews'),'button secondary'));
    const side = el('div','','interview-sidebar');
    side.append(start,quick);
    const layout = el('div','','workspace-columns');
    layout.append(chart,side);
    root.replaceChildren(layout);
    const scheduled = schedule.flatMap(plan => plan.items);
    const logged = scheduled.filter(item => report.first.has(item.id)).length;
    drawWorkspaceFrame({
      title:'Interview',accent:'Mastery 90',context:'Day '+currentDay+' of 90',
      description:'Build independent engineering and interview skills through timed practice, feedback and evidence.',
      action:{label:state.settings.start ? 'Open day plan' : 'Set a start date',
        run:() => state.settings.start ? dayPicker.focus() : input.focus()},
      stats:[
        {label:'Training progress',value:logged+' / '+scheduled.length,detail:'Scheduled activities logged',destination:'progress',
          meter:{completed:logged,total:scheduled.length}},
        {label:'Final requirements',value:report.gates.filter(gate => gate.passed).length+' / '+report.gates.length,detail:'Verified readiness evidence',destination:'progress'},
        {label:'Reviews due',value:reviews.length,detail:'Independent retests',destination:'reviews'},
      ],
    },interviewTrack,today);
  }

  function drawPractice(root,state,today) {
    const report = interviewReport(state);
    const controls = el('div','','card library-controls interview-filters');
    const query = field(controls,'Search interview exercises','input',{type:'search',maxLength:120,value:filter.text,placeholder:'Try SQL, KeyHelix or concurrency'});
    const kind = field(controls,'Skill or format','select');
    choice(kind,'all','All skills and formats');
    Object.entries(sections).forEach(([id,title]) => choice(kind,id,title));
    kind.value = filter.kind;
    const difficulty = field(controls,'Algorithm difficulty','select');
    [['all','All difficulties'],['Easy','Easy'],['Medium','Medium'],['Hard','Hard']].forEach(([id,label]) => choice(difficulty,id,label));
    difficulty.value = filter.difficulty;
    const summary = status('');
    const list = el('ul','','exercise-list interview-list');
    const buttons = el('div','','pagination');
    const previous = button('Previous page',() => step(-1));
    const next = button('Next page',() => step(1));
    buttons.append(previous,next);

    function show() {
      const terms = filter.text.toLowerCase().trim().split(/\s+/);
      const matches = exercises.filter(item => {
        const words = [item.title,item.topic,item.prompt,item.id,sections[item.kind]].join(' ').toLowerCase();
        return (filter.kind === 'all' || item.kind === filter.kind) && (filter.difficulty === 'all' || item.difficulty === filter.difficulty)
          && (item.kind !== 'benchmark' || checkpointAvailable(state,item,today)) && terms.every(term => words.includes(term));
      });
      const pages = Math.ceil(matches.length/size);
      filter.page = Math.min(filter.page,Math.max(0,pages-1));
      const begin = filter.page*size;
      const count = Math.min(matches.length,begin+size);
      summary.textContent = matches.length ? 'Showing '+(begin+1)+'–'+count+' of '+matches.length+' exercises' : 'No exercises match these filters.';
      list.replaceChildren(...matches.slice(begin,count).map(item => row(item,report)));
      previous.disabled = filter.page === 0;
      next.disabled = filter.page+1 >= pages;
      buttons.hidden = pages <= 1;
    }
    function step(direction) {
      filter.page += direction;
      show();
      list.querySelector('button')?.focus();
    }
    controls.addEventListener('input',() => {
      filter = {text:query.value,kind:kind.value,difficulty:difficulty.value,page:0};
      show();
    });
    const bridge = details('Related exercises');
    const links = el('div','','utility-actions');
    links.append(link('24-week baseline exercise','#exercise/PSM-00-Q01','reference-link'),
      link('Principal 90 coding diagnostic','#exercise/PSM90-DIAG-CODING','reference-link'));
    bridge.append(links);
    const meta = el('div','','library-meta');
    meta.append(summary,bridge);
    root.replaceChildren(heading('practice','Practice','Choose a timed exercise, a screening format or a project to defend.',
      link('Calibration Lab',trackHref(interviewTrack,'calibration'),'button secondary')),controls,meta,list,buttons);
    show();
  }

  function drawRoadmap(root,state,today) {
    const grid = el('div','','roadmap-layout');
    const roadmap = card('Week by week');
    const list = el('ol','','phase-list');
    weeks.forEach(([focus,...lanes],index) => {
      const day = index*7+1;
      const li = el('li');
      const pane = details((index === 12 ? 'Days 85–90' : 'Week '+(index+1))+' · '+focus);
      pane.open = Math.floor((dayOf(state,today)-1)/7) === index;
      pane.append(el('p',lanes.map(lane => sections[lane]).join(' · '),'muted'));
      pane.append(button('Open day '+day,() => {
        planDay = day;
        location.hash = 'interview';
      }));
      li.append(pane);
      list.append(li);
    });
    roadmap.append(list);
    const side = el('div','','interview-sidebar');
    const protocol = card('Independent practice protocol');
    const steps = el('ol','','principal-list');
    const actions = ['Understand the prompt and state its constraints.', 'Recall relevant concepts from memory.',
      'Design the approach.', 'Implement or work through it yourself.', 'Test and gather evidence.',
      'Explain your reasoning in English.', 'Review the result and log mistakes.', 'Repeat later with a changed assumption.'];
    steps.append(...actions.map(action => el('li',action)));
    protocol.append(steps,el('p','Use books, official documentation or editorials during learning and review. Follow the tool restrictions of the interview when you run a mock. If you use help, record it.'));
    const rehearsal = card('First-day rehearsal');
    const quickStart = details('Open the optional four-hour orientation');
    const orientation = el('ul','','principal-list');
    for (const [ids,minutes,label] of firstDayRehearsal) {
      const line = el('li',label+' · '+minutes+' min');
      if (ids.length) {
        const links = el('div','','utility-actions');
        for (const id of ids) {
          const item = byId.get(id);
          links.append(link(item.title,'#interview/exercise/'+item.id,'text-button'));
        }
        line.append(links);
      }
      orientation.append(line);
    }
    quickStart.append(el('p','Use these activities as a separate orientation or substitutable practice. On the formal baseline days, prioritize the scheduled benchmark timeboxes.'),orientation);
    rehearsal.append(quickStart);
    const plan = card('Budget allocation');
    const factor = state.settings.budget/25;
    plan.append(items(budgets.map(([name,hours,work]) => name+' · '+Number((hours*factor).toFixed(1))+' h/week · '+work)),
      el('p','The allocation is approximate. English and security practice can be part of a coding, design or mock session. Record actual time once.','muted'));
    const sources = card('Practice references');
    const links = [
      ['LeetCode','https://leetcode.com/problemset/'],['CSES','https://cses.fi/problemset/'],
      ['System Design Primer','https://github.com/donnemartin/system-design-primer'],
      ['SQLBolt','https://sqlbolt.com/'],['OWASP ASVS','https://owasp.org/www-project-application-security-verification-standard/'],
      ['Google SRE book','https://sre.google/sre-book/table-of-contents/'],
    ];
    const resources = el('ul','','principal-list');
    for (const [title,url] of links) {
      const li = el('li');
      li.append(link(title,url,'reference-link'));
      resources.append(li);
    }
    sources.append(resources);
    const mockBank = card('Interview formats');
    const formats = details('Show all 17 mock formats');
    formats.append(items(mockFormats.map(({title,minutes,count}) => title+' · '+minutes+' min · '+count+' scenarios')));
    mockBank.append(el('p','Choose sessions that fit your schedule. A mock can also serve as that day’s technical practice.'),formats);
    side.append(protocol,rehearsal,plan,mockBank,sources);
    grid.append(roadmap,side);
    root.replaceChildren(heading('roadmap','Roadmap','Build from fundamentals to engineering, security and full interview loops.'),grid);
  }

  function drawProgress(root,state,today) {
    const report = interviewReport(state);
    const grid = el('div','','progress-grid interview-progress');
    const benchmark = card('Baseline and checkpoints');
    const baselineScore = report.benchmarks[0].score;
    report.benchmarks.forEach((result,index) => {
      const heading = index === 0 ? 'Initial baseline' : 'Day '+result.day;
      const difference = result.score === null || baselineScore === null || !index ? '' : ' · '+(result.score-baselineScore >= 0 ? '+' : '')+(result.score-baselineScore)+' vs baseline';
      const panel = details(heading+' · '+(result.score === null ? result.rated+'/8 independent' : result.score+'/100'+difference));
      if (result.score !== null) panel.append(el('p',scale.find(([max]) => result.score <= max)[1]));
      benchmarks[index].forEach(item => {
        const value = result.skills[item.skill];
        const display = value === null ? report.first.has(item.id) ? ' · logged outside independent scoring' : '' : ' · '+value+'/100';
        const label = checkpointSkills[item.skill]+display;
        if (checkpointAvailable(state,item,today)) {
          const action = button(label,() => open(item),'text-button');
          action.dataset.dialogReturn = item.id;
          const line = el('p');
          line.append(action);
          panel.append(line);
        } else panel.append(el('p',label+' · scheduled','muted'));
      });
      benchmark.append(panel);
    });
    benchmark.append(el('p','Each benchmark uses eight fresh prompts and 390 minutes. Scores are self-assessments based on the first unfamiliar independent attempt for each skill.','muted'));

    const skillProfile = card('Independent skill profile');
    const profiles = [
      ['Problem solving',['algorithm','fundamentals']],['Algorithms',['algorithm']],['Live coding',['coding']],
      ['Backend engineering',['backend','capstone']],['System design',['design']],['Architecture',['architecture']],
      ['Security engineering',['security']],['Debugging',['debugging']],['Database engineering',['sql','recovery']],
      ['Code review and testing',['review','quality']],['Technical English',['english','portfolio']],['Behavioral and HR',['behavioral','hr']],
    ];
    const attemptsByKind = Object.groupBy([...report.first.values()].map(([,attempt]) => attempt)
      .filter(attempt => attempt.help === 'none'),attempt => byId.get(attempt.exerciseId).kind);
    const profile = el('ul','','principal-list');
    for (const [name,kinds] of profiles) {
      const rated = kinds.flatMap(kind => attemptsByKind[kind] ?? []);
      const average = rated.length ? Math.round(rated.reduce((total,attempt) => total+score(attempt),0)/rated.length) : null;
      profile.append(el('li',name+' · '+(average === null ? 'Awaiting evidence' : average+'/100 from '+rated.length+' first attempts')));
    }
    skillProfile.append(el('p','Practice averages include independent first attempts, including partial results. Benchmarks are scored separately.'),profile);
    const progress = card('Independent practice evidence');
    const attempts = Object.values(state.attempts);
    const topicCoverage = new Set(report.eligible.filter(({item}) => item.kind === 'algorithm').map(({item}) => item.topic));
    const topics = details('Algorithm topics practiced · '+topicCoverage.size+' / '+algorithmTopics.length);
    topics.append(items(algorithmTopics.map(topic => topic+(topicCoverage.has(topic) ? ' · independent evidence' : ' · awaiting evidence'))));
    progress.append(el('p',attempts.length+' logged attempts · '+report.aided+' aided · '+report.ai+' with AI · '+report.reviewPasses+' qualifying retests.'));
    for (const [skill,bands] of Object.entries(bankTargets)) {
      const index = [15,25,35].indexOf(state.settings.budget);
      const value = report.totals[skill] ?? 0;
      const name = skill === 'mock' ? 'Full interview loops' : sections[skill];
      const line = el('div','','interview-meter');
      const meter = el('progress','','bar');
      meter.max = bands[index];
      meter.value = value;
      meter.setAttribute('aria-label',name+' practice goal');
      const label = el('div','','card-top');
      label.append(el('span',name),el('span',value+' / '+bands[index]+' · bank goal '+bands[3],'muted'));
      line.append(label,meter);
      progress.append(line);
    }
    progress.append(topics,el('p','Goals count distinct exercises with qualifying independent evidence. One full backend project requires all six capstone stages.','muted'));

    const queue = card('Spaced review queue');
    queue.id = 'interview-review-card';
    queue.tabIndex = -1;
    const pending = dueReviews(state,today,report.first);
    queue.append(el('p',pending.length ? pending.length+' exercises due. A failed retest stays eligible for the next day.' : 'No active retests are due.'));
    const reviews = el('ul','','entry-list');
    pending.slice(0,reviewLimit).forEach(review => {
      const li = el('li');
      const action = button('Retest',() => interview.open(review.exercise,review));
      action.setAttribute('aria-label','Retest '+review.exercise.title);
      action.dataset.dialogReturn = 'review-'+review.exercise.id;
      li.append(el('span',review.exercise.title+' · +'+review.offset+'d · due '+review.date),action);
      reviews.append(li);
    });
    queue.append(reviews);
    if (pending.length > reviewLimit) queue.append(button('Show more retests',() => {
      reviewLimit += 12;
      drawProgress(root,state,today);
      root.querySelector('.interview-progress h1, #interview-progress-title')?.focus({preventScroll:true});
    }));
    queue.append(el('p','Reviews open 1, 3, 7, 14 and 30 days after the original attempt.','muted'));

    const journal = card('Mistake journal and history');
    const records = [...Object.values(state.attempts).map(attempt => ({attempt,item:byId.get(attempt.exerciseId)})),
      ...Object.values(state.reviews).map(attempt => ({attempt,item:byId.get(state.attempts[attempt.attemptId].exerciseId),review:true}))];
    records.sort((a,b) => b.attempt.updatedAt-a.attempt.updatedAt);
    if (!records.length) journal.append(el('p','Attempts and retests will appear here.'));
    const newer = el('div');
    let shown = 0;
    const more = button('Show more history',() => fillHistory());
    function fillHistory() {
      for (const {item,attempt,review} of records.slice(shown,shown+8)) {
        const title = item.title+' · '+attempt.date+' · '+score(attempt)+'/100'+(review ? ' retest' : '');
        const pane = details(title);
        const evidence = [sections[item.kind],item.difficulty,attempt.minutes+' min',helpOptions[attempt.help],attempt.outcome].filter(Boolean);
        pane.append(el('p',evidence.join(' · '),'muted'),el('p',attempt.evidence,'principal-text'));
        const notes = [['Error',attempt.errorType],['Root cause',attempt.rootCause],['Knowledge gap',attempt.knowledgeGap],
          ['Repair',attempt.repair],['Peer observations',attempt.peer]].filter(([,value]) => value);
        if (notes.length) pane.append(items(notes.map(([label,value]) => label+' · '+value)));
        const due = pending.find(entry => entry.exercise.id === item.id);
        if (!review && due) pane.append(el('p','Next review due '+due.date,'muted'));
        newer.append(pane);
      }
      shown += 8;
      more.hidden = shown >= records.length;
    }
    journal.append(newer,more);
    fillHistory();

    const acceptance = card('Final acceptance gate');
    acceptance.classList.add('full');
    const passed = report.gates.filter(gate => gate.passed).length;
    const bar = el('progress','','bar');
    bar.max = report.gates.length;
    bar.value = passed;
    bar.setAttribute('aria-label','Final acceptance evidence progress');
    const rates = ['Easy','Medium'].map(level => {
      const sample = report.rate[level];
      return level+' · '+(sample.percent === null ? 'No unfamiliar attempts' : sample.passed+'/'+sample.total+' on time · '+sample.percent+'%');
    });
    acceptance.append(el('p',passed+' / '+report.gates.length+' requirements passed'),bar,el('p',rates.join(' | '),'muted'),
      el('p','The Easy and Medium rates use first unfamiliar attempts. The sample must contain at least five Easy and seven Medium prompts. Other gates require the indicated number of distinct qualifying exercises and recorded evidence.','muted'));
    const gates = el('ul','','entry-list');
    for (const gate of report.gates) {
      const li = el('li');
      const action = button(gate.passed ? 'View evidence' : 'Add evidence',() => interview.gate(gate),'text-button');
      action.setAttribute('aria-label',action.textContent+' · '+gate.title);
      action.dataset.dialogReturn = 'gate-'+gate.id;
      li.append(el('span',(gate.passed ? 'Passed · ' : '')+gate.title),action);
      gates.append(li);
    }
    acceptance.append(gates);
    const reportStatus = status('');
    const copy = button('Copy readiness report',async () => {
      const summary = [
        'Interview Mastery 90 · '+today,
        'Weekly budget · '+state.settings.budget+' hours',
        ...report.benchmarks.map(result => (result.day === 1 ? 'Initial baseline' : 'Day '+result.day)+' · '+
          (result.score === null ? result.rated+'/8 independent scores' : result.score+'/100')),
        ...rates,
        'Final gate · '+passed+'/'+report.gates.length+' requirements passed',
        'Independent retests passed · '+report.reviewPasses,
        'Logged attempts · '+attempts.length+' · aided '+report.aided+' · used AI '+report.ai,
      ].join('\n');
      try {
        await navigator.clipboard.writeText(summary);
        reportStatus.textContent = 'Readiness report copied.';
      } catch {
        if (reportStatus.nextElementSibling) return;
        const manual = field(acceptance,'Readiness report','textarea',{value:summary,readOnly:true,rows:8,className:'interview-report'});
        manual.focus();
        manual.select();
        reportStatus.textContent = 'Copy the selected report text.';
      }
    });
    acceptance.append(copy,reportStatus);
    grid.append(benchmark,progress,queue,journal,skillProfile,acceptance);
    const title = heading('progress','Progress','Compare independent results across checkpoints, revisit mistakes and show your evidence.');
    title.querySelector('h1').tabIndex = -1;
    root.replaceChildren(title,grid);
  }

  const draw = {workspace:drawWorkspace,practice:drawPractice,roadmap:drawRoadmap,progress:drawProgress};
  return {draw:(view,root,state,today = localDate()) => draw[view](root,state,today),open};
}
