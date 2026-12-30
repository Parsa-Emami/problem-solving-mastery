import {names,length} from './guide/tracks.mjs';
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
const paths = {academy:'academy',q1:'q1',node:'node',backend:'backend',[securityTrack]:'security',[masteryTrack]:'mastery',[principalTrack]:'principal',[devopsTrack]:'devops',[interviewTrack]:'interview',[redReadinessTrack]:'red-readiness',[reverseTrack]:'reverse',[socialTrack]:'social'};
const tracks = Object.fromEntries(Object.entries(paths).map(([id,path]) => [path,id]));
const workspaceDate = new Intl.DateTimeFormat('en',{dateStyle:'medium',timeZone:'UTC'});

export function curriculumRoute(hash) {
  const [prefix,...rest] = hash.split('/');
  if(prefix==='languages' && rest.length) return {track:'academy',route:'europe/'+rest.join('/')};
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
    // Use visual rows, at any zoom level.
    const rows = [...new Set(tabs.map(t=>t.offsetTop))];
    const row = rows.indexOf(event.target.offsetTop);
    const adjacent = step => {
      const y=rows[(row+step+rows.length)%rows.length];
      const candidates=tabs.filter(tab=>tab.offsetTop===y);
      const distance=tab=>Math.abs(tab.offsetLeft-event.target.offsetLeft);
      return tabs.indexOf(candidates.sort((a,b)=>distance(a)-distance(b))[0]);
    };
    const move = {
      ArrowLeft:(index+tabs.length-1)%tabs.length,
      ArrowUp:adjacent(-1),
      ArrowDown:adjacent(1),
      ArrowRight:(index+1)%tabs.length,
      Home:0,
      End:tabs.length-1,
    };
    if (!Object.hasOwn(move,event.key) || (/^Arrow(Up|Down)$/.test(event.key) && rows.length===1)) return;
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
  if(names[track]){
    const name=names[track];
    const boundary=name.includes(' & ')?name.lastIndexOf(' & '):name.lastIndexOf(' ');
    title=name.slice(0,boundary);
    accent=name.slice(boundary+1);
    const duration=track==='security'?'2027':length[track];
    if(!context.startsWith(duration)) context=duration+' · '+context;
  }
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
