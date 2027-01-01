# Private grading service

The public Pages build copies two editors, 17 core studio outlines, 85 practical lessons, the 40 original public contracts and seven additional role projects. It never builds the grader. The owner-only deployment serves the same editors and exposes five same-origin endpoints behind the hosting platform's sign-in. The worker has a private exam in its server bundle. Keep the entire worker, hosting checkout, generated archives and exam data out of Pages, pull requests, issues and CI logs.

## Interface

| Request | Data sent | Response |
| --- | --- | --- |
| POST /api/sample | area, lang, code and optional JSON input | Only the result for the supplied or public input |
| POST /api/grade | area, lang, code | Points, counts in five categories and the technical target flag |
| POST /api/demo | Role project, language and optional input | Reference output for this input without a grade |
| POST /api/reference | Role project and language | Implementation after an authenticated pass for this owner and project |
| GET /api/progress | None | Last five attempts per project with lifetime counts, highest scores and acceptance flags for this account |

Use `js` or `py` and a synchronous `solve(data)`. Each case has its own context. Both interpreters are built ahead of time. The submitted code has no host bindings, database handle, filesystem or network bridge. The server compares structured values with strict types and array order, repeats matching submissions in fresh contexts and withholds private errors, inputs and expected values. A timed-out or unstable case prevents acceptance. Five points per correct case, 95 minimum, and complete conflict and recovery coverage are required. These gates apply to code. Use the field review for teamwork, operational evidence and design.

The signed-in user's stable Site ID scopes progress. D1 stores the score, project, language, five category counts, acceptance flag and timestamp, plus a minute counter for rate limiting. Sample runs consume quota but create no score. Drafts and exercise checkmarks use browser storage on the current origin. The public editor opens a top-level private window and sends the selected code only on explicit execution. Both windows check origin, source and a fresh channel ID. Sign-in redirects or browser restrictions can disconnect the windows. In that case open the private editor directly and paste the draft.

## Build and release

Use Node 24 and Python 3. Run from this directory.

```sh
npm ci --ignore-scripts
npm run runtimes
npm run check
node --test ../tests/online-grading.test.mjs
```

The tests use synthetic examples and temporary SQLite. [MicroPython limits](python/README.md) include a smaller standard library. For byte-processing work, explicitly check scalar validity because malformed UTF-8 handling can differ from CPython. QuickJS runs in a separate context per case with an interrupt counter, a 4 MiB heap limit and a 48 KiB interpreter stack. Requests are capped at 64 KiB with 24 KiB source, 16 KiB custom JSON inputs and 32 KiB outputs. Each account gets twelve executions per minute. Retain platform CPU and memory limits. This is a private educational tool with a fixed form per project. A person with access to the private deployment source can inspect it. For independent examinations, keep the source with an independent evaluator and rotate the form.

Build on a trusted machine with separate examiner files. The four environment variables must reference real paths outside the course checkout. Use an empty private build destination or a dedicated private host checkout, as the build replaces its Worker and migration. Supply an object keyed by project ID. Each value holds twenty triples of band, input and expected JSON. Use four distinct inputs for each of baseline, boundary, conflict, recovery and transfer.

```sh
export JUDGE_CASES=/private/exam.json ROLE_CASES=/private/roles.json
export ROLE_SOLUTIONS=/private/references.json JUDGE_OUTPUT=/private/host
npm run build
node --disallow-code-generation-from-strings verify-roles.mjs
```

Deploy the generated Worker as a server entry point and apply the ordered SQL migration to binding `DB`. Restrict the route to the owner and require a trusted gateway which sets the authenticated identity and strips any caller-supplied identity header. Never expose an origin where clients can supply that header themselves. Keep the published origin and course origin aligned with the two exact origins in the editor. Validate sign-in, a sample run, an unsuccessful attempt and account isolation using disposable test data before switching the deployment. Repeat the private build when editing the shared frontend.

The original exam has 40 keys. The role exam adds seven keys prefixed with `role-` and retains a separate validation boundary. The solution file uses the seven role keys with objects containing JavaScript (`js`) and MicroPython (`py`) source strings. Never place those files in the checkout. The private verification script exercises the compiled Worker with disposable SQLite, both languages, public workloads, rejection, acceptance and reference access. Fixed cases and the reference runner are intended for self-study. No combination of client-supplied scores or flags grants reference access.
