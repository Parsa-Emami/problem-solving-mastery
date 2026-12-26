# Operate a local service fleet

Use Python 3.11 or later on Linux from the repository root. The tests use POSIX process controls and loopback HTTP. Allow up to twelve child processes. Commands need no credentials or elevated privileges. Run each exercise with a new output directory. The parent must exist and each named child directory must be absent.

```sh
work=$(mktemp -d)
python3 -m unittest discover -s labs/projects -p 'test_fleet.py' -v
python3 labs/projects/fleet.py observe "$work/observe"
python3 labs/projects/fleet.py rollout "$work/rollout"
python3 labs/projects/fleet.py spare "$work/spare"
python3 labs/projects/fleet.py fault "$work/fault"
printf '%s\n' "$work"
```

The commands create a synthetic catalog and local evidence files. Each child binds to an ephemeral port on 127.0.0.1. The supervisor stops the children on normal exit and retains the evidence under the printed path. The tests clean up their own temporary directories. Use a trusted private folder. Leave the internal `serve` command to the supervisor. It requires a marked lab directory, a single worker name and no symbolic links.

## devops-60

Read `observe/probes.json` and group the rows by PID. Eight startup probes receive HTTP 503. The ninth succeeds at logical second 45. Database loss removes the worker from traffic at 70. It returns at 100 with the same PID. The catalog is opened read-only on every readiness check. The local liveness endpoint bypasses the catalog. Compare real process launch time with the simulated probe clock.

**Break and repair.** In a disposable copy, make liveness depend on readiness. Rerun the catalog outage and identify the restart that now interrupts healthy local progress. Restore the independent probe. Run the startup timeout test and verify that the twelfth consecutive miss stops only the affected child. The stall test suspends a child it started, probes a healthy peer between misses and checks that the third missed response replaces the stalled child with the same v2 configuration.

## ops

Inspect `observe/watch.jsonl`. Each row records a timestamp, HTTP status and version for an item request. Match these records to the canaries at logical seconds 45, 70 and 100. Divide the observed failure fraction by 0.001 for each trailing window. The five-minute window is part of the hour. Both rates must reach 14 to write `observe/pending.page`. The file acts as a local outbox and is never sent. An existing page stays unchanged until a separate operator decision.

**Break and repair.** Replace the inclusive comparison in `alert` with a strict one in a disposable copy. The threshold test should fail with seven errors in 500 recent requests. Restore the comparison, then explain why one extra success lowers the short rate below 14. Compare this with the empty-window result. Missing telemetry requires a collector check. The few real canary samples demonstrate the path, while the deterministic timestamp test exercises window boundaries.

## patch

Compare each `rollout.json` with the corresponding per-worker logs. A batch consumes eight logical minutes to update and four to verify. All selected workers leave the approved set together. At least nine workers must continue to pass readiness. For admission the new process must advertise v2 and serve the expected catalog value.

| Run | Verified counts per wave | Remaining work |
| --- | --- | --- |
| rollout | 2, 2, 2, 2, 2 | One overdue target |
| spare | 2, 2, 3, 3, 1 | None after minute 60 |
| fault | 1 | Ten targets including isolated node0 |

**Break and repair.** Compare the two status-200 replies in the failed wave. Node0 advertises v2 but returns an inconsistent value. Remove the content comparison in a disposable copy and rerun the quarantine test. Restore the known-value check. Record the ten outstanding targets, assign the isolated worker to a repair owner and explain why only one slot remains above the service floor.

The process launches, queries, filesystem changes, HTTP failures and restarts are real. The probe intervals and patch budget are simulated. The fixed rollout uses a shared fixture database and local version labels. It neither installs system updates nor delivers alerts to an external service.
