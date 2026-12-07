import { button,choice,el,field,link } from './dom.mjs';
import { drawWorkspaceFrame,exerciseRow,pageHeading,panelCard,principalTrack,trackHref } from './curriculum-ui.mjs';
import { artifactTypes,capstoneDeliverables,competencies,domains,resources } from './data/principal/catalog.mjs';
import { days,exerciseById,resourceById,sections,weekById } from './data/principal/index.mjs';
import { dailyPlan,hasGateEvidence,meetsRubric,principalScore,qualifies,reportPrincipal,reviewerRoles } from './principal-model.mjs';

const label = value => value.replaceAll('-',' ').replace(/^./,initial => initial.toUpperCase());
const EMPTY = 'No evidence recorded yet.';
const pageSize = 12;

const heading = (view,title,summary,...controls) => pageHeading('principal-'+view+'-title',title,summary,...controls);
const card = panelCard;

function list(items) {
  const root = el('ul','','principal-list');
  root.append(...items.map(value => el('li',value)));
  return root;
}

function action(title,callback,caption = title) {
  const control = button(caption,callback,'button secondary');
  control.dataset.dialogReturn = title;
  control.setAttribute('aria-label',title);
  return control;
}

function timeline(items) {
  const root = el('ul','','exercise-list principal-timeline');
  root.append(...items);
  return root;
}

function detail(title,...children) {
  const root = el('details','','principal-details');
  root.append(el('summary',title),...children);
  return root;
}

function reading(resource) {
  const root = el('li');
  root.append(link(resource.title,resource.url,'reference-link'),el('p',resource.section,'muted'));
  return root;
}

function references(items) {
  const root = el('ul','','principal-list');
  root.append(...items.map(reading));
  return root;
}

function drawRadar(profile) {
  const canvas = el('canvas','','principal-radar');
  canvas.width = canvas.height = 480;
  canvas.setAttribute('aria-hidden','true');
  const context = canvas.getContext('2d');
  if (!context) return canvas;
  const center = 240;
  const radius = 182;
  const point = (index,value) => {
    const angle = -Math.PI/2+2*Math.PI*index/profile.length;
    return [center+radius*value*Math.cos(angle),center+radius*value*Math.sin(angle)];
  };
  function path(values) {
    context.beginPath();
    values.forEach((value,index) => {
      const [x,y] = point(index,value);
      if (index === 0) context.moveTo(x,y);
      else context.lineTo(x,y);
    });
    context.closePath();
  }
  const theme = getComputedStyle(document.documentElement);
  context.strokeStyle = theme.getPropertyValue('--chart-grid').trim();
  context.lineWidth = 1.5;
  for (const ring of [.25,.5,.75,1]) {
    path(profile.map(() => ring));
    context.stroke();
  }
  context.font = '23px sans-serif';
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillStyle = theme.getPropertyValue('--text').trim();
  profile.forEach((item,index) => {
    context.beginPath();
    context.moveTo(center,center);
    context.lineTo(...point(index,1));
    context.stroke();
    context.fillText(String(index+1),...point(index,1.14));
  });
  if (profile.some(item => item.average !== null)) {
    path(profile.map(item => (item.average ?? 0)/100));
    const accent = theme.getPropertyValue('--accent').trim();
    context.fillStyle = accent;
    context.globalAlpha = .28;
    context.fill();
    context.globalAlpha = 1;
    context.strokeStyle = accent;
    context.lineWidth = 3;
    context.stroke();
  }
  return canvas;
}

