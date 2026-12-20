# Problem Solving Mastery

A training lab for independent problem solving, engineering judgment and technical interviews.

[**Open Mastery Lab**](https://parsa-emami.github.io/problem-solving-mastery/) · [Practice library](https://parsa-emami.github.io/problem-solving-mastery/#practice) · [Roadmap](ROADMAP.md) · [Daily exercises](daily/) · [Progress and scoring](PROGRESS.md) · [Skill matrix](SKILL-MATRIX.md)


## Q1 2027 engineering

[Start day 1](https://parsa-emami.github.io/problem-solving-mastery/#q1/day/1) · [Open the calendar](https://parsa-emami.github.io/problem-solving-mastery/#q1/roadmap) · [Set up the project](labs/quarter/README.md) · [Review all 23 study areas](docs/catalog-audit.md)

Follow one reservation through a design decision, a capacity model and a working product. The schedule rotates across three courses from 1 January through 31 March. Allow two hours every day, 180 hours in all, plus initial setup. Activate it in the [Q1 workspace](https://parsa-emami.github.io/problem-solving-mastery/#q1/workspace) to replace a saved weekly plan. Each course also works on its own and shares progress with the calendar.

- [Software Architecture](https://parsa-emami.github.io/problem-solving-mastery/#q1/course/architecture) covers boundaries, decision records, transactions, event delivery and migration.
- [System Design](https://parsa-emami.github.io/problem-solving-mastery/#q1/course/design) covers load, latency, storage, contention, queues, availability, recovery and cost.
- [Full Stack Software Engineer](https://parsa-emami.github.io/problem-solving-mastery/#q1/course/fullstack) connects Laravel, SQL, React and TypeScript with accessible forms, browser tests and incident handling.

Each course contains 30 English lessons. Complete one reasoning check and save evidence per lesson. Lessons 10, 20 and 30 in each course require prior work and an independent self-review of at least 80/100. Compare your defense with the follow-up case. Export the [private portfolio](https://parsa-emami.github.io/problem-solving-mastery/#q1/progress) and reproduce the results before using them in an interview.

## Engineering courses

- [Backend 90](https://parsa-emami.github.io/problem-solving-mastery/#backend/workspace) covers a 90-day portfolio and interview plan. Start with [BFA-002](https://parsa-emami.github.io/problem-solving-mastery/#backend/day/1), reproduce a stale update on MySQL and PostgreSQL, then deliver a Laravel and React reservation with an isolated recovery drill. Independent reviews fall on days 30, 60 and 90.
- [Node.js Crash Course](https://parsa-emami.github.io/problem-solving-mastery/#node/workspace) offers 12 TypeScript implementations over 18 hours. Start with [session 1](https://parsa-emami.github.io/problem-solving-mastery/#node/session/1). The Node 24 exercises run with no package install. The optional compiler and the full delivery rehearsal have additional dependencies.

[Setup, sample outputs and limits](labs/engineering/README.md) · [Delivery CI](https://github.com/Parsa-Emami/problem-solving-mastery/actions/workflows/engineering-labs.yml)

## Plan your week

The English curriculum spans eleven tracks and a networking lab. Open **Weekly planner**, choose one or two areas, select study days and allocate 15–360 minutes per day. A rolling seven-day plan links directly to unfinished work. It alternates tracks, splits longer labs and flags timed assessments that need a longer sitting. The planner respects available benchmarks and Principal prerequisites. Recording an attempt does not automatically satisfy a gate.

- **Local only** keeps the schedule focused on practice. Choose **Save for offline use** while connected on HTTPS or localhost. Wait for confirmation, then reopen the same address in the same browser. A browser may evict saved site data. Keep a JSON backup.
- **Online** adds a reading list for the current week. Attempt the task before consulting references and arrange review with a consenting partner when useful.
- **Hybrid** combines local experiments with reference checks and review. Use **Download lab kit** for an offline English workbook, fixtures, supporting guides and tests. Third-party content, compilers, packages, container images and hosted services are separate. Prepare the tools for your exercise before disconnecting.

Progress stays on this browser and origin. To move between a local build and Pages use **Progress → Export progress**, then import and inspect the merge preview at the destination. Plans and evidence move with the backup. First case decisions retain the earliest record. There is no automatic cloud synchronization.

## Practice for transfer

Problem Solving, Principal and Interview exercises include study guides by phase, week, interview skill and algorithm pattern. Each guide combines a worked example, a changed constraint and primary reading. Opening a guide during a new attempt counts as help. Independent retests stay separate. Use a new example and defend your result under changed assumptions before calling a skill reliable.

Start with [Problem Solving](https://parsa-emami.github.io/problem-solving-mastery/#mastery/workspace) for the 24-week foundation. [Principal 90](https://parsa-emami.github.io/problem-solving-mastery/#principal/workspace) has 96 core exercises and 24 stretch exercises. Principal and Interview offer 15, 25 or 35 hours per week. The weekly planner is a personal time budget and leaves the course assessments intact.

[Principal 90 curriculum and evidence guide](docs/principal-90.md) · [Local lab fixtures](labs/principal/README.md) · [Verification and deployment](docs/principal-90-verification.md)

Use [Calibration Lab](https://parsa-emami.github.io/problem-solving-mastery/#calibration) from the Problem Solving, Principal, Interview or DevOps track for a scored baseline, worked examples and a delayed transfer form. The [learning evidence guide](docs/learning-evidence.md) covers retests, capstone reviewer feedback and the bridge to real work.

## Interview Mastery 90

Open the [Interview Mastery workspace](https://parsa-emami.github.io/problem-solving-mastery/#interview), choose **25 hours/week** or the 15/35-hour alternatives, and set your personal start date. Complete the timed baseline, compare fresh benchmarks on days 30, 60 and 90, and reach the final gate with actual practice and peer evidence. See the [Interview Mastery 90 guide](docs/interview-mastery-90.md) for the plan, scoring and local exercise setup.

## DevOps 60

Open the yellow [DevOps 60 track](https://parsa-emami.github.io/problem-solving-mastery/#devops/workspace), next to Principal 90. Its English roadmap covers 60 labs and nine evidence gates from Linux through GitOps, observability, recovery and a capstone. Choose an essential or full daily pace, keep evidence in your browser, and use the shared Progress backup to move it. The [complete field guide](docs/devops-60.md) includes architecture, daily outcomes, reference links, incident drills and portfolio acceptance criteria. This is a hands-on local training path, not a production experience credential.

The [Networking Lab](https://parsa-emami.github.io/problem-solving-mastery/#devops/network) adds 14 English lessons, an [owned local lab](labs/devops-network/), and a [networking field guide](docs/devops-networking.md) with topology exercises and an independent capstone. Networking evidence is stored separately and comes with the shared backup.

The [platform starter](labs/platform/README.md) runs local HTTP probes, duplicate writes, a database restore and an error-budget exercise. Every day includes a phone case with feedback and a practical example. Open **Weekly planner** to save the site offline or download the kit. Run these from the extracted kit or a clone.

~~~sh
python3 labs/platform/rehearse.py all
node labs/platform/simulate.mjs DEVOPS-49 10000 11 999
~~~

## Security 2027

[Browse ten independent courses](https://parsa-emami.github.io/problem-solving-mastery/#security/practice) · [Read the selection and assessment guide](docs/security-2027.md) · [Try the first API case](https://parsa-emami.github.io/problem-solving-mastery/#security/course/appsec/1)

Choose one 8-week course at 6 hours a week. Study application and API security, identity, cloud, Kubernetes, supply chains, detection, incident response, patching, privacy or AI agents. Each project includes eight practical decisions, changed conditions, evidence, a midpoint review and a capstone. The 19 adjustable models across Security and DevOps run on a phone and in the offline CLI. Your first selection remains separate from retries. Save a draft while working, then record evidence to update the planner.

**Application & API Security** includes a [hands-on Order API project](labs/appsec/README.md). Work through 32 short lessons and eight policy labs. Replay all 50 checks on a phone or in Node 24. Use the local HTTP and SQLite rehearsal to verify actual writes, concurrent retries, scoped reads and release evidence. Start with [week 1](https://parsa-emami.github.io/problem-solving-mastery/#security/course/appsec/1).

## Security and reverse engineering

Next to DevOps 60, open [Red Team Readiness](https://parsa-emami.github.io/problem-solving-mastery/#red-readiness/workspace) (rose) for defensive security assessment with synthetic evidence and tabletop exercises, or [Reverse Engineering 90](https://parsa-emami.github.io/problem-solving-mastery/#reverse/workspace) (mint) for offline analysis of learner-owned binaries. Each has 12 English weekly modules, three evidence gates, official sources, a capstone, and local progress with shared export/import. Start with the [guide and offline lab](docs/specializations-90.md).

## Social Engineering Defense

Open [Social Engineering Defense](https://parsa-emami.github.io/problem-solving-mastery/#social/workspace) or [start the first case](https://parsa-emami.github.io/problem-solving-mastery/#social/week/01). Twelve fictional service-desk cases cover independent verification, voice and mobile impersonation, payment changes, accessible account recovery, permissions, incident response and program evaluation. Compare forecast confidence with first-choice accuracy, examine the reasoning for all three options and defend an artifact at weeks 4, 8 and 12. [Read the guide and primary sources](docs/specializations-90.md). All exercises use synthetic data and informed consent.

## Start the baseline

1. Select **Start baseline** on the dashboard or [open the first exercise directly](https://parsa-emami.github.io/problem-solving-mastery/#exercise/PSM-00-Q01). You can also read [the first exercise](daily/2026-11-29.md) in GitHub.
2. Spend 15 minutes on **PSM-00-Q01 · The last available seat**. Work independently and describe your reasoning without writing code.
3. Record your elapsed time, assumptions, competing hypotheses and proposed evidence. Use the rubric after the attempt.
4. Finish all 30 baseline prompts before treating the baseline average as your starting level.

## The program

| Curriculum | Evidence |
| --- | --- |
| 24 weeks, 16 phase gates | A practical assessment for every phase |
| 144 core sessions and 24 optional recovery prompts | 90 minutes on six training days each week |
| 30 baseline prompts, 24 weekly check-ins, 6 monthly checks | Timed reasoning, tests, self-assessment and feedback |
| 12 mock interview slots and a final blind panel | Comparison against original baseline artifacts |
| 1, 3, 7, 14 and 30 days | Independent retrieval and retesting |

The dashboard stores drafts, attempts and review evidence in your browser. It displays independent baseline prompts and completed core sessions separately. Passing phase gates and determining a mastery level require additional evidence. Use export and import to carry your work between browsers. Share only artifacts you intend to publish.

A calendar release publishes to `daily/` on the default branch at approximately **08:17 Asia/Tehran**. The dashboard also computes the current release locally if the scheduled workflow is delayed. The public release calendar and your personal place in the curriculum are independent. Start at the baseline whenever you join.

## Run locally

Use Node.js 24 and Python 3.11+. The local build and server need no npm dependencies. Install development dependencies for browser tests.

```sh
npm run build
python3 -m http.server 8080 --directory dist
# Open http://localhost:8080
# In a separate terminal for verification
npm ci --ignore-scripts
npm test
python3 -m unittest discover -s tests -p 'test_*.py'
python3 benchmarks/join.py
npx playwright install chromium
npm run test:browser
```

The daily publisher can be run with `node scripts/publish-daily.mjs --date YYYY-MM-DD`. Run `node scripts/publish-daily.mjs --catch-up` to restore missed dates. Existing exercises retain their content. See [architecture and operations](docs/architecture.md) and [assessment formats](assessments/README.md).

See [production verification](docs/production-readiness.md) for the supported scope and release checks.
