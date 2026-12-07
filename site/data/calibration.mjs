export const transferDelay = 7;

// Each row links two comparable questions to the same competency and a third, worked scenario.
const topics = [
  {
    id:'invariants', legacy:'PSM-00-Q16', title:'Invariants and boundary cases', band:'foundations', practice:'PSM90-REASONING-01',
    baseline:[
      'A service may confirm at most 3 reservations. Five unique requests and one replay arrive concurrently. Which assertion directly captures the safety property?',
      ['Every request gets a response within 100 ms.','At most three distinct reservations are confirmed in every valid schedule.','Exactly five requests are written to the request log.','The median number of confirmations is three.'],1,
      'The limit is a property of all possible schedules and distinct reservations. Latency, log size and a median cannot rule out a single overbooking.',
    ],
    transfer:[
      'There are two shared build slots. Cancellation and a replacement start can overlap. Which condition must hold after every atomic state transition?',
      ['Every job that ever started remains counted against capacity.','At least one worker is busy.','The queue never contains more than two jobs.','At most two distinct jobs hold active slots.'],3,
      'Slots constrain active holders. Queue length and historical starts describe different populations, and idle slots are permissible.',
    ],
    worked:['A plant has one safety permit active at a time.','State the invariant as active permit count ≤ 1. Make issue and revoke atomic with respect to the active set. Test overlapping issue, revoke and duplicate revoke. A duplicate revoke must leave the set unchanged.','What observation would falsify the invariant even if every request returned success?'],
  },
  {
    id:'complexity', legacy:'PSM-00-Q23', title:'Time and space complexity', band:'foundations', practice:'PSM90-REASONING-04',
    baseline:[
      'A 1,000-record list receives 20,000 membership checks. A scan uses 500 comparisons on average. A one-time index costs 1,000 insertions and a lookup costs one operation. Under these assumptions, what is the comparison?',
      ['Scan 10,000,000 operations; index 21,000.','Scan 500,000 operations; index 1,000.','Scan 20,000 operations; index 1,020,000.','Both use the same number of operations at this workload.'],0,
      'Multiply 20,000 by 500 for the scan. Add 20,000 lookups to 1,000 inserts for the index. This model isolates operations from byte and latency costs.',
    ],
    transfer:[
      'Each batch brings 4,000 entries and makes only two lookups, averaging 2,000 comparisons per lookup. An index costs 4,000 insertions plus one operation per lookup. Does the index save operations before considering memory?',
      ['Yes, by 2,000 operations.','Yes, by 3,998 operations.','No. The scan costs 4,000 and the index costs 4,002.','No. Both costs are 4,002.'],2,
      'Rebuild cost matters when reuse is low. The scan is 2 × 2,000, while the index is 4,000 + 2.',
    ],
    worked:['A dictionary is rebuilt for every daily export.','At 200 records, a scan averages 100 comparisons and the dictionary costs 200 inserts. Three lookups cost 300 scan operations versus 203 indexed operations. Measure latency and allocated memory before turning this operation count into a deployment decision.','How would repeated updates change the break-even point?'],
  },
  {
    id:'oracles', legacy:'PSM-00-Q15', title:'Test oracles and falsification', band:'foundations', practice:'PSM90-REASONING-02',
    baseline:[
      'Two optimized implementations agree on every generated top-k fixture, but both evolved from the same code. What gives the strongest additional correctness evidence for small inputs?',
      ['Repeat the faster implementation on more machines.','For every result, assert that the output size is k.','Compare both with a simple exhaustive oracle that specifies ordering and ties independently.','Keep only inputs where the implementations already agree.'],2,
      'An independently specified oracle can disagree with a shared defect. Size, environment and filtering do not establish correct membership or tie handling.',
    ],
    transfer:[
      'A cache parser and a queue parser accept the same malformed fixture. Both use the same normalizer. Which added test best distinguishes shared failure from correct behavior?',
      ['Compare both parsers against explicit valid/invalid cases constructed from a separate grammar.','Run each parser ten times with identical input.','Increase the number of identical fixtures.','Compare the parsers only after the shared normalizer.'],0,
      'Independent expectations across valid and invalid syntax reveal common-mode defects. Repeating the same dependency leaves the blind spot intact.',
    ],
    worked:['A fast shipment cost calculator has many branches.','Generate small baskets and calculate total cost manually from a separate tariff table. Cover empty baskets, threshold ties and reordered items. Compare expected totals with the optimized calculator and minimize the first mismatch.','Which oracle input would expose a bug at a threshold of exactly 100 units?'],
  },
  {
    id:'debugging', legacy:'PSM-00-Q12', title:'Debugging with discriminating evidence', band:'foundations', practice:'PSM90-REASONING-03',
    baseline:[
      'Errors rose after both a schema change and a client rollout. On identical requests, new clients fail only against the new schema. Which next experiment best isolates the interaction?',
      ['Revert both changes and confirm errors disappear.','Replay only old client requests against the old schema.','Increase request volume before comparing anything.','Replay the same fixture across all four client/schema combinations and record the first divergent field.'],3,
      'A two-by-two replay controls request shape and changes the two suspected factors independently. Reverting both cannot distinguish either factor from their interaction.',
    ],
    transfer:[
      'A worker started timing out after a queue library upgrade and a larger batch setting. You can replay the same trace in a sandbox. What is the cleanest initial diagnostic?',
      ['Run the new library and large batch on the busiest worker.','Measure all four library/batch combinations, holding the trace and worker resources constant.','Increase the worker timeout until the trace succeeds.','Re-run the original settings only.'],1,
      'A controlled factorial replay separates the two changes and their interaction. A bigger timeout might mask the symptom without explaining it.',
    ],
    worked:['Export duration doubled after compression and a worker-pool change.','Replay one fixed export with old/new settings independently. Examine remaining work and CPU at the first timeline divergence. Label a hypothesis as provisional until the observation would differ under the alternative.','What would make the compression-only hypothesis false?'],
  },
  {
    id:'concurrency', legacy:'PSM-00-Q01', title:'Concurrency and atomicity', band:'foundations', practice:'PSM90-CONCURRENCY-02',
    baseline:[
      'At count 6 with capacity 7, workers A and B both read 6, both write 7 and both return accepted. What failed?',
      ['The final counter must be 8 whenever two workers accept.','The check and update must form one atomic claim. The final count alone misses the double acceptance.','The writes must be closer together in time.','The invariant holds because the stored value is 7.'],1,
      'A race can lose an update while still admitting excess work. Test the accepted outcomes and serialize the check-and-update as one operation.',
    ],
    transfer:[
      'There is one refundable credit. Two handlers read a balance of 1 and each records a successful refund before writing 0. Which regression result would establish the intended invariant for a deterministic two-request overlap?',
      ['Both handlers finish in the same millisecond.','Both reads observed 1.','Exactly one refund is durably recorded and one request gets the already-used outcome.','The displayed balance equals 0; count of refunds is irrelevant.'],2,
      'The durable business effect is the invariant. A final balance of zero is compatible with two refunds after a lost update.',
    ],
    worked:['A team permits exactly one named release at a time.','Move the availability check and lock acquisition into one transaction. Synchronize two test workers at a barrier, release both, then assert one durable acquisition and one conflict. Also test cancellation freeing the lock.','Which assertion catches two successful deployments even when the lock table has one row?'],
  },
  {
    id:'data', legacy:'PSM-00-Q19', title:'Data semantics and query plans', band:'foundations', practice:'PSM90-DATABASE-02',
    baseline:[
      'A database plan estimates 40 matching rows and observes 8,000. The request is correct but slow. Which is the strongest first inference?',
      ['The cardinality estimate is off by 200×. Compare statistics and data skew before choosing an index or join change.','Indexes are always slower than scans.','The plan output proves transactions were lost.','Increase the connection pool by 200×.'],0,
      '8,000 ÷ 40 = 200. A large estimate error is evidence to investigate selectivity and statistics. It does not determine whether an index is always best.',
    ],
    transfer:[
      'A tenant filter was benchmarked on uniform data. In production one tenant accounts for 60% of rows. Which comparison best tests plan selection under skew?',
      ['Compare build times of the SQL client.','Compare a random tenant before and after a cosmetic migration.','Measure total rows while removing the tenant filter.','Measure plans for the heavy tenant and a sparse tenant, comparing estimated and actual rows and I/O.'],3,
      'Heavy and sparse tenants test the actual distribution. Estimate error and I/O can explain different access paths for the same query shape.',
    ],
    worked:['An events table contains several very busy stores and many quiet ones.','Run the same date-window query on a quiet and a busy store. Compare estimates with actual rows, and track heap reads as well as latency. Use the measured differences to justify changing statistics, query shape or indexes.','How could an average across all stores hide a regression in the hot store?'],
  },
  {
    id:'delivery', legacy:'PSM-00-Q26', title:'Distributed retries and delivery', band:'principal', practice:'PSM90-MESSAGING-02',
    baseline:[
      'A consumer commits a ledger update and then loses its acknowledgement. The broker redelivers the event. Which dependency is required to prevent a duplicate ledger update?',
      ['The broker redelivery interval must be exactly one second.','The handler must acknowledge before updating the ledger.','Record the processed event ID atomically with the ledger update and treat replays as already processed.','The first and second deliveries must arrive on the same worker.'],2,
      'The stable event ID and atomic write bind the business effect to deduplication. Ordering, delay or worker identity do not survive every crash scenario.',
    ],
    transfer:[
      'A client submits a delivery change and gets a timeout after the server may have committed. The client retries with the same key and identical body. Which result preserves intent?',
      ['Return the durable original outcome associated with the key without a second mutation.','Apply the mutation again because a timeout proves failure.','Return success for every retry, even when there is no recorded outcome.','Accept the changed payload under the same key.'],0,
      'A timeout leaves commit status uncertain. Lookup and stable identity resolve the ambiguity while avoiding a duplicate effect.',
    ],
    worked:['A worker credits a loyalty award and acknowledges an event.','Commit the award and a processed-event row in one transaction. On redelivery, the existing row prevents another award. Crash once before commit and once after commit; assert exactly one durable business effect after retries.','How would you handle the same event ID arriving with a different payload?'],
  },
  {
    id:'slo', legacy:'PSM-00-Q18', title:'SLOs and error budgets', band:'principal', practice:'PSM90-RELIABILITY-01',
    baseline:[
      'A 99.9% availability SLO covers 200,000 eligible requests. 150 are bad. How much of the allowed error budget was consumed?',
      ['0.075%','15%','50%','75%'],3,
      'The budget is 0.1% × 200,000 = 200 bad requests. Consumed budget is 150 ÷ 200 = 75%.',
    ],
    transfer:[
      'A 99.5% SLO covers 40,000 eligible requests. 120 are bad. How many bad requests remain in this window before the budget is exhausted?',
      ['40','80','120','200'],1,
      'The allowable bad count is 0.005 × 40,000 = 200. After 120 bad events, 80 remain. The measurement window and eligible denominator still matter.',
    ],
    worked:['A freshness SLO tolerates 0.2% late eligible updates.','For 50,000 updates, the budget is 100. After 45 late updates, 55 remain. If 30 occurred in the last hour, inspect a short-window burn rate alongside the monthly total before deciding whether to page.','Why might reporting only a monthly average hide the incident?'],
  },
  {
    id:'architecture', legacy:'PSM-00-Q27', title:'Architecture and dependency boundaries', band:'principal', practice:'PSM90-ARCHITECTURE-04',
    baseline:[
      'Billing owns its invoice schema. Analytics needs fresh aggregates but should deploy independently. Which design best preserves schema ownership while meeting a documented delay window?',
      ['Allow analytics to write billing tables in its own transaction.','Publish versioned invoice facts to an analytics projection with a measured freshness target.','Let both teams edit the billing schema when tests pass.','Make the analytics service a runtime dependency of invoice settlement.'],1,
      'A versioned projection gives analytics a read model and measurable lag while billing retains ownership. Direct schema coupling or a settlement dependency works against independent changes.',
    ],
    transfer:[
      'Search needs near-real-time catalog data. The catalog team must remain the only writer and can guarantee an agreed event contract. Which boundary best supports this?',
      ['Keep a catalog-owned change feed and a search-owned projection with replay and lag checks.','Let search edit catalog records to repair stale documents.','Make search query unreleased private schema fields.','Have search accept writes when the catalog is unavailable without reconciliation.'],0,
      'Clear writer ownership plus a replayable contract allows independent evolution. Lag and replay checks make the user-visible cost explicit.',
    ],
    worked:['Two teams dispute ownership of customer status.','Give customer management the authoritative write model. Publish a versioned status fact, add a consumer-owned projection and set an alert on measured lag. Document what happens when the contract changes or the projection is rebuilt.','Which user journey demands a synchronous source-of-truth read and why?'],
  },
  {
    id:'assurance', legacy:'PSM-00-Q20', title:'Defensive authorization assurance', band:'principal', practice:'PSM90-SECURITY-03',
    baseline:[
      'Operators can approve refunds for only their tenant. Which regression suite provides the strongest evidence for that boundary?',
      ['Check an authorized same-tenant approval plus denied cross-tenant and insufficient-role cases, asserting the ledger remains unchanged for denials.','Check only that the approval page loads.','Check that every request includes a user ID.','Check the same authorized request twice and compare timings.'],0,
      'You need positive and negative cases with asserted side effects. A displayed page, ID or timing cannot prove unauthorized operations left state unchanged.',
    ],
    transfer:[
      'A document service retires a previously broad support role. Which controlled verification best shows the retirement is effective?',
      ['Verify that a help page describes the change.','Verify one new administrator can still read documents.','Measure average latency with an empty dataset.','Use synthetic old-role, current-role and expired-session cases; assert the denied cases return no data and leave audit evidence.'],3,
      'A controlled suite tests old authority, valid authority and expired authority on the actual access decision. Explicit output and audit assertions show why denials matter.',
    ],
    worked:['A team restricts access to employee reimbursements.','Write a one-page role and resource matrix. In a local disposable system, test one allowed case and one denied case at each trust boundary and assert neither data nor side effects escape on denial. Link each result to the documented control.','How will you detect a stale privilege after access is revoked?'],
  },
  {
    id:'economics', legacy:'PSM-00-Q30', title:'Trade-offs and unit economics', band:'principal', practice:'PSM90-BUSINESS-AI-02',
    baseline:[
      'Option A costs €400 monthly plus €0.02 per job. Option B costs €1,000 monthly plus €0.005 per job. At what monthly volume are costs equal?',
      ['20,000','40,000','60,000','120,000'],1,
      'The fixed difference is €600 and the marginal difference is €0.015. €600 ÷ €0.015 = 40,000 jobs. Migration cost and staffing must be handled separately.',
    ],
    transfer:[
      'One queue costs €300 monthly plus €0.03 per job. Another costs €900 monthly plus €0.01 per job. Which is cheaper at 50,000 jobs, and by how much?',
      ['The second is cheaper by €400.','The first is cheaper by €400.','They cost the same.','The second is cheaper by €1,000.'],0,
      'The first costs €1,800; the second costs €1,400. Keep the 50,000-job assumption visible before recommending a migration.',
    ],
    worked:['A managed service trades a fixed subscription for a smaller marginal cost.','Calculate monthly cost for current, low and high demand. Add workload migration labor and platform exit lead time as separate sensitivities. Record a revisit threshold at the demand at which the preferred choice changes.','Which cost estimate would move the decision even if the traffic prediction is correct?'],
  },
  {
    id:'leadership', legacy:'PSM-00-Q29', title:'Decision records and alignment', band:'principal', practice:'PSM90-LEADERSHIP-03',
    baseline:[
      'Two teams disagree on a risky irreversible migration. One needs faster delivery; the other owns availability. What is the most actionable decision record?',
      ['Choose the louder team and mark the discussion resolved.','Summarize the meeting without naming an owner or threshold.','Define a reversible trial, explicit decision owner, quantified stop/go signals and a dated review with both stakeholders.','Promise both benefits and defer all trade-offs until launch.'],2,
      'The trial makes the conflict testable and the signals and ownership turn risk into a concrete decision. A summary or informal promise leaves the team without a reversal point.',
    ],
    transfer:[
      'A dependency replacement has a deadline, uncertain reliability and two affected teams. Which follow-up best makes the decision accountable?',
      ['Write a post-launch summary after committing all traffic.','Specify a pilot cohort, owner, measurable success and rollback conditions and checkpoint date before broad rollout.','Collect informal approvals without the rollout order.','Pick the option with the lowest projected cost without testing the failure assumption.'],1,
      'A scoped pilot and dated review produce evidence before the high-impact commitment. Ownership and rollback limits give both teams a way to act on that evidence.',
    ],
    worked:['A product team wants a date before platform testing is complete.','Convert the disagreement into two trials: one dry run and one small release cohort. Record the owner, maximum error exposure, a rollback trigger and an agreed decision deadline. Revisit the projection based on observed results.','What change in evidence would justify reversing the recommendation?'],
  },
];

export const strands = {foundations:'Problem-solving foundations',principal:'Principal engineering judgment'};
export const forms = {baseline:'Baseline · Form A',transfer:'Delayed transfer · Form B'};
export const calibrationTopics = topics.map(({id,title,band,practice,legacy,worked}) => ({id,title,band,practice,legacy,worked}));

export function questionsFor(form) {
  if (!Object.hasOwn(forms,form)) return [];
  return topics.map(({id,title,band,practice,[form]:[prompt,options,correct,why]}) => ({id,title,band,practice,prompt,options,correct,why}));
}
