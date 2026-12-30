import {$,link,el} from '../dom.mjs';
import {offlineKit} from '../offline-kit.mjs';
import {names,languages,languageKey} from './tracks.mjs';
import {trackHref} from '../curriculum-ui.mjs';
import {courseFor,lookup} from './catalog.mjs';
import {checkStatus} from './retention.mjs';

const hidden=(selector,value)=>{$(selector).hidden=value;};
const libraryRoute=hash=>/^(courses|applied)(\/|$)/.test(hash)||hash==='languages';
export function installGuide(){
  const screen=$('#guide-screen'),picker=$('#track-picker'),help=$('#help-panel');
  const summary=picker.querySelector('summary');
  const languageNav=$('#language-nav');
  const offline=el('details','','guide-help');
  offline.id='language-offline';
  offline.append(el('summary','Offline access'));
  const main=$('.navigation');
  let cancel;
  let revision=0,context,priorHash='',lastTechnical='mastery-24';
  picker.addEventListener('keydown',e=>{
    if(e.key==='Escape'){picker.open=false;summary.focus();}
  });
  document.addEventListener('click',e=>{
    if(!picker.contains(e.target)) picker.open=false;
  });
  const advise=async(root,n)=>{
    try{
      const {mountCoach}=await import('./coach.mjs');
      if(n===revision&&root.isConnected){
        cancel=()=>mountCoach(root,null);
        await mountCoach(root,context);
      }
    }catch {
      if(n===revision){root.hidden=false;root.textContent='Study advice unavailable. Continue with your course or reload to retry.';}
    }
  };
  help.ontoggle=()=>{if(help.open&&!help.hidden) advise($('#detail-coach'),revision);};
  function begin(hash,track,route,view,store,today){
    const token=++revision;
    cancel?.();
    cancel=null;
    const library=libraryRoute(hash);
    const language=track==='academy'?languageKey(route):null;
    const special=library||Boolean(language);
    if(!special) lastTechnical=track;
    const changed=hash!==priorHash;
    priorHash=hash;
    if(special) picker.open=false;
    if(changed) help.open=false;
    main.hidden=special;
    screen.hidden=!library;
    languageNav.hidden=!language;
    if(language||hash==='languages'){
      if(offline.children.length===1)offline.append(offlineKit());
      if(!offline.isConnected)languageNav.after(offline);
    }else offline.remove();
    hidden('#track-controls',special);
    hidden('#study-plan',special);
    hidden('#study-areas',false);
    for(const a of $('#study-areas').querySelectorAll('a')){
      if((a.id==='library-link'&&library&&hash!=='languages')||(a.id==='languages-link'&&(language||hash==='languages')))a.setAttribute('aria-current','page');
      else a.removeAttribute('aria-current');
    }
    help.hidden=special||view==='workspace'||route.startsWith('exercise/');
    if(changed&&special){
      $('#main').focus({preventScroll:true}); window.scrollTo({top:0,behavior:'instant'});
    }
    if(library){
      $('.wordmark').href=trackHref(lastTechnical);
      hidden('#curriculum-panel',true);hidden('#curriculum-loading',true);
      // A cross-tab update or midnight refresh must not clear an unfinished response.
      if(!changed&&screen.querySelector('[data-editing]'))return true;
      if(changed)screen.replaceChildren(el('p','Opening library…','muted'));
      import('./library.mjs').then(async({showLibrary})=>{
        if(token!==revision)return;
        const draw=await showLibrary({hash,store,today,track:lastTechnical});
        if(token!==revision)return;
        screen.replaceChildren(draw);
        document.title=draw.querySelector('h1').textContent+' · Mastery Lab';
      }).catch(()=>{
        if(token===revision)screen.replaceChildren(el('p','Unable to load this page. Check your connection and reload.'),link('Return to workspace',trackHref(lastTechnical),'button secondary'));
      });
      return true;
    }
    screen.replaceChildren();
    const id=courseFor(track,route);
    const course=lookup.get(id);
    document.title=(course?.title||names[track])+' · Mastery Lab';
    $('#current-track').textContent=names[track];
    const unit=$('#guide-case');
    unit.href='#applied/'+id;
    const kind=checkStatus(store.value.applied[id],today).kind;
    unit.textContent=kind==='review'?'Review exercise':kind==='repair'?'Retry exercise':'Applied exercise';
    if(language){
      languageNav.replaceChildren(link('All languages','#languages'),link(languages[language],'#languages/'+language),
        link('Vocabulary','#languages/'+language+'/words'),link('Conversation','#languages/talk/'+language),
        link('Applied exercise','#applied/'+language));
    }
    context={state:store.value,track,route,today};
    return false;
  }
  function complete(track,route,view){
    const language=track==='academy'&&languageKey(route);
    if(language){
      $('.wordmark').href='#courses';
      // Keep classic routes working for bookmarks, and stay in the dedicated
      // language space when the learner arrived through its own address.
      if(location.hash.startsWith('#languages/')){
        for(const a of $('#practice').querySelectorAll('a[href^="#academy/europe"]')){
          const path=a.hash.slice('#academy/'.length);
          if(path==='europe') a.href='#languages';
          else if(languageKey(path)) a.href='#languages/'+path.slice(7);
        }
      }
    }else if(view==='workspace') advise($('#workspace-coach'),revision);
    else if(help.open&&!help.hidden) advise($('#detail-coach'),revision);
  }
  return {begin,complete};
}
