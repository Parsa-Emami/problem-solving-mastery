# Transfer labs

[All 40 labs](https://parsa-emami.github.io/problem-solving-mastery/#academy/transfer) · [Start with the trace](https://parsa-emami.github.io/problem-solving-mastery/#academy/transfer/craft) · [Catalog](../../docs/catalog-audit.md)

A checked prediction answers a narrow question. Can you implement it, explain why it works, change a constraint and defend the trade-off to another engineer? Each area supplies a distinct contract and project. All records are fictional. Work locally with no credentials, external targets or paid accounts.

## First run

Use Node 24 in the project root or the extracted lab kit. No package installation is required.

~~~sh
node labs/transfer/check.mjs --list
node labs/transfer/check.mjs craft --show
node labs/transfer/check.mjs craft --mine
~~~

First try the browser prediction unaided. It accepts JSON numbers and arrays. Use the examples, hints or an assistant whenever useful and label the attempt accordingly. Invalid JSON does not count. A valid wrong result does. After your first correct result a different input opens seven calendar days later in Tehran. Weekly planner inserts a 15-minute retest in the relevant study lane when due. If you changed tabs or left the page open overnight, reopen the lab to refresh its date. These are self-study checks in a static application, with no proctoring or identity verification. All answers are ultimately inspectable in the source.

Replace the selected entry in [student.mjs](student.mjs) with a function that accepts **one** input value. An input of [budget, options] is one array. Return a number or array as required by [the contract](../../site/data/transfer/cases.mjs). Do not print the result or modify the input. The starter intentionally fails until implemented. The runner accepts asynchronous results and repeats each example with fresh data. Fix one case at a time and keep the first failure. Reference code prioritizes simple, small, checkable models. Some projects explicitly require a faster implementation.

~~~sh
node labs/transfer/check.mjs craft --reference
node labs/transfer/check.mjs all --reference
~~~

The second command checks 160 public cases. A reference pass only checks setup. Compare your code with [reference.mjs](reference.mjs) after trying independently. Public cases exclude both browser predictions per area. The printed workbook includes examples, projects and reasoning guides. The ZIP works without the website. To use delayed checks without connectivity, use **Save for offline use** on the website first.

## Worked review protocol

Budget 15 minutes for the first prediction, 60–120 minutes for the implementation, a separate project session and 15 minutes for the delayed check. Larger projects can span several days.

1. Commit to a prediction before printing output. Name the invariant and one input that could break your approach. Record the first discrepancy even if you repair it immediately.
2. Run your own implementation. Add two cases beyond the public examples. One should reverse a decision at an exact boundary. The other should combine failures. Show a test that rejects a deliberately incorrect version for the intended reason.
3. Build the project described for your area. Make a clean copy, run the commands again and capture actual output. Explain runtime and memory costs, a competing design and one unmeasured assumption.
4. Give a reviewer a minimal redacted reproduction and ask for a changed input without disclosing the expected output. Keep the disagreement, your revision and their rerun. If working alone, record a solo rerun honestly and keep external review open.
5. After seven days, predict the changed case without opening the guide. On a miss, write a smaller counterexample and schedule an additional case of your own. A corrected answer cannot replace the first result.

## Example of a useful artifact

For the sweep exercise with spans [1,4) and [4,6), predict [1,5]. A version that counts starts before ends at a tie may invent a peak of two. A per-second oracle on this tiny domain gives five active seconds at peak one. A sweep should charge each elapsed interval before applying the net change. Repeat with [1,4), [3,6) and [4,4). Explain why a billion-second gap makes the per-second method an unsuitable production choice. This example is a walkthrough.

| Evidence | Ready to defend | Reopen when |
| --- | --- | --- |
| Correctness | Public tests and a new negative case pass on your own implementation | A reference run is the only output |
| Reproduction | Another clean checkout gives the recorded result | State from an earlier run is required |
| Transfer | A different input is explained from the invariant and the first attempt is preserved | A boundary is only memorized |
| Engineering judgment | A cost, a rejected alternative and a limit are visible | Only the happy path is measured |
| External review | A separate reviewer reproduced or challenged a result | The only review was your own |

Use **Download transfer journal** for human-readable evidence. Use **Export progress** for a restorable JSON backup. Notes are local, unencrypted and self-reported. Keep identifying or confidential details out. The built-in checks score expected outputs, not the artifact, the reviewer or a professional rank.
