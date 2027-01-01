import {el,link,field,choice} from '../dom.mjs';
import {queue} from '../europe-state.mjs';
import {languages} from './tracks.mjs';
import {sections,securityGroups,findCourses,groupURL,lookup} from './catalog.mjs';
import {priorities,checkStatus} from './retention.mjs';

const paths={
  build:['Build a backend service','mastery-24 node backend stacklab'],
  systems:['Move into technical leadership','craft design architecture principal-90'],
  platform:['Operate a production service','network devops-60 ops cloudlab devsecops'],
  security:['Design safer software','security-lab appsec identity supply response'],
  career:['Prepare for an international interview','interview-90 languages ielts']
};
const symbols={
  build:'M8 6 2 12l6 6M16 6l6 6-6 6M14 3l-4 18',
  systems:'M9 3h6v5H9zM3 16h6v5H3zM15 16h6v5h-6zM12 8v4M6 16v-4h12v4',
  platform:'M7 19h11a4 4 0 0 0 0-8 6.5 6.5 0 0 0-13-1 4.6 4.6 0 0 0 2 9ZM9 12l3-3 3 3m-3-3v7',
  security:'M12 2 3 6v5q1 7 9 11 8-4 9-11V6zM8 11l3 3 5-5',
  career:'M3 7h18v14H3zM8 7V3h8v4M3 12q9 4 18 0M12 13v3',
  languages:'M3 5h12M9 2v3M6 8q2 5 7 7M13 5Q11 14 3 18M13 21l4.5-11L22 21M15 17h5',
  ielts:'M3 17v-6a9 9 0 0 1 18 0v6M3 12h4v8H5l-2-2zM21 12h-4v8h2l2-2zM10 21h5'
};
function icon(id){
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  const path=document.createElementNS(svg.namespaceURI,'path');
  svg.setAttribute('viewBox','0 0 24 24');
  svg.setAttribute('aria-hidden','true');
  path.setAttribute('d',symbols[id]);
  svg.append(path);
  return svg;
}
function region(cls,...nodes){
  const item=el('div','',cls);
  item.append(...nodes);
  return item;
}
const fa=s=>Object.assign(el('p',s),{lang:'fa',dir:'rtl'});
const side=(title,target)=>link(title,target,'guide-text');
function asCourse(id){
  return id==='languages'?{title:'Languages',href:'#languages'}:lookup.get(id);
}
const statuses={new:'Applied exercise',draft:'Finish notes',review:'Review due',repair:'Correct a miss',apply:'Collect evidence',recorded:'Review notes'};
function card(c,state,today){
  const primary=region('guide-main-link');
  primary.append(el('small',c.scope),el('h2',c.title));
  if(c.about)primary.append(el('p',c.about));
  const status=checkStatus(state.applied[c.id],today);
  const row=region('guide-tools',side('Open course →',c.href),side(statuses[status.kind],'#applied/'+c.id));
  for(const a of row.children)a.setAttribute('aria-label',a.textContent+' · '+c.title);
  const tile=region('guide-tile',primary,row);
  tile.dataset.group=c.group;
  if(Object.hasOwn(languages,c.id)){
    const q=queue(Array.from({length:24},(_,i)=>({n:i+1})),c.id,state.europe,today);
    const next=q.due[0]||q.next;
    const vocabulary=Object.entries(state.europe).filter(([id,r])=>id.startsWith(c.id+'/w')&&r.last?.due<=today).length;
    primary.append(el('p',q.completed.length+' / 24 recorded · '+q.due.length+' due'));
    const shortcut=next?side((q.due.length?'Review':'Unit')+' '+next.n,c.href+'/'+next.n):side('Assessment',c.href+'/test5');
    tile.append(region('guide-tools',shortcut,side('Vocabulary · '+vocabulary+' due',c.href+'/words'),side('From zero','#languages/start/'+c.id)));
  }
  return tile;
}

