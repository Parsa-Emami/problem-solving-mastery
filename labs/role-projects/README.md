# Run your capstone against a local SQLite database

Start with **backend**. A transfer retry gives you a small, observable test of the same persistence rules you will use for the other six projects. Open the project in the online IDE, implement its public contract, then save your solution as `backend.mjs` or `backend.py` beside the `labs` directory.

Use Node.js 24 and, for Python files, Python 3 available as `python3`. No packages are required. Run from the repository or extracted kit root. **Run only your own reviewed code and synthetic records.** The local child process has your machine’s permissions. The database retains inputs and results in plain text. Keep the database and exports out of source control.

## Run a sample and recover a receipt

Export `function solve(data)` from a JavaScript module or define `def solve(data)` in Python. Accept one JSON object and return a JSON result using ordinary numbers, strings, booleans, nulls, arrays and objects. Keep the function deterministic and free of external effects. Leave standard output to the runner. Use integer minor units for money and keep all numbers within JavaScript’s safe integer bounds.

~~~sh
node labs/role-projects/run.mjs backend backend.mjs --db work.sqlite --id initial
node labs/role-projects/run.mjs backend backend.mjs --db work.sqlite --id initial
node labs/role-projects/run.mjs report --db work.sqlite
node labs/role-projects/run.mjs export --db work.sqlite --project backend
~~~

With no input file, the runner supplies the public sample in `site/role-projects/contracts.mjs` and compares the entire result with the expected value. A mismatch leaves the ID available for a corrected submission. A passing first run prints `recorded`. The second process prints `replay` with the original sequence, time and result. Expect one batch in the report and one exported event containing the two posted transfers under `result.outbox`.

To exercise changed code after success, choose another ID or namespace. Reusing the original identity deliberately avoids rerunning the solution. Use the online submission for hidden tests and grading. These local checks contribute no online points.

## Bring a new batch

Save the following synthetic data as `batch.json`. Predict the balance, statuses and number of posted transfers before running it.

~~~json
{
  "accounts": [["west", 40, 0]],
  "transfers": [["west", "x", 50], ["west", "x", 40], ["west", "x", 40]]
}
~~~

~~~sh
node labs/role-projects/run.mjs backend backend.mjs batch.json --db work.sqlite --id retry-01
node labs/role-projects/run.mjs backend backend.mjs - --db work.sqlite --id retry-01 < batch.json
node labs/role-projects/run.mjs backend backend.py batch.json --db work.sqlite --id retry-01 --namespace python
node labs/role-projects/run.mjs report --db work.sqlite --namespace python
~~~

Use the Python commands when you have a Python solution. A file or `-` for standard input selects a custom batch. The CLI checks JSON transport and persists the answer. You must verify its business rules. This example should produce `funds`, `posted`, `replay`, leave 40 units at the destination and create one transfer.

Now change the first amount while keeping the same ID. A conflict must leave the original receipt intact. Object key order and whitespace are immaterial. Array order and values matter. Both input and returned JSON have a 1 MiB limit. A learner process has five seconds to finish.

## Carry transfers or refunds across batches

By default each new ID starts a separate batch. For **backend** and **stores**, use `--stream` with a file or standard input to accumulate history across distinct IDs. Start with a fresh namespace. The first commit fixes the mode for that project and namespace.

| Project | Repeat the identical seed on every submission | Supply only new rows |
| --- | --- | --- |
| `backend` | `accounts` in original order with opening balances | `transfers` |
| `stores` | `sales` in original order with original prices and coupons | `requests` |

For example, run these two requests in separate terminals from the same directory. Each input represents a single attempt to return the same item. Both callers use the same SQLite file, project and namespace. They have different batch IDs.

~~~sh
echo '{"sales":[["s","q","pat",[500],50]],"requests":[["s","q","pat",0,true,900]]}' > refund.json
node labs/role-projects/run.mjs stores stores.mjs refund.json --stream --namespace counter --db work.sqlite --id till
node labs/role-projects/run.mjs stores stores.mjs refund.json --stream --namespace counter --db work.sqlite --id mobile
node labs/role-projects/run.mjs export --db work.sqlite --namespace counter --project stores
~~~

