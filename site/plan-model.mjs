import {reviewHref,dueFollow} from './review-state.mjs';
import { isAcademy } from './academy-state.mjs';
import { resultFor,transferHref } from './transfer-state.mjs';
import { isQuarter,titles } from './quarter-state.mjs';
import { engineeringTrack,practiceReport } from './engineering-state.mjs';
import { isCourse,securityHref,fieldResult } from './field-state.mjs';
import { addDays,daysBetween } from './data/calendar.mjs';
import { baseline } from './data/baseline.mjs';
import { coreDays,dueReviews,exerciseComplete } from './model.mjs';
import { trackHref } from './curriculum-ui.mjs';
import { readPlan } from './plan-state.mjs';

const courses = {
  'social-90':() => import('./data/social/course.mjs'),
  'reverse-90':() => import('./data/specializations/reverse.mjs'),
  'red-readiness-90':() => import('./data/specializations/security.mjs'),
};

export async function queueFor(area,state,today) {
  if (isAcademy(area)) {
    const {byKey,report}=await import('./data/academy/index.mjs');
    return report(byKey.get(area),state.engineering).pending.map(i=>({
      title:i.id+' · '+i.title,minutes:i.minutes,href:i.href,reading:i.reading,
    }));
  }
  if (isQuarter(area)) {
    const {calendar,byKey}=await import('./data/quarter/index.mjs');
    const items=area==='q1'?calendar:byKey[area].items;
    return practiceReport({items},state.engineering).pending.map(i=>({
      title:'Day '+i.day+' · '+i.title,minutes:i.minutes,href:i.href,reading:i.reading,
    }));
  }
  if (engineeringTrack(area)) {
    const { courses } = await import('./data/engineering/index.mjs');
    const c = courses[area];
    return practiceReport(c,state.engineering).pending.map(i=>({
      title:c.unit+' '+i.n+' · '+i.title,minutes:i.minutes,href:i.href,reading:i.reading,
    }));
  }
  if (isCourse(area)) {
    const {byCourse} = await import('./data/field/security.mjs');
    const course = byCourse.get(area);
    const queue = course.weeks.filter(w => !fieldResult(w,state.field[w.id]).complete)
      .map(w => ({title:w.title,minutes:w.minutes,reading:w.reading,href:securityHref(area,w.number)}));
    if (area === 'appsec') {
      const { report } = await import('./appsec-model.mjs');
      const status = report(course,state.field);
      // Keep existing evidence and append outstanding lab work for older backups.
      for (const item of status.weeks) {
        if (!item.evidence || (item.passed && (item.week !== 8 || status.score >= 80))) continue;
        const week = course.weeks[item.week-1];
        queue.push({title:'Lab review · '+week.title,minutes:45,reading:week.reading,href:securityHref(area,item.week)});
      }
    }
    return queue;
  }
  const {library,guideFor} = await import('./data/studio/lessons.mjs');
  function reading(item) {
    if (item.reading?.url) return [item.reading.title,item.reading.url];
    const track = area === 'interview-90' ? 'interview' : area === 'principal-90' ? 'principal' : 'mastery';
    return library[guideFor(track,item)[0]];
  }
  const exercise = item => ({
    reading:reading(item),
    title:item.title,minutes:item.minutes,href:trackHref(area,'exercise/'+item.id),
    timed:Boolean(item.assessment || item.interview || item.category || item.kind === 'mock' || item.kind === 'benchmark'),
  });
  const reviews = n => n ? [{title:'Review queue · '+n+' due',minutes:25,href:trackHref(area,'reviews')}] : [];
  if (area === 'mastery-24') {
    return [...reviews(dueReviews(state,today).length),
      ...coreDays.flatMap(day => [...day.questions.map(id => baseline.find(item => item.id === id)),day]).filter(i => !exerciseComplete(state,i)).map(exercise)];
  }
  if (area === 'principal-90') {
    const {reportPrincipal} = await import('./principal-model.mjs');
    const report = reportPrincipal(state.principal,today);
    return [...reviews(report.due.length),...report.selected.filter(i => !report.byExercise.has(i.id)
      && i.prerequisites.every(key => report.passed.has(key))).map(exercise)];
  }
  if (area === 'interview-90') {
    const [{schedules},{checkpointAvailable,dueReviews,firstAttempts}] = await Promise.all([
      import('./data/interview/index.mjs'),import('./interview-model.mjs'),
    ]);
    const current = state.interview;
    const seen = firstAttempts(current);
    const items = schedules.get(current.settings.budget).flatMap(day => day.items);
    return [...reviews(dueReviews(current,today,seen).length),...items.filter(i => !seen.has(i.id)
      && (i.kind !== 'benchmark' || checkpointAvailable(current,i,today))).map(exercise)];
  }
  if (area === 'devops-60') {
    const {devopsDays} = await import('./data/devops/index.mjs');
    return devopsDays.filter(i => !state.devops.days[i.id]?.complete)
      .map(i => exercise({...i,minutes:state.devops.settings.pace === 'full' ? 240 : 120}));
  }
  if (area === 'network') {
    const {networkLessons} = await import('./data/devops/network.mjs');
    return networkLessons.filter(i => !state.devops.network[i.id]?.complete)
      .map(i => ({title:i.title,minutes:i.minutes,reading:[i.reading[0].label,i.reading[0].url],href:'#devops/network/'+i.id}));
  }
  const {default:course} = await courses[area]();
  return course.weeks.flatMap(([title,,,,,,,refs],index) => {
    const week = String(index+1).padStart(2,'0');
    return state.specializations[area][week] ? [] : [{title,minutes:480,reading:course.resources[refs[0]],href:trackHref(area,'week/'+week)}];
  });
}

