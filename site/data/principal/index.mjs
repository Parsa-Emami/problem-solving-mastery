import { baseline } from '../baseline.mjs';
import { reviewIntervals } from '../curriculum.mjs';
import { artifactTypes,budgets,capstoneDeliverables,competencies,domains,resources,rubric,trackId } from './catalog.mjs';
import { capstonePlans,capstoneScenario,diagnosticPlans,recoveryPlans } from './bridge.mjs';
import { weekPlans } from './weeks.mjs';

function exercise(id,day,week,plan,{targets,sources,requires = [],artifact,minutes = 130,
  stretch = 0,assessment = '',deliverables = [],legacy = []}) {
  const [domain,title,prompt,evidence,transfer] = plan;
  return {
    id,track:trackId,day,week,title,domain,prompt,evidence,transfer,
    difficulty:week === 0 ? 'diagnostic' : week <= 3 && !assessment ? 'intermediate' : 'advanced',
    competencies:targets,prerequisites:requires,sources,artifact,minutes,stretch,core:stretch === 0,
    assessment,deliverables,legacy,rubric,reviewIntervals,
    acceptance:[evidence,'Include the assumptions, one alternative and an observation that could overturn the result.'],
    hints:[
      'Write down the outcome you need to preserve for “'+title+'”. Reduce the scenario to one observable case.',
      'Sketch a boundary or timeline, then pick a check from the evidence criteria that can disprove your explanation.',
      'Compare a baseline and candidate under the same input. Record initial conditions, observations, counterexamples and a decision that follows from the measurements.',
    ],
    policy:assessment ? 'Make an independent timed attempt before opening references or hints. Use a peer or written defense to challenge your decision.' :
      'Attempt the problem from memory first. Record any sources or hints used. Compare your evidence against the acceptance criteria before checking a reference.',
  };
}

const diagnostics = diagnosticPlans.map(([key,domain,target,source,prompt,evidence,transfer],i) => {
  const legacy = baseline.slice(i*2, i === diagnosticPlans.length-1 ? baseline.length : i*2+2).map(item => item.id);
  return exercise('PSM90-DIAG-'+key.toUpperCase(),1+Math.floor(i/2),0,[domain,'Diagnostic · '+key,prompt,evidence,transfer],{
    targets:['framing',target].filter((value,index,list) => list.indexOf(value) === index),sources:[source],minutes:45,legacy,assessment:'Baseline',
  });
});

export const weeks = weekPlans.map(([id,title,targets,requires,sources,artifact,plans],index) => {
  const week = index+1;
  const exercises = plans.map((plan,i) => {
    const day = 7+index*6+Math.min(i,5);
    const cumulative = i === 5 && week % 4 === 0;
    const assessmentPlan = cumulative ? plan.map((value,index) => index === 2
      ? value+' Also retrieve an assumption from the preceding three weeks. Use it to solve an unfamiliar debugging or implementation task before the design defense.'
      : value) : plan;
    return exercise('PSM90-'+id.toUpperCase()+'-'+String(i+1).padStart(2,'0'),day,week,assessmentPlan,{
      targets,sources,requires,artifact,minutes:i === 5 ? 150 : i > 5 ? 240 : 135,
      assessment:i === 5 ? (week % 4 === 0 ? 'Weekly and cumulative gate' : 'Weekly gate') : '',stretch:i === 6 ? 25 : i === 7 ? 35 : 0,
    });
  });
  return {id,title,number:week,firstDay:exercises[0].day,lastDay:exercises[5].day,requires,targets,artifact,sources,
    exercises,gate:exercises[5].id};
});

const recovery = recoveryPlans.map((plan,index) => exercise('PSM90-RECOVERY-'+(index+1),79+index,13,plan,{
  targets:[['algorithms','distributed'],['database','concurrency'],['reliability','measurement'],['security','platform'],['leadership','governance'],['ai','architecture']][index],
  sources:[['mit-alg','ddia'],['postgres','ostep'],['sre','otel'],['asvs','aws'],['staff-path','staff'],['genai','architecture']][index],
  minutes:120,assessment:index === 5 ? 'Cumulative assessment' : '',
}));

