# Principal 90 local lab fixtures

Run these commands from the repository root against synthetic inputs. Use the reported outputs as evidence, change one constraint, and record what changed. Use a disposable database for SQL. Timing values vary by machine, so preserve the selected policy and workload alongside measurements.

| Exercise | Setup and command | Observation and failure injection | Evidence and cleanup |
| --- | --- | --- | --- |
| PSM90-REASONING-04 | `python3 labs/principal/score.py --benchmark 2000 --reads 200` | Vary 100, 2000 and 10000 rows. Compare scan, construction and lookup time on equivalent input. | Record timings, median across repeated runs and crossover. The process releases memory on exit. |
| PSM90-CONCURRENCY-02 | `go test -race labs/principal/score_test.go` or `java labs/principal/ScoreCounter.java` with JDK 17+ | Release 32 workers at one barrier. Vary contention and capacity without changing the invariant. | Exactly seven confirmed claims in the default fixture. Both runs exit without persistent state. |
| PSM90-NETWORK-02 | `php labs/principal/idempotency.php` using PHP 8+ | Replay the same key and then reuse it with a changed body. Explain how a database transaction and unique key would preserve this behavior in Laravel. | Four expected responses, two durable acceptance identities in the model. The script writes no files. |
| PSM90-DATABASE-02 | `psql -X -v ON_ERROR_STOP=1 -d YOUR_DISPOSABLE_DB -f labs/principal/query-plans.sql` | Compare both plans, estimated and actual rows, buffers and execution time. Vary tenant skew and compare a measured second run. | SQL checks two fixture invariants. The transaction rolls back the temporary table and index. |
| PSM90-MESSAGING-02 / PSM90-RELIABILITY-03 / PSM90-CAPSTONE-05 | `python3 labs/principal/score.py --policy stale --reads 200` | Replay duplicates and out-of-order deliveries, simulate an unavailable cache, then repeat for `fallback`, `reject` and 10× reads. | Export policy, fresh/stale/unavailable counts, DB reads and latency. The simulation uses an in-memory SQLite database with a synthetic cache and closes it on exit. |

Use the workload fixture to test application decisions. For measurements of actual Redis, HTTP, PostgreSQL replication or Kubernetes behavior, repeat the scenario in a disposable local environment and label observations with the runtime, versions and topology.