function roadmap(state){
  const box=region('guide-path');
  const menu=region('guide-options');
  const goals=field(menu,'My goal','select');
  for(const [key,[title]] of Object.entries(paths))choice(goals,key,title);
  const steps=el('ol');
  goals.onchange=()=>{
    const ids=paths[goals.value][1].split(' ');
    steps.replaceChildren(...ids.map(id=>{
      const c=asCourse(id);
      const item=el('li');
      item.append(side(c.title,c.href));
      return item;
    }));
  };
  goals.value=Object.keys(paths).find(k=>paths[k][1].split(' ').includes(state.plan.main))||'build';
  goals.onchange();
  box.append(menu,steps);
  return box;
}
function topics(){
  const list=region('guide-topics');
  for(const [id,[label,sub,keys]] of Object.entries(sections)){
    const a=link('',groupURL(id),'guide-topic');
    a.dataset.group=id;
    const count=keys.split(' ').length;
    a.append(region('guide-symbol',icon(id),el('span',count+' '+(count===1?'track':'tracks'))),el('h2',label),fa(sub));
    list.append(a);
  }
  return list;
}
function reviewList(state,today){
  const pending=priorities(state.applied,today);
  const shelf=el('details','','guide-help');
  shelf.append(el('summary','Applied exercises · '+pending.length+' open'));
  const list=region('guide-tools');
  if(!pending.length)list.append(el('p','Nothing due. Open an applied exercise to check your reasoning.'));
  for(const {id,kind} of pending)list.append(side(statuses[kind]+' · '+asCourse(id).title,'#applied/'+id));
  shelf.append(list);
  return shelf;
}
function extras(group,root){
  const items={
    career:[['Professional profile','#academy/europe/profile13'],['Compare destinations','#academy/europe/jobs'],['European engineering profile','#academy/europe/career48']],
    build:[['Explore project workshops','#academy/studies'],['Independent cases','#academy/europe/field'],['Transfer practice','#academy/transfer']],
    systems:[['System design workshops','#academy/europe/design24'],['Database workshops','#academy/europe/db16'],['Professional reviews','#academy/review']],
    platform:[['Docker practicum','#academy/europe/docker']],
    languages:[['Relay a workplace message','#applied/languages']],
    ielts:[['مربی شخصی','./ielts.html#coach'],['ماک‌ها','./ielts.html#mocks'],['تلفظ','./ielts.html#pronunciation'],['کارنامه','./ielts.html#progress']]
  }[group];
  if(items)root.append(region('guide-tools guide-extras',...items.map(([label,url])=>side(label,url))));
}

export async function showLibrary({hash,store,today,track}){
  const [prefix,slug]=hash.split('/');
  if(prefix==='applied'&&asCourse(slug)){
    const {exercise}=await import('./exercise.mjs');
    return exercise(slug,asCourse(slug),store,today);
  }
  const group=hash==='languages'?'languages':(prefix==='courses'&&Object.hasOwn(sections,slug)?slug:null);
  const root=region('guide-library');
  const head=region('guide-head');
  const title=region('guide-lead');
  const current=lookup.get(track);
  title.append(group?side('← All subjects','#courses'):el('p','MASTERY LAB  /  DIRECTORY','guide-kicker'),
    el('h1',group?sections[group][0]:'Course library'));
  const search=field(head,'Search courses','input',{type:'search',maxLength:80,dir:'auto',placeholder:group==='languages'?'Dutch, سوئدی…':group?sections[group][0]+'…':'Backend, cloud, سوئدی…'});
  head.prepend(title);
  root.append(head);
  const content=region('guide-content');
  const results=region('guide-results');
  const count=el('p','','muted');
  count.setAttribute('role','status');
  if(!group){
    content.append(topics(),el('h2','Suggested sequence'),roadmap(store.value),reviewList(store.value.applied,today));
    if(current)content.append(side('Back to '+current.title,current.href));
  }else{
    extras(group,content);
    if(group==='languages')content.append(fa('از صفر با دورهٔ ۱۲ روزه شروع کن، یا به درس بعدی و واژه‌هایی که موعد مرورشان رسیده برو. برای هر زبان، تمرین مکالمه و نوشتن جداست.'));
    if(group==='ielts')content.append(fa('آزمون و متن نوشتاری‌ات را بررسی کن. مربی بر اساس اشتباه‌ها و زمان مرور، تمرین بعدی را پیشنهاد می‌دهد.'));
  }
  let sub;
  if(group==='security'){
    const box=region('guide-options');
    sub=field(box,'Focus','select');
    choice(sub,'','All security courses');
    for(const name of Object.keys(securityGroups))choice(sub,name,name);
    sub.onchange=()=>search.oninput();
    root.append(box);
  }
  root.append(content,count,results);
  search.oninput=()=>{
    const term=search.value.trim();
    const keys=sub?.value?securityGroups[sub.value].split(' '):null;
    const filtered=group||term?findCourses(term,group).filter(c=>!keys||keys.includes(c.id)):[];
    content.hidden=!!term;
    count.textContent=!group&&!term?'':filtered.length===0?'No matches. Try a shorter term or search all subjects.':filtered.length+' '+(filtered.length===1?'result':'results');
    results.replaceChildren(...filtered.map(c=>card(c,store.value,today)));
  };
  search.oninput();
  return root;
}
