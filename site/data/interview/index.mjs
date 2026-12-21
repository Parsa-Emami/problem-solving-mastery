import { algorithms,algorithmTopics } from './algorithms.mjs';
import * as banks from './banks.mjs';

export { algorithmTopics };
import { budgets } from '../study-budgets.mjs';
export { budgets } from '../study-budgets.mjs';
export const sections = {
  algorithm:'Algorithms', coding:'Live coding', fundamentals:'CS fundamentals', backend:'Backend engineering',
  design:'System design', architecture:'Architecture', security:'Defensive security', debugging:'Debugging',
  review:'Code review', quality:'Testing and production', sql:'SQL', recovery:'Data recovery', english:'Technical English',
  behavioral:'Behavioral', hr:'HR and relocation', leadership:'Technical leadership', portfolio:'Portfolio defense',
  mock:'Mock interviews', capstone:'Backend capstone', benchmark:'Benchmark',
};

export const phases = [
  'Foundation', 'Independent coding', 'Engineering mastery', 'Security engineering', 'Interview practice', 'Final assessment',
];

export const weeks = [
  ['Baseline, arrays and hash maps','algorithm','coding','fundamentals','design'],
  ['Stacks, queues, binary search and linked lists','algorithm','coding','fundamentals','debugging'],
  ['Trees, heaps, recursion and backtracking','algorithm','coding','fundamentals','review'],
  ['Graphs, dynamic programming and live coding','algorithm','coding','debugging','mock'],
  ['REST APIs, SQL and database design','sql','backend','design','debugging'],
  ['Distributed systems, caching and queues','design','backend','fundamentals','recovery'],
  ['Architecture, design patterns and debugging','architecture','debugging','design','review'],
  ['Web security, identity and API controls','security','backend','sql','mock'],
  ['Product security, threat modeling and assessment reporting','security','design','mock','review'],
  ['Testing, CI/CD, Linux and production','quality','debugging','recovery','sql'],
  ['Portfolio defense, code review and behavioral','portfolio','behavioral','review','leadership'],
  ['Mock interviews, HR and weak skills','mock','hr','behavioral','portfolio'],
  ['Full interview loops and final evaluation','mock','portfolio','leadership','hr'],
];

export const checkpointDays = [1,30,60,90];
export const checkpointSkills = ['Problem solving and algorithms','System design and architecture','Database engineering',
  'Debugging','Security engineering','Code review and testing','Technical English and portfolio','Behavioral and HR'];
