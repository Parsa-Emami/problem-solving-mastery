import {el,link} from '../dom.mjs';
import {focusAreas} from '../plan-state.mjs';
import {names} from './tracks.mjs';
import {recommend} from './coach-model.mjs';

const jobs=new WeakMap();
const labels={
  next:'Next step',retry:'Revisit',setup:'Get started',review:'Review due',resume:'Resume',
  evidence:'Evidence',checkpoint:'Checkpoint',transfer:'Apply it',reflect:'Reflection',
};

// A repeated anchor does not emit hashchange. Move keyboard focus back to the
// active lesson, or to the interview date field, if already at that location.
function focusHere(event,step){
  if(event.altKey||event.ctrlKey||event.metaKey||event.shiftKey||event.button!==0) return;
  if(location.hash!==step.href) return;
  const target=step.kind==='setup'?document.querySelector('#interview-start input'):
    [...document.querySelectorAll('#curriculum-panel h1')].find(title=>!title.closest('[hidden]'));
  if(!target) return;
  event.preventDefault();
  if(target.tagName==='H1') target.tabIndex=-1;
  target.focus();
  target.scrollIntoView({block:'center'});
}

function render(container,step){
  const copy=el('div','','guide-copy');
  const area=names[step.area]??focusAreas[step.area];
  const duration=step.reserve?'Book '+step.minutes+' min':
    step.block<step.minutes?step.block+' of '+step.minutes+' min':step.minutes+' min';
  const meta=el('p',area+' · '+duration,'guide-meta');
  const title=el('strong',labels[step.kind]+' · '+step.title,'guide-title');
  copy.append(meta,title,el('p',step.why,'guide-why'));
  const actions=el('div','','guide-actions');
  const details=el('details','','guide-method');
  details.append(el('summary','How to practise'),el('p',step.method),el('p',step.timing),
    el('p','Based on this browser’s study records and planner settings. Opening the recommendation does not mark anything complete.'));
  const action=link('Open recommendation',step.href,'button secondary');
  action.addEventListener('click',event=>focusHere(event,step));
  actions.append(action,details);
  container.replaceChildren(copy,actions);
  container.hidden=false;
}

// One generation per host. Switching tabs or clearing a recommendation must
// invalidate work that has not finished loading its course module yet.
export async function mountCoach(container,options){
  const revision=Symbol();
  jobs.set(container,revision);
  container.classList.add('guide-coach');
  container.replaceChildren();
  container.hidden=true;
  if(!options) return;
  try{
    const step=await recommend(options);
    if(jobs.get(container)!==revision||!step) return;
    render(container,step);
    return step;
  }catch{
    if(jobs.get(container)!==revision) return;
    container.replaceChildren(el('p','Recommendation unavailable. You can still follow the course outline.','guide-why'));
    container.hidden=false;
  }
}
