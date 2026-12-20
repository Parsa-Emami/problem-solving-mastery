# Engineering labs

[Node.js Crash Course](https://parsa-emami.github.io/problem-solving-mastery/#node/workspace) · [Backend 90](https://parsa-emami.github.io/problem-solving-mastery/#backend/workspace) · [CI rehearsal](https://github.com/Parsa-Emami/problem-solving-mastery/actions/workflows/engineering-labs.yml)

Use a fresh checkout or extract the lab kit. Commands below start at its root. The phone path supports the complete reading, predictions, review, simulator and notebook. For independent implementation, use a private terminal. Keep ports private on a hosted workspace. Save the offline copy from Weekly planner while connected. The kit contains LESSONS.md. External documentation and initial tool downloads require connectivity.

## Node.js in 18 hours

Use a supported Node 24 release at least 24.12 with built-in type stripping. Know basic JavaScript expressions, functions, objects, arrays and exceptions first. The reference and student exercises run without npm packages. The first student attempt intentionally fails until you implement the matching function in student.mts.

~~~sh
node --version
node labs/engineering/run.mjs 1 --mine
node labs/engineering/run.mjs 1 --reference
node labs/engineering/run.mjs all --reference
node labs/engineering/run.mjs all --mine
node labs/engineering/evaluate.mts
~~~

Read the relevant assertions in run.mjs. Write the smallest implementation that preserves them. Supply a fresh counterexample and repeat after a day without the answer. The runner distinguishes learner and reference results and returns a nonzero exit on failure. Native TypeScript execution removes types. Separately run the compiler to verify the program.

~~~sh
cd labs/engineering
npm ci --ignore-scripts
npm run check
npm run build
~~~

| Session | Export | Minimum observation |
| --- | --- | --- |
| 1 | quantity | Single decimal digit from 1 through 5 |
| 2 | parse | Extra fields and numeric strings refused |
| 3 | trace | Two synchronous markers, microtask, immediate |
| 4 | pool | Peak two with preserved output order |
| 5 | publish | Two complete JSON lines, failing stream propagated |
| 6 | delayed | Abort before entry and while waiting |
| 7 | server | Seven HTTP outcomes with no private error body |
| 8 | counter | Relative updates yield 107 then 118 |
| 9 | retry | Same key, three-call cap, no retry on validation |
| 10 | event | Private body absent from the allowlisted event |
| 11 | triage | Manual handling for invalid shape or excessive simulated cost |
| 12 | service | Two valid writes around a rejection, then shutdown |

The last service uses a running total as an illustrative response identifier. It is independent of the Laravel reservation implementation. HTTP checks bind an ephemeral loopback port. The triage exercise evaluates fixed synthetic fields and has no model credentials. Neither fixture is a deployable product.

## Backend 90

### Days 1–30

For the original BFA-002 baseline, clone the existing [Backend Failure Atlas](https://github.com/Parsa-Emami/backend-failure-atlas) in a separate directory, install uv and Python 3.11+ and run these one at a time. The browser offers [published observations](https://parsa-emami.github.io/backend-failure-atlas/cases/bfa-002-lost-update/index.html).

~~~sh
uv sync --locked
uv run --locked bfa run BFA-002 broken
uv run --locked bfa run BFA-002 fixed
~~~

The broken reproduction should exit 10 and show 111. Fixed should exit 0 and show 118. Environment failures provide no evidence about the invariant. Return to the Mastery Lab root before running the remaining commands.

**Worked English answer.** Two accepted increments started from 100. Both requests read the same value. Writing 107 and then 111 discarded the first increment. I changed the update to add the delta to the current database value. Both writes then produced 118 under the same schedule. A version check would be a better fit for a reviewed replacement. This experiment says nothing about duplicate delivery or production throughput.

Adapt this explanation only after your own run. Cite the Atlas case, your engine, the commit and which work you authored.

### Days 31–60 and the two-engine comparison

Use a disposable Linux or WSL environment with Bash, Docker Compose v2 with --wait, PHP 8.3+ compatible with Laravel 13, pdo_mysql, pdo_pgsql, mbstring, DOM and the usual Laravel extensions, Composer 2, Node 24.12+, npm, curl and OpenSSL. Install Chromium OS dependencies as required by Playwright. Ports 33941, 54941 and 8196 must be free. The workflow is an executable environment example. Use a dedicated workspace without external DB or Compose overrides.

~~~sh
bash labs/delivery/rehearse.sh
bash labs/delivery/rehearse.sh --serve
~~~

The smoke test reserves four of the five red seats. If using --serve, request one remaining seat or restart the rehearsal for another run. The first command runs and cleans up. The second repeats the checks and keeps the local page at http://127.0.0.1:8196/ open until Ctrl-C. Docker images, a Laravel 13 shell and Chromium are downloaded during setup. The PHP framework and image tags can change across installations. Record resolved versions. The included npm lockfile pins the TypeScript, React and Playwright toolchain. Do not mount existing databases. The script creates disposable Compose volumes and test tables and removes its temporary project.

1. Read lost-update.php. Two PDO connections on each engine read 100 before either writes. Absolute updates leave 111. Relative updates leave 118. This is a controlled interleaving in autocommit mode, independent of lock timing.
2. Inspect practice.sql. The temporary fixture contains 1,000 rows and eight tenants. Compare the two plans for a hot owner. Cursor IDs should be 107, 127 and 147. The window query returns three per tenant, 24 rows total. The chosen plan can vary.
3. Trace migration.php, web.php, ReservationTest.php and client.tsx. Session identities are fixtures. Browser entry always uses member a. PHPUnit supplies owners a, b and c. The service rejects extra properties, scopes reads and uses a composite uniqueness constraint. ReserveSeats.php locks the tenant pool before checking replay, conflict and available seats. It records capacity, the reservation and its outbox row in one commit.
4. Review smoke.mjs. A temporary flag simulates unavailability. The test confirms a log marker, removes the flag, retries with the same key and observes a receipt in a 360 px browser. This is isolated staging on loopback. A cloud rollout, real authentication, persistent retry after browser reload and production recovery need separate demonstrations.

**Debugging.** If Compose fails, check port availability and the health probe. For missing PHP extensions run php -m. For a failed browser launch, check the Playwright OS dependencies. Resolve setup errors before interpreting a failed test. Change only the lab source copies and rerun from a fresh environment.

For an independent implementation, move the write into a Laravel action and keep the assertions unchanged. Study DeliverReservation.php and its transactionally recorded outbox. The test invokes one worker step with a synthetic membership resolver and a local receipt. Connect a disposable queue for your own extension. Demonstrate a worker crash after commit and a duplicate delivery. Record each claim as unverified until you can reproduce it. Design a private AWS staging plan with a budget and teardown owner before allocating any resources.

### Days 61–90

Use the two CV outlines on days 63 and 64. Replace every placeholder privately with substantiated work. Identify practice projects explicitly and check one-page formatting after export. Rehearse all three interviews without prompts. Keep a factual role screen starting in week one. It tracks fit, language/level and role-specific location support. It does not send applications. No course result is a job guarantee.

**Review packet.** Capture the environment and source revision, one expected result, observed evidence, one rejected case, one changed assumption, recovery, limitations and a short English explanation. Reviews at days 30, 60 and 90 require an independent attempt and at least 80/100 on correctness, reproduction, failure handling and communication. A phone walkthrough is tracked separately. Do not store private contact details or customer data. The journal includes your notes. Use the full progress JSON to resume on another device.

## Primary sources

- [Node type stripping](https://nodejs.org/docs/latest-v24.x/api/typescript.html) · [Event loop](https://nodejs.org/en/learn/asynchronous-work/dont-block-the-event-loop) · [TypeScript narrowing](https://www.typescriptlang.org/docs/handbook/2/narrowing.html)
- [MySQL locking reads](https://dev.mysql.com/doc/refman/8.4/en/innodb-locking-reads.html) · [PostgreSQL isolation](https://www.postgresql.org/docs/current/transaction-iso.html)
- [Laravel authorization](https://laravel.com/docs/13.x/authorization) · [Queues](https://laravel.com/docs/13.x/queues) · [React with TypeScript](https://react.dev/learn/typescript) · [Playwright](https://playwright.dev/docs/best-practices)
- [DORA research](https://dora.dev/research/2025/dora-report/) · [Dutch IND](https://ind.nl/en/residence-permits/work/highly-skilled-migrant)