export const checkpointMinutes = [90,60,45,45,60,30,30,30];
const forms = [
  [
    'Implement an anagram checker, a rolling request count that handles equal timestamps, and a budgeted batch splitter that preserves order.',
    'Design a reservation API for a service that accepts only one booking for a resource and time. Cover cancel, duplicates and partial failure.',
    'Using the order fixture, find customers without orders, paid revenue by tenant, and the first purchase per customer. Verify with a zero-order tenant.',
    'A worker acknowledges a job twice after a transient disconnect. Build a deterministic local simulation from the supplied symptoms and show a regression check.',
    'Design and implement a defensive access matrix for a synthetic order API. Verify permitted access, cross-tenant denial, missing context and an expired role.',
    'Review a proposed change that persists a retry counter and side effect in separate transactions. Write prioritized findings and specify tests.',
    'Give a five-minute English architecture defense of Attestara. Draw trust boundaries and answer a question about verification evidence.',
    'Tell a real story about a difficult technical decision. Explain your role, alternatives and evidence that changed the outcome.',
  ],
  [
    'Implement an overlap predicate, group equal event signatures in an unsorted stream, and find the longest window with at most two event kinds.',
    'Design a notification service with delivery delay and preference changes. State ordering, latency and recovery guarantees.',
    'Using the order fixture, find orders with multiple attempts, settled totals by tenant and the last order for each customer. Prove stable tie ordering.',
    'A pricing refresh sometimes overwrites a more recent value. Build a minimal deterministic interleaving and verify the fix in a local simulation.',
    'Design defensive validation rules for a synthetic session service. Verify normal sign-in, expired session, revoked identity and rotation.',
    'Review an API diff that adds pagination using only a timestamp cursor. Explain duplicate and missing results, and request regression cases.',
    'Defend KeyHelix in English. Draw the key lifecycle and respond to a question about interrupted rotation.',
    'Tell a real story about receiving critical feedback. Describe the behavior you changed and how you verified that it helped.',
  ],
  [
    'Find the first feasible insertion index, order background jobs by ready time with cancellation, and reconstruct a nondecreasing dependency order with priorities.',
    'Design a multi-tenant export job service with idempotent scheduling, access control and observable recovery.',
    'Using the order fixture, calculate cancellations per tenant, rolling three-day orders with zeroes and the latest payment per order. Add a timestamp tie fixture.',
    'An internal connection pool stalls after cancellations during bursts. Create a local fake resource, isolate the leak and verify return behavior.',
    'Create a threat model and a defensive release policy for a fictional deployment service. Validate trusted and missing release evidence with local fixtures.',
    'Review a change that moves authorization from each resource action to a shared earlier check. Compare allowed cases to the policy contract and request regression tests.',
    'Defend PolicyHelix in English. Trace a policy decision and explain what recovery looks like if a revocation update is delayed.',
    'Tell a real story about managing ambiguity and a deadline. Clarify your decision scope and the measurable result.',
  ],
  [
    'Compact a sequence in place, compute multi-source distances on a blocked grid, and rank intervals by best overlap under a target budget.',
    'Design a reconciliation service with late events, deterministic replay, bounded lag, per-tenant visibility and an operator rollback plan.',
    'Using the order fixture, find paid orders with mismatched settlements, produce a first-purchase cohort, and compare a date-filter query plan before and after indexing.',
    'After an API deploy, latency rises with tenant size. Build a local model for two candidate causes, collect measurements and verify the smallest appropriate fix.',
    'Review a synthetic tenant export pipeline. Design a least-privilege control and verify valid owner, wrong role, missing tenant, and revocation cases.',
    'Review a proposed asynchronous order update that treats successful enqueue as durable business completion. Prioritize correctness, reliability and testing feedback.',
    'Defend one of your flagship projects in English. Explain a measured failure mode, what you personally built and how you would change it at ten times the load.',
    'Tell a real story about owning a production problem. Answer a follow-up about stakeholder communication and why the fix was proportionate.',
  ],
];

export const benchmarks = forms.map((form,index) => form.map((prompt,position) => ({
  id:'benchmark-'+checkpointDays[index]+'-'+(position+1), kind:'benchmark', checkpoint:checkpointDays[index],
  skill:position, title:checkpointSkills[position], topic:index === 0 ? 'Initial baseline' : 'Day '+checkpointDays[index]+' benchmark',
  minutes:checkpointMinutes[position], prompt, fixture:position === 2,
})));

const englishModes = [
  topic => 'Give a short explanation of '+topic+' aloud. Define one term and give a concrete example.',
  topic => 'Record an interview answer about '+topic+' and identify a claim that needs evidence.',
  topic => 'Present two trade-offs for '+topic+' to an engineer, then repeat for a non-technical audience.',
  topic => 'Practice asking three clarifying questions about '+topic+' before stating your assumptions.',
  topic => 'Summarize a test or failure related to '+topic+' and explain what you learned without reading notes.',
  topic => 'Defend a decision about '+topic+' and respond aloud to a skeptical follow-up.',
  topic => 'Recall three terms about '+topic+' from memory and restate them in plain English.',
];
const englishTopics = ['Big O and hash tables','data structure trade-offs','recursive state','dependency ordering','query contracts',
  'distributed failure','architectural boundaries','identity and authorization','residual risk','incident response',
  'your portfolio','your role and achievements','pressure and changing requirements'];
const english = Array.from({length:90},(_,index) => {
  const topic = englishTopics[Math.floor(index/7)];
  return {
    id:'english-'+(index+1), kind:'english', title:'Day '+(index+1)+' English · '+topic, topic, minutes:35,
    prompt:englishModes[index%7](topic)+' On a full session, use the remaining time to read aloud, explain a concept, answer a question, describe a decision and listen back.',
  };
});

