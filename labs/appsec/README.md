# Order API practicum

[Open the eight-week course](https://parsa-emami.github.io/problem-solving-mastery/#security/course/appsec) · [Start week 1](https://parsa-emami.github.io/problem-solving-mastery/#security/course/appsec/1) · [Review the capstone](https://parsa-emami.github.io/problem-solving-mastery/#security/course/appsec/8)

Build the decisions behind an order service. Use synthetic actors A7, A8, M1 and M2. The project includes 32 short lessons, 8 interactive policy labs, 50 deterministic contract checks and a separate HTTP and SQLite rehearsal. Plan six hours per week for eight weeks.

## Three ways to practice

**Phone.** Open a week, read the four lessons and predict the example. Solve the recall question. In **Policy lab** choose three rules and run the checks. Expand a failed case to see the fixture, expected object and actual result. Fix one decision at a time. Use **Phone · inspect all fixtures** to trace the functions by hand. Save a draft before leaving the page. Mark phone-only evidence explicitly.

**Offline.** Under Weekly planner, save a copy on HTTPS or localhost while online. Download the lab kit for terminal work. Extract it and run the commands below from its root. The workbook is LESSONS.md. A fresh repository clone works the same way. Node 24 supplies SQLite, HTTP and the test runner. No package install is needed for this lab.

**Online terminal.** Use a private workspace with Node 24 and permission to run loopback listeners. Check quotas, avoid port forwarding and stop unused resources. Run the same commands. If sockets are unavailable, the policy checks still work. Report the HTTP exercise as unverified until it runs in a suitable environment.

~~~sh
node --version
node labs/appsec/check.mjs 1 --show
node labs/appsec/check.mjs 1 --mine
~~~

The last command begins at 0/5 because student.mjs contains unfinished functions. Implement one function each week. Run the same command again after your changes. Include the first failing case and the change you made in your notes. Compare with the reference only after an independent attempt.

~~~sh
node labs/appsec/check.mjs 1 --reference
node labs/appsec/check.mjs all --mine
node labs/appsec/check.mjs all --reference
node labs/appsec/rehearse.mjs
node --test tests/order-service.test.mjs
~~~

Each control returns a plain object. A denial in the policy model returns only a numeric status. The checker compares arrays in order and objects by their fields. There is no partial credit for extra response fields. Read the named functions in student.mjs, examples from --show and the week guide together. A reference pass is a baseline. It does not grade your own code.

| Week | Function | Checks | Changed condition |
| --- | --- | ---: | --- |
| 1 | quote | 5 | Change the catalog revision after a cart was priced |
| 2 | read | 6 | Move a row outside scope to the start of a page |
| 3 | input | 8 | Compare a number with a string and an unexpected property |
| 4 | approval | 7 | Change the version between review and commit |
| 5 | retry | 7 | Repeat a key with a different quantity or owner |
| 6 | errors | 4 | Lose the audit sink while handling a fault |
| 7 | batch | 6 | Keep the item count low but exceed the work budget |
| 8 | release | 7 | Replace one current pass with evidence from an old revision |

## Move work off a phone

At the course overview or week 8, choose **Save policies · JSON**. Place orders-v1.json in the extracted kit root. Exported choices contain no notes. Unattempted weeks have null values and fail an all-week check. Replay one submitted week or all eight.

~~~sh
node labs/appsec/check.mjs 1 --config orders-v1.json
node labs/appsec/check.mjs all --config orders-v1.json
~~~

The policy file stores three zero-based choices per week. It contains data only. The checker executes your code only in --mine mode, which loads your own local student.mjs. **Save project record · MD** includes private notes and the first and latest scores. Keep it private unless reviewed for sharing. **Progress → Export progress** makes the full backup used to resume on a different browser or device. A policy rerun, an implementation test and a human assessment are distinct kinds of evidence.

## Inspect the service

The rehearsal creates a temporary server on 127.0.0.1 with an ephemeral port, sends a fixed script of requests and closes the server and database. There is no target parameter. It uses the reference policy and real parameterized SQLite queries. No external service, money, user account or messaging system participates.

| Operation | Successful effect | Check a boundary |
| --- | --- | --- |
| POST /quotes | Returns catalog price × quantity in cents | Old catalog version returns 409 |
| POST /orders | Creates one stored order per tenant, buyer and key | A changed retry returns 409 |
| GET /orders | Returns at most ten active rows and the eligible count | Other buyers cannot contribute to the count |
| GET /orders/{id} | Returns the authorized ID and price | An out-of-scope record returns 404 |
| POST /refunds/1/approve | Advances version 3 to 4 exactly once | The requester is refused |
| GET /status-demo | Demonstrates a stable synthetic 503 | Internal detail stays out of the public response |
| POST /exports | Enqueues a bounded local work record | Mixed ownership queues nothing |

The two concurrent requests should yield one 201, one 200, a common receipt and one order row. The HTTP script checks 20 observations including that pair. A single Node process and synchronous SQLite connection serialize writes. This is a demonstration of one local transaction model. Independent database processes, payment retries, actual network egress, a production identity provider, TLS and browser cookie defenses need separate evidence.

## Midpoint and release review

For each week solve the independent selection, pass the latest lab and record evidence with an artifact ID, observation and limit. At week 4 reproduce the first four weeks. At week 8 submit the complete set and save a self-review of at least 80/100. Each of scope, reproduction, negative evidence and decision earns 0, 15 or 25 points. A failing later lab, reopened week or lower review reopens the practicum. Old notes are preserved and incomplete lab work is offered for review.

Use this pattern for a release record.

~~~text
Candidate and test revision
Control and applicable ASVS 5.0.0 identifier
Scope and execution mode
Input, expected result, observed result and side-effect count
Changed assumption and retest
Decision, owner, rollback trigger and unresolved risks
Independent reviewer or solo label, date and next retest
~~~

Compare the project with [OWASP ASVS](https://asvs.owasp.org/), the [OWASP API Security Top 10](https://api-security.owasp.org/editions/2023/en/0x11-t10/), [RFC 9110](https://www.rfc-editor.org/rfc/rfc9110.html), [RFC 9457](https://www.rfc-editor.org/rfc/rfc9457.html) and [SQLite transactions](https://www.sqlite.org/lang_transaction.html). The source notes in each week point to the relevant design decisions. A finished course records practice in a bounded model and does not certify a production system.
