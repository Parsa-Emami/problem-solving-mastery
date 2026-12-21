# Academy labs

[Course directory](https://parsa-emami.github.io/problem-solving-mastery/#academy/practice) · [Study routes](../../docs/academy.md) · [Portfolio](https://parsa-emami.github.io/problem-solving-mastery/#academy/progress)

Use **Node.js 24** from a clone or the root of the extracted lab kit. These exercises use the standard library, a private temporary directory and synthetic records. No cloud account, subscription, network target, credential or npm installation is required for the commands below. Work on a copy of student.mjs and keep your notes private.

## First 20 minutes

1. Open [lesson one](https://parsa-emami.github.io/problem-solving-mastery/#academy/course/craft/1). Draw two timelines. In one, the database did not commit. In the other, it committed but the response was lost. Predict what inventory, orders and pending events should show.
2. Run the recovery exercise. Compare the first two records with your drawing. Keep the first disagreement and explain what changed your mind.
3. Inspect the course model. For ten releases, two failures and only one closed after six minutes, predict the failure percentage and mean of completed recovery times.
4. Implement the named function in [student.mjs](student.mjs). Run your own tests before inspecting the reference.

~~~sh
node --version
node labs/academy/recover.mjs
node labs/academy/check.mjs craft --show
node labs/academy/check.mjs craft --mine
node labs/academy/check.mjs craft --reference
~~~

The starter intentionally returns undefined. A fresh --mine run fails until you implement the function. Each course has six fixed cases. Replace craft with any key below. The expected outputs are literal fixtures. The runner compares your result with each output and rejects mutations of the input. Preserve numbers, booleans, arrays and null exactly. No parsing of arbitrary code from the browser or downloaded notes occurs.

The input domain is an object with exactly the keys shown by --show. Numbers are whole values between 0 and 1,000,000. Labels contain 1–64 ASCII letters, digits, underscores or hyphens. Lists contain at most 100 labels. All times are fictional. Percentages and proportions use different scales. Read the contract above each function. Design another boundary case of your own and write a test before counting a solution as independent.

~~~sh
node labs/academy/check.mjs all --reference
node labs/academy/check.mjs all --mine
node labs/academy/release.mjs
~~~

## Model index

| Key | Implementation | Extra test to write |
| --- | --- | --- |
| craft | Change failures and closed recovery times | Every failure is still open |
| archlab | Reader compatibility | No active readers |
| stacklab | Response reconciliation | A stale response reports a capacity refusal |
| ops | Canary policy | Both groups contain exactly 100 requests |
| cloudlab | Capacity after the worst single-zone loss | The database capacity is zero |
| devsecops | Promotion blockers | Only identity and test status fail |
| ceh | Authorized review window | Empty window |
| pen200 | Finding lifecycle | Reproduction exists but scope was withdrawn |
| pen210 | Wireless decision table | Unknown destination for an administrator |
| web200 | Scoped receipt lookup | A revoked owner with a matching tenant |
| soc200 | Event set reconciliation | Repeated unexpected IDs |
| th200 | Precision, recall and workload | No examples of any class |
| ir200 | RPO and RTO verdicts | The restore predates the disruption |
| pen300 | Independent controls | Authority is stale and the recovery route is unavailable |
| web300 | Versioned approval | A self-review is also stale |
| exp301 | Abstract length check | An empty append to a full record |
| ai300 | Scoped single-use authority | Both approval and proposal change during shutdown |

## How to interpret the SQLite run

The script uses real SQLite transactions, a copied snapshot, a separate receiver database and **simulated interruptions**. It uses one synchronous writer at a time. No operating-system crash, multi-region failover or power loss occurs. The temporary files disappear on exit. The script emits one JSON object per step and exits with an error on a failed assertion.

| Observation | What should be true | How to explain it |
| --- | --- | --- |
| Rollback | A retains two seats and has no orders or events | The exception precedes the outbox insert and the whole transaction rolls back |
| Committed without reply | A has zero seats, one order and one pending event | The retry finds the old receipt before checking inventory. A changed quantity is refused |
| Receiver committed before relay stopped | One attempt, one effect, one event still pending | The receiver and the producer have distinct commit points |
| Before loss | Three attempts, two effects, one order in each tenant | K1 is scoped per tenant. A repeated delivery is deduplicated |
| Restored before reconciliation | A has a pending event again and B has no order | The snapshot predates B. Promoting this copy alone would lose acknowledged work |
| Reconciled | Five attempts, two unique effects, two orders and zero pending | A known B intent is replayed and the receiver retains its prior deduplication records |

The last step depends on an **independent fixture containing B’s acknowledged intent** and a surviving receiver. A real service would need trustworthy recovery records, retention bounds, exclusive writer authority and a plan for a failed receiver. In a private copy, remove the line that replays B and identify the first failing assertion. Then restore the line. Explain why the snapshot alone could not tell you what was missing.

## Integrate release, capacity and recovery

The release exercise reads the bytes of recover.mjs, computes a SHA-256 digest and runs the SQLite rehearsal. It changes a candidate in memory and evaluates eight scenarios. Only baseline may promote. The other seven demonstrate different bytes, old tests, insufficient surviving capacity, a small sample, a canary regression, an incompatible schema and a combined outage. The combined decision must list restore, capacity and canary-incident. The tool prints a decision and never deploys anything.

The expected digest is created locally for the exercise. Builder trust, cohort observations and schema compatibility are simulated. No digital signature, trusted external build, regional capacity or production deployment is verified. Replace one input at a time and identify what the model misses. For a second project, follow the [Order API](../appsec/README.md) and [full-stack delivery](../quarter/README.md) guides. Those projects have their own prerequisites.

## Evidence and scoring

Record revision, environment, prediction, command, observation, changed case, failure, limitation and retest date. Paste only redacted notes in the notebook. A quiz retry preserves the first answer. A reference pass is a walkthrough. A personal implementation requires a fresh run of your work.

The original reviews are at engineering lessons 4, 8, 12 and 16, CEH lessons 10, 20, 24 and 28 and defensive OffSec lessons 4 and 8. Each of the [84 project modules](../../docs/academy.md#project-module-index) adds a review at its last lesson. Additional practice uses the [area contracts](../transfer/README.md#repeatable-practice) and their own starter file. At every review, finish all earlier sessions in that course, pass the reasoning check and select independent implementation. Score each dimension 0 for absent, 15 for partial or 25 for demonstrated. The self-review threshold is 80/100.

| Dimension | Demonstration |
| --- | --- |
| Correctness | State the invariant and a counterexample |
| Reproduction | Give the revision, environment, command and observable result |
| Failure handling | Show a refused case, recovery or explicit stop |
| Communication | Defend the trade-off in English and name an untested limit |

The website stores notes and self-reported evidence. It cannot inspect your terminal or establish professional competence. Save the full JSON backup to move devices. The Markdown portfolio is for reading. Do a fresh, unaided retest with another input after seven days.

## Independent checks

Open the course’s **Transfer lab** after the project review. Use [the implementation guide](../transfer/README.md) and the exercise matching your course key. Every area includes a numerical or structured prediction, a code task, a project extension and a later input. Saved lesson completion, output checks and project evidence are separate. Self-assessment cannot verify your implementation. Ask someone to rerun it from a clean copy.