const mockDefinitions = [
  ['HR screening',30,5,banks.hr],
  ['English screening',30,5,english],
  ['Live coding',45,10,banks.live],
  ['Algorithms',60,10,algorithms.filter(item => item.difficulty === 'Medium')],
  ['System design',60,8,banks.design],
  ['Architecture',60,5,banks.architecture],
  ['Backend engineering',60,5,banks.backend],
  ['Security engineering',60,8,banks.security],
  ['Red Team interview · defensive analysis and reporting',60,4,banks.security.slice(26)],
  ['Debugging',45,5,banks.debugging.filter((_,index) => index%10 === 0)],
  ['Code review',45,5,banks.reviews],
  ['Behavioral',45,5,banks.behavioral],
  ['Portfolio deep dive',60,5,banks.portfolio],
  ['Pair programming',60,4,banks.live.slice(4)],
  ['Take-home',210,3,banks.backend.slice(5)],
  ['Hiring manager',45,5,banks.leadership],
  ['Full interview loop',180,3,[]],
];
export const mockFormats = mockDefinitions.map(([title,minutes,count]) => ({title,minutes,count}));
const loopCases = [
  ['Package integrity', 'Code a batch deduplicator with stable output, design an artifact verification service and explain an architecture trade-off from Attestara.'],
  ['Rotating credentials', 'Code an expiry-aware in-memory index, design a key-rotation rollout and defend a decision from KeyHelix.'],
  ['Tenant policy', 'Code a deny-by-default decision table for a fictional product, design policy propagation across services and defend a revocation assumption from PolicyHelix.'],
];
const pairingChanges=[
  'Have your partner cancel during backoff. Swap roles and prove the next operation never starts.',
  'Split a multibyte character across chunks. Swap roles to test decoding, memory use and a final incomplete row.',
  'Ask your partner to unsubscribe during dispatch. Swap roles to define stable iteration and test exactly which callbacks ran.',
  'Let the fake clock expire a waiter as a connection returns. Swap roles and assert exactly one owner and no lost capacity.',
];
const mocks = mockDefinitions.flatMap(([topic,minutes,count,bank],group) => Array.from({length:count},(_,index) => {
  const exercise = bank[index];
  const [title,loop] = loopCases[index] ?? [];
  const prompt = group === 16
    ? loop+' Run 45 minutes coding, 50 design, 35 defensive review, 30 portfolio/behavioral and 20 debrief. Ask an engineer to introduce a changed requirement.'
    : topic==='Pair programming' ? exercise.prompt+' '+pairingChanges[index]+' Record the question that changed your design. Label a solo rehearsal explicitly.'
    : exercise.prompt+' Capture time, questions asked, tests or supporting evidence, and one follow-up that changes an assumption.';
  return {id:'mock-'+(group+1)+'-'+(index+1),kind:'mock',minutes,topic,prompt,exercise,
    title:topic+' · '+(group === 16 ? title : exercise.title), fullLoop:group === 16};
}));

export const exercises = [
  ...algorithms,...banks.live,...banks.fundamentals,...banks.backend,...banks.design,...banks.architecture,...banks.security,
  ...banks.debugging,...banks.reviews,...banks.quality,...banks.sql,...banks.recovery,...english,...banks.behavioral,
  ...banks.hr,...banks.leadership,...banks.portfolio,...mocks,...banks.capstone,...benchmarks.flat(),
];
export const byId = new Map(exercises.map(item => [item.id,item]));

export const firstDayRehearsal = [
  [['english-1'],30,'English introduction and self-assessment'],
  [['algorithm-1-1','algorithm-1-3'],45,'Two independent algorithms'],
  [['coding-1'],45,'Build an LRU cache'],
  [['design-1'],30,'Sketch a URL shortener'],
  [['security-1','security-3','security-4'],30,'Explain OAuth, JWT and session security'],
  [['portfolio-1'],30,'Defend Attestara in English'],
  [[],30,'Log weaknesses and plan the next review'],
];
export const bankTargets = {
  algorithm:[45,80,110,150], debugging:[12,25,38,50], sql:[12,24,32,40], design:[6,12,16,20],
  security:[8,16,24,30], behavioral:[6,12,16,20], review:[4,8,12,15], portfolio:[3,5,8,10],
  english:[36,60,75,90], mock:[1,3,3,3], capstone:[1,1,1,1],
};

