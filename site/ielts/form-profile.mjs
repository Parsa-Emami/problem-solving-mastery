import {minutes,words} from './model.mjs';
import {totalSeconds} from './listening-session.mjs';

// Single public modified large-print practice booklets. Count each scored position
// once, including paired answers. These are observations, never scoring weights.
export const sampleProfiles={
  academic:{words:2581,sectionWords:[766,921,894],longWords:497,types:{judgement:11,selection:18,response:11}},
  general:{words:2224,sectionWords:[619,670,935],longWords:393,types:{judgement:10,selection:17,response:13}},
  listening:{types:{judgement:0,selection:16,response:24}}
};

// Selections per part. The adapted example informed the first revision.
// The two retired audio papers also informed the Part 1 change.
export const referenceListening=[
  {name:'IELTS · Large print',selection:[0,10,2,4]},
  {name:'IELTS Research · A',selection:[0,4,10,0]},
  {name:'IELTS Research · B',selection:[0,10,10,0]}
];

// Independent comparison after the revisions. No question or passage text.
export const additionalReading={
  academic:{words:2343,sectionWords:[812,783,748],longWords:481,types:{judgement:15,selection:13,response:12},
    url:'https://assets.ctfassets.net/unrdeg6se4ke/1nFcZVKRBs7l7lBCT6UEgA/408d63e51bfaa14f87b680d7659c7c7c/AC_RT_2.0_Tasks.pdf'}
};

const sum=values=>values.reduce((total,n)=>total+n,0);
function responses(parts){
  const types={judgement:0,selection:0,response:0};
  const counts=parts.map(p=>p.questions.length);
  for(const {questions} of parts) for(const q of questions){
    // A letter can be entered as text or selected from a radio group.
    if(['TRUE','YES'].includes(q.options?.[0])&&q.options.includes('NOT GIVEN'))types.judgement++;
    else if(q.options?.length||/ONE LETTER\b/i.test(q.prompt))types.selection++;
    else types.response++;
  }
  return {questions:sum(counts),counts,types};
}

// Pass the full text of one clean passage (title included) or all three.
export function passageMetrics(text){
  const items=text.match(/[\p{L}\p{N}]+(?:[’'-][\p{L}\p{N}]+)*/gu)||[];
  return {words:items.length,longWords:items.filter(w=>w.replace(/[^\p{L}]/gu,'').length>=8).length};
}

export function formProfile(form,track){
  if(!['academic','general'].includes(track))throw new RangeError('Unknown reading and writing track');
  const ref=sampleProfiles[track];
  const texts=form[track].map(p=>p.title+'\n'+p.text);
  const sectionWords=texts.map(words);
  const measures=passageMetrics(texts.join('\n'));
  const reading={
    ...responses(form[track]),...measures,sections:texts.length,sectionWords,minutes:minutes.reading,
    withinRange:measures.words>=2150&&measures.words<=2750,deltaWords:measures.words-ref.words
  };
  const times=form.listening.map(p=>p.audio.seconds);
  if(times.some(t=>!Number.isFinite(t)||t<=0))throw new RangeError('Positive recording durations required');
  const spoken=form.listening.map(p=>words(p.script.replace(/^\[\d\d:\d\d\] [AB]\s+/gm,'')));
  const duration=sum(times);
  const l=responses(form.listening);
  const selection=form.listening.map(part=>responses([part]).types.selection);
  const listening={...l,selection,parts:times.length,seconds:totalSeconds,audioSeconds:Math.round(duration),
    wpm:Math.round(sum(spoken)*60/duration),partWpm:spoken.map((n,i)=>Math.round(n*60/times[i])),
    deltaSelections:l.types.selection-sampleProfiles.listening.types.selection};
  const prompts=[form.writing[track],form.writing.task2].filter(Boolean);
  const task=prompts[0]||'';
  const writing={minutes:minutes.writing,tasks:prompts.length,
    minimumWords:prompts.map(p=>Number(/at least (\d+) words/i.exec(p)?.[1]||0)),
    task1:/write a letter/i.test(task)?'letter':/floor plans/i.test(task)?'plan':/table/i.test(task)?'table':'other'};
  const speaking={parts:form.speaking.length,minutes:minutes.speaking,
    questions:form.speaking.map(prompt=>(prompt.match(/\?/g)||[]).length)};
  const checks={
    listening:listening.parts===4&&listening.counts.every(n=>n===10)&&totalSeconds===1800&&duration<totalSeconds,
    reading:reading.sections===3&&reading.questions===40&&reading.minutes===60&&reading.withinRange,
    writing:writing.minutes===60&&writing.tasks===2&&writing.minimumWords[0]===150&&writing.minimumWords[1]===250&&
      (track==='general'?writing.task1==='letter':['plan','table'].includes(writing.task1)),
    speaking:speaking.parts===3&&speaking.minutes>=11&&speaking.minutes<=14
  };
  return {id:form.id,track,reading,listening,writing,speaking,checks,aligned:Object.values(checks).every(Boolean)};
}
