# Integrated engineering projects

Eight projects connect the 40 professional reviews. Each has a small executable decision, a larger deliverable and a change of constraints. Use fictional data and a personal development environment. The offline archive includes the briefs and worked examples in LESSONS.md. In the repository, open [the field guide](../../docs/professional-reviews.md). No account, external service or additional package is needed for the eight decision models.

## Run one project

Use Node.js 24.2 or newer in the 24 series from the repository root or extracted kit.

```sh
node labs/reviews/check.mjs --list
node labs/reviews/check.mjs platform --show
node labs/reviews/check.mjs platform --mine
node labs/reviews/check.mjs platform --reference
node labs/reviews/check.mjs all --reference
```

1. Read the contract printed by `--show`. Predict all four outputs before viewing the examples. Each input is an array passed as one argument. Use safe integers, arrays and binary flags as specified.
2. In [student.mjs](student.mjs) replace the selected `pending` value with your function. Return the specified array without mutating the input. Preserve order when requested. A failed starter is intentional.
3. Re-run `--mine`. Two invocations per input check the output and compare the input against the original. Exit 0 means the public cases passed, 1 indicates a mismatch, 2 means invalid arguments. Repeated examples cannot rule out hard-coded answers. Have a peer independently supply an input and expected result.
4. Save the original failures before you read [reference.mjs](reference.mjs). Mark the attempt assisted if you use it. The eight solutions expose different reasoning errors. They model the specified inputs only.
5. Build the actual deliverable described in [projects.mjs](../../site/data/reviews/projects.mjs). Save a test that failed, its repair, a clean rerun, a decision record, limits and a rollback plan. Use the five area briefs to challenge the same project. Record review feedback and check the outcome again after 30 days.

## Change the input after the first pass

Ask someone else for an unsigned 32-bit seed after you freeze the implementation. Use the same seed to reproduce a disagreement. A run accepts 1–1,000 consecutive seeds per project, wrapping to zero after 4294967295. The generated examples use a second calculation for the expected output. For instance, the capacity check moves one item at a time through a queue, while the reference computes counts in bulk. Selection is deterministic and the code is public. These are practice inputs, never a hidden or authenticated exam.

~~~sh
node labs/reviews/practice.mjs platform 42 --show
node labs/reviews/practice.mjs platform 42 --mine 100
node labs/reviews/practice.mjs platform 42 --reference
node labs/reviews/practice.mjs all 0 --reference 1000
~~~

If a case fails, keep the first failing seed, shrink its input to the smallest case with the same failure and add it as a regression test. Apply one of the properties below to a case you design from scratch. Passing a finite family leaves other inputs untested.

## Independent tests to add

| Project | New property to check | Explain to a reviewer |
| --- | --- | --- |
| strategy | For a fixed set of jobs, a larger budget cannot reduce optimal value. | Why a ratio sort misses prerequisites and why enumerating subsets stops scaling. |
| migration | Permuting rows or duplicating an identical delivery preserves the result. | What evidence would be missing if two copies of a sequence disagreed? |
| product | Repeating a visible reply adds no effect or announcement. The ignored indexes change. | Separate durable work from front-end focus and user feedback. |
| platform | Initial queue plus arrivals equals served plus dropped plus final queue. | Why spare zone capacity can coexist with a shared bottleneck. |
| assurance | Adding any unrelated installation leaves the decision unchanged. | How to establish real artifact identity outside an ID comparison. |
| incident | Moving a late row across the cutoff changes visibility. Recovery still needs its own observation. | What is unknown when a source stops reporting? |
| continuity | A malformed final record moves a previously ready ID to unknown. | Why the latest old success cannot authorize the present action. |
| evaluation | A failed trial cannot be erased by a later passing trial for the same task. | Whether the task sample represents the actual backlog. |

## Worked check for an extra platform case

For `[5,[4,4],2,1,[[0,8],[-1,1]]]`, the first second starts with nine units. One zone is down, so four finish, two wait and three drop. The second second starts with three, all of which finish. Output `[7,0,3,0]`. The conservation check gives ten inputs and ten accounted for. A result with the right total could still drop work too early. Check the first loss time and repeat with the outage moved to the second tick.

Run only your own trusted code. The evaluator calls it directly in Node. Keep workplace logs, private links, client identities and credentials out of fixtures and exports.