const earlyTopics = [[0,1,2,3,4,23],[5,6,7,8],[9,10,11,12,13],[14,15,16,17,18,19,20,21,22]];
const loopDays = [81,85,87];
const capstoneDays = [65,67,71,74,78,80];
const scheduledMocks = ['mock-3-1','mock-5-2','mock-8-1','mock-9-1','mock-10-1','mock-13-1','mock-1-1'];
const mockDays = [24,39,53,61,69,76,79];

export function buildSchedule(budget) {
  if (!budgets.includes(budget)) throw Error('Unknown Interview Mastery budget.');
  const dayMinutes = budget*10;
  const used = new Set();
  const planned = new Map();
  const reserve = (day,item,minutes = item.minutes) => {
    if (!planned.has(day)) planned.set(day,[]);
    planned.get(day).push({...item,minutes});
    used.add(item.id);
  };
  benchmarks.forEach((form,index) => {
    const start = index === 0 ? 1 : checkpointDays[index]-(budget === 15 ? 2 : 1);
    const firstEnd = budget === 15 ? 2 : 3;
    form.forEach((item,position) => {
      const offset = position < firstEnd ? 0 : budget === 15 && position >= 5 ? 2 : 1;
      reserve(start+offset,item);
    });
  });
  capstoneDays.forEach((day,index) => reserve(day,banks.capstone[index]));
  if (budget >= 25) loopDays.forEach((day,index) => reserve(day,byId.get('mock-17-'+(index+1))));
  mockDays.forEach((day,index) => reserve(day,byId.get(scheduledMocks[index])));
  const restDays = new Set([budget === 15 ? 86 : 88]);
  for (let end = 7; end <= 84; end += 7) {
    let rest = end;
    while (planned.has(rest)) rest -= 1;
    restDays.add(rest);
  }

  return english.map((speaking,index) => {
    const day = index+1;
    const weekIndex = Math.floor(index/7);
    const [focus,...lanes] = weeks[weekIndex];
    const phase = phases[Math.floor(index/15)];
    const rest = restDays.has(day);
    const items = planned.get(day) ?? [];
    if (rest) return {day,focus,phase,rest,items,reviewMinutes:0,remaining:0,optional:speaking};
    let remaining = dayMinutes-items.reduce((total,item) => total+item.minutes,0);
    const reviewMinutes = Math.min(remaining,budget === 15 ? 10 : 15);
    remaining -= reviewMinutes;
    const englishMinutes = Math.min(remaining,budget === 15 ? 20 : budget === 25 ? 35 : 45);
    if (englishMinutes >= 10) {
      items.push({...speaking,minutes:englishMinutes});
      remaining -= englishMinutes;
    }
    const parallel = day >= 36 && day%2 ? ['security','architecture','quality'] : [];
    for (const kind of [...lanes,...parallel,'algorithm','sql','behavioral','algorithm','debugging']) {
      if (kind === 'mock') continue;
      const priority = earlyTopics[weekIndex];
      const item = exercises.find(candidate => candidate.kind === kind && candidate.minutes <= remaining && !used.has(candidate.id)
        && (kind !== 'algorithm' || !priority || priority.includes(algorithmTopics.indexOf(candidate.topic))));
      if (!item) continue;
      items.push(item);
      remaining -= item.minutes;
      used.add(item.id);
    }
    if (budget === 35 && day >= 16) {
      const stretch = mocks.find(item => item.minutes <= remaining && !item.fullLoop && !used.has(item.id)
        && (day >= 61 || item.minutes < 180));
      if (stretch) {
        items.push(stretch);
        remaining -= stretch.minutes;
        used.add(stretch.id);
      }
    }
    return {day,focus,phase,rest,items,reviewMinutes,remaining,optional:items.some(item => item.kind === 'english') ? null : speaking};
  });
}

export const schedules = new Map(budgets.map(budget => [budget,buildSchedule(budget)]));
