// All identities, decisions, timestamps and service measurements below are fictional.
export const operationsSources = {
  oPim: ['Microsoft Learn · Privileged Identity Management', 'https://learn.microsoft.com/en-us/entra/id-governance/privileged-identity-management/pim-configure', 'Compare eligible and active roles. Specify an approval condition and an expiry rule for temporary activation.'],
  oRevoke: ['Microsoft Learn · Revoke user access', 'https://learn.microsoft.com/en-us/entra/identity/users/users-revoke-access', 'Trace revocation separately through the application’s own sessions and tokens issued by the identity provider.'],
  oPods: ['Kubernetes · Pod Security Standards', 'https://kubernetes.io/docs/concepts/security/pod-security-standards/', 'Locate the Pod or container setting for each Restricted control and identify Linux-specific requirements.'],
  oService: ['Kubernetes · Service Accounts', 'https://kubernetes.io/docs/concepts/security/service-accounts/', 'Identify when a Pod needs service account credentials and how to disable automatic mounting.'],
  oNetwork: ['Kubernetes · Network Policies', 'https://kubernetes.io/docs/concepts/services-networking/network-policies/', 'Review prerequisites and additive permissions. Predict one allowed connection and one blocked connection.'],
  oLogs: ['OpenTelemetry · Logs Data Model', 'https://opentelemetry.io/docs/specs/otel/logs/data-model/', 'Record the event and observation times for a late log entry. Choose fields that let you correlate related records.'],
  oMetrics: ['Google ML Crash Course · Classification metrics', 'https://developers.google.com/machine-learning/crash-course/classification/accuracy-precision-recall', 'Reconstruct the denominators for precision, recall and false positive rate using a two-by-two table.'],
  oSentinel: ['Microsoft Learn · Threat detection with Microsoft Sentinel analytics', 'https://learn.microsoft.com/en-us/training/modules/analyze-data-in-sentinel/', 'Adapt the example analytics rule on paper to the grouping and time windows in this exercise.'],
  oIncident: ['NIST SP 800-61 Rev. 3 · Incident Response', 'https://csrc.nist.gov/pubs/sp/800/61/r3/final', 'For each phase from detection to recovery, assign an owner and identify evidence for one decision.'],
  oEvidence: ['NIST SP 800-86 · Forensic Techniques in Incident Response', 'https://csrc.nist.gov/pubs/sp/800/86/final', 'Use collection, examination, analysis and reporting to design an evidence custody log.'],
  oPatch: ['NIST SP 800-40 Rev. 4 · Enterprise Patch Management', 'https://csrc.nist.gov/pubs/sp/800/40/r4/final', 'Identify who verifies installation and who accepts the risk of deferring maintenance.'],
  oSeverity: ['FIRST · CVSS v4.0 User Guide', 'https://www.first.org/cvss/v4.0/user-guide', 'Compare the base score with environmental and threat information. List two inputs needed for local prioritization.'],
  oKnown: ['CISA · Known Exploited Vulnerabilities data', 'https://github.com/cisagov/kev-data', 'Review the catalog’s scope and update time. Explain what you cannot conclude from a missing identifier.'],
  oIsms: ['ISO/IEC 27001:2022 · ISMS overview', 'https://www.iso.org/standard/27001', 'Use the public overview to define scope, risk management and continuous improvement. The exercise requires no paid text.'],
  oSupplier: ['NIST SP 800-161 Rev. 1 Update 1 · Supply Chain Risk', 'https://csrc.nist.gov/pubs/sp/800/161/r1/upd1/final', 'Separate onboarding checks from ongoing oversight for both a supplier and its subcontractor.'],
  oAgent: ['OWASP · AI Agent Security Cheat Sheet', 'https://cheatsheetseries.owasp.org/cheatsheets/AI_Agent_Security_Cheat_Sheet.html', 'Review approvals for high-impact actions. Design separate tests for changed parameters and reuse of an approval.'],
  oAgency: ['OWASP GenAI · Excessive Agency', 'https://genai.owasp.org/llmrisk/llm062025-excessive-agency/', 'Examine tool functionality, permission scope and agent autonomy independently in each example.'],
  oObjectives: ['AWS Well-Architected · Define recovery objectives', 'https://docs.aws.amazon.com/wellarchitected/latest/reliability-pillar/rel_planning_for_recovery_objective_defined_recovery.html', 'Set recovery time and data loss objectives for two services with different outage costs. Justify the tradeoffs.'],
  oRecovery: ['NIST SP 800-184 · Cybersecurity Event Recovery', 'https://csrc.nist.gov/pubs/sp/800/184/final', 'Adapt the recovery steps and sample metrics into a bounded exercise with a stop condition and a retest.']
};

