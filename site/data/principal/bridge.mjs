export const diagnosticPlans = [
  ['coding','algorithm','algorithms','mit-alg','Correct a windowed claim counter using a small exhaustive oracle.','Edge-case tests and a statement of the invariant.','Claims can expire out of arrival order.'],
  ['debugging','debugging','framing','ostep','Isolate the first divergence in a synthetic trace of two conflicting bookings.','A minimized trace and one falsified explanation.','Both writers now use the same idempotency key.'],
  ['concurrency','concurrency','concurrency','go','Choose a safe synchronization strategy for shared scoring state.','A happens-before sketch and a test for the ambiguous sequence.','A consumer can request cancellation between read and write.'],
  ['sql','database','database','postgres','Compare estimated and actual rows in a plan for a selective score query.','A measured plan and a candidate index with one disadvantage.','The formerly selective predicate matches half the table.'],
  ['network','networking','networking','cs144','Use a local message timeline to distinguish connection timeout from application delay.','The discriminating observations and proposed retry boundary.','The client receives headers before timing out.'],
  ['partition','distributed-systems','distributed','mit-ds','Choose observable behavior for a write when a replica becomes unreachable.','A consistency and availability matrix tied to durability.','A reader is redirected before its write reaches the replica.'],
  ['design','system-design','design','architecture','Bound the first version of a leaderboard for a five-person team.','Three measurable system requirements and an initial component diagram.','Per-tenant isolation becomes mandatory.'],
  ['security','security','security','asvs','Write a trust-boundary model for scoring overrides and tenant isolation.','Two mitigations paired with verifiable controls.','An external partner needs read access to an aggregate.'],
  ['slo','reliability','reliability','sre','Choose a freshness SLI and error budget for a leaderboard.','A measurement query and example good, bad and excluded events.','The event volume falls below 10 requests per minute.'],
  ['architecture','architecture-kata','architecture','hard-parts','Compare modular monolith and two-service boundaries for a synthetic tournament.','A decision, alternate design and revisit trigger.','A team now owns identity independently.'],
  ['rfc','code-review','leadership','staff-path','Review a proposal that gives a team ownership of scoring and rank projection.','Written change requests with evidence, follow-up owner and due date.','The proposal has already been announced to leadership.'],
  ['business','business','business','finops','Compare two operating models against budget and staffing constraints.','A break-even assumption and sensitivity to demand.','Procurement lead time grows to six months.'],
];

export const recoveryPlans = [
  ['algorithm','Bound a recovered ranking','Retrieve graph and data invariants while rebuilding a leaderboard from a bounded event log.','A correctness check, complexity estimate and minimal regression.','The event log now contains withdrawn scores.'],
  ['database','Restore and reconcile','Restore a disposable snapshot and argue how a lasting lock would change the procedure.','Before/after row counts, recovery estimates and locking timeline.','The backup window ends during peak writes.'],
  ['reliability','Budget a joint failure','Apply the earlier SLO and partition model to a synthetic Redis outage with a saturated source database.','A timeline, degraded behavior and high-priority alert.','A second cluster becomes unhealthy during recovery.'],
  ['security','Retest authorization design','Re-evaluate the trust model when a support role must investigate a scoring incident.','An updated verification matrix and time-limited access design.','Logs must exclude personal identifiers.'],
  ['leadership','Mediate a roadmap conflict','Compare a platform team’s stability concerns with a product team’s deadline.','A review transcript, measurable compromise and stop condition.','Procurement blocks the preferred dependency until next quarter.'],
  ['ai-verification','Cumulative blind retest','Retrieve core invariants and independently verify a generated migration recommendation using a deliberately different scenario.','A timed solution, claim ledger and one disconfirmed hypothesis.','The data is now split across two retention regimes.'],
];

export const capstoneScenario = 'Design a synthetic competitive scoring platform for 100,000 registered users and a five-engineer team on a limited infrastructure budget. Plan for growth to millions. Begin with a modular monolith, PostgreSQL as the source of truth, Redis for derived rankings, and a queue for bounded async work. Protect identity, ranking integrity and confirmed scores while supporting continuous deployment.';

export const capstonePlans = [
  ['Scope and boundaries',['framing','boundaries','decisions'],'Frame the objectives, anti-cheat requirements, data ownership and quality attributes. Compare the modular monolith to a service split.','The decision owner requires independent release schedules for two teams.'],
  ['Implement and verify integrity',['api','database'],'Prototype scoring, idempotency and ranking updates in the local harness or a disposable environment. Measure two query plans and verify rejection and recovery cases.','The busiest tournament owns most writes and users can retract a score.'],
  ['Design operations and scale',['capacity','reliability','operations'],'Compute capacity and error budgets. Specify telemetry, rollback and local restore verification.','Infrastructure spending is capped while read traffic grows by 10×.'],
  ['Secure the release',['security','controls'],'Map the defensive threat model to ASVS 5.0 checks, OIDC claim verification and SSDF 1.1 evidence. Review supply-chain controls and secret handling.','A partner needs bulk data with strict privacy rules.'],
  ['Drill failures and defend the investment',['economics','migration','incident'],'Run one local failure drill, document recovery evidence, estimate unit costs and justify a staged migration.','A region goes offline during a failed deployment and recovery staffing is halved.'],
  ['Final architecture panel',['rfc','strategy'],'Defend a contested RFC and technical strategy in a 30-minute panel. Spend 5 minutes on objectives, 10 on architecture, 10 on adversarial questions and 5 on which evidence would change the decision. Record a retrospective, reviewer feedback and a follow-up plan.','The original delivery team loses two engineers and must preserve confirmed scores through a regional outage.'],
];