export function createPrincipalViews(workbench) {
  let page = 0;
  const filters = {search:'',domain:'all',classification:'all',week:'all',status:'all'};
  let roadmapMode = 'week';
  const expanded = new Set();
  const exerciseAction = item => action('Open '+item.title,() => workbench.open(item),'Open');
  const reviewAction = entry => action('Retest '+entry.item.title,() => workbench.open(entry.item,entry),'Retest');
  const reviewList = items => items.length
    ? timeline(items.map(item => exerciseRow(item.item.title,'Due '+item.due+' · '+item.offset+'-day interval',reviewAction(item))))
    : el('p','Your Principal review queue is clear.','muted');

  function workspace(root,state,today,report) {
    const plan = dailyPlan(state,today,report);
    const planBlock = card('Today’s plan',el('p','Day '+plan.day+' / 90 · '+plan.milestone.title+' · '+state.settings.budget+' hours/week','muted'));
    planBlock.append(reviewList(plan.reviews));
    if (plan.core.length) planBlock.append(timeline(plan.core.map(item => exerciseRow(item.title,'Core · '+item.minutes+' min · scheduled for day '+item.day,exerciseAction(item)))));
    if (plan.stretch) planBlock.append(timeline([exerciseRow(plan.stretch.title,'Stretch · '+plan.stretch.minutes+' min',exerciseAction(plan.stretch))]));
    if (!plan.core.length && !plan.stretch) planBlock.append(el('p','Use the review queue or open a milestone on the roadmap.','muted'));
    if (plan.blocked) planBlock.append(el('p',plan.blocked+' planned core exercises have prerequisite gates still open.','muted'));
    planBlock.append(link('Open roadmap','#roadmap','text-button'));

    const focus = card('Focus session',el('p','Retrieve prior concepts, solve independently, test the result and record an observation. Timers are available in each exercise.','muted'));
    const next = plan.reviews[0] ?? plan.core[0] ?? plan.stretch;
    if (next) focus.append(next.item ? reviewAction(next) : exerciseAction(next));
    drawWorkspaceFrame({
      title:'Principal',accent:'90',
      context:'Day '+plan.day+' of 90',
      description:'Practice engineering decisions, test your trade-offs and build a portfolio of defensible evidence.',
      action:{label:next?.item ? 'Start review' : next ? 'Continue practice' : 'Browse exercises',
        run:() => next ? workbench.open(next.item ?? next,next.item ? next : undefined) : location.hash = trackHref(principalTrack,'practice')},
      stats:[
        {label:'Core exercises',value:report.coreCompleted+' / '+report.coreTotal,detail:'Recorded core attempts',destination:'progress',
          meter:{completed:report.coreCompleted,total:report.coreTotal}},
        {label:'Weekly gates',value:report.passed.size+' / 12',detail:'Passed assessments',destination:'roadmap'},
        {label:'Reviews due',value:report.due.length,detail:'Independent retests',destination:'reviews'},
      ],
    },principalTrack,today);
    focus.append(link('Browse exercises','#practice','text-button'));

    const observed = report.competencyScores.filter(item => item.average !== null).sort((a,b) => a.average-b.average);
    const weaknesses = card('Weakest competencies',list((observed.length ? observed : report.competencyScores).slice(0,3).map(item =>
      item.title+' · '+(item.average !== null ? item.average+' / 100 observed · '+item.count+' of '+item.total+' independent' : 'awaiting evidence'),
    )));
    const notes = card('Workspace notes',el('p',state.notes.body || 'Capture questions and follow-ups for your next session.','principal-text'));
    notes.append(action('Edit workspace notes',workbench.notes));

    const artifactEntries = Object.entries(state.artifacts).sort((a,b) => b[1].updatedAt-a[1].updatedAt);
    const artifacts = card('Design artifact editor',action('New design artifact',() => workbench.artifact()));
    artifacts.append(artifactEntries.length ? timeline(artifactEntries.map(([id,item]) => exerciseRow(item.title,
      artifactTypes[item.type]+' · '+(item.verified ? 'Evidence verified' : 'Draft'),action('Edit artifact '+item.title,() => workbench.artifact(id),'Edit'))))
      : el('p','Save ADRs, diagrams, runbooks and other evidence for exercises and the capstone.','muted'));

    const decisionEntries = Object.entries(state.decisions).sort((a,b) => b[1].updatedAt-a[1].updatedAt);
    const journal = card('Decision journal',action('New decision',() => workbench.decision()));
    journal.append(decisionEntries.length ? timeline(decisionEntries.map(([id,item]) => exerciseRow(item.decision,item.outcome,
      action('Edit decision '+item.decision,() => workbench.decision(id),'Edit')))) : el('p',EMPTY,'muted'));

    const inboxItems = report.attempts.filter(item => !item.verified || !item.artifactIds.length).slice(0,6);
    const inbox = card('Evidence inbox',el('p',inboxItems.length ? 'Recent attempts awaiting verification or an artifact link.' : 'No recent attempts awaiting evidence.','muted'));
    if (inboxItems.length) inbox.append(timeline(inboxItems.map(item => exerciseRow(exerciseById.get(item.exerciseId).title,
      item.verified ? 'Artifact link pending' : 'Verification pending',action('Add artifact for '+item.exerciseId,() => workbench.artifact(null,item.exerciseId,item.id),'Add artifact')))));
    const layout = el('div','','workspace-columns');
    layout.append(planBlock,focus);
    const grid = el('div','','progress-grid principal-grid workspace-tools');
    grid.append(weaknesses,notes,artifacts,journal,inbox,
      card('References',references((plan.milestone.sources ?? ['architecture','sre','staff-path']).map(id => resourceById.get(id)))));
    root.replaceChildren(layout,grid);
  }

  function practice(root,state,report) {
    const controls = el('div','','card library-controls');
    const search = field(controls,'Search exercises','input',{type:'search',maxLength:120,value:filters.search});
    const domain = field(controls,'Domain','select');
    const classification = field(controls,'Core or Stretch','select');
    const week = field(controls,'Curriculum week','select');
    const status = field(controls,'Evidence filter','select');
    const options = (control,values) => values.forEach(([value,title]) => choice(control,value,title));
    options(domain,[['all','All domains'],...domains.map(id => [id,label(id)])]);
    options(classification,[['all','All exercises'],['core','Core'],['stretch','Stretch']]);
    options(week,[['all','All weeks'],['0','Diagnostics'],...Array.from({length:12},(_,i) => [String(i+1),'Week '+(i+1)]),['13','Recovery'],['14','Capstone']]);
    options(status,[['all','All statuses'],['new','To do'],['draft','Draft'],['attempted','Attempted'],['independent','Independent evidence']]);
    for (const [key,control] of Object.entries({search,domain,classification,week,status})) {
      control.value = filters[key];
      control.addEventListener('input',() => { filters[key] = control.value; page = 0; draw(); });
    }
    const results = el('ul','','exercise-list');
    const count = el('p');
    count.setAttribute('role','status');
    const clear = button('Clear filters',() => {
      Object.assign(filters,{search:'',domain:'all',classification:'all',week:'all',status:'all'});
      for (const [key,control] of Object.entries({search,domain,classification,week,status})) control.value = filters[key];
      page = 0;
      draw();
      search.focus();
    },'text-button');
    const meta = el('div','','library-meta');
    meta.append(count,clear);
    const paging = el('div','','pagination');
    const previous = button('Previous',() => { page--; draw(); results.querySelector('button')?.focus(); });
    const next = button('Next',() => { page++; draw(); results.querySelector('button')?.focus(); });
    paging.append(previous,next);
    function draw() {
      const searchTerms = filters.search.trim().toLowerCase().split(/\s+/);
      const matching = report.selected.filter(item => {
        const evidence = report.evidenceByExercise.get(item.id);
        const draft = state.drafts[item.id] && !state.drafts[item.id].cleared;
        const progress = evidence?.independent ? 'independent' : evidence ? 'attempted' : draft ? 'draft' : 'new';
        return (filters.domain === 'all' || filters.domain === item.domain)
          && (filters.week === 'all' || Number(filters.week) === item.week)
          && (filters.classification === 'all' || (filters.classification === 'core') === item.core)
          && (filters.status === 'all' || filters.status === progress)
          && searchTerms.every(value => [item.title,item.id,item.domain,item.prompt,item.assessment].join(' ').toLowerCase().includes(value));
      });
      const pages = Math.max(1,Math.ceil(matching.length/pageSize));
      page = Math.max(0,Math.min(page,pages-1));
      const offset = page*pageSize;
      results.replaceChildren(...matching.slice(offset,offset+pageSize).map(item => exerciseRow(item.title,
        [item.id,label(item.domain),label(item.difficulty),item.core ? 'Core' : 'Stretch',item.minutes+' min'].join(' · '),exerciseAction(item))));
      count.textContent = matching.length ? matching.length+' '+(matching.length === 1 ? 'exercise' : 'exercises')+' · '+(offset+1)+'–'+Math.min(offset+pageSize,matching.length) : 'No matching exercises.';
      paging.hidden = pages === 1;
      previous.disabled = page === 0;
      next.disabled = page >= pages-1;
    }
    const intro = heading('practice','Practice','Find diagnostics, timed assessments, production labs and changed-constraint exercises.',
      link('Calibration Lab',trackHref(principalTrack,'calibration'),'button secondary'));
    root.replaceChildren(intro,controls,meta,results,paging);
    draw();
  }

  function roadmap(root,state,today,report) {
    const plan = dailyPlan(state,today,report);
    const controls = el('div','','principal-controls');
    const view = field(controls,'Calendar view','select');
    choice(view,'week','Group by milestone');
    choice(view,'day','Show individual days');
    view.value = roadmapMode;
    const schedule = el('div','','principal-schedule');
    const dag = el('ul','','principal-list');
    const dataById = new Map(competencies.map(item => [item.id,item]));
    for (const item of competencies) {
      const branch = detail(item.title,list(item.requires.length
        ? item.requires.map(id => dataById.get(id).title)
        : ['Start here.']));
      const node = el('li');
      node.append(branch);
      dag.append(node);
    }
    const supplementary = el('div','','principal-grid');
    supplementary.append(card('Prerequisite graph',el('p','Expand a competency to see the skills it depends on.','muted'),dag),
      card('Resource catalog',references(resources)),
      card('Recovery scheduling',el('p','Start with reviews that are due. Open core work whose prerequisite gates are satisfied. Within eligible work, prioritize weaker competencies and earlier days. Missed sessions remain in the backlog. Stretch work depends on the weekly budget.','muted')));
    const summary = 'Day '+plan.day+' of 90 · '+state.settings.budget+' hours/week · '+report.passed.size+' of 12 weekly gates passed.';
    const layout = el('div','','roadmap-layout principal-roadmap');
    layout.append(schedule,supplementary);
    root.replaceChildren(heading('roadmap','Roadmap',summary),controls,layout);

    function draw() {
      const scheduleItems = roadmapMode === 'week' ? sections.map(section => ({
        ...section,key:section.firstDay,items:days.slice(section.firstDay-1,section.lastDay).flatMap(day => day.exercises),
      })) : days.map(day => ({title:'Day '+day.number,firstDay:day.number,lastDay:day.number,key:day.number,items:day.exercises}));
      schedule.replaceChildren(...scheduleItems.map(section => {
        const items = section.items.filter(item => item.stretch <= state.settings.budget);
        const minutes = items.reduce((sum,item) => sum+item.minutes,0);
        const content = el('div','','phase-content');
        const prefix = section.firstDay === section.lastDay ? 'Day '+section.firstDay : 'Days '+section.firstDay+'–'+section.lastDay;
        content.append(el('p',prefix+' · '+Math.floor(minutes/60)+'h '+minutes%60+'m of assigned work.'));
        if (section.requires?.length) content.append(el('p','Prerequisites · '+section.requires.map(id => weekById.get(id).title).join(' · ')));
        if (section.gate) {
          const status = section.id ? report.passed.has(section.id) : section.lastDay === 90 ? report.ready : hasGateEvidence(report.evidenceByExercise.get(section.gate));
          content.append(el('p','Mastery gate · '+(status ? 'Passed' : 'Open')+(section.artifact ? ' · '+artifactTypes[section.artifact]+' evidence required' : '')));
        }
        content.append(timeline(items.map(item => exerciseRow(item.title,
          (roadmapMode === 'week' ? 'Day '+item.day+' · ' : '')+(item.core ? 'Core' : 'Stretch')+' · '+item.minutes+' min',exerciseAction(item)))));
        if (section.sources?.length) content.append(references(section.sources.map(id => resourceById.get(id))));
        const title = section.number ? 'Week '+section.number+' · '+section.title : section.title;
        const group = el('details','','card phase');
        group.append(el('summary',title),content);
        const key = roadmapMode+section.key;
        group.open = expanded.has(key) || !expanded.size && plan.day >= section.firstDay && plan.day <= section.lastDay;
        group.addEventListener('toggle',() => {
          if (group.open) expanded.add(key);
          else expanded.delete(key);
        });
        return group;
      }));
    }
    view.addEventListener('change',() => { roadmapMode = view.value; draw(); });
    draw();
  }

  function progress(root,report) {
    const metrics = [
      ['Coverage score',report.coverage+'%'],
      ['Independent mastery',report.independent+' / 100'],
      ['Retention score',report.retention+' / 100'],
      ['Evidence quality',report.quality+' / 100'],
      ['Artifact coverage',report.artifactCoverage+'%'],
      ['Confidence calibration error',report.calibration === null ? 'Awaiting independent evidence' : report.calibration+' points'],
      ['Review debt',String(report.due.length)],
      ['Time on task',Math.floor(report.minutes/60)+'h '+report.minutes%60+'m'],
      ['Core attempts',report.coreCompleted+' / '+report.coreTotal],
      ['Stretch attempts',report.stretchCompleted+' / '+report.stretchTotal],
      ['Evidence-weighted mastery',report.mastery+' / 100'],
      ['Capstone readiness',report.ready ? 'Evidence requirements met' : 'In progress'],
    ];
    const scores = el('dl','','principal-metrics');
    metrics.forEach(([name,value]) => {
      const metric = el('div');
      metric.append(el('dt',name),el('dd',value));
      scores.append(metric);
    });
    const queue = card('Principal review queue',reviewList(report.due));
    queue.id = 'principal-review-card';
    queue.tabIndex = -1;
    const rubric = card('Evidence scores',scores,el('p','Scores use self-assessed attempts, spaced retests and portfolio evidence. Calibration Lab and capstone reviewer feedback are reported separately.','muted'));
    const profile = competencies.map(skill => report.competencyScores.find(value => value.id === skill.id));
    const key = el('ol','','principal-list');
    key.append(...profile.map(item => el('li',item.title+' · '+(item.average === null ? 'Awaiting evidence' : item.average+' / 100 observed')
      +' · '+item.count+' of '+item.total+' independent ('+item.axis+')')));
    const skills = card('Competency profile',drawRadar(profile),key);
    const capstone = card('Capstone portfolio',el('p',report.documented+' of '+capstoneDeliverables.length+' deliverables documented · '+report.passed.size+' of 12 weekly gates passed.','muted'),
      list(report.deliverables.map(item => item.title+' · '+item.count+' / '+item.minimum+' verified')));
    const attempts = report.attempts.slice(0,12);
    const history = card('Principal practice history',attempts.length ? timeline(attempts.map(item => exerciseRow(
      exerciseById.get(item.exerciseId).title,
      item.date+' · '+principalScore(item.scores)+'/100 · '+(item.aided ? 'Aided' : item.repeated ? 'Repeated prompt' : qualifies(item) ? 'Independent evidence' : 'Below gate criteria'),
      action('View evidence for '+item.exerciseId+' on '+item.date,() => workbench.attempt(item),'View evidence'),
    ))) : el('p',EMPTY,'muted'));
    const reviews = card('Delayed review history');
    if (report.reviewHistory.length) {
      const entries = timeline(report.reviewHistory.map(item => exerciseRow(
        exerciseById.get(item.exerciseId).title,
        item.date+' · day '+item.offset+' · '+(qualifies(item) ? 'Passed' : 'Needs further practice'),
        action('View retest from '+item.date+' for '+item.exerciseId+' at day '+item.offset,() => workbench.attempt(item),'View retest'),
      )));
      reviews.append(detail(report.reviewHistory.length+' recorded review attempts',entries));
    } else reviews.append(el('p','Your delayed reviews will appear here.','muted'));

    const panel = card('Capstone reviewer feedback');
    if (!report.defenses.length) panel.append(el('p','Submit a final architecture defense to record a separate reviewer assessment.','muted'));
    else {
      const [latest] = report.defenses.slice(-1);
      panel.append(action('Record reviewer feedback',() => workbench.panelReview(latest.id)));
      if (report.defenses.length > 1) {
        const previous = report.defenses.slice(0,-1).map((item,index) =>
          exerciseRow('Defense '+(index+1),item.date,action('Record feedback for defense '+(index+1),() => workbench.panelReview(item.id),'Record feedback')),
        );
        panel.append(detail('Earlier defenses',timeline(previous)));
      }
    }
    for (const item of report.panelFeedback) {
      const title = reviewerRoles[item.role]+' · '+item.date;
      const index = report.defenses.findIndex(defense => defense.id === item.attemptId);
      const self = report.defenses[index];
      panel.append(detail(title,el('p',principalScore(item.scores)+' / 100 · '+(meetsRubric(item.scores) ? 'Rubric threshold met' : 'Revision requested')),
        el('p','Defense '+(index+1)+' · learner score '+principalScore(self?.scores)+' / 100','muted'),
        el('p',item.observation,'principal-text'),el('p','Next defense: '+item.nextAction,'principal-text')));
    }
    const repository = document.querySelector('[data-repository]').href;
    panel.append(link('Panel guide and real-work follow-through',repository+'/blob/main/docs/learning-evidence.md#capstone-panel','reference-link'));
    const grid = el('div','','progress-grid principal-grid');
    grid.append(rubric,queue,skills,capstone,history,reviews,panel);
    root.replaceChildren(heading('progress','Progress','Measure practice, independent reasoning, retention and the quality of your portfolio.'),grid);
  }

  return {
    draw(view,root,state,today) {
      const report = reportPrincipal(state,today);
      if (view === 'workspace') workspace(root,state,today,report);
      if (view === 'practice') practice(root,state,report);
      if (view === 'roadmap') roadmap(root,state,today,report);
      if (view === 'progress') progress(root,report);
    },
  };
}
