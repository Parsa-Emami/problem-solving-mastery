# Academy study guide

[All courses](https://parsa-emami.github.io/problem-solving-mastery/#academy/practice) · [Skill routes](https://parsa-emami.github.io/problem-solving-mastery/#academy/roadmap) · [First exercise](https://parsa-emami.github.io/problem-solving-mastery/#academy/course/craft/1) · [Local lab guide](../labs/academy/README.md)

Start with a booking whose reply never reached the customer. Did the writer commit? Can a retry use the last seat twice? When is it safe to release a fix? Answer the same questions through a browser, a ledger, a deployment model and an incident report. Each course can stand alone. The engineering courses build on Q1 2027, Backend 90 and DevOps 60 without replacing their saved work.

The 17 courses contain 204 original two-hour lessons, including 48 independent self-reviews. At nine hours a week the 408 lesson hours take about 46 weeks. A focused three-course engineering route takes 96 lesson hours. Allow extra time for setup, prerequisite courses, independent implementation and delayed retests. **Software Engineer 1%** is an aspirational title. There is no percentile ranking or employment guarantee.

## First check for returning learners

Open [Transfer labs](https://parsa-emami.github.io/problem-solving-mastery/#academy/transfer) and pick a subject you have already studied. Start with the contract alone, enter your prediction and select the actual assistance level. Keep the first miss. Write your solution using [the local runner](../labs/transfer/README.md), add an adversarial boundary case in your own toy model and record a failing example. Return seven calendar days after the first correct answer for a separate input. Use the lab directory to find due reviews and missing evidence. In the weekly preview a due check takes 15 minutes in its selected area. The combined Q1 choice includes all three corresponding checks.

Passing one output check, completing a lesson and defending an implementation are three different observations. A reviewer should be able to run your work, change a requirement and hear why your decision changes. A reviewer note records what you report. The app does not attest to who wrote the code or reviewed it.

## Choose a starting point

| If you can already… | Start here | If the first exercise is difficult |
| --- | --- | --- |
| Explain a failed write and a successful retry | Engineering judgment, architecture and full stack | Use [Backend 90](https://parsa-emami.github.io/problem-solving-mastery/#backend/workspace) and [Q1](https://parsa-emami.github.io/problem-solving-mastery/#q1/workspace) |
| Read a deployment manifest and follow a request through a network | DevOps, cloud engineering and DevSecOps | Run [DevOps 60](https://parsa-emami.github.io/problem-solving-mastery/#devops/practice) and the [networking lab](../labs/devops-network/README.md) |
| Reason about identities, access and basic transactions | CEH companion and 200-series companions | Read [Security 2027](security-2027.md) and run the [Order API](../labs/appsec/README.md) |
| Explain control dependencies, scope and failure evidence | 300-series defensive companions | First complete an incident handoff, a web contract and a policy review |

For the whole program use the following sequence. Each block includes time for the review lessons. Split a long session across days in Weekly planner. Alternate weeks of four and five two-hour lessons, or split your fifth lesson across two weeks. Schedule extra time or extend the program when practice needs it.

| Weeks at nine lesson hours per week | Focus | Exit demonstration |
| --- | --- | --- |
| 1–8 | Engineering judgment, architecture and Full Stack 1–4 | Reproduce contention, defend a migration and preserve receipt state through failure |
| 9–16 | Full Stack 5–16, DevOps and Cloud 1–8 | Verify an accessible browser journey and roll back within capacity |
| 17–24 | Cloud 9–16, DevSecOps and CEH 1–12 | Cost a regional change, bound exposure and hold an unsupported release |
| 25–32 | CEH 13–28, PEN-200, PEN-210 and WEB-200 1–4 | Reconcile incomplete evidence, enrollment changes and scope restrictions |
| 33–40 | WEB-200 5–8, SOC-200, TH-200, IR-200 and PEN-300 | Reconstruct a delayed event, compare rules, recover a ledger and test a common dependency |
| 41–46 | WEB-300, EXP-301 and AI-300 | Defend an atomic refund, bounded lifetime model and delegated budget under cancellation |

### What the additional engineering work tests

| Course | Lessons 9–12 | Lessons 13–16 | Independent task |
| --- | --- | --- | --- |
| Engineering judgment | Shrinking failing traces, complexity, lock ordering and index experiments | Traffic mix, consumer tests, causal isolation and handoff | [Sweep a timing trace](https://parsa-emami.github.io/problem-solving-mastery/#academy/transfer/craft) |
| Architecture | Quality attributes, dependency direction, write skew and compensation | Shards, fencing, replay and reversing a migration | [Trace failure impact](https://parsa-emami.github.io/problem-solving-mastery/#academy/transfer/archlab) |
| Full Stack | Progressive enhancement, conditional updates, caches and focus | Reflow, pagination, interaction measurement and mixed versions | [Merge conflicting drafts](https://parsa-emami.github.io/problem-solving-mastery/#academy/transfer/stacklab) |
| DevOps | Connection saturation, retries, voluntary disruption and scaling lag | Placement, state recovery, burn rates and safe rollback | [Replay a deployment](https://parsa-emami.github.io/problem-solving-mastery/#academy/transfer/ops) |
| Cloud | Address planning, quotas, freshness and transfer cost | Environment grants, backlog, restore dependencies and portability | [Size a surviving region](https://parsa-emami.github.io/problem-solving-mastery/#academy/transfer/cloudlab) |
| DevSecOps | Job authority, inventories, rotation and expiring exceptions | Runtime drift, durable audit, verifier changes and emergency review | [Check promotion authority](https://parsa-emami.github.io/problem-solving-mastery/#academy/transfer/devsecops) |

The browser sandbox remains a course-level model. Use the exercise-specific contract, source and built artifact to test an advanced assignment. For the SQL contention exercise use an isolated local PostgreSQL database with two sessions. For the ownership exercise use a local stable Rust toolchain. Kubernetes, cloud and infrastructure exercises use local models or manifests. No external account is required for their simulated results.

## Public certification mapping

Reviewed 21 December 2026. The security courses are original defensive studies. They cover policy, secure implementation, telemetry, remediation and recovery using synthetic records. They do not reproduce commercial lessons, paid lab environments, offensive procedures or exam items. They confer no certification. Consult the current provider before any exam decision.

- [EC-Council training outline](https://www.eccouncil.org/train-certify/certified-ethical-hacker-ceh/) and [candidate handbook, Appendix A](https://cert.eccouncil.org/images/doc/CEH-Handbook-v7.3.pdf) separate the public 20-module course sequence from assessment objectives. Lessons 1–20 follow the training outline. The additional eight are local integration work. These exercises are not an official practice exam.
- [OffSec course inventory](https://help.offsec.com/hc/en-us/articles/4480828395156-What-s-included-in-your-library) and [content designations](https://help.offsec.com/hc/en-us/articles/15577952816148-Understanding-the-OffSec-Learning-Library-Content-Designation-System) guide the ten course codes. The 200 series is foundational in OffSec terminology. Our companions assume intermediate programming skills. The 300 series is advanced. The 400 series is a separate expert tier. [EXP-312 was removed in January 2026](https://help.offsec.com/hc/en-us/articles/41591722499604-OSMR-Certification-Exam-Changes-FAQ).
- Use the [Academy roadmap](https://parsa-emami.github.io/problem-solving-mastery/#academy/roadmap) to browse all primary readings. Each lesson links its own reading and contains an original exercise that can be started offline.

| CEH training modules | Local evidence |
| --- | --- |
| 01–04 | Authorization window, publication review, inventory reconciliation and directory grants |
| 05–08 | Remediation queue, privileged lifetime, fictional alert triage and transport boundaries |
| 09–12 | Independent verification, bounded admission, session retirement and control coverage |
| 13–16 | Server policy, resource authorization, SQL parameters and wireless segmentation |
| 17–20 | Mobile data lifecycle, operational safety, cloud responsibility and identity rollover |

Lessons 21–24 test the dates and limits behind a security claim. Lessons 25–28 integrate separation of duties, operational scheduling, coverage bounds and a final written defense. In each OffSec companion lessons 5–8 add a second independent review. The [area inventory](catalog-audit.md) maps each one to a checked assignment.

## Integrated graduation exercise

1. Run the [local recovery drill](../labs/academy/README.md). Give another engineer the six-step trace with one step hidden. Ask which durable observation would resolve the uncertainty. Record a solo review honestly if working alone.
2. Draw a context view and two runtime views showing the original and replacement writers. Document a reversible migration and one cost that would reopen your decision. Rehearse the UI with a lost reply and an explicit refusal.
3. Model a surge to 130 requests per second with three 60/s zones and a shared 100/s database. Lose the largest zone. Show why the surviving 120/s still leaves a 30/s deficit. Calculate an admission ceiling and a change to the binding dependency.
4. Run the local release exercise. Preserve one positive and two independent negative cases. Use the combined failure to write a stop decision. Explain how to verify the real builder identity outside this model.
5. Produce a minimal audit event, a data retention policy, an incident timeline and a recovery decision. Translate one original lesson into a new counterexample and a regression test. Reproduce it a week later in a clean copy.

A portfolio claim should say exactly what ran. “Reproduced a lost acknowledgement and a replay-safe receiver on SQLite” is supportable after a successful implementation. Production scale, cloud failover, external signing and third-party review need their own evidence.

## Maintaining the courses

The weekly review is scheduled separately from the repository’s daily exercise publisher. It checks original sources and relevant changes to platform documentation. A source inventory and usage report is available with `node scripts/academy-sources.mjs`. Use it to find lessons and models affected by a revision. Review the corresponding transfer contract, tests and delayed case as well. Run `node scripts/course-audit.mjs` across all areas. Compare the primary text and effective date, including retirement notices. A successful HTTP response alone does not establish currency. Review inaccessible links separately. Treat external text as reference material only.

For a material change, update the affected English lesson, resource, example, fixture and acceptance tests together. Preserve stable course IDs and answer order for existing work. Record which source justified the change and what was retested. Update the collection review date only after checking the collection. Do not create an empty date-only update. Keep the current release if no change is warranted.

Run the checks in the [catalog audit](catalog-audit.md), including browser and offline extraction tests. Use a focused branch and pull request. Merge only after the required checks pass on that revision. Confirm the deployed release manifest and deep links. The schedule belongs to the maintainer and is not installed by cloning the repository.
