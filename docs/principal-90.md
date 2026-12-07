# Principal 90

Select **90-day Principal sprint** from Curriculum track in Mastery Lab. Choose 15, 25 or 35 hours per week. The app preserves both tracks and starts the sprint on first selection using the same Asia/Tehran day boundary as the existing calendar. Principal 90 trains for engineering judgment and produces a portfolio. A career progression decision also depends on sustained organizational impact.

## Curriculum map

| Planned days | Work | Outputs |
| --- | --- | --- |
| 1–6 | 12 original diagnostics and links to the 30 existing baseline prompts | Initial observations and a competency profile |
| 7–12 | Algorithmic reasoning, proof and benchmarking | Invariant, oracle and benchmark |
| 13–18 | OS, concurrency, memory and debugging | Synchronization checks and incident note |
| 19–24 | TCP/HTTP, backpressure and backend correctness | API semantics ADR |
| 25–30 | Database internals, MVCC and recovery | Query plans and database dossier |
| 31–36 | Replication, clocks, partitions and consistency | Consistency decision record |
| 37–42 | Messaging, outbox, ordering and retries | Delivery semantics RFC |
| 43–48 | Boundaries, domain modeling and architecture fitness | C4, ADRs and dependency checks |
| 49–54 | Reliability, SLOs, load, telemetry and recovery | SLO, capacity plan and postmortem |
| 55–60 | Defensive security architecture, IAM, OIDC, ASVS and SSDF | Threat model and verification matrix |
| 61–66 | Linux, Kubernetes, Terraform, deployment and AWS | Rollback procedure and cost assumptions |
| 67–72 | Strategy, migration, reviews, disagreement and mentoring | RFC, role-play, migration plan |
| 73–78 | Product and business engineering, FinOps and AI verification | Cost model, strategy memo and source-attributed verification |
| 79–84 | Integrated transfer and catch-up | Cumulative blind assessment |
| 85–90 | Synthetic scoring platform with a five-engineer team | Portfolio, failure drill and 30-minute architecture defense |

Days 7–78 use six planned sessions per topic week. The six separate reserve days absorb catch-up, transfer and cumulative assessment before the capstone. Weekly gates on weeks 4, 8 and 12 bring prior topics back into a timed assessment. This allocation fits the six diagnostic days, twelve topic weeks and six capstone days into 90 calendar days. There are 96 core exercises and 24 stretch exercises. The 25-hour budget adds one stretch exercise per topic week. The 35-hour budget adds the second. Unassigned hours are for retrieval, delayed reviews, chapter selection and portfolio revision.

The [competency and resource catalog](../site/data/principal/catalog.mjs) defines the prerequisite DAG and 29 selected resources with relevant chapters, sections or lectures. Its two graphs represent competency foundations and weekly gate dependencies. Exercises and transfer cases are original. Linked books, standards and courses retain their publishers’ access and rights. Direct HTTP checks confirmed 22 URLs. The four O’Reilly entries and the AWS, Oracle and RabbitMQ references were verified through their publisher pages when direct requests returned 403 from the execution environment.

## Daily workflow

1. Open a due review, then a core exercise in the Workspace plan. The backlog prioritizes review debt, ready prerequisites, core work and weaker competencies. A missed day leaves its activities available.
2. Predict your confidence, start the timebox and solve independently. A visible hint or declared source use marks the attempt as aided.
3. Record observations, falsified hypotheses and what you would change. Score the evidence against the seven rubric dimensions. Save decisions with alternatives and revisit criteria.
4. Save an artifact with a measured result or verification record and link it to the relevant exercise or attempt. The evidence inbox surfaces recent attempts missing verification or an artifact link.
5. Retest under a changed constraint at 1, 3, 7, 14 and 30 days. A failed or aided retest can be retried on a later day.

Use the [local lab fixtures](../labs/principal/README.md) with synthetic data or disposable environments. They cover benchmarks, Go and Java concurrency, PHP idempotency, SQL plans and a Python scoring, delivery and cache simulation. All logic used by the web UI is maintained in the repository. Lab code runs from the command line in the learner’s environment.

## ADR · evidence rules and storage

**Decision.** Preserve static ES modules, relative assets and hash routes. Keep curriculum source separate from renderer and persistence. The existing model reads v1 and v2 into the v2 shape. Stable 24-week IDs and record groups retain their semantics. A browser keeps the v1 key readable and writes new progress to the v2 key. Principal adds its own settings, notes, attempts, reviews, artifacts, journal and draft maps.

**Alternatives.** A second application would duplicate the shell, store and release pipeline. A framework or hosted sync would add dependencies and expose learner state to additional infrastructure. Using completion alone would credit aided or unverified work. The chosen design keeps the existing static release path and adds validation at the cost of maintaining two evidence models.

**Mastery.** The denominator is all core exercises in each relevant measure. Coverage counts saved attempts. Independent mastery uses qualifying first independent evidence per exercise. Retention uses the latest qualifying spaced retest on the anchored attempt. Measurement, implementation and defense are normalized by their rubric maxima. Verified artifact coverage counts unique artifact types. Consistency credits qualifying attempts with a verified linked artifact or delayed review. The composite weights independent assessments 30%, retention 20%, artifact coverage 20%, implementation 15%, defense 10% and consistency 5%. Confidence error compares the first unassisted prediction to the rubric total in points. Zero without evidence is scored conservatively. Time on task includes recorded attempts and retained delayed reviews.

**Gates.** Each qualifying record needs a score of at least 85, at least 70% in every dimension, acceptance evidence and an independent attempt. Weekly gates require a matching verified artifact and a delayed retest. Learners who began aided can recover by qualifying under two independently recorded delayed transfer lenses. Capstone acceptance additionally requires the weekly gates, the cumulative gate, independent milestone evidence, 15 deliverable categories with at least five ADRs, and a delayed panel defense. Scores are learner-reported unless a peer reviews the evidence.

**Migration and merge.** A backup contains `version` and `schemaVersion` 2, timestamp, content version and a SHA-256 integrity value. v1 imports require no pre-conversion. Imports validate IDs, groups, dates, scores, text sizes and references and show new and existing records before applying. Unknown exercise attempts produce an import error so the original file can be recovered with a compatible release. Attempt IDs preserve multiple tries. A newer record wins for edited settings, notes and records; equal timestamps have a deterministic tie break. Attempt artifact links are unioned and revealed hints only increase. Review credit is processed in order with at least one calendar day between passes.

**Threat model.** Import files are untrusted input. The app bounds file and field size, checks supported exercise IDs and rejects broken principal artifact/review references. The checksum detects an altered file and carries no authentication claim. Content, notes and portfolio statements render as text. The same-origin CSP remains in effect. External references use curated HTTPS URLs. Treat a downloaded backup as personal data. Keep any credentials or employer material outside the training workspace and repository. Rubric values and evidence are local and editable by the learner.

See the [original audit](audit-principal-90.md) and [verification checklist](principal-90-verification.md).

See [learning evidence](learning-evidence.md) for scored calibration, changed retests, the separate reviewer assessment and post-sprint work samples.
