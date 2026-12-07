# Interview Mastery 90

از **Curriculum track → Interview Mastery 90** وارد شو. بودجهٔ پیشنهادی **۲۵ ساعت در هفته** است. تاریخ شروع را ثبت کن، آزمون تعیین سطح را در زمان تعیین‌شده انجام بده و نتیجهٔ هر تلاش را با زمان و شواهدش ذخیره کن. در روزهای ۳۰، ۶۰ و ۹۰، فرم تازه‌ای را با همان معیار نمره‌گذاری انجام بده و اختلاف را در **Progress** ببین.

## Run the plan

1. Open [Interview Mastery 90](https://parsa-emami.github.io/problem-solving-mastery/#interview). Set your local training start on the Tehran calendar.
2. Choose 15, 25 or 35 hours per week. The default has 77 active days and approximately 321 hours of potential practice, review and flexible time. With 15 hours, the optional full-length mocks are available from Practice when you can reserve three uninterrupted hours.
3. Follow the daily agenda in Workspace. Use the Roadmap for the optional four-hour orientation, weekly themes and references. Each normal week includes a rest day. Use Practice to find drills and mock formats beyond the scheduled agenda.
4. During a timed attempt, use your editor, tests, terminal and debugger under the interview rules. Log the work you actually completed. Record a reference, hint, solution or AI if it helped.
5. Use Progress to retest at offsets of 1, 3, 7, 14 and 30 days, open prior results and update final gate evidence. Rework a failure with a different example. Use an evaluator for the full mock loops.

| Days | Focus |
| --- | --- |
| 1–15 | Baseline, arrays, hash maps, complexity, coding and English |
| 16–30 | Independent coding, data structures, algorithms and the first checkpoint |
| 31–45 | Backend APIs, SQL, distributed systems and data integrity |
| 46–60 | Architecture, application security, defensive checks and the second checkpoint |
| 61–75 | Threat modeling, production engineering, portfolio defense and mock interviews |
| 76–90 | Backend defense, full mock loops, weak skills and the final checkpoint |

## Exercise bank and timeboxes

The bank contains 150 algorithm prompts across 24 topics (45 Easy, 90 Medium and 15 Hard), ten live-coding drills, 50 debugging cases, 40 SQL exercises, three recovery exercises, 20 systems to design, 30 defensive security cases, 15 code review prompts, 20 behavioral prompts, ten project defenses, 90 speaking prompts and 95 mock sessions across 17 formats. Additional exercises cover computer science fundamentals, backend engineering, architecture, testing, production, HR and technical leadership.

The algorithm timeboxes are 15, 35 and 60 minutes. Debugging and review are case prompts. Recreate benign failures in your own scratch program when the exercise asks for a simulation, or use code that you are authorized to review. AppSec, Product Security and Red Team interview exercises cover defensive analysis, permissions, audit evidence, hardening, scope and reporting.

Use a real situation for STAR and HR practice. For portfolio defense, describe the project, trace a request, draw trust boundaries, explain an incident or limit, and show what you personally built. Rebuild and test a small component of Attestara, KeyHelix and PolicyHelix from memory. The app links to the shared Calibration Lab and example exercises in the two existing curricula.

The drill counts are bank sizes. The agenda prioritizes practice that fits the budget, and the dashboard uses smaller budget-specific targets. Mock time should count once when it also covers a coding, design or security exercise.

### SQLite exercises

Use the **Download SQLite fixture** button in a SQL exercise, or open [orders.sql](../site/data/interview/orders.sql). Load a scratch database with:

```sh
sqlite3 interview-orders.db < site/data/interview/orders.sql
sqlite3 interview-orders.db
```

The fixture includes timestamp ties, missing payments, retries, duplicate totals and tenants without orders. Verify results from the seed rows before adding cases. For plan inspection, create a large scratch copy so that scan and index behavior can be compared meaningfully.

### Capstone

Start from an empty local repository with any permitted interview language. Build a multi-tenant order backend across six sessions: contract and threat model, tenant-scoped persistence, idempotency, asynchronous processing, verification, and a clean-checkout defense. Save the implementation and tests outside the app and link actual evidence in each session. The goal requires all six stages to qualify.

## Read evidence and readiness

- **Timed benchmarks** use four forms, each with eight skills and 390 minutes. Baseline and checkpoint sessions occupy two days at 25 or 35 hours/week, and three at 15 hours/week. Prompts become available on the corresponding agenda day.
- **Rubric** grades framing, correctness, verification and communication on a 0–5 scale for an equivalent 0–100 score. An independent pass requires no aid, a met result and at least 70. The same rubric applies to initial work and later retests. A checkpoint comparison requires eight first unfamiliar independent submissions per form.
- **Mistake journal** captures actual minutes, help, outcome, error type, root cause, gap, corrective action and the retest history. Incomplete outcomes require a cause or hypothesis and next action.
- **Acceptance** links the 14 requirements to qualifying evidence. Algorithm rates use first unfamiliar attempts and the time limit. Targets are 80% over at least five Easy prompts and 70% over at least seven Medium prompts. Full-loop evidence requires observations from a peer for each of the three scenarios.
- **Progress stays in the browser.** Use Export progress and the previewed Import progress flow to move records or keep a copy. Older v1/v2 backups can be imported. Scores reflect the learner’s rubric entries and are shown separately from peer observations.

The curriculum tracks evidence and improvement over time. Your starting level, depth of independent practice and the quality of real interview feedback determine the gains you make in 90 days.
