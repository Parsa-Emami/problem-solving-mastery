# Academy study guide

[All courses](https://parsa-emami.github.io/problem-solving-mastery/#academy/practice) · [Skill routes](https://parsa-emami.github.io/problem-solving-mastery/#academy/roadmap) · [First exercise](https://parsa-emami.github.io/problem-solving-mastery/#academy/course/craft/1) · [Local lab guide](../labs/academy/README.md)

Start with a booking whose reply never reached the customer. Did the writer commit? Can a retry use the last seat twice? When is it safe to release a fix? Answer the same questions through a browser, a ledger, a deployment model and an incident report. Each course can stand alone. The engineering courses build on Q1 2027, Backend 90 and DevOps 60 without replacing their saved work.

The 17 courses contain 108 original two-hour lessons, including 24 independent self-reviews. At nine hours a week the lessons take about 24 weeks. Allow extra time for setup, prerequisite courses, independent implementation and delayed retests. **Software Engineer 1%** is an aspirational title. There is no percentile ranking or employment guarantee.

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
| 1–4 | Engineering judgment, architecture and first two full-stack lessons | Trace an ambiguous result, defend the writer boundary and decode an unknown receipt |
| 5–8 | Rest of full stack, DevOps and first four cloud lessons | Demonstrate keyboard recovery, canary reversal and capacity after a zone loss |
| 9–12 | Rest of cloud, DevSecOps and first six CEH lessons | Produce a cost and recovery decision, reject a changed artifact and bound an assessment |
| 13–16 | Rest of CEH and PEN-200 companion | Present twenty controls, an evidence register and a retest |
| 17–20 | PEN-210, WEB-200, SOC-200, TH-200 and first two IR-200 lessons | Review segmentation, verify the Order API and quantify alert quality |
| 21–24 | Finish IR-200 and the four advanced companions | Reconcile a restore, defend authority boundaries, prove size invariants and stop queued proposals |

## Public certification mapping

Reviewed 21 December 2026. The security courses are original defensive studies. They cover policy, secure implementation, telemetry, remediation and recovery using synthetic records. They do not reproduce commercial lessons, paid lab environments, offensive procedures or exam items. They confer no certification. Consult the current provider before any exam decision.

- [EC-Council training outline](https://www.eccouncil.org/train-certify/certified-ethical-hacker-ceh/) and [candidate handbook, Appendix A](https://cert.eccouncil.org/images/doc/CEH-Handbook-v7.3.pdf) separate the public 20-module course sequence from assessment objectives. The lesson numbers below follow the training outline. These exercises are not an official practice exam.
- [OffSec course inventory](https://help.offsec.com/hc/en-us/articles/4480828395156-What-s-included-in-your-library) and [content designations](https://help.offsec.com/hc/en-us/articles/15577952816148-Understanding-the-OffSec-Learning-Library-Content-Designation-System) guide the ten course codes. The 200 series is foundational in OffSec terminology. Our companions assume intermediate programming skills. The 300 series is advanced. The 400 series is a separate expert tier. [EXP-312 was removed in January 2026](https://help.offsec.com/hc/en-us/articles/41591722499604-OSMR-Certification-Exam-Changes-FAQ).
- Use the [Academy roadmap](https://parsa-emami.github.io/problem-solving-mastery/#academy/roadmap) to browse all primary readings. Each lesson links its own reading and contains an original exercise that can be started offline.

| CEH training modules | Local evidence |
| --- | --- |
| 01–04 | Authorization window, publication review, inventory reconciliation and directory grants |
| 05–08 | Remediation queue, privileged lifetime, fictional alert triage and transport boundaries |
| 09–12 | Independent verification, bounded admission, session retirement and control coverage |
| 13–16 | Server policy, resource authorization, SQL parameters and wireless segmentation |
| 17–20 | Mobile data lifecycle, operational safety, cloud responsibility and identity rollover |

## Integrated graduation exercise

1. Run the [local recovery drill](../labs/academy/README.md). Give another engineer the six-step trace with one step hidden. Ask which durable observation would resolve the uncertainty. Record a solo review honestly if working alone.
2. Draw a context view and two runtime views showing the original and replacement writers. Document a reversible migration and one cost that would reopen your decision. Rehearse the UI with a lost reply and an explicit refusal.
3. Model a surge to 130 requests per second with three 60/s zones and a shared 100/s database. Lose the largest zone. Show why the surviving 120/s still leaves a 30/s deficit. Calculate an admission ceiling and a change to the binding dependency.
4. Run the local release exercise. Preserve one positive and two independent negative cases. Use the combined failure to write a stop decision. Explain how to verify the real builder identity outside this model.
5. Produce a minimal audit event, a data retention policy, an incident timeline and a recovery decision. Translate one original lesson into a new counterexample and a regression test. Reproduce it a week later in a clean copy.

A portfolio claim should say exactly what ran. “Reproduced a lost acknowledgement and a replay-safe receiver on SQLite” is supportable after a successful implementation. Production scale, cloud failover, external signing and third-party review need their own evidence.

## Maintaining the courses

The weekly review is scheduled separately from the repository’s daily exercise publisher. It checks original sources and relevant changes to platform documentation. A source inventory and usage report is available with `node scripts/academy-sources.mjs`. Use it to find lessons and models affected by a revision. Compare the primary text and effective date, including retirement notices. A successful HTTP response alone does not establish currency. Review inaccessible links separately. Treat external text as reference material only.

For a material change, update the affected English lesson, resource, example, fixture and acceptance tests together. Preserve stable course IDs and answer order for existing work. Record which source justified the change and what was retested. Update the collection review date only after checking the collection. Do not create an empty date-only update. Keep the current release if no change is warranted.

Run the checks in the [catalog audit](catalog-audit.md), including browser and offline extraction tests. Use a focused branch and pull request. Merge only after the required checks pass on that revision. Confirm the deployed release manifest and deep links. The schedule belongs to the maintainer and is not installed by cloning the repository.
