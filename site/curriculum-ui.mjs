import { $,el } from './dom.mjs';

export const securityTrack = 'security';
export const masteryTrack = 'mastery-24';
export const principalTrack = 'principal-90';
export const devopsTrack = 'devops-60';
export const redReadinessTrack = 'red-readiness-90';
export const reverseTrack = 'reverse-90';
export const socialTrack = 'social-90';
export const interviewTrack = 'interview-90';
export const views = ['workspace','practice','roadmap','progress'];
const paths = {[securityTrack]:'security',[masteryTrack]:'mastery',[principalTrack]:'principal',[devopsTrack]:'devops',[interviewTrack]:'interview',[redReadinessTrack]:'red-readiness',[reverseTrack]:'reverse',[socialTrack]:'social'};
const tracks = Object.fromEntries(Object.entries(paths).map(([id,path]) => [path,id]));
const workspaceDate = new Intl.DateTimeFormat('en',{dateStyle:'medium',timeZone:'UTC'});

export function curriculumRoute(hash) {
  const [prefix,...rest] = hash.split('/');
  if (!Object.hasOwn(tracks,prefix)) return {route:hash};
  return {track:tracks[prefix],route:rest.join('/') || 'workspace'};
}

export function trackHref(track,view = 'workspace') {
  const prefix = paths[track];
  return '#'+prefix+(track === interviewTrack && view === 'workspace' ? '' : '/'+view);
}

export function mountCurriculumTabs(activate) {
  const panel = $('#curriculum-panel');
  const list = $('#curriculum-tabs');
  const tabs = [...list.querySelectorAll('[role="tab"]')];
  for (const tab of tabs) tab.addEventListener('click',() => activate(tab.dataset.curriculum));
  list.addEventListener('keydown',event => {
    const index = tabs.indexOf(event.target);
    if (index < 0 || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const columns = matchMedia('(max-width:680px)').matches ? 2 : matchMedia('(max-width:960px)').matches ? 4 : tabs.length;
    const move = {
      ArrowLeft:(index+tabs.length-1)%tabs.length,
      ArrowUp:index >= columns ? index-columns : index+Math.floor((tabs.length-1-index)/columns)*columns,
      ArrowDown:index+columns < tabs.length ? index+columns : index%columns,
      ArrowRight:(index+1)%tabs.length,
      Home:0,
      End:tabs.length-1,
    };
    if (!Object.hasOwn(move,event.key) || (/^Arrow(Up|Down)$/.test(event.key) && columns === tabs.length)) return;
    event.preventDefault();
    const tab = tabs[move[event.key]];
    tab.focus();
    activate(tab.dataset.curriculum);
  });
  return {
    hasFocus:() => list.contains(document.activeElement),
    select(track) {
      for (const tab of tabs) {
        const selected = tab.dataset.curriculum === track;
        tab.setAttribute('aria-selected',String(selected));
        tab.tabIndex = selected ? 0 : -1;
        if (selected) panel.setAttribute('aria-labelledby',tab.id);
      }
      document.documentElement.dataset.curriculum = track;
    },
  };
}

export function pageHeading(id,title,description,...controls) {
  const root = el('div','','page-heading');
  const copy = el('div');
  const heading = el('h1',title);
  heading.id = id;
  copy.append(heading,el('p',description));
  root.append(copy);
  if (controls.length) {
    const actions = el('div','','page-actions');
    actions.append(...controls);
    root.append(actions);
  }
  return root;
}

export function panelCard(title,...children) {
  const card = el('article','','card progress-card');
  card.append(el('h2',title),...children);
  return card;
}

export function exerciseRow(title,caption,actions) {
  const root = el('li','','card exercise-row');
  const description = el('div','','exercise-copy');
  if (caption) description.append(el('p',caption,'exercise-meta'));
  description.append(el('strong',title,'exercise-title'));
  root.append(description);
  if (actions) root.append(actions);
  return root;
}

export function drawWorkspaceFrame({title,accent,context,description,action,stats},track,date) {
  $('#hero-phase').textContent = context;
  $('#hero-title').replaceChildren(document.createTextNode(title+' '),el('em',accent));
  $('#hero-note').textContent = description;
  $('#hero-note').removeAttribute('lang');
  $('#hero-note').removeAttribute('dir');
  const start = $('#start');
  start.textContent = action.label;
  start.onclick = action.run;
  $('#hero-roadmap').href = trackHref(track,'roadmap');
  const trainingDate = $('#training-date');
  trainingDate.dateTime = date;
  trainingDate.textContent = workspaceDate.format(new Date(date))+' · Tehran';
  $('#workspace-stats').replaceChildren(...stats.map(({label,value,detail,destination,meter}) => {
    const card = el(destination ? 'a' : 'article','','card stat');
    card.dataset.spot = '';
    if (destination) card.href = trackHref(track,destination);
    const icon = el('span','','stat-icon');
    icon.setAttribute('aria-hidden','true');
    const title = el('span',label);
    const top = el('div','','stat-label');
    top.append(icon,title);
    card.append(top,el('strong',String(value),'stat-value'),el('p',detail,'stat-footnote'));
    if (meter) {
      const bar = el('progress','','bar');
      bar.max = meter.total;
      bar.value = meter.completed;
      bar.setAttribute('aria-label',label);
      card.append(bar);
    }
    return card;
  }));
}
