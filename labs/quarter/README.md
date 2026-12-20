# Q1 2027 · Last seat project

[Three courses](https://parsa-emami.github.io/problem-solving-mastery/#q1/practice) · [Calendar](https://parsa-emami.github.io/problem-solving-mastery/#q1/roadmap) · [Progress](https://parsa-emami.github.io/problem-solving-mastery/#q1/progress)

Start with basic JavaScript, SQL, Git and HTTP. Spend two hours a day from 1 January through 31 March. Each three-day cycle combines one architecture decision, one system design exercise and one full-stack task. All three use the same booking service. Each course also has a standalone 30-lesson plan. A missed day stays in your weekly queue. Dates do not expire.

## Phone and offline

Open Weekly planner while online. Save an offline copy and download the lab kit. Keep a full progress backup before changing devices. The printable LESSONS.md contains the schedule, questions and sources. Predict a result, run the interactive model and change one input. Mark a walkthrough honestly. Use your computer or a private development workspace for a fresh implementation. External documentation and tool downloads require internet access.

## Three executable models

From the repository or extracted kit root, use Node 24. No dependencies are required for these checks.

~~~sh
node labs/quarter/check.mjs --mine
node labs/quarter/check.mjs --reference
~~~

The student starter intentionally fails until you implement the three functions in student.mjs. Read the expected values in check.mjs and add one new case per function. A complete reference run passes 18 checks. The browser imports the same reference module. These are deterministic learning models.

1. **Software Architecture.** Implement boundaries(edges). Recognized modules and allowed directed edges are HTTP to Booking, Booking to Domain and StorePort, StorePort to Domain, SQL to StorePort and Worker to Booking. Domain has no outgoing edges. Return invalid edge labels in input order, a cycle flag and a pass flag. Check cycles over the whole graph including forbidden edges. HTTP → Booking → Domain → HTTP breaks direction and creates a cycle. Write an ADR about replacing the current Laravel facade coupling with a persistence port. Keep the proposed graph separate from the actual code.
2. **System Design.** Implement capacity(input). Assume an empty queue and fixed rates. Limit is the smaller of database throughput and workers times throughput per worker. Multiply the positive peak deficit by duration. With 120/s offered, 90/s served and 60 seconds, backlog is 1,800. A continuing rate of 60/s leaves 30/s spare, so draining takes 60 seconds. Round up and return null when a nonempty queue cannot drain. Zero backlog needs zero seconds. Include units, retry effects, hot keys and a plan for measuring real latency.
3. **Full Stack Software Engineer.** Implement journey(state,event). Start in edit. Submit generates a key. Sending accepts Success, Capacity, Timeout or Conflict. Timeout yields uncertain. Retry from uncertain preserves the original key. Capacity permits editing and a fresh submit. Conflict enters reconcile. Confirmed and reconcile are terminal. Invalid transitions leave the state unchanged. Count actual sends. Compare this simplified state machine with client.tsx.

## Run the product

See the [engineering setup](../engineering/README.md) for Linux or WSL prerequisites, Docker ports, PHP extensions, Composer and Playwright. Run one of the following in a disposable private workspace.

~~~sh
bash labs/delivery/rehearse.sh
bash labs/delivery/rehearse.sh --serve
~~~

The first command verifies and tears down. The second leaves a loopback server until Ctrl-C. The rehearsal creates temporary MySQL and PostgreSQL instances and a fresh Laravel 13 shell, then runs the React client. Do not connect this teaching lab to existing data. The lab provisions two five-seat tenant pools and a separate one-seat competition fixture. The browser script consumes four red seats, leaving one for a manual test.

- Trace web.php, ReserveSeats.php, migration.php and DeliverReservation.php. Resolve membership, lock one tenant pool, check an existing operation, enforce capacity and commit the reservation and its outbox entry together. Replaying a successful request against an empty pool must return its original receipt.
- Read contend.php. Two separate PHP processes rendezvous before competing for a single seat. Expect one creation, one capacity refusal and one outbox event per database. This checks an invariant under a controlled schedule. Repeat trials and instrument lock waits before making performance claims.
- Read client.tsx and smoke.mjs. Verify the 503 recovery with the same key and the known capacity refusal followed by a smaller request with a new key. Compare with the outcome of an unknown conflict.
- In a private copy, change a constraint, keep a failing trace and make the smallest correction. Explain the reasoning in English without an assistant. The sample session identities, local receipt worker and capacity model do not establish deployed authentication, external messaging, cloud reliability or production throughput.

## Reviews and portfolio

At lessons 10, 20 and 30 of each course, submit an independent defense. Each criterion receives 0 for absent, 15 for partial or 25 for demonstrated. Require at least 80/100 and all preceding lessons in that course.

| Review | Architecture | System design | Full stack |
| --- | --- | --- | --- |
| 10 | Boundary diagram and ADR | Capacity and bottleneck | Working vertical slice |
| 20 | Outbox, schema and migration | Alerts and recovery | Failure and retry demo |
| 30 | New constraint and revised decision | Independent redesign | Tested feature and English defense |

For each artifact include the date, revision, author contribution, environment, expected and observed behavior, changed assumption, negative case, limit and next retest. Remove personal data. The portal can check selections and record self-reviews. A reviewer must inspect the actual artifacts. Use the sample role matrix as a starting point and recheck specific hiring requirements when applying.
