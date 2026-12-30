// Read the validated notebook only. The existing course models own all gates.
import {trackHref} from '../curriculum-ui.mjs';
import {activeDraft,dueReviews,getExercise,nextExercise} from '../model.mjs';
import {isDate,localDate} from '../data/calendar.mjs';
import {rubric as masteryRubric} from '../data/curriculum.mjs';
import {rubric as interviewRubric} from '../interview-state.mjs';
import {areas,isStudyArea} from '../academy-state.mjs';
import {practiceReport,modes,score} from '../engineering-state.mjs';
import {fieldResult,courseNames,securityHref} from '../field-state.mjs';
import {isSpecialization} from '../specialization-state.mjs';
import {titles} from '../quarter-state.mjs';
import {readPlan} from '../plan-state.mjs';
import {transferHref,resultFor} from '../transfer-state.mjs';
import {reviewHref,dueFollow,followDate} from '../review-state.mjs';
import {courseFor} from './catalog.mjs';
import {priorities} from './retention.mjs';

const sector=Object.keys(courseNames);
const school=Object.keys(areas);
const quarter=Object.keys(titles);
const programs=['mastery-24','principal-90','interview-90','devops-60','node','backend'];
const lessonTime=(row)=>Math.max(row?.latest?.at||0,row?.note?.at||0,row?.lastRun?.at||0,
  ...Object.values(row?.answers??{}));

