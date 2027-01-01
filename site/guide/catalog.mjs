import {names,length,languages,languageKey} from './tracks.mjs';
import {trackHref} from '../curriculum-ui.mjs';
import {courseNames,securityHref} from '../field-state.mjs';
import {areas} from '../academy-state.mjs';
import {titles} from '../quarter-state.mjs';

export const securityGroups={
  'Core programmes':'security-lab security red-readiness-90 reverse-90 social-90',
  'Security engineering specialisms':Object.keys(courseNames).join(' '),
  'Defensive project workshops':'ceh pen200 pen210 web200 soc200 th200 ir200 pen300 web300 exp301 ai300'
};
export const sections={
  build:['Software development','حل مسئله، برنامه‌نویسی و تحویل یک سرویس','mastery-24 node backend fullstack stacklab craft academy'],
  systems:['Architecture & leadership','معماری نرم‌افزار، ظرفیت و تصمیم‌های تیمی','principal-90 q1 architecture design archlab'],
  platform:['Cloud & operations','شبکه، استقرار، تاب‌آوری و بازیابی','devops-60 network ops cloudlab devsecops'],
  security:['Security & defense','مهندسی امنیت، دفاع و تحلیل رخداد',Object.values(securityGroups).join(' ')],
  career:['Interviews & careers','تمرین مصاحبه، رزومه و فرصت‌های شغلی اروپا','interview-90'],
  languages:['Languages','هلندی، سوئدی، فرانسوی، آلمانی و نروژی','nl sv fr de nb'],
  ielts:['IELTS preparation','چهار مهارت، آزمون آزمایشی و بازخورد','ielts']
};
export const groupURL=k=>k==='languages'?'#languages':'#courses/'+k;
export const native={nl:'Nederlands · هلندی',sv:'Svenska · سوئدی',fr:'Français · فرانسوی',de:'Deutsch · آلمانی',nb:'Bokmål · نروژی'};
const skills={
  'security-lab':'Practise email security, cloud delivery, AppSec, mainframe access and backend engineering in seven role projects.',
  'mastery-24':'Form a hypothesis, find a counterexample and test the algorithm.',
  'principal-90':'Choose a system boundary and defend a migration with measurable evidence.',
  'devops-60':'Deploy a change, detect failure and rehearse a rollback.',
  backend:'Trace a production incident through APIs, databases and queues.',
  q1:'Build an engineering portfolio on one calendar or take each strand separately.',
  academy:'Choose one project and use the lab to check your implementation.',
  node:'Build an asynchronous service and observe the event loop.',
  security:'Pick one of ten defensive tracks and evaluate a control.',
  'red-readiness-90':'Prepare scope, evidence and a defensive validation plan.',
  'reverse-90':'Explain memory and program behavior with local teaching fixtures.',
  'social-90':'Recognise pressure, verify a request and practise a safe response.',
  'interview-90':'Solve timed problems, explain trade-offs and use a mock panel.',
  network:'Trace a packet across DNS, routing and service boundaries.',
  ielts:'Practise Academic or General Training with a personal coach and four timed forms.'
};
const alias={
  'security-lab':'Cyber Security Engineer Cybersecurity Engineer Security Engineer Senior Application Security Engineer Backend Engineer Central Security Security Specialist Security Engineer II Stores AppSec Security Engineer Stores AppSec AWS Proofpoint ACF2 RACF IAM z/OS مهندسی امنیت امنیت سایبری امنیت نرم افزار امنیت مرکزی امنیت فروشگاه امنیت ایمیل مین فریم بک اند امنیتی',
  'mastery-24':'Problem Solving حل مسئله الگوریتم','principal-90':'Principal 90 پرینسیپال معماری ارشد',
  'devops-60':'DevOps 60 دواپس',backend:'Backend 90 بک اند بک‌اند',q1:'Q1 2027 سیستم دیزاین',
  academy:'Academy آکادمی پروژه',node:'Node.js نود جاوااسکریپت',security:'Security 2027 امنیت',
  'red-readiness-90':'red team readiness دفاع تیم قرمز','reverse-90':'Reverse Engineering 90 مهندسی معکوس',
  'social-90':'Social Engineering مهندسی اجتماعی','interview-90':'Interview 90 مصاحبه',ielts:'آیلتس ایلتس زبان انگلیسی IELTS Band 9',
  design:'طراحی سیستم',architecture:'معماری نرم افزار',fullstack:'فول استک',network:'شبکه',cloudlab:'ابر کلود'
};
export const courses=Object.entries(sections).flatMap(([group,[,,keys]])=>keys.split(' ').map(id=>{
  let title,href,scope,about=skills[id]||'';
  if(Object.hasOwn(names,id)){
    title=names[id]; href=trackHref(id); scope=length[id];
  }else if(Object.hasOwn(areas,id)){
    title=areas[id];href='#academy/course/'+id;scope='Project course';
  }else if(Object.hasOwn(courseNames,id)){
    title=courseNames[id];href=securityHref(id);scope='Security · 8 weeks';
  }else if(Object.hasOwn(titles,id)){
    title=titles[id];href='#q1/course/'+id;scope='30 lessons';
  }else if(Object.hasOwn(languages,id)){
    title=languages[id];href='#languages/'+id;scope='24 units · A0–B2';about=native[id];
  }else if(id==='network'){
    title='Networking for DevOps';href='#devops/network';scope='Network lab';
  }else if(id==='security-lab'){
    title='Security Engineering & Backend';href='./security.html';scope='24 weeks · 7 roles';
  }else if(id==='ielts'){
    title='IELTS · Band 9';href='./ielts.html';scope='12 weeks';
  }else throw Error('Missing course '+id);
  return {id,title,group,href,scope,about};
}));
export const lookup=new Map(courses.map(c=>[c.id,c]));
const plain=s=>s.normalize('NFKC').toLowerCase().replaceAll('ي','ی').replaceAll('ك','ک').replace(/[.,،\s·/\u200c-]+/g,'');
export function findCourses(term,group){
  const q=plain(term);
  return courses.filter(c=>(!group||group===c.group)&&[c.id,c.title,c.scope,c.about,alias[c.id]||'',c.group==='languages'?'زبان '+native[c.id].split(' · ')[1]+' Languages '+c.title:''].some(v=>plain(v).includes(q)));
}
export function courseFor(track,route){
  const [kind,id,sub]=route.split('/');
  if(track==='academy'&&kind==='europe') return languageKey(route)||
    (id==='field'&&lookup.has(sub)?sub:track);
  if(track==='devops-60'&&kind==='network') return 'network';
  if(track==='q1'&&kind==='day'&&/^([1-9]|[1-8]\d|90)$/.test(id))return ['architecture','design','fullstack'][(+id-1)%3];
  if(track==='security'&&kind==='course'&&Object.hasOwn(courseNames,id))return id;
  if(track==='q1'&&kind==='course'&&Object.hasOwn(titles,id))return id;
  if(track==='academy'&&['course','transfer','review'].includes(kind)&&lookup.has(id))return id;
  return track;
}
