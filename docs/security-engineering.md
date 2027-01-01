# Security Engineering & Backend

[Study route](https://parsa-emami.github.io/problem-solving-mastery/security.html#roadmap) · [Course](https://parsa-emami.github.io/problem-solving-mastery/security.html) · [Private IDE](https://mastery-lab-parsaaemm.solar-ant-6095.chatgpt.site/final.html?final=backend) · [Local runner](../labs/role-projects/README.md)

## Your first session

If you already build APIs, begin with Backend Systems and then the transfer ledger. Review the account and transfer rows. Before you write code, predict the source balance and the number of messages in the outbox after a response is lost. Run the reference on **Example** to check your prediction. Switch to **Workload** to see what happens with 60 deliveries of 20 distinct transfers.

If you are new to functions, JSON and maps, start with Problem Solving & Algorithms and Node.js Fundamentals. Then implement the [seven warm-ups](../labs/security-lab/README.md). Their 84 public checks are separate from the private exams. The [course route](https://parsa-emami.github.io/problem-solving-mastery/security.html#roadmap) explains how to reach these projects from the twelve primary courses.

## Recommended sequence

| Project | Implementation task | Evidence for a review |
| --- | --- | --- |
| [1. Backend](https://parsa-emami.github.io/problem-solving-mastery/security.html#path/backend) | Reconcile tenant balances, retries and key conflicts | Two concurrent invocations and one durable outbox receipt |
| [2. Stores AppSec](https://parsa-emami.github.io/problem-solving-mastery/security.html#path/stores) | Settle refunds using original net prices | A coupon with a remainder, both item orders and a cross-store denial |
| [3. Security Engineer](https://parsa-emami.github.io/problem-solving-mastery/security.html#path/engineer) | Gate a build on authorization, reports and checks | A release blocked by an older build’s results, then a clean retest |
| [4. Cyber Security](https://parsa-emami.github.io/problem-solving-mastery/security.html#path/cyber) | Reconcile a cohort rollout with trace verdicts and deadlines | A delayed receipt, a quarantined message and rollback evidence |
| [5. Security Specialist](https://parsa-emami.github.io/problem-solving-mastery/security.html#path/specialist) | Recertify payroll access after personnel changes | Snapshot differences before accepting a restore |
| [6. Central Security](https://parsa-emami.github.io/problem-solving-mastery/security.html#path/central) | Deduplicate events, authorize requests and prioritize human review | Per-service metrics, backlog and recovery when scores disappear |
| [7. Senior AppSec](https://parsa-emami.github.io/problem-solving-mastery/security.html#path/senior) | Measure review quality and enforce human approval | An explanation of a missed finding and an independent decision record |

## Work in the editor

1. Choose **Open online IDE** from any project. Write your solution in JavaScript or Python. The editor saves each language separately in this browser. Use **Save code** before changing devices or moving between the public and private origins.
2. Run **Example**, then **Workload** and **Custom JSON**. Use synthetic, non-sensitive data. **Run reference** executes a complete implementation on the selected input. **Run my code** executes your draft. Neither changes your grade. Save input and output separately as JSON for your evidence.
3. **Submit for grading** sends only project, language and source. The private window requires the owner's sign-in. If it cannot open, paste your draft into the direct private IDE. The offline course, local runner and public checks remain available separately.
4. Each project has 20 unpublished cases, four per category. Each matching result earns five points after a repeat run. Pass with 95 or more, every conflict and recovery check, and no errors or inconsistent results. Compare your last five attempts, then download the reference after passing. A new score does not erase a previous pass.
5. Save the code and run it with the SQLite command on the project page. Repeat a batch ID to verify its receipt. Change the body under the same ID and confirm that the conflict leaves storage unchanged. Export the outbox. The local harness commits one batch at a time. For backend and stores, use the optional `--stream` mode with a constant seed to reconcile transfers or returns across distinct batch IDs. Treat each resulting snapshot as cumulative. Other projects use independent batches. Never run code from an untrusted source locally.
6. Attach your evidence and explain the trade-offs in the course portfolio. The automated grade covers the specified code contract. Design decisions, multi-process evidence and review quality are separate portfolio work. No cloud account, payment transaction, mail delivery or production mainframe is involved.

## Interpreting a score

| Category | What to inspect when a check fails |
| --- | --- |
| Baseline | Return the exact fields, types and array order from the contract. |
| Boundary | Inspect equality at cutoffs, empty arrays and zero values. |
| Conflict | Revisit the precedence of authorization, deduplication and contradictory records. |
| Recovery | Replay after partial failures, late events and missing evidence. |
| Transfer | Try unfamiliar combinations across tenants, cohorts and services. |

The IDE uses QuickJS and MicroPython with built-ins, no external packages and a synchronous entry point. Per run, keep code within 24 KiB, JSON input within 16 KiB and output within 32 KiB. The private service permits 12 executions per account per minute. It records aggregate results. The course backup retains learning progress separately.

[Reading list and original sources](https://parsa-emami.github.io/problem-solving-mastery/security.html#resources) · [Course portfolio](https://parsa-emami.github.io/problem-solving-mastery/security.html#progress)