function priority(keys,state,field=false){
  const activity=new Map();
  for(const [id,row] of Object.entries(field?state.field:state.engineering)){
    const key=id.replace(/^work\//,'').split('/')[0];
    if(keys.includes(key)) activity.set(key,Math.max(activity.get(key)||0,lessonTime(row)));
  }
  const recent=[...activity.keys()].sort((a,b)=>activity.get(b)-activity.get(a));
  return [...new Set([state.plan.main,state.plan.secondary,...recent,...keys].filter(k=>keys.includes(k)))];
}

// Never use arbitrary hash fragments to form module paths or external links.
export function scope(track,route,state){
  const [type,id]=route.split('/');
  if(track==='academy'){
    if(type==='europe') return [];
    if(['course','review','transfer'].includes(type)&&isStudyArea(id)) return [id];
    return priority(school,state);
  }
  if(track==='security') return type==='course'&&sector.includes(id)?[id]:priority(sector,state,true);
  if(track==='q1'){
    if(type==='course'&&quarter.includes(id)) return [id];
    if(type==='day'&&/^(?:[1-9]|[1-8][0-9]|90)$/.test(id)) return [quarter[(Number(id)-1)%3]];
    return quarter;
  }
  if(track==='devops-60'&&type==='network') return ['network'];
  return programs.includes(track)||isSpecialization(track)?[track]:[];
}

function task(area,kind,title,href,minutes,why,method,timed=false){
  return {area,kind,title,href,minutes,why,method,timed};
}
function finish(key,state,today){
  const observation=state.professional[key];
  const transfer=resultFor(key,state.transfer[key],today);
  if(!transfer.solved) return task(key,'transfer','Try a changed case',transferHref(key),15,
    'The next evidence gap is an independent prediction on a new input.',
    'Predict the result on paper. Check once and explain any discrepancy before trying again.',true);
  if(!observation?.base) return task(key,'evidence','Start a reproducible work sample',reviewHref(key),30,
    transfer.retained?'Your follow-up prediction is recorded.':'Your next prediction opens on '+transfer.due+'.',
    'Document a baseline, one design decision, a measurement and what the result cannot establish.');
  return task(key,'reflect','Revisit the evidence',reviewHref(key),15,
    observation.follow?'A follow-up is recorded. Check whether the result holds in another context.':
      'Your impact follow-up opens on '+followDate(observation.base)+'.',
    'Ask someone else to reproduce the observation. Record only a review that actually took place.');
}

function delayed(keys,state,today){
  const due=[];
  for(const key of keys){
    const x=state.transfer[key],row=state.professional[key];
    const exam=resultFor(key,x,today);
    if(exam.available&&!exam.retained) due.push({date:exam.due,action:task(key,'review','Retry a changed input',transferHref(key),15,
      x.retest?.latest?'The last prediction needs another look.':'Your seven-day retest was due '+exam.due+'.',
      'Reconstruct the decision without opening the old solution. State which assumption changed, then compare the output.',true)});
    if(dueFollow(row,today)) due.push({date:followDate(row.base),action:task(key,'review','Check the impact after 30 days',reviewHref(key),15,
      'Your work sample has a baseline and no follow-up. The review opened '+followDate(row.base)+'.',
      'Repeat the original measurement under the same conditions. Describe any change and one competing explanation.')});
  }
  return due.sort((a,b)=>a.date.localeCompare(b.date))[0]?.action;
}

function appliedCheck(context,keys,state,today){
  const candidate=priorities(state.applied,today).find(r=>r.id===context||keys.includes(r.id));
  if(!candidate) return;
  const {id,kind,due}=candidate;
  const row=state.applied[id];
  const href='#applied/'+id;
  if(kind==='review') return task(id,'review','Recall the applied decision',href,15,
    'A recall check opened '+due+'. The first prediction remains on file.',
    'Reconstruct the reason before seeing the choices. Change one input and check whether the decision still holds.');
  if(kind==='repair') return task(id,'retry','Reconsider the applied decision',href,15,
    row.latest.confidence==='sure'?'Your confident prediction missed. Check the assumption behind it.':
      'Your last prediction missed. The next spaced check opens '+due+'.',
    'Read the explanation. Describe the deciding condition in your own words. Test an alternative before retrying.');
  return task(id,'resume','Finish the applied exercise',href,20,
    kind==='draft'?'Your draft is saved. The prediction is still open.':'The prediction is recorded. Your work sample is still open.',
    'Include your reasoning, compare it with one changed input and use the checklist before marking the work reviewed.');
}

const strategies={
  node:'Trace the asynchronous steps. Test one failure and verify that resources are released exactly once.',
  backend:'Write a failing test for a boundary case. Keep the before and after result and explain what changed.',
  architecture:'Draw one dependency boundary. Explain who can write, who can read and how to reverse a change.',
  design:'Estimate capacity before opening the model. Double one input and predict which limit moves first.',
  fullstack:'Trace one action from keyboard to persistent state. Simulate a retry and check the visible result.',
  cloudlab:'Write a recovery target first. Compare the predicted and observed recovery time on an isolated example.',
  stacklab:'Repeat one journey after a delayed response. Check the visible state against the saved result.',
  craft:'Write two competing explanations. Choose an observation that would eliminate one of them.',
  archlab:'Compare the old and new paths on the same input. Name the condition that would make you roll back.',
  ops:'Name the first observable symptom in a disposable exercise. Keep proof that the service recovered.',
  devsecops:'Identify the release evidence you would require. Remove one record and reassess the decision.',
};
// Scores use different denominators across and within rubrics. Compare
// fractions inside one attempt only, without building a cross-track score.
function focusOn(ratings,coaching,fallback){
  if(!ratings.length||ratings.some(([,score,max])=>!Number.isFinite(score)||score<0||score>max)) return fallback;
  const ratios=ratings.map(([,score,max])=>score/max);
  const low=Math.min(...ratios);
  if(low>=0.85||Math.max(...ratios)===low) return fallback;
  const at=ratios.indexOf(low);
  const [name,value,max]=ratings[at];
  return 'One low rating in this record was '+name+' ('+value+'/'+max+'). '+coaching[at];
}

function problemReview(row){
  const ratings=masteryRubric.map(([name,max],i)=>[name,row.rubric?.[i],max]);
  return focusOn(ratings,[
    'Restate the inputs and observable output before solving. Identify one unstated assumption.',
    'Break the work into two stages. Define exactly what the first stage promises to the second.',
    'Try the simplest baseline first. Identify one condition that justifies a different approach.',
    'State what each step must preserve. Find an input that would expose a violation.',
    'Count operations as the input doubles. Compare the estimate with one measured run.',
    'Try an empty input, a duplicate and an exact limit. Predict the result before each test.',
    'Rebuild a small case without the previous hints. Record which step still needs help.',
    'Explain your choice aloud in one minute, including one rejected alternative.'
  ],'Recreate the key argument before opening your previous notes. Try one input that could break it.');
}

function principalReview(review,row){
  const ratings=review.item.rubric.map(([id,name,max])=>[name,row.scores?.[id],max]);
  return focusOn(ratings,[
    'Draw the model from memory and name the assumption that would invalidate it.',
    'Specify who is affected, what must hold and how you will observe failure.',
    'Identify a state owner and one safe migration boundary. Defend the fallback.',
    'Give a failing example and a passing one, using the same environment.',
    'Choose a baseline and repeat both measurements with the same workload.',
    'Defend a rejected alternative under a changed constraint. Name a rollback trigger.',
    'Rehearse a short defense, then answer one skeptical follow-up without notes.'
  ],'Work from a blank page. Keep separate evidence for the original attempt and this review.');
}

const fixture='Use only the supplied synthetic case. Identify the protected outcome and one record that would change your decision.';
function engineering(item,key,state){
  const row=state.engineering[item.id];
  const next=item.title, href=item.href;
  if(row?.latest&&item.quiz&&row.latest.answer!==item.quiz.correct)
    return task(key,'retry',next,href,item.minutes,'Your latest prediction missed the expected result.',
      'Explain your original assumption. Predict again on a smaller example, then test one changed input.');
  if(item.gate&&row?.note&&(!row.note.saved||row.note.mode!==modes[2]||score(row.note)<80))
    return task(key,'checkpoint',next,href,item.minutes,'This checkpoint needs a saved independent implementation and a self-review of at least 80/100.',
      'Reproduce the work unaided. Check correctness, repeatability, recovery and the reasoning behind your decision.');
  if(row?.latest||row?.note) return task(key,'resume',next,href,item.minutes,
    row.note?.saved?'The record still needs a correct check.':'A prediction or draft is on file. The evidence is still open.',
    'Return to your saved work. Compare the prediction with what happened and save a reproducible observation.');
  return task(key,item.gate?'checkpoint':'next',next,href,item.minutes,
    item.gate?'The next task asks for independent work with a self-review.':'This is the first open lesson in the selected sequence.',
    strategies[key]??(item.module?'Predict the output on the supplied fixture. Check a second case and record one limit.':fixture));
}
async function sequence(track,keys,state,today){
  if(track==='academy'){
    const {report,byArea}=await import('../data/academy/index.mjs');
    for(const key of keys){
      const next=report(byArea.get(key),state.engineering).pending[0];
      if(next) return engineering(next,key,state);
    }
  }else{
    let course;
    if(track==='q1'){
      const {calendar,byKey}=await import('../data/quarter/index.mjs');
      course=keys.length===1?byKey[keys[0]]:{items:calendar};
    }else{
      const {courses}=await import('../data/engineering/index.mjs');
      course=courses[track];
    }
    const next=practiceReport(course,state.engineering).pending[0];
    if(next) return engineering(next,next.key??track,state);
  }
  return finish(keys[0],state,today);
}

async function security(keys,state,today){
  const {byCourse}=await import('../data/field/security.mjs');
  for(const key of keys){
    const course=byCourse.get(key);
    const policy=key==='appsec'?(await import('../appsec-model.mjs')).report(course,state.field):null;
    for(const week of course.weeks){
      const row=state.field[week.id], status=fieldResult(week,row), lab=policy?.weeks[week.number-1];
      if(lab?lab.recorded:status.complete) continue;
      const advice=(kind,why,method)=>task(key,kind,week.title,securityHref(key,week.number),week.minutes,why,method);
      if(status.first&&!status.solved) return advice('retry','Your first decision still needs a correction.',fixture);
      if(lab&&!lab.passed&&(row?.lastRun||status.solved)) return advice('retry',
        row?.lastRun?'Some policy checks still fail.':'The decision is recorded. The policy lab is still open.',
        'Compare the expected and observed outcomes on one failed fixture. Change one rule and check all fixtures again.');
      if(lab&&week.number===8&&policy.score<80&&lab.passed) return advice('checkpoint',
        'The final review is below the 80-point threshold or has not been saved.',
        'Review the four evidence criteria. Improve the weakest observation before recording a new self-review.');
      if(status.solved||row?.note) return advice('resume','One part of this weekly record is missing.',
        status.solved?'Save the observation behind your decision and its limits.':'Check the synthetic case, then compare the result with your draft.');
      return advice('next','This is the first week without complete evidence.',fixture);
    }
  }
  return finish(keys[0],state,today);
}

function problem(state,today){
  const key='mastery-24';
  const review=dueReviews(state,today)[0];
  if(review) return task(key,'review',getExercise(review.id).title,trackHref(key,'reviews'),25,
    'Your '+review.offset+'-day recall opened '+review.due+'.',
    problemReview(state.attempts[review.id]));
  const item=nextExercise(state);
  if(!item) return finish(key,state,today);
  const draft=activeDraft(state,item.id);
  return task(key,draft?'resume':'next',item.title,trackHref(key,'exercise/'+item.id),item.minutes,
    draft?'There is an unfinished draft for this exercise.':item.category?'This baseline prompt is still unanswered.':'This is your first unfinished core exercise.',
    draft?'Restate the constraint from memory. Reopen your draft and identify the first untested claim.':
      'Write down the expected result for one small case before looking for a hint. Compare it with a boundary case.',
    Boolean(item.assessment||item.interview||item.category));
}

async function principal(state,today){
  const key='principal-90';
  const current=state.principal;
  const {reportPrincipal,dailyPlan}=await import('../principal-model.mjs');
  const report=reportPrincipal(current,today);
  const plan=dailyPlan(current,today,report);
  const review=plan.reviews[0];
  if(review) return task(key,'review',review.item.title,trackHref(key,'reviews'),25,
    'The next independent check opened '+review.due+'.',
    principalReview(review,current.attempts[review.attemptId]));
  const candidates=[...plan.core,plan.stretch].filter(Boolean);
  const unfinished=candidates.find(item=>current.drafts[item.id]&&!current.drafts[item.id].cleared);
  const item=unfinished??candidates[0];
  if(item) return task(key,unfinished?'resume':'next',item.title,trackHref(key,'exercise/'+item.id),item.minutes,
    unfinished?'Your draft is still open.':'This task fits day '+plan.day+' and your weekly load. Its prerequisites are met.',
    'State the invariant and a competing design. Identify the measurement that would make you change your mind.',
    Boolean(item.assessment));
  if(plan.blocked) return task(key,'checkpoint','Check the earliest outstanding prerequisite',trackHref(key,'progress'),20,
    plan.blocked+' core tasks are waiting for prerequisite evidence.',
    'Check independent attempts, verified reviews and the required artifact for the earliest open week.');
  if(report.ready) return finish(key,state,today);
  return task(key,'reflect','Review your decision record',trackHref(key,'progress'),15,
    'No eligible task remains in the current daily plan.',
    'Check the start date and evidence entries. Explain a trade-off without reopening its original solution.');
}

async function interview(state,today){
  const key='interview-90',current=state.interview;
  const {firstAttempts,dayOf,dueReviews,checkpointAvailable}=await import('../interview-model.mjs');
  const {schedules}=await import('../data/interview/index.mjs');
  const first=firstAttempts(current);
  const review=dueReviews(current,today,first)[0];
  if(review) return task(key,'review',review.exercise.title,trackHref(key,'reviews'),25,
    'Your '+review.offset+'-day interview review opened '+review.date+'.',
    focusOn(interviewRubric.map(([name],i)=>[name,current.attempts[review.attemptId].scores?.[i],5]),
      interviewRubric.map(([,advice])=>advice),
      'Recall the solution aloud. Ask for a changed requirement and check whether your original argument survives.'));
  if(!current.settings.start||current.settings.start>today)
    return task(key,'setup','Check the interview start date',trackHref(key),15,
      current.settings.start?'The plan starts on '+current.settings.start+'.':'Your initial benchmark needs a start date.',
      'Choose a realistic study load. Reserve an uninterrupted block for each benchmark before opening the prompts.');
  const day=dayOf(current,today);
  const schedule=schedules.get(current.settings.budget);
  for(const session of schedule){
    if(session.day>day) break;
    const item=session.items.find(i=>!first.has(i.id)&&(i.kind!=='benchmark'||checkpointAvailable(current,i,today)));
    if(item) return task(key,'next',item.title,trackHref(key,'exercise/'+item.id),item.minutes,
      'This task is open on day '+session.day+' of your selected interview schedule.',
      'Keep the first attempt independent. Explain the decision aloud, then record one unanswered follow-up.',
      ['benchmark','mock'].includes(item.kind));
  }
  if(day===90) return finish(key,state,today);
  return task(key,'reflect','Review your interview record',trackHref(key,'progress'),15,
    'Your scheduled tasks through day '+day+' are recorded.',
    'Choose the weakest recorded skill. Identify a fresh example you can use at the next scheduled practice.');
}

async function operations(key,state,today){
  const current=state.devops;
  if(key==='network'){
    const {networkLessons}=await import('../data/devops/network.mjs');
    const item=networkLessons.find(i=>!current.network[i.id]?.complete);
    if(!item) return finish(key,state,today);
    const draft=current.network[item.id]?.notes;
    return task(key,draft?'resume':'next',item.title,'#devops/network/'+item.id,item.minutes,
      draft?'Your networking notes are still a draft.':'This is the first networking lesson with no completed record.',
      'Draw the path of one request. Predict what each hop should observe before comparing it with the supplied example.');
  }
  const {devopsDays,devopsPhases}=await import('../data/devops/index.mjs');
  const {drills}=await import('../data/field/operations.mjs');
  for(const phase of devopsPhases){
    const next=devopsDays.find(day=>day.phase===phase.id&&!current.days[day.id]?.complete);
    if(!next){
      if(!current.gates[phase.id]?.complete) return task(key,'checkpoint',phase.title,trackHref(key,'roadmap'),25,
        'All daily records in this phase are complete. The phase check is open.',
        'Find phase '+phase.id.slice(6)+' on the roadmap. Reproduce the outcome independently before saving its evidence.');
      continue;
    }
    const row=state.field[next.id],check=fieldResult(drills.get(next.id),row);
    const retry=check.first&&!check.solved,draft=current.days[next.id]?.notes;
    return task(key,retry?'retry':draft?'resume':'next',next.title,trackHref(key,'exercise/'+next.id),
      current.settings.pace==='full'?240:120,
      retry?'The field check still needs a correct prediction.':draft?'Your lab notes have not been marked complete.':
        'Day '+next.day+' is the earliest unfinished lab in this phase.',
      'Before a change, predict a visible signal in your local lab. Compare it with the observation and verify recovery.');
  }
  return finish(key,state,today);
}

const specializations={
  'red-readiness-90':()=>import('../data/specializations/security.mjs'),
  'reverse-90':()=>import('../data/specializations/reverse.mjs'),
  'social-90':()=>import('../data/social/course.mjs'),
};
async function specialization(key,state,today){
  const {default:course}=await specializations[key]();
  const progress=state.specializations[key];
  const weeks=course.weeks.map(([title],i)=>({title,id:String(i+1).padStart(2,'0')}));
  const weak=weeks.find(({id})=>progress[id]?.score!=null&&progress[id].score<80);
  const selected=weak??weeks.find(({id})=>!progress[id]);
  if(!selected) return finish(key,state,today);
  return task(key,weak?'retry':'next',selected.title,trackHref(key,'week/'+selected.id),weak?30:480,
    weak?'Your self-rating for week '+selected.id+' was below the suggested 80/100. This is an optional review.':
      'Week '+selected.id+' has no saved evidence yet.',
    weak?'Reproduce one claim from your notes with a fresh synthetic example. Reassess only after a new observation.':
      'Start with recall. Use the supplied practice material and keep a short explanation of what the evidence supports.');
}

export function fit(task,minutes){
  const limited=task.minutes>minutes;
  const reserve=limited&&task.timed;
  const block=reserve?task.minutes:Math.min(minutes,task.minutes);
  const timing=reserve?'Reserve '+block+' uninterrupted minutes. The current budget is '+minutes+' minutes.':
    limited?'Use '+block+' minutes for a first block. Continue later and save completion only after meeting all criteria.':
    'Use up to '+block+' minutes. Leave a short note about the most important uncertainty.';
  return {...task,block,reserve,timing};
}

export async function recommend({track,route='workspace',state,today=localDate()}){
  if(!state||!isDate(today)) return null;
  let keys=scope(track,route,state);
  if(!keys.length) return null;
  if(track==='academy'&&route.startsWith('project/')){
    const {projects}=await import('../data/reviews/projects.mjs');
    const id=route.split('/')[1];
    if(Object.hasOwn(projects,id)) keys=projects[id].keys;
  }
  const plan=readPlan(state.plan);
  let decision=delayed(keys,state,today);
  if(!decision) {
    if(track==='mastery-24') decision=problem(state,today);
    else if(track==='principal-90') decision=await principal(state,today);
    else if(track==='interview-90') decision=await interview(state,today);
    else if(track==='devops-60') decision=await operations(keys[0],state,today);
    else if(track==='security') decision=await security(keys,state,today);
    else if(isSpecialization(track)) decision=await specialization(track,state,today);
    else decision=await sequence(track,keys,state,today);
  }
  const applied=appliedCheck(courseFor(track,route),keys,state,today);
  // Scheduled recalls carry more information than a same-session correction.
  // Keep a gated or missed lesson ahead of an optional writing task.
  if(applied&&decision.kind!=='review'&&
    (['review','retry'].includes(applied.kind)||['next','reflect','transfer','setup'].includes(decision.kind))) decision=applied;
  return fit(decision,plan.minutes);
}