const capstone = capstonePlans.map(([title,deliverables,prompt,transfer],index) => {
  const evidence = capstoneDeliverables.filter(item => deliverables.includes(item.id)).map(item => item.title).join('. ')+'.';
  return exercise('PSM90-CAPSTONE-'+(index+1),85+index,14,['capstone',title,capstoneScenario+' '+prompt,evidence,transfer],{
    targets:['capstone',['framing','database','reliability','security','business','leadership'][index]],deliverables,
    sources:[['architecture','c4'],['postgres','laravel'],['sre','otel'],['asvs','ssdf','oidc'],['aws','finops'],['staff-path','staff']][index],
    minutes:135,assessment:index === 5 ? 'Final panel' : 'Capstone milestone',
  });
});

export const exercises = [...diagnostics,...weeks.flatMap(week => week.exercises),...recovery,...capstone];
export const exerciseById = new Map(exercises.map(item => [item.id,item]));
export const resourceById = new Map(resources.map(item => [item.id,item]));
export const competencyById = new Map(competencies.map(item => [item.id,item]));
export const weekById = new Map(weeks.map(item => [item.id,item]));
export const days = Array.from({length:90},(_,index) => ({number:index+1,exercises:exercises.filter(item => item.day === index+1)}));
export const capstoneGate = capstone.at(-1).id;
export const sections = [
  {title:'Baseline and calibration',firstDay:1,lastDay:6},
  ...weeks,
  {title:'Cumulative transfer and recovery',firstDay:79,lastDay:84,gate:recovery.at(-1).id},
  {title:'Principal capstone and final defense',firstDay:85,lastDay:90,gate:capstoneGate},
];

export function validateCurriculum() {
  const unique = (items,label) => {
    if (new Set(items).size !== items.length) throw Error('Duplicate '+label);
  };
  const graph = (nodes,label) => {
    unique(nodes.map(node => node.id),label);
    const index = new Map(nodes.map(node => [node.id,node]));
    const visited = new Set();
    const active = new Set();
    const visit = id => {
      if (active.has(id)) throw Error('Cyclic '+label+': '+id);
      if (visited.has(id)) return;
      const node = index.get(id);
      if (!node) throw Error('Unknown '+label+': '+id);
      active.add(id);
      node.requires.forEach(visit);
      active.delete(id);
      visited.add(id);
    };
    nodes.forEach(node => visit(node.id));
  };
  graph(competencies,'competency');
  graph(weeks,'week');
  unique(exercises.map(item => item.id),'exercise');
  unique(resources.map(item => item.id),'resource');
  unique(capstoneDeliverables.map(item => item.id),'deliverable');
  if (days.some(day => !day.exercises.some(item => item.core)) || weeks.length !== 12) throw Error('Incomplete 90-day calendar');
  const legacyIds = new Set(baseline.map(item => item.id));
  const deliverableIds = new Set(capstoneDeliverables.map(item => item.id));
  for (const item of exercises) {
    if (!/^PSM90-[A-Z0-9-]+$/.test(item.id) || !domains.includes(item.domain)
      || item.competencies.some(id => !competencyById.has(id)) || item.sources.some(id => !resourceById.has(id))
      || item.prerequisites.some(id => !weekById.has(id)) || item.legacy.some(id => !legacyIds.has(id))
      || item.deliverables.some(id => !deliverableIds.has(id)) || item.artifact && !Object.hasOwn(artifactTypes,item.artifact)
      || ![0,...budgets.slice(1)].includes(item.stretch) || item.minutes < 1
      || [item.prompt,item.evidence,item.transfer,item.policy,...item.hints].some(value => !value.trim())
      || item.hints.length !== 3 || item.rubric.reduce((sum,[,,points]) => sum+points,0) !== 100) {
      throw Error('Invalid exercise '+item.id);
    }
  }
  for (const budget of budgets) {
    for (const week of weeks) {
      const minutes = week.exercises.filter(item => item.stretch <= budget).reduce((sum,item) => sum+item.minutes,0);
      if (minutes > budget*60) throw Error('Budget exceeded in '+week.id);
    }
  }
  for (const resource of resources) if (new URL(resource.url).protocol !== 'https:') throw Error('Unsafe resource URL');
  unique(diagnostics.flatMap(item => item.legacy),'linked legacy baseline');
  if (diagnostics.flatMap(item => item.legacy).length !== baseline.length) throw Error('Incomplete baseline links');
  for (const requirement of capstoneDeliverables) {
    if (requirement.type && !Object.hasOwn(artifactTypes,requirement.type)) throw Error('Unknown artifact type');
    if (!capstone.some(item => item.deliverables.includes(requirement.id))) throw Error('Unscheduled capstone deliverable');
  }
}
