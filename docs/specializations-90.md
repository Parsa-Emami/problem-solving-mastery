# Three specialist tracks · 90 days each

Each path has twelve weeks of eight to ten hours, plus six flexible days. In the first two hours, record a baseline and consult primary material. Spend four hours building or analyzing locally, then two hours measuring and defending your result. Use the optional two hours for review. With less time, let the planner spread blocks over additional weeks.

| Path | Weeks 1–4 | Weeks 5–8 | Weeks 9–12 |
| --- | --- | --- | --- |
| [Social Engineering Defense](https://parsa-emami.github.io/problem-solving-mastery/#social/workspace) | Trust, verification and accessible triage | Payments, recovery, consent and response | Measurement, program design and service desk defense |
| [Red Team Readiness](https://parsa-emami.github.io/problem-solving-mastery/#red-readiness/workspace) | Scope and evidence | Identity, controls and measurement | Tabletop coordination, reporting and retesting |
| [Reverse Engineering](https://parsa-emami.github.io/problem-solving-mastery/#reverse/workspace) | Bytes, instructions, calling conventions and files | Static models, runtime evidence and formats | Portability, object layout and reproducible analysis |

Open **Practice** for the complete lessons and **Roadmap** for rubrics and readings. Offline, use **Weekly planner → Download lab kit**, extract it and open LESSONS.md. Commands below run from the repository or extracted root. Keep synthetic IDs and brief observations in Progress. Keep raw evidence in your own private notebook. Export JSON to move to another browser.

## Social Engineering Defense

This is a defensive, fictional service desk. Use the built-in scenarios and paper records. Do not send messages, call people, collect credentials, run surprise exercises or copy real incidents. Anyone joining the tabletop must know the objective and have an opt-out.

1. Open [the first case](https://parsa-emami.github.io/problem-solving-mastery/#social/week/01). Write the requested action, the authority needed and the safest way to preserve legitimate access.
2. Optionally forecast your confidence, then make a decision. The first choice is saved. Read the explanation and compare the other choices. You can change your understanding without rewriting the baseline.
3. Build the weekly artifact and answer the transfer question before opening the explanation. Compare one decision with the cited source and write what would change your mind.
4. Check Progress for first-choice accuracy and calibration. For predictions of 80%, 60% and 40% with two correct, mean confidence is 60% and accuracy is about 67%. The signed gap rounds to seven points below observed accuracy. Unrated cases contribute to accuracy only. A twelve-case sample is too small to infer an industry rank.

### Worked decision record

A fictional supplier requests a destination change before an invoice closes. The invoice matches a purchase order. The destination is new. A calendar deadline affects the cost of delay, but gives no evidence of authority.

| Field | Example observation |
| --- | --- |
| Case and protected action | F-05 · Change payment destination |
| Evidence and uncertainty | The order matches. The destination has no independent confirmation. |
| Immediate action | Hold the amendment. Continue unrelated verified work. |
| Verification | Finance uses its established vendor contact record and requires separate approval. |
| Continuity | If the directory is unavailable, use the documented independent fallback or keep the hold and give an update time. |
| Recovery | If already paid, immediately involve the finance owner and the financial institution through established channels. Track outcome and uncertainty. |
| Retest | Replace one unavailable approver. Confirm service can continue without disclosing personal data. |

For the final exercise, combine the service desk, payments and recovery decisions in a single timeline. Have a consenting peer change one condition halfway through. Give them your release criteria before the session and compare their evaluation with your self-score. No peer available yet? Record solo rehearsal and leave independent review pending.

### Primary readings

- [FTC phishing guidance](https://consumer.ftc.gov/articles/how-recognize-and-avoid-phishing-scams) and [FBI business email compromise](https://www.fbi.gov/how-we-can-help-you/common-frauds-and-scams/business-email-compromise) inform verification and response.
- [NIST SP 800-63B-4](https://pages.nist.gov/800-63-4/sp800-63b.html) covers authentication and recovery. Identify which claims still require a business owner.
- [NIST TN 2276](https://www.nist.gov/publications/nist-phish-scale-user-guide) supports discussion of email detection difficulty. Keep difficulty separate from personal performance.
- [NIST SP 800-50r1](https://csrc.nist.gov/pubs/sp/800/50/r1/final) and [SP 800-61r3](https://csrc.nist.gov/pubs/sp/800/61/r3/final) support evaluation and incident response.

## Defensive assurance lab

Use the fictional classifier in the kit. No network, account or live system is involved.

```sh
python3 labs/specializations/measure.py
```

Before running, read the training rows, write the cost of a false positive and a miss, and commit to a threshold on paper. At threshold 7, one positive training row is accepted, one is missed, both observed negatives are rejected and one negative is missing. Observed precision is 1 and observed recall is 0.5. Do the same for threshold 5. Keep absent telemetry outside observed denominators and give a second estimate that counts missed positive coverage.

Now compare your frozen choice with the holdout. Explain how changing your threshold after seeing those labels would contaminate the evaluation. Use [OpenTelemetry’s log model](https://opentelemetry.io/docs/specs/otel/logs/data-model/) to document observation time, then link a separate fictional business rule to a versioned [OWASP ASVS](https://asvs.owasp.org/) requirement. Limit the exercise to offline records and control design.

## Reverse Engineering lab

Compile only the bundled arithmetic fixture or benign source you wrote. Use a local C compiler. Keep the predicted sheet before looking at the output.

```sh
build_dir="$(mktemp -d)"
cc -std=c11 -Wall -Wextra -Werror -g -O0 labs/specializations/toy.c -o "$build_dir/toy-debug"
cc -std=c11 -Wall -Wextra -Werror -O2 labs/specializations/toy.c -o "$build_dir/toy-optimized"
"$build_dir/toy-debug" > "$build_dir/debug.txt"
"$build_dir/toy-optimized" > "$build_dir/optimized.txt"
diff -u "$build_dir/debug.txt" "$build_dir/optimized.txt"
```

Compare observable behavior and structure separately. For input 5, the low-bit transformation gives zero, the bucket contributes three and the loop sums 0 through 4. The expected total is 13. Predict 0, 8 and 13 independently. The two builds should agree on these cases. This finite agreement cannot establish equivalence for all inputs.

Use the [Clang command guide](https://clang.llvm.org/docs/CommandGuide/clang.html), [GNU readelf](https://sourceware.org/binutils/docs/binutils/readelf.html) and [Python struct](https://docs.python.org/3/library/struct.html) for the tool and format exercises. Annotate static claims and observed execution separately. Exclude unknown binaries and third-party programs.

## Evidence gates

At weeks 4, 8 and 12, submit the artifact described in the week. For each rubric row award zero for a missing claim, half for a plausible observation without independent confirmation and full credit for a reproducible observation with limitations. Aim for 80/100 plus one independent reproduction. A scope violation invalidates the exercise. The browser records self-assessment, and only a real reviewer can supply external feedback.

Repeat with a fresh example after 1, 7 and 21 days. Keep the original prediction, what contradicted it, the revision and a new falsifier. A short, reproducible disagreement is better evidence than a perfect score with no artifact.