With a correct solver the first committed snapshot has a single `paid` row for 450. The second contains the first row and a `duplicate` row for zero. Both snapshots show a total of 450. Whichever caller wins the race has the smaller sequence number. Repeating either ID with the same body returns that ID’s original snapshot, even if newer snapshots exist.

For the transfer project, try posting 20 units from an account with 40. Repeat the transfer key under another batch ID. The latest snapshot should show 20 remaining, two decisions and a single posting. To test real contention with both adapters, run `node --test tests/role-runner.test.mjs`.

The runner stores each submitted batch once. For every new ID it replays the original seed and all rows in commit order through your solver, including the candidate rows. A writer that lost a race recomputes against the newer history before committing. Keep the solver deterministic and use the same implementation throughout a stream. The runner orders the inputs. Your code enforces the financial rules.

Each stream accepts up to 128 batches, 10,000 total transfer or refund rows and 1 MiB of compact input history, including repeated seeds. This bounds the cost of replay. To change the opening data, solver or mode, start a fresh namespace.

## Durability and consumption

The receipt key is the combination of project, namespace and batch ID. The namespace defaults to `default`. Use 1–128 characters for each label. Start with a letter or digit and continue with ASCII letters, digits, dots, underscores or hyphens.

1. The runner looks for a receipt before executing learner code. If absent, it computes the candidate result outside the SQLite write lock. Concurrent first attempts may both compute.
2. Inside `BEGIN IMMEDIATE`, the runner checks the key again. A winner with the same input supplies the answer to both callers. A different input conflicts. The winning receipt and a single outbox reference commit atomically. If either write fails, SQLite rolls back both.
3. Export reads committed events in ascending sequence order as JSON Lines. Store the last successfully consumed `seq` per database, namespace and project filter. Resume with `--after` and that value. A retry can deliver an event again. Deduplicate it by database and sequence in the consumer. Gaps across filters are expected.

~~~sh
node labs/role-projects/run.mjs export --db work.sqlite --project backend --after 1
node labs/role-projects/run.mjs report --db work.sqlite --project backend
node --test tests/role-runner.test.mjs
~~~

An exported event contains `seq`, `project`, `namespace`, `id`, `mode`, `created` (UTC) and `result`. Export is read-only. The report gives the count and latest sequence for each project in the selected namespace. The runner sends no external messages.

**Consume snapshots by replacement.** For `mode=stream`, keep only the highest sequence for each project and namespace in your current view. Each result already contains all prior effects. Adding totals across snapshots would count credits twice. If consuming the nested transfer outbox separately, track processed tenant and transfer keys across snapshots. For `mode=batch`, each ID represents an independent result.

| Exit | Meaning | Next action |
| --- | --- | --- |
| 0 | Success or replay | Inspect the returned result or advance the consumer cursor after processing. |
| 1 | Sample mismatch, invalid data, execution or storage error | Inspect the error on standard error, correct the cause and retry. |
| 2 | Invalid command | Run with `--help`. |
| 3 | Conflicting body, stream seed or mode | Restore the original request. Use a fresh namespace to change a seed or mode. |
| 4 | Writer busy after two seconds or stream advanced during five attempts | Retry the same ID and body after contention subsides. |

## Choose the next experiment

| Project | Local verification |
| --- | --- |
| `backend` | Restart the runner and reconcile posted transfers with the persisted receipt and event count. |
| `stores` | Try the same item in two distinct batches. Identify the persistent entitlement key a real store would need across tills. |
| `engineer` | Read a release event and require an explicit Boolean `result.allow` of true before passing a CI step. Test missing and malformed results. |
| `cyber` | Compare canary, full rollout and rollback in separate namespaces. Check the 120-second deadline and support queue. |
| `specialist` | Reprocess the backup in a recovery namespace. Compare revoked grants and drift with the original review. |
| `central` | Compare thresholds against identical labeled events. Explain the rollout decision for each service. |
| `senior` | Reconcile denied action indexes with human approvals and review missed findings against independent labels. |
