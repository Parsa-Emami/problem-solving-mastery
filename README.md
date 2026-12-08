# Problem Solving Mastery

A training lab for independent problem solving, engineering judgment and technical interviews.

[**Open Mastery Lab**](https://parsa-emami.github.io/problem-solving-mastery/) · [Practice library](https://parsa-emami.github.io/problem-solving-mastery/#practice) · [Roadmap](ROADMAP.md) · [Daily exercises](daily/) · [Progress and scoring](PROGRESS.md) · [Skill matrix](SKILL-MATRIX.md)


Mastery Lab includes the original 24-week curriculum, **Principal 90** with 96 core and 24 stretch exercises, and **Interview Mastery 90** for independent timed interview preparation. Switch curricula using the **Problem Solving**, **Principal 90** and **Interview 90** tabs in the [live application](https://parsa-emami.github.io/problem-solving-mastery/). Principal 90 and Interview Mastery both offer 15, 25 and 35 hours per week. Work stays in this browser and can move via a previewed JSON merge.

[Principal 90 curriculum and evidence guide](docs/principal-90.md) · [Local lab fixtures](labs/principal/README.md) · [Verification and deployment](docs/principal-90-verification.md)

Use [Calibration Lab](https://parsa-emami.github.io/problem-solving-mastery/#calibration) from any track for a scored baseline, worked examples and a delayed transfer form. The [learning evidence guide](docs/learning-evidence.md) covers retests, capstone reviewer feedback and the bridge to real work.

## Interview Mastery 90

Open the [Interview Mastery workspace](https://parsa-emami.github.io/problem-solving-mastery/#interview), choose **25 hours/week** or the 15/35-hour alternatives, and set your personal start date. Complete the timed baseline, compare fresh benchmarks on days 30, 60 and 90, and reach the final gate with actual practice and peer evidence. See the [Interview Mastery 90 guide](docs/interview-mastery-90.md) for the plan, scoring and local exercise setup.

## DevOps 60

Open the yellow [DevOps 60 track](https://parsa-emami.github.io/problem-solving-mastery/#devops/workspace), next to Principal 90. Its Persian roadmap covers 60 labs and nine evidence gates from Linux through GitOps, observability, recovery and a capstone. Choose an essential or full daily pace, keep evidence in your browser, and use the shared Progress backup to move it. The [complete Persian guide](docs/devops-60.md) includes architecture, daily outcomes, reference links, incident drills and portfolio acceptance criteria. This is a hands-on local training path, not a production experience credential.

The [Networking Lab](https://parsa-emami.github.io/problem-solving-mastery/#devops/network) adds 14 Persian lessons, an [owned local lab](labs/devops-network/), and a [networking field guide](docs/devops-networking.md) with topology exercises and an independent capstone. Networking evidence is stored separately and comes with the shared backup.

## Security and reverse engineering

Next to DevOps 60, open [Red Team Readiness](https://parsa-emami.github.io/problem-solving-mastery/#red-readiness/workspace) (rose) for defensive security assessment with synthetic evidence and tabletop exercises, or [Reverse Engineering 90](https://parsa-emami.github.io/problem-solving-mastery/#reverse/workspace) (mint) for offline analysis of learner-owned binaries. Each has 12 Persian weekly modules, three evidence gates, official sources, a capstone, and local progress with shared export/import. Start with the [guide and offline lab](docs/specializations-90.md).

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

Use Node.js 24 and Python 3.11+.

```sh
npm ci --ignore-scripts
npm run build
python3 -m http.server 8080 --directory dist
# Open http://localhost:8080
npm test
python3 -m unittest discover -s tests -p 'test_*.py'
python3 benchmarks/join.py
npx playwright install chromium
npm run test:browser
```

The daily publisher can be run with `node scripts/publish-daily.mjs --date YYYY-MM-DD`. Run `node scripts/publish-daily.mjs --catch-up` to restore missed dates. Existing exercises retain their content. See [architecture and operations](docs/architecture.md) and [assessment formats](assessments/README.md).

See [production verification](docs/production-readiness.md) for the supported scope and release checks.
