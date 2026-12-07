export const trackId = 'principal-90';
export const contentVersion = 'principal-90.2';
export { budgets } from '../study-budgets.mjs';

export const rubric = [
  ['theory','Theory and mental model',15,'Explains mechanisms, failure boundaries and when the model breaks.'],
  ['framing','Problem framing',15,'Defines constraints, acceptance criteria and the decision owner.'],
  ['design','Architecture and design',20,'Makes boundaries and invariants explicit and defends an alternative.'],
  ['implementation','Implementation and testing',15,'Provides reproducible checks with positive and adverse cases.'],
  ['measurement','Measurement and evidence',10,'Supplies a baseline, observations and sources of uncertainty.'],
  ['tradeoffs','Trade-offs and risk',15,'Quantifies trade-offs, residual risk and reversal triggers.'],
  ['communication','Communication and defense',10,'Communicates a decision the intended audience can review and act on.'],
];

export const artifactTypes = {
  adr:'ADR', rfc:'RFC', c4:'C4 diagrams', threat:'Threat model', capacity:'Capacity plan',
  slo:'SLO', runbook:'Runbook', postmortem:'Postmortem', migration:'Migration plan',
  strategy:'Technical strategy', cost:'Cost model', benchmark:'Benchmark report', verification:'Security verification matrix',
};

export const decisionFields = {
  decision:'Decision',context:'Context',alternatives:'Alternatives',evidence:'Evidence',tradeoffs:'Trade-offs',
  risk:'Risk',reversibility:'Reversibility',trigger:'Revisit trigger',outcome:'Outcome',
};

export const capstoneDeliverables = [
  ['framing','Problem framing, business objectives and measurable quality-attribute scenarios'],
  ['boundaries','C4 context/container/component diagrams and domain/data boundaries','c4'],
  ['decisions','Five ADRs with alternatives and reversal criteria','adr',5],
  ['api','API error and idempotency semantics'],
  ['database','Schema, indexes and two measured query plans','benchmark'],
  ['capacity','Capacity plan and failure-mode analysis','capacity'],
  ['reliability','SLIs, SLOs, error budget and telemetry signals','slo'],
  ['security','Threat model with mitigations and residual risk','threat'],
  ['controls','ASVS verification, IAM/OIDC design and supply-chain controls','verification'],
  ['operations','Deployment, rollback, DR and restore evidence','runbook'],
  ['economics','Cost estimate, sensitivity and build-vs-buy analysis','cost'],
  ['migration','Staged migration strategy and stop conditions','migration'],
  ['incident','Failure-injection results and incident postmortem','postmortem'],
  ['rfc','RFC for a contested decision and review feedback','rfc'],
  ['strategy','Technical strategy memo and 30-minute defense package','strategy'],
].map(([id,title,type,minimum = 1]) => ({id,title,type,minimum}));
