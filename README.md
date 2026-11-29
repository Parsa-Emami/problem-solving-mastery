# Problem Solving Mastery

A 24-week training lab for independent problem solving, engineering judgment and technical interviews.

[**Open Mastery Lab**](https://parsa-emami.github.io/problem-solving-mastery/) · [Roadmap](ROADMAP.md) · [Daily exercises](daily/) · [Progress and scoring](PROGRESS.md) · [Skill matrix](SKILL-MATRIX.md)

## Start the baseline

1. Open the dashboard and select **Start baseline**, or read [the first exercise](daily/2026-11-29.md) in GitHub.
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

The dashboard stores attempts and evidence notes in your browser. Its progress bar counts completed core sessions. Passing phase gates and determining a mastery level require additional evidence. Use export and import to carry your work between browsers. Share only artifacts you intend to publish.

A calendar release publishes to `daily/` on the default branch at approximately **08:17 Asia/Tehran**. The dashboard also computes the current release locally if the scheduled workflow is delayed. The public release calendar and your personal place in the curriculum are independent. Start at the baseline whenever you join.

## Run locally

Use Node.js 24 and Python 3.11+.

```sh
python3 -m http.server 8080 --directory site
# Open http://localhost:8080
node --test
python3 -m unittest discover -s tests -p 'test_*.py'
python3 benchmarks/join.py
```

The daily publisher can be run with `node scripts/publish-daily.mjs --date YYYY-MM-DD`. Duplicate invocations preserve existing exercises. See [architecture and operations](docs/architecture.md) and [assessment formats](assessments/README.md).
