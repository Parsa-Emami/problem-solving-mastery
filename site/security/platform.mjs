// Applied extensions use synthetic, precomputed reports. No account, cloud or live system is needed.
export const platformSources = {
  tGuard: ['AWS · GuardDuty', 'https://docs.aws.amazon.com/guardduty/latest/ug/what-is-guardduty.html', 'Choose a behavioral detection example and identify the additional evidence needed to confirm its impact.'],
  tHub: ['AWS · Security Hub CSPM', 'https://docs.aws.amazon.com/securityhub/latest/userguide/what-is-securityhub.html', 'Separate findings imported from connected services from results of the hub’s own controls.'],
  tAnalyzer: ['AWS · IAM Access Analyzer', 'https://docs.aws.amazon.com/IAM/latest/UserGuide/what-is-access-analyzer.html', 'Define the zone of trust for a shared role and explain what external access means in that context.'],
  tInspector: ['AWS · Amazon Inspector', 'https://docs.aws.amazon.com/inspector/latest/user/what-is-inspector.html', 'Review covered workloads and identify a finding that requires confirmation of the running version.'],
  tTrail: ['AWS · CloudTrail concepts', 'https://docs.aws.amazon.com/awscloudtrail/latest/userguide/cloudtrail-concepts.html', 'Compare management and data events. Write an audit question for each type.'],
  tFlow: ['AWS · VPC Flow Logs', 'https://docs.aws.amazon.com/vpc/latest/userguide/flow-logs.html', 'Determine what a flow record says about a network interface and what evidence would confirm application behavior.'],
  tTests: ['GitLab · Application security testing', 'https://docs.gitlab.com/user/application_security/', 'Compare static, dependency and dynamic checks by input, when they run and the scope of their reports.'],
  tPlan: ['HashiCorp · Terraform policy enforcement', 'https://developer.hashicorp.com/terraform/cloud-docs/workspaces/policy-enforcement', 'For one infrastructure change plan, define an advisory rule and a mandatory release blocker.'],
  tJenkins: ['Jenkins · Pipeline syntax', 'https://www.jenkins.io/doc/book/pipeline/syntax/', 'Explore stages, post and always to decide how to keep reports when a build fails.'],
  tActions: ['GitHub Actions · Workflow artifacts', 'https://docs.github.com/en/actions/how-tos/manage-workflow-runs/download-workflow-artifacts', 'Account for run selection and artifact retention limits in your archive plan.'],
  tDeps: ['GitHub · Dependency review', 'https://docs.github.com/en/code-security/concepts/supply-chain-security/dependency-review', 'Compare the direct and transitive dependency changes in a review with a complete dependency inventory for the release.'],
  tReview: ['GitHub Copilot · Agentic code review', 'https://docs.github.com/en/copilot/concepts/agent-capabilities/agent-powered-workflows-and-operations/code-review', 'Trace how a change becomes a review suggestion. Identify two decisions reserved for humans in the exercise.'],
  tPermissions: ['GitHub Apps · Choosing permissions', 'https://docs.github.com/en/apps/creating-github-apps/registering-a-github-app/choosing-permissions-for-a-github-app', 'Identify the triggering event and minimum repository permissions needed to begin review.'],
  tProtected: ['GitHub · Protected branches', 'https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches', 'Compare required reviews and status checks. Examine how a new change affects an earlier approval.'],
  tPolicy: ['AWS IAM · Policy evaluation logic', 'https://docs.aws.amazon.com/IAM/latest/UserGuide/reference_policies_evaluation-logic.html', 'Trace an explicit deny through a sample request and identify the authorization decision that remains independent of ranking.'],
  tShadow: ['Amazon SageMaker AI · Shadow tests', 'https://docs.aws.amazon.com/sagemaker/latest/dg/shadow-tests.html', 'Follow one request through current and candidate versions. Identify which output can affect a live decision.'],
  tCanary: ['Amazon SageMaker AI · Canary traffic shifting', 'https://docs.aws.amazon.com/sagemaker/latest/dg/deployment-guardrails-blue-green-canary.html', 'Define an observation window and two rollback conditions before shifting a small share of traffic.'],
  tMonitor: ['Google ML Crash Course · Monitoring pipelines', 'https://developers.google.com/machine-learning/crash-course/production-ml-systems/monitoring', 'Choose one monitoring metric each for raw data, transformed features and model output.']
};