export async function workshopQueue(area,state){
  const {byArea,report}=await import('./data/academy/index.mjs');
  return (area==='q1'?Object.keys(titles):[area]).flatMap(key=>{
    const c=byArea.get(key);
    if(!c?.extension) return [];
    return report(c,state.engineering).pending.map(i=>({
      title:i.id+' · '+i.title,minutes:i.minutes,href:i.href,reading:i.reading,
    }));
  });
}

// This is a rolling preview. A block never awards completion or advances a gate.
export async function planWeek(input,state,today) {
  const plan = readPlan(input);
  const start = plan.start > today ? plan.start : today;
  const areas = [plan.main,plan.secondary].filter(Boolean);
  const queues = await Promise.all(areas.map(area => queueFor(area,state,today)));
  // Keep the original calendar intact. Fetch extensions only when the week could reach them.
  await Promise.all(areas.map(async (area,n)=>{
    const queue=queues[n];
    if(!isAcademy(area)&&queue.reduce((t,i)=>t+i.minutes,0)<plan.minutes*plan.days.length)
      queue.push(...await workshopQueue(area,state));
  }));
  // Delayed predictions enter the selected lane on or after their due day, once per preview.
  const reviews=areas.map(area=>(area==='q1'?Object.keys(titles):[area]).filter(key=>state.transfer?.[key]?.initial));
  const followUps=areas.map(area=>(area==='q1'?Object.keys(titles):[area]).filter(key=>state.professional?.[key]?.base));
  // Preserve the alternating cadence as the seven-day window moves forward.
  const daysSinceStart = plan.start ? daysBetween(plan.start,start) : 0;
  const skipped = Math.floor(daysSinceStart/7)*plan.days.length
    + Array.from({length:daysSinceStart%7},(_,i) => (new Date(plan.start).getUTCDay()+i)%7)
      .filter(day => plan.days.includes(day)).length;
  const sessions = [];
  for (let i=0; i<7; i++) {
    const date = addDays(start,i);
    if (!plan.days.includes(new Date(date).getUTCDay())) continue;
    let remaining = plan.minutes;
    let needs = 0;
    const blocks = [];
    const first = (skipped+sessions.length) % areas.length;
    for (let j=0; j<areas.length && remaining; j++) {
      const lane = (first+j)%areas.length;
      const queue = queues[lane];
      const due=followUps[lane].filter(key=>dueFollow(state.professional[key],date));
      followUps[lane]=followUps[lane].filter(key=>!due.includes(key));
      queue.unshift(...due.map(key=>({title:'30-day impact review · '+key,minutes:15,href:reviewHref(key),timed:true})));
      const ready=reviews[lane].filter(key=>{
        const r=resultFor(key,state.transfer[key],date);
        return r.available&&!r.retained;
      });
      reviews[lane]=reviews[lane].filter(key=>!ready.includes(key));
      queue.unshift(...ready.map(key=>({title:'Delayed retest · '+key,minutes:15,href:transferHref(key),timed:true})));
      while (queue.length && remaining) {
        const next = queue[0];
        if (next.timed && next.minutes > remaining) {
          if (next.minutes > plan.minutes) needs = next.minutes;
          break;
        }
        const minutes = Math.min(next.minutes,remaining);
        blocks.push({...next,area:areas[lane],minutes,continued:Boolean(next.continued),split:minutes < next.minutes});
        remaining -= minutes;
        next.minutes -= minutes;
        next.continued = true;
        if (!next.minutes) queue.shift();
      }
    }
    sessions.push({date,blocks,remaining,needs});
  }
  return sessions;
}
