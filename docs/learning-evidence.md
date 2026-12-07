# Learning evidence in Mastery Lab

The two tracks develop problem-solving and Principal engineering judgment through practice, feedback and transfer. The course records evidence from specific tasks. A claim about Principal-level performance also needs outcomes from real work, decisions across team boundaries and review by people able to evaluate the impact.

## Shared calibration

Open [Calibration Lab](https://parsa-emami.github.io/problem-solving-mastery/#calibration) from Practice in either track. Make a score forecast before seeing Form A. Answer the 12 questions independently. Results identify the correct answer and its reasoning for each topic. Start with the missed topics, study the worked examples, then explain the reasoning from memory under the follow-up constraint.

| Problem-solving foundations | Principal engineering judgment |
| --- | --- |
| Invariants and boundary cases | Distributed retries and idempotence |
| Complexity and workload | Service objectives and error budgets |
| Oracles and falsification | Architecture and dependency ownership |
| Evidence-driven debugging | Defensive authorization assurance |
| Concurrency and atomicity | Unit economics and trade-offs |
| Data reasoning and query plans | Decision records and stakeholder alignment |

Form B opens seven calendar days after the saved baseline, using the Tehran date boundary. It covers the same 12 topics through new scenarios. Each form retains its first submission. Compare correct-answer totals, topic results and the absolute difference between forecast and score. The forms were authored for comparable topic coverage. Their difficulty has yet to be calibrated on a learner population. Treat the change as a prompt for reflection and targeted practice.

Run the [Foundation implementation drills](../labs/foundations/README.md) for additional evidence. The tests check boundary conditions, an independently computed result, dependency cycles and workloads that expose unsuitable implementations. Record the smallest failing input before making a correction. Repeat an unfamiliar transfer task after a delay.

This sequence puts spaced retrieval and worked examples alongside independent problem solving. [Institute of Education Sciences practice guide](https://ies.ed.gov/ncee/WWC/PracticeGuide/1) · [Karpicke and Blunt on retrieval practice](https://pubmed.ncbi.nlm.nih.gov/21252317/)

## Transfer and repair in Principal 90

The first submission of an exercise is its original evidence. Subsequent submissions of the same prompt remain in practice history. A delayed review uses a changed constraint, a second scenario constraint and a different evidence requirement. A retry advances the scenario and stays in the review history. Score and confidence in the Principal rubric are self-assessed. An independently attempted review describes the conditions of the attempt.

Use evidence details to find the lowest rubric dimension and the suggested next drill. Work the repair in isolation, then return through the review queue. If the original was aided or below threshold, two independently passing delayed reviews supply independent transfer credit and satisfy the transfer portion of a weekly gate. The linked artifact requirement still applies. The competency profile includes observed unaided scores below threshold so that misses guide practice.

## Capstone panel

Share a synthetic work sample with a reviewer. Ask them to score it before reading your own score. Allow 30 minutes and cover the invariant, the failure mode, the release decision and how another team would adopt and evaluate the design. Require the reviewer to identify the strongest observed evidence and the smallest change that advances the work.

Enter the reviewer’s rubric and comments on Progress after submitting the final defense. A total of at least 85 and at least 70% in each dimension meets the practice rubric. Later feedback remains comparable with earlier attempts. Reviewer feedback is recorded locally and reported separately from self-assessed readiness. The app records the reviewer role as entered by the learner.

## Follow-through on real work

Use a permitted low-risk problem with actual ownership. Keep employer data and customer details in approved systems.

| Horizon | Evidence to collect |
| --- | --- |
| First 30 days | Problem statement, baseline, partner team, reversible pilot, success and stop thresholds |
| First 60 days | Results from a measured cohort, stakeholder decision, an adoption or reliability signal and remaining risks |
| First 90 days | Outcome compared with baseline, observed effects on other teams, reviewer feedback, handoff and a decision about what to change next |

A well-reasoned decision can be to stop a pilot. Record the evidence, avoided cost and ownership transfer. A portfolio shows judgment when it connects the decision to a real outcome with its uncertainty. [GitLab Principal engineering framework](https://handbook.gitlab.com/handbook/engineering/careers/matrix/principal/)

## Data and release verification

Calibration results, pending schedules, retest attempts and panel feedback use additive fields in the browser-local v2 backup. Existing v1 and v2 backups still load. Keep a current backup before using an older release because earlier versions omit the new fields on export. The backup merge retains the earliest calibration submission, historical delayed reviews and reviewer feedback separately. Avoid sharing a whole backup with a reviewer.

The new checks run with the existing JavaScript, Python and Playwright suites. They cover deterministic scores, delayed availability, worked feedback, cross-track visibility, backup roundtrip, failed review history, reviewer evidence and keyboard access.