export const platform = [
  {
    id:'aws', title:'Correlate identity, workload and network evidence in AWS', term:'AWS security posture & telemetry',
    objective:'Connect a policy change, behavior alert, software finding and network flow for one cloud service. Distinguish duplicate reports from independent evidence.',
    lesson:[
      'To find what changed, match a CloudTrail management event to the account, region, acting identity and time. To establish what a policy permits, examine an IAM Access Analyzer finding and its zone of trust. Potential access by an external identity leaves actual usage unresolved. Before drawing conclusions about usage, confirm that the right type of event logging covered the operation and time window.',
      'GuardDuty reports suspicious behavior. Inspector checks supported workloads for software vulnerabilities or network exposure. Security Hub CSPM brings together results from its own controls and findings from connected services. To avoid double counting, retain the original finding ID and source alongside account and region. Compare the status of each report version with its update time.',
      'For a virtual private cloud (VPC), compare effective security group rules and the network route with flow records for the asset’s interface. An accepted flow describes a network decision. To confirm login or data receipt you need application events. Record any gaps in logging separately from the conclusions of your review.'
    ],
    example:'Reports arrive at the hub from two accounts with the same finding ID and the service display name Receipts. Including account and region in the deduplication key preserves two cases. A hub copy of the first account’s finding adds only a reference to the first case.',
    fixture:`UTC / account PROD / region R1 / trust zone PROD
Inventory: worker W1 uses role Pay, interface EN1
10:00 CloudTrail  C1  deployer changed trust policy for Pay
10:01 Analyzer    A1  Pay allows partner outside trust zone
10:02 Inspector   I8  W1 package update pending
10:03 GuardDuty   G5  W1 unusual outbound activity
10:04 Hub         H7  source Inspector I8
10:05 Hub         H9  source GuardDuty G5
10:06 Flow        F2  EN1 outbound TCP 443 ACCEPT
Approved egress: billing only / destination mapping missing
Application audit unavailable 10:02-10:07`,
    steps:[
      'Classify seven rows as original findings, aggregate copies or contextual evidence. Give each copy a reference key to its source and each context record a key to the asset.',
      'Assess three separate claims about a trust change, communication with an approved destination and data access. Mark each as known or unknown. For each uncertainty, name the evidence source and time range needed.',
      'Plan a local review covering the approved change, active version, hypothetical allowed and out-of-scope paths, and closure evidence for each case. Preserve status updates for existing issues while deduplicating repeated reports.'
    ],
    evidence:'Deliver a seven-record ledger with three findings, two references and two contextual records. Supply three supported claims and closure criteria for each case. Use only synthetic data.',
    transfer:'A test account also reports finding G5. Test your history rules against this event and a delayed production copy.',
    question:'A network flow was accepted, but destination mapping and application logs are missing. Which conclusion can you support?',
    options:['Customer data was transferred successfully.','The network accepted the flow. Destination authorization and application impact still need evidence.','Port 443 proves the destination was authorized.'],
    correct:1, why:'Network outcomes, business permissions and application results require separate evidence. Even a behavioral alert close in time to a flow cannot establish causation by itself.',
    sources:['tGuard','tHub','tAnalyzer','tInspector','tTrail','tFlow']
  },
  {
    id:'pipeline', title:'Apply one release policy to two pipelines', term:'IaC, SAST, SCA & DAST gates',
    objective:'Evaluate prepared Jenkins and GitHub Actions reports against the same policy. Record enough detail for a reviewer to reconstruct any release or hold.',
    lesson:[
      'Four checks answer different questions. An infrastructure as code (IaC) policy evaluates a change plan against approved resource and permission boundaries. Static application security testing (SAST) inspects code patterns. Software composition analysis (SCA) compares direct and transitive dependency versions with known data. Dynamic application security testing (DAST) observes the running build in an authorized test environment. Here you review precomputed synthetic reports only.',
      'Use a shared report contract for both pipelines. Include revision, build artifact, infrastructure plan, target environment, tool, timestamp and policy version. Link code checks to artifacts through the recorded build history. The dynamic report must identify the actual artifact exercised in test. Hold the release when a report is incomplete, stale or bound to another artifact. Record tool failures separately from confirmed violations.',
      'In Jenkins, collect reports even when a stage fails. In GitHub Actions, keep evidence collection independent of deployment approval. Archive the decision, rationale, owner and review time. Limit retention and access, and omit sensitive values. Confirm each check on its own merits even when archiving succeeds.'
    ],
    example:'Revision 8 produced artifacts A and B from two builds. Reusing the dynamic result for A requires proof that the artifacts and relevant test conditions match. Without this evidence, request a new report for B and record a version mismatch.',
    fixture:`Policy v3: exact release bundle, all four reports required
Bundle B7 = revision C7 + plan P7 + artifact A7 / target PROD
Block: plan denial or confirmed high finding
Run       IaC        SAST       SCA        DAST
Jenkins   P7:pass    C7:pass    A7:high    A6:pass
Actions   P7:deny    C7:pass    missing    A7:pass
A7:high confirmed / no exceptions
Retest B8 = C8 + P8 + A8 / both runs: all pass for B8`,
    steps:[
      'Classify the four reports in each run as pass, confirmed violation, version mismatch or missing evidence. Preserve every reason for stopping.',
      'Write one decision contract on paper or as a local function. Evaluate both runs and their retests. Prevent partial results from different runs from being combined into a passing release.',
      'Create sample decision records for the blocked runs and retests. Include run ID, policy version, covered versions, decision, owner and evidence deletion time. Include one archive failure scenario.'
    ],
    evidence:'Deliver an eight-report matrix with four initial blockers, both retest outcomes and a sample decision log with access limits. The records demonstrate the exercise policy only.',
    transfer:'Dependency data is refreshed after the build and reports a new high-impact finding. Identify which decision to revisit and who must reapprove the release.',
    question:'The previous artifact passed dynamic tests. The revision ID is unchanged, but the build resolved dependencies again. What should you decide?',
    options:['Hold release until valid evidence for the new artifact is available.','Carry the previous pass forward because the revision ID matches.','Substitute the current static check for the old dynamic report.'],
    correct:0, why:'Identical code changes leave the executable package and test conditions unverified. The exercise requires all four reports to match the same release bundle.',
    sources:['tTests','tPlan','tJenkins','tActions','tDeps']
  },
  {
    id:'review', title:'Review pull requests with a restricted assistant', term:'AI review quality & human sign-off',
    objective:'Follow an assistant suggestion through severity assessment, remediation and independent verification. Use human-confirmed errors to decide whether to expand the pilot.',
    lesson:[
      'Limit the assistant to reading sanitized summaries of approved changes and drafting private findings. If a connected app prepares the input, restrict its repository and event access too. Treat code and pull request descriptions as untrusted input. Reserve final severity, publishing, permission changes and merging for people. Each draft should cite a revision, the relevant part of the change, a claim, evidence and an impact a reviewer can verify.',
      'A human reviewer accepts, rejects or requests more information. For confirmed findings, document the impact and scope, assign a remediation owner and due date, then check regression results on the revised build. Ask an independent reviewer to resolve high-impact disagreements. A resolved conversation alone cannot prove remediation. Reassess which evidence and approvals remain valid after a code change.',
      'Set limits for false suggestions and missed high-impact cases before the pilot begins. Independently inspect unflagged changes to measure misses. Report per team so a high-volume group cannot hide another team’s problems. Compare time saved with the cost of rechecking suggestions and training reviewers.'
    ],
    example:'Reviewers reject four of 20 suggestions, a 20% rejection rate. Seven extra minutes per rejection cost the team 28 minutes. These figures leave the number of missed high-impact changes unknown.',
    fixture:`Synthetic pilot / each change has at most one suggestion
Team    changes  suggestions  rejected  missed_high  cost_per_reject
Orders     24       12           2           0             6 min
Wallet     16        8           3           1            10 min
All changes independently reviewed
Per team: rejected/suggestions <= 25%, missed_high = 0
Case R4: v1 human-confirmed high, v2 marked resolved, no retest
Agent: read scoped summaries + draft only`,
    steps:[
      'Compute rejection rates and extra review time for each team and the whole pilot. Apply both acceptance conditions independently to each team.',
      'Trace the review case from draft to closure. Identify the missing evidence at the current step and the person authorized to verify the final result.',
      'Record three denial tests for an agent attempting to finalize severity, publish a comment and merge. Give the team that missed the target a training example and a measurable condition for repeating the pilot.'
    ],
    evidence:'Record a two-team comparison, the cost of reviewing false suggestions, a justified case status, three permission decisions and a decision on continuing each pilot.',
    transfer:'Two identical suggestions appear for one change. Design separate measures for unique issues and the cost of reviewing every message.',
    question:'An author closes the discussion and the assistant emits no warning on the new revision. How should you handle a confirmed high-severity case?',
    options:['Close the case when the conversation is marked resolved.','Automatically lower severity when the assistant stays silent.','Send fix and retest evidence for the new revision to a human reviewer. Keep the case open until approval.'],
    correct:2, why:'Conversation status and model output alone cannot verify a fix. The human reviewer owns severity and closure and must tie the evidence to the exact revision.',
    sources:['tReview','tPermissions','tProtected']
  },
  {
    id:'ml', title:'Roll out a ranking model for central security', term:'ML lifecycle for IAM & detection',
    objective:'Preserve access controls as the model changes. Measure latency, detection quality and shifts in input data to decide when to roll back.',
    lesson:[
      'An auditable policy determines permission for the user, tenant, resource and operation. The model only suggests review priority. Log the unique event ID, policy version, model version and feature provenance for each decision. Separate access to training data from model deployment rights. Split by time and related groups to prevent repeated events from crossing partitions. Keep final case outcomes out of input features.',
      'During a shadow test, run the candidate on a permitted, sanitized sample of the same input without acting on its results. Compare disagreements, latency and cost with the current version. After it passes, activate it for a small share of each service’s queue. Before expanding, specify rollback conditions and a compatible set of model, feature and configuration versions. Preserve events during model outages. Deny sensitive actions when valid authorization is unavailable.',
      'At scale, volume alone reveals little about quality. Track p95 latency, queue depth, missing feature rate and detection quality by service and model version. Changes in feature distributions may reflect a shift in behavior or an error in feature computation. Independent labels are needed to measure detection loss. Compare recent missingness with the baseline and investigate the cause before retraining.'
    ],
    example:'Processing capacity is 80 events per second against 100 arrivals per second. An empty queue grows to 600 events in 30 seconds. When arrivals fall to 60, spare capacity reaches 20 per second and drains the queue in another 30 seconds. This assumes constant capacity and no duplicate processing.',
    fixture:`Candidate M2 / shadow passed / canary 5% per service
Labeled canary windows: 20 review-worthy events per service
Service   p95_ms   detected   missing_before   missing_now
Orders      38       19/20          1%              2%
Wallet      68       16/20          1%              9%
Support     42       20/20          2%              2%
Gate per service: p95 <= 50 ms, recall >= 90%
Pause on missing-rate increase > 3 percentage points
Policy rejects: 40/40 enforced | shared rollout, rollback to M1`,
    steps:[
      'Calculate per-service and aggregate recall. Express the change in missing data in percentage points and check all three conditions independently for each row.',
      'Decide whether to proceed with a shared release and describe the rollback path. Offer two explanations for the input change and identify evidence that could disprove each one.',
      'Design independent tests for event replay, model outage and authorization service outage. Specify the expected number of effective decisions and cases and the records that should remain queued.'
    ],
    evidence:'Deliver per-service and aggregate results, a release decision, a rollback plan that includes feature versions, two testable hypotheses and three failure tests.',
    transfer:'Human labels arrive two days late. Which metrics can stop a rollout sooner? How long must you wait and what evidence do you need to confirm detection quality?',
    question:'Aggregate recall meets the target, but one service misses both recall and latency goals. What does the shared rollout policy require?',
    options:['Activate the candidate for all services because the average is sufficient.','Stop expansion, restore the healthy version and investigate the affected service using independent data.','Automatically change identity policy to reduce input volume.'],
    correct:1, why:'Each service must pass independently because an average can hide a local regression. Keep authorization independent of changes in model quality.',
    sources:['tPolicy','tShadow','tCanary','tMonitor']
  }
];
