import {foundation,foundationSources} from './foundation.mjs';
import {product,productSources} from './product.mjs';
import {operations,operationsSources} from './operations.mjs';
import {enterprise,enterpriseSources} from './enterprise.mjs';
import {platform,platformSources} from './platform.mjs';
import {roles} from './roles.mjs';
import {order} from '../role-projects/contracts.mjs';
import {names} from '../guide/tracks.mjs';
import {trackHref} from '../curriculum-ui.mjs';

export const weeks=[...foundation,...product,...operations].map(u=>({...u,id:String(u.week)}));
export const workshops=[...enterprise,...platform];
export const units=new Map([...weeks,...workshops].map(u=>[u.id,u]));
export const sources={...foundationSources,...productSources,...operationsSources,...enterpriseSources,...platformSources};
export const roleMap=new Map(roles.map(r=>[r.id,r]));
export const additions={
  cyber:['mail','trace'],engineer:['aws','pipeline'],senior:['pipeline','review','ml'],
  backend:['pipeline'],central:['aws','review','ml'],specialist:['mainframe','recert'],stores:['pipeline','review']
};
export const phases=['Systems and backend fundamentals','Product and retail security','Enterprise security and operations','Specialist workshops'];
export const phase=u=>u.week?Math.floor((u.week-1)/8):3;
export function pathFor(id){
  const role=roleMap.get(id);
  return role?[...role.weeks.map(String),...additions[id]].map(key=>units.get(key)):[...units.values()];
}

// This order describes a study plan. Stored course records are keyed by stable role and unit IDs.
const reasons={
  backend:'Start with a credit ledger. Make retries safe when a response goes missing, then prove that balances still agree.',
  stores:'Apply those guarantees to refunds across sales channels. Check who can issue a refund and how much the customer should receive.',
  engineer:'Move release decisions into an AWS pipeline. Match findings to the right environment and require checks for the exact build.',
  cyber:'Use timelines to explain delayed email. Measure the cost of false quarantines and decide when a receipt needs human review.',
  specialist:'Practice access reviews on a mainframe payroll case. Trace effective permissions, document exceptions and verify recovery.',
  central:'Scale access reviews to three services. Keep requests separate and compare two ways to prioritize human review.',
  senior:'Finish by leading a code review across two teams. Separate confirmed risks from uncertain findings and explain the fix to each team.'
};
export const roadmap=order.map(id=>({role:roleMap.get(id),reason:reasons[id]}));

export const studyPlan=[
  ['mastery-24','Write down an invariant and a counterexample for a small algorithm before you implement it.'],
  ['node','Trace one asynchronous request and handle both success and failure.'],
  ['backend','Follow a request from an API through storage and a queue. Explain what happens if a reply is lost.'],
  ['security-lab','Build the transfer ledger, then apply the same reasoning to refunds and the other five security projects.'],
  ['security','Pick a control from your project and test whether it protects the data you identified.'],
  ['devops-60','Define a service objective, choose an alert and rehearse a rollback for that service.'],
  ['q1','Draw a user action from the browser to the database. Mark every change of identity or ownership.'],
  ['academy','Turn a design into a working service. Save a failing test, a fix and the successful rerun.'],
  ['social-90','Write a verification and escalation procedure for a sensitive support request.'],
  ['red-readiness-90','Document the scope of a defensive review and the evidence needed to evaluate a control.'],
  ['reverse-90','Use a teaching fixture to explain how a program represents data and how to check its behavior.'],
  ['principal-90','Propose a migration. Defend the cost, the effect on reliability and the decision to stop or continue.'],
  ['interview-90','Present one project under a time limit. Explain a trade-off and show a test that changed your decision.']
].map(([id,goal])=>id==='security-lab'?{id,goal,title:'Security Engineering & Backend',href:'#home'}:
  {id,goal,title:names[id],href:'./'+trackHref(id)});

export const hostedIDE=id=>'https://mastery-lab-parsaaemm.solar-ant-6095.chatgpt.site/final.html?final='+id;
export const training=[
  ['Harvard · CS50 Cybersecurity','https://cs50.harvard.edu/cybersecurity/','Before week 1, study accounts and data. List the assets and recovery options for an imaginary account.'],
  ['Microsoft Learn · Security, compliance & identity','https://learn.microsoft.com/en-us/training/paths/describe-concepts-of-security-compliance-identity/','Before week 4, explain how a support agent signs in and who decides which records they can access.'],
  ['Harvard · CS50 SQL','https://cs50.harvard.edu/sql/','In week 6, study database design and writes. Turn an inventory constraint into a test.'],
  ['MIT · Distributed Systems 6.5840','https://pdos.csail.mit.edu/6.824/','In week 7, read about fault tolerance. Draw the possible states of a request after its response is lost.'],
  ['Google · Building Secure and Reliable Systems','https://google.github.io/building-secure-and-reliable-systems/','In weeks 8 and 24, compare the same access decision during normal operation and recovery.'],
  ['OWASP Developer Guide','https://devguide.owasp.org/','In week 10, turn a secure coding rule into a review comment that names a change and a test.'],
  ['OWASP Top 10 · 2025','https://owasp.org/www-project-top-ten/','In week 16, connect a risk category to a versioned ASVS requirement and a specific test.'],
  ['Kubernetes Basics','https://kubernetes.io/docs/tutorials/kubernetes-basics/','Before reviewing permissions in week 18, draw the connections between a workload, its service and the deployed version.'],
  ['Google SRE Workbook · Alerting on SLOs','https://sre.google/workbook/alerting-on-slos/','In week 19, compare the precision, recall and detection time of two alerting policies.']
];
export const rubric=[
  'I stated my scope and assumptions and prepared all three deliverables.',
  'I recorded the input, expected result and actual result for each acceptance check.',
  'I tested a failure or boundary case, a stop condition and a safe rollback.',
  'I changed a condition and compared my prediction with the new result.',
  'I explained the trade-off to a reviewer and recorded their feedback and my revision.'
];