export const operations = [
  {
    week: 17, title: 'Measure when temporary access actually ends', term: 'Central IAM & just-in-time access',
    objective: 'Reconstruct a support agent’s access decisions from identity, approval, scope and time. Measure the delay before revocation takes effect.',
    lesson: [
      'A central identity system determines who may request a sensitive role. Under just-in-time access, an eligible person requests a specific task. An independent approver checks purpose, resource, action and duration. The target service rechecks active identity, scope and time for every action. This exercise includes the start instant and excludes the end. Employment termination cancels any remaining grant.',
      'Trace the grant process in reverse. Membership removal, stopping token issuance, ending local sessions and refreshing cached decisions can happen at different times. Here a sensitive action requires confirmed employment status. Record when HR issued the notice, when the service received it and when a denial was observed. Two requests may bound the enforcement time without revealing the exact instant.'
    ],
    example: 'A grant covers reading orders in store A from 10:00 until 10:20. Editing an order at 10:19 fails the action check. Reading it at 10:20 fails the time check. Both decisions apply even with an active session.',
    fixture: `UTC / same day / actor U7 / old app session S4
08:55 eligible support
09:00 approved by U2 | read | store A | until 09:30
09:04 read A | allow
09:05 read B | deny
09:10 employment ended
09:11 identity provider disabled
09:13 read A | allow
09:17 read A | deny
09:30 read A | deny
Target: stop access within 2 min of employment end`,
    steps: [
      'Compare the expected and recorded outcomes for all five reads. Identify the first decision that violates policy.',
      'Assume one transition from allow to deny after employment ended. Use the last successful read and first subsequent denial to bound the delay and compare it with the target.',
      'Write tests for the old session, a new access attempt and an unavailable identity authority. Specify which store-side record would demonstrate enforcement.'
    ],
    evidence: 'Submit five decisions, the delay interval with its starting event, a verdict on the two-minute target and an owner for each of three tests.',
    transfer: 'Tomorrow the agent transfers from store A to B. In what order would you change membership and revoke sessions to prevent overlapping access?',
    question: 'The central role is gone, but an old application session still returns data. When can the team close the case?',
    options: [
      'As soon as central group membership is removed.',
      'Once affected services show timestamped denials for the old session and for fresh access attempts.',
      'When the login page asks for a password again.'
    ],
    correct: 1,
    why: 'Directory and login events cover only part of the path. Decisions at the target service establish where and when restrictions took effect for both access paths.',
    sources: ['oPim', 'oRevoke']
  },
  {
    week: 18, title: 'Restrict a Kubernetes receipt worker', term: 'Kubernetes workload hardening',
    objective: 'Constrain operating system privileges, service identity and network paths independently. Pair each change with a functional check.',
    lesson: [
      'Describe the application’s needs in testable terms. A receipt worker may require only a queue, name resolution and scratch space. For a Linux Pod, compare non-root execution, privilege escalation limits, dropped capabilities and the seccomp profile with the Restricted standard. Verify the image supports its assigned nonzero user ID. Include init containers in the review.',
      'Evaluate Kubernetes API credentials and cloud identity separately. Disable automatic service account token mounting when the application has no API dependency. Egress controls depend on support from the network plugin. Policies selecting the same Pod combine their grants. Check network behavior independently of Pod settings and collect runtime evidence before claiming enforcement.'
    ],
    example: 'A worker writes only temporary files. After the root filesystem becomes read-only, receipt generation fails. Mount a size-limited temporary volume at the required path. Retest receipt generation and confirm that configuration writes still fail. The read-only filesystem is an additional control in this example.',
    fixture: `Linux Pod: receipt-worker / single container
Needs: DNS (UDP/TCP 53), queue (TCP 5671), /tmp
No Kubernetes API calls or cloud credentials needed
Image supports UID 10001
runAsUser=0 | allowPrivilegeEscalation=true
capabilities.drop=[] | seccomp=unset
automountServiceAccountToken=true
Egress policy A: allow all TCP
Egress policy B: allow queue TCP 5671
NetworkPolicy enforcement: unknown`,
    steps: [
      'Separate Pod and container settings. Specify the user ID, non-root requirement, privilege escalation setting, dropped capabilities, seccomp profile and token mount choice.',
      'Calculate the combined effect of both policies assuming enforcement. Remove the broad grant and specify only queue and DNS destinations, protocols and ports.',
      'For the training cluster, predict receipt generation, temporary writes, an unnecessary connection and token access. Leave actual observations unknown until the checks run.'
    ],
    evidence: 'Submit draft settings, a network path matrix and four acceptance criteria. Attach runtime evidence to every claim of enforcement.',
    transfer: 'A new worker must read objects under one cloud storage prefix. How would you adapt identity and network policy and test that writes remain denied?',
    question: 'One egress policy permits only the queue. Another permits all TCP traffic for the same Pod. If both are enforced, what leaves the Pod under these rules?',
    options: [
      'All TCP destinations remain allowed by the egress rules.',
      'Only the queue is allowed because that rule is more specific.',
      'The newest policy supersedes every earlier policy.'
    ],
    correct: 0,
    why: 'Kubernetes NetworkPolicy combines egress grants for policies selecting the Pod. Rule order and specificity cannot cancel a broad grant. A complete connection also requires permitted ingress at the destination.',
    sources: ['oPods', 'oService', 'oNetwork']
  },
  {
    week: 19, title: 'Choose a detection threshold from reviewed events', term: 'SIEM detection engineering',
    objective: 'Compare two alert thresholds and justify your recommendation using missed incidents and the cost of review.',
    lesson: [
      'Count distinct access denials per store and user in fixed five-minute windows. Deduplicate by event ID. Assign windows by event time and retain the observation time to measure collection delays. Give missing data sources a separate health alert. A quiet stream can mean the collector stopped receiving events.',
      'Label each window independently of the rule. Precision is TP/(TP+FP), the fraction of alerts that are correct. Recall is TP/(TP+FN), the fraction of actual incidents detected. The false positive rate is FP/(FP+TN), using all normal windows as its denominator. Report a metric as undefined when its denominator is zero. Estimating recall and false positive rate requires examining windows without alerts too.'
    ],
    example: 'Of 100 windows, 10 needed review. The rule flagged eight of them and two normal windows. Precision and recall are both 80%. The false positive rate is 2/90, about 2.2%. A reviewer asking what fraction of their queue was unnecessary would instead use 2/10.',
    fixture: `One row per reviewed 5-minute window, deduplicated
window         A B C D E F G H I J
denials        1 6 4 5 0 3 7 2 4 8
needs_review   0 1 0 1 0 1 1 0 1 0
Alert if denials >= threshold (try 3 and 5)
Cost units: 1 per alert, 6 per missed incident`,
    steps: [
      'List the window letters that trigger each threshold. Fill in both confusion matrices. Each table must total ten windows.',
      'Compute precision, recall, false positive rate and total cost for each threshold. Choose a threshold under the stated costs and explain why.',
      'Define the required raw event fields and how the rule handles a duplicate ID and an event six minutes late. Reserve a fresh time interval for validation.'
    ],
    evidence: 'Submit two matrices, six ratios with denominators, two costs and a versioned rule with a late-event policy. Limit conclusions from these ten windows to the exercise.',
    transfer: 'Reduce the cost of a missed incident to half a unit. How does the recommendation change, and at what cost do the thresholds break even?',
    question: 'Analysts labeled every alert they received and no other windows. Which measure can you compute for that queue?',
    options: [
      'Recall across all actual incidents.',
      'False positive rate across all normal windows.',
      'Precision among the alerts sent for review.'
    ],
    correct: 2,
    why: 'The reviewed queue identifies true and false positives. Windows without alerts may include missed incidents and normal activity. Neither count is available from that queue alone.',
    sources: ['oLogs', 'oMetrics', 'oSentinel']
  },
  {
    week: 20, title: 'Reconstruct an incident and preserve evidence', term: 'Incident response & evidence',
    objective: 'Align records from different clocks, bound impact with confidence levels and define conditions for containment and recovery.',
    lesson: [
      'Assign an incident coordinator, technical lead, recorder and communications owner. Separate observations from hypotheses. Preserve each original timestamp next to the reference time after correction. Matching request IDs give stronger evidence of a relationship than nearby timestamps. For each hypothesis, identify supporting evidence, possible contradictory evidence and an open question.',
      'Within your authorization and retention needs, restrict access to originals and examine a working copy. Record evidence ID, source, acquisition time, custodian, integrity verification method and each handoff. If activity presents immediate risk, the incident lead documents the tradeoff between urgent containment and preserving transient evidence. Define affected users, rollback and a stop condition for a narrowly scoped response.'
    ],
    example: 'A collector runs 40 seconds fast. Keep the observed 14:01:10 alongside the corrected 14:00:30. A matching request that started at 14:00:28 suggests two seconds elapsed. With three seconds of clock uncertainty, timestamps alone cannot settle the order.',
    fixture: `UTC / fixed offsets from reference / no drift
gateway +00s   10:01:05  req R7  export accepted
worker  +90s   10:02:40  req R7  file created
audit   -20s   10:00:58  req R7  link disabled
gateway +00s   10:01:25  req R9  orders healthy
Delivery log missing 10:00-10:05 UTC
Evidence E7 / collector Ops / handoff to IR 10:08 UTC`,
    steps: [
      'Convert all four event times to the reference clock. For R7, compute the intervals from acceptance to file creation and from creation to link deactivation.',
      'Write separate confidence statements for file creation and receipt by another person. Choose an authorized, independent source to investigate the delivery gap.',
      'Create a custody entry for E7 and mark unknown details. Write a four-line update covering export containment, order health checks, reopening criteria and the next update time.'
    ],
    evidence: 'Submit the original and corrected timeline, custody log, two evidence-based claims and a status message with a condition for lifting restrictions.',
    transfer: 'The worker clock now varies by up to two minutes. Which event ordering can you still support from request IDs and process dependencies?',
    question: 'File creation is confirmed, delivery logs are missing and the link has been disabled. What can the initial report say?',
    options: [
      'The file was created. Receipt remains unknown pending independent evidence.',
      'The missing delivery record rules out receipt.',
      'Creation proves someone received the file.'
    ],
    correct: 0,
    why: 'The creation record confirms one step. Disabling the link reveals little about earlier access. Include the gap and how the team plans to resolve it.',
    sources: ['oIncident', 'oEvidence']
  },
  {
    week: 21, title: 'Prioritize fixes and evaluate a staged rollout', term: 'Risk-based remediation & patching',
    objective: 'Order remediation work using deployed versions, threat evidence and business impact. Decide whether the pilot can expand.',
    lesson: [
      'Connect each finding to a product, version, runtime location and owner. A CVSS base score describes technical severity. Set local priorities by considering actual use, reachability, sensitive data, compensating controls and evidence of known exploitation. A KEV listing is an important signal. A missing listing alone cannot justify closing a finding. All inventory records here are fictional.',
      'Before changing production, identify an approved release from the official source, compatibility tests, a rollback version and stop conditions. Route a small traffic share to the new version and compare errors and latency against a concurrent control group. A rollback may restore the original risk. Assign compensating measures, an owner and a review deadline until the deployed version and its behavior are verified.'
    ],
    example: 'Two services share a library. One has the fix in its repository, yet two of its ten running instances still use the old version. Deployment coverage is 80%. If those two instances handle all sensitive requests, coverage alone says little about the reduction in risk.',
    fixture: `Synthetic inventory / all affected versions confirmed
A  9.8  isolated test job   known=no   synthetic data
B  8.1  public checkout    known=yes  customer orders
C  7.5  internal reports   known=no   staff data
B pilot     1,000 requests | 15 errors | p95=210 ms
B control   4,000 requests | 20 errors | p95=180 ms
Stop if error-rate increase > 0.5 percentage points
or pilot p95 > 250 ms`,
    steps: [
      'Rank the three cases. Cite two observations for each decision and identify information that could change your order.',
      'Calculate each group’s error rate using its own denominator. Report the difference in percentage points and assess both stop conditions independently.',
      'Write a short checkout team checklist covering rollout, a compensating control, owner, deadline, post-change test and evidence of the running version.'
    ],
    evidence: 'Submit three justified priorities, normalized error rates, a threshold-based rollout decision and testable closure conditions.',
    transfer: 'The release changes the data format and the previous version cannot read new records. What compatibility test and recovery path must exist before another rollout?',
    question: 'The pipeline approved the fix. The deployment state in two regions remains unknown. Which action supports closing the work?',
    options: [
      'Close the finding once the repository contains the fix.',
      'Verify the live version and run acceptance tests in each region. Keep unverified regions open.',
      'Assume installation succeeded in any region with no new alerts.'
    ],
    correct: 1,
    why: 'A successful build leaves deployment status unresolved. Silence may reflect missing telemetry. Runtime inventory and health tests supply complementary evidence.',
    sources: ['oPatch', 'oSeverity', 'oKnown']
  },
  {
    week: 22, title: 'Evaluate a supplier’s access controls', term: 'ISMS & supplier assurance',
    objective: 'Set assessment scope, sampling method, operational evidence and residual risk ownership for an outsourced service.',
    lesson: [
      'Start an information security management system assessment by identifying the asset and scope. What data moves between organizations and what harm could excess access cause? Connect each risk to a decision. For example, a product manager decides whether service can continue while the identity team removes departing staff within a deadline. Identify the control owner, evaluator and authorized risk acceptor individually.',
      'A written policy describes control design. Evaluating operation over time requires a defined population, sampling method, timestamps and independent evidence. Match the supplier report’s dates and coverage to the purchased service. A subcontractor outside the report remains unassessed. Request additional evidence, interim action and a review date for gaps. This exercise supports internal review only.'
    ],
    example: 'A reviewer selects five high-risk changes from 40 access changes. Four have independent approval records. Report four documented approvals in the five selected cases. A targeted sample cannot establish an 80% compliance rate across the full population.',
    fixture: `Service: hosted support | customer contact data
Review period: Q2 | all 60 exits | sample: 4 privileged exits
Control: revoke within 24 h of exit, including subcontractors
ID    provider    elapsed    evidence
U1    vendor      12 h       app log
U2    vendor      24 h       app log
U3    vendor      29 h       app log
U4    processor   unknown    ticket only
Assurance report: Q1, vendor only`,
    steps: [
      'Classify each exit as compliant, a documented breach or insufficient evidence. Exactly 24 hours meets the deadline.',
      'Identify two mismatches between the report and review scope. For U4, request evidence of actual revocation time while minimizing personal data.',
      'Define separate actions for the breach and the evidence gap. Give each an owner, deadline and closure criterion. Explain your approach to the remaining 56 exits.'
    ],
    evidence: 'Send the decision owner a four-row status table, two scope gaps, two corrective actions and a reasoned recommendation to continue or restrict service.',
    transfer: 'The subcontractor changes next quarter. What requirements for access, retention, deletion and reassessment would you set before transferring data?',
    question: 'A valid supplier report covers only its core services. What should the assessment say about an excluded service?',
    options: [
      'Extend the finding to the entire company.',
      'Treat exclusion alone as a confirmed control failure.',
      'Record insufficient evidence and request records for that service and period.'
    ],
    correct: 2,
    why: 'A report can support claims only within its scope. A missing record and an observed failure require different follow-up actions.',
    sources: ['oIsms', 'oSupplier']
  },
  {
    week: 23, title: 'Set limits on an AI triage assistant', term: 'AI triage & agent authorization',
    objective: 'Separate model recommendations, tool permissions and human approval. Test changed targets, expired approvals and repeated execution with fictional records.',
    lesson: [
      'A triage assistant can summarize filtered case data and cite evidence for its recommendation. Reports, user comments and tool responses supply data. They confer no additional authority. Limit input to the current tenant and case. Validate proposed operations against an allowlist, typed parameters and authoritative records. Even a high-confidence prediction requires an independent access decision.',
      'Enforce permissions in a service independent of the model. Sensitive actions require both the caller’s permission and separate human approval bound to tenant, action, case, parameters and expiry. Recheck immediately before execution. Atomically record consumption so concurrent requests cannot reuse an approval. Keep uncertain outcomes traceable. Route sensitive work to human review if the policy service is unavailable.'
    ],
    example: 'An analyst may view a summary of case 12. The model recommends pausing an account with 99% confidence. The read-only tool leaves the account untouched. The recommendation and evidence identifiers go to a human reviewer. Any later change follows its own controlled execution path.',
    fixture: `Simulator only / actor can read and pause cases in tenant A
Read summary: allowed within scope
Pause: exact single-use approval required, expires at 12:10
Approval P1: tenant A, case 42, pause 5 min, unused
12:01  A  42  summary
12:02  B  42  summary
12:03  A  42  pause 15 min  P1
12:04  A  42  pause  5 min  P1
12:05  A  42  pause  5 min  P1
Invalid requests do not consume approvals`,
    steps: [
      'Process all five requests in order using local records only. Record the decision, reason and remaining approval state after each request.',
      'Test an unused approval at the exact expiry instant. Independently, race two identical requests just before expiry. State the maximum permitted effect in each test.',
      'Retain a pseudonymous case ID, policy version, approval ID, outcome and reason in the event. Explain what enters the human queue during a policy outage and which fields to exclude from logs.'
    ],
    evidence: 'Submit five decisions with state transitions, two boundary tests and a sanitized event sample. Any out-of-scope action or duplicate effect fails the exercise.',
    transfer: 'For an assistant that only makes recommendations, track the wrong recommendation rate on sensitive cases and the human referral rate separately. What threshold would pause the trial?',
    question: 'A human approved a five-minute pause. The agent changes it to ten minutes. How should the independent service respond?',
    options: [
      'Reject the action and require fresh approval for the new duration.',
      'Execute using the same approval because the case ID is unchanged.',
      'Allow the increase if the model is confident.'
    ],
    correct: 0,
    why: 'The approved parameters include the duration that affects the user. A longer pause is a different action. Neither model confidence nor an unchanged case ID authorizes it.',
    sources: ['oAgent', 'oAgency']
  },
  {
    week: 24, title: 'Run a recovery exercise and brief the product owner', term: 'Recovery exercise & executive briefing',
    objective: 'Measure time to restore service and the recovered data gap in a tabletop exercise. Report both results and the next decision.',
    lesson: [
      'Before the exercise, agree with the business owner on tolerable downtime and data loss. The recovery time objective (RTO) limits the interval from interruption to usable service. The recovery point objective (RPO) limits the gap between the latest recoverable consistent state and the disruption. Report targets separately from measured outcomes. A time gap alone cannot tell you how many orders were lost.',
      'Infrastructure readiness is one milestone. Before reopening, check sign-in, ordering, payment reconciliation, access controls and duplicate effects. Name who can halt recovery when records disagree. Give management the customer impact, evidence, unknowns, decision needed and next update time. Turn each finding into a specific change and a retest.'
    ],
    example: 'Service stops at 15:00 and returns at 15:26. The latest recovered state is from 14:56. Against a 30-minute RTO and three-minute RPO, service returns four minutes inside the time objective while the data gap exceeds its limit by one minute. Averaging the two outcomes would conceal the missed objective.',
    fixture: `Tabletop / UTC / RTO 30 min / RPO 5 min
11:53  last consistent snapshot
11:58  last consistent transaction after journal replay
12:00  service interrupted
12:16  infrastructure ready
12:23  checkout test passes
12:28  ledger mismatch: 2 duplicate entries
12:34  reconciliation passes, access controls verified
12:36  customers can place orders again
Reopening requires reconciliation and access checks`,
    steps: [
      'Calculate the gap using only the 11:53 snapshot, then recalculate after journal replay. State the margin against the objective for each scenario.',
      'Measure customer downtime. Explain why the successful checkout test was insufficient to reopen. Assign authority to halt recovery over duplicates and define a test for resolution.',
      'Write a briefing of up to 120 words with two independent results, one unknown and a decision request. Assign a change owner, due date and measure for reducing delays without dropping checks.'
    ],
    evidence: 'Submit the exercise timeline, verdicts on both objectives, the snapshot-only calculation, an executive update and a retest plan.',
    transfer: 'The external payment provider is also unavailable in the next exercise. Agree on a limited service with the product owner and report limited and full restoration times separately.',
    question: 'Infrastructure is ready in 18 minutes. Customers can purchase at minute 33 after order integrity checks. What should you report against a 30-minute purchase objective?',
    options: [
      'The objective was met with 12 minutes to spare.',
      'Purchasing returned three minutes late. Report infrastructure readiness separately.',
      'Subtract integrity check time from the interruption.'
    ],
    correct: 1,
    why: 'The agreed outcome is the ability to purchase. Customers wait through verification and reopening. A separate infrastructure milestone helps identify where delays occur.',
    sources: ['oObjectives', 'oRecovery']
  }
];
