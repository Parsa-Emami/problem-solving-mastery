# An appointment ledger in two environments

Start with Python 3.10+ and the standard library. Keep a clean copy for comparison. The commands below assume the root of the repository or the extracted lab kit. The ledger uses disposable in-memory databases. Use only the synthetic records.

## 1. Reason first

Draw three tables on paper. Offices own slots and each receipt links a token to a slot. An office with no slots still exists. Two slots can share a start time. A client may retry after losing an acknowledgement. Predict the effect of replaying the same token with a different slot. List what would break if only time were used as a cursor.

## 2. Write three queries

Run `python3 labs/europe/lab.py --mine`. The initial failure is deliberate. Edit only `student.py` and rerun after each change.

| Query | Required behavior | Change to test |
| --- | --- | --- |
| TOTALS | Keep every office, including an empty office with two zeros | Insert a fourth office and compare a zero-capacity slot to no slot |
| PAGE | Order by start and id and bind the last pair plus a limit | Give three slots the same start, then take one item per page |
| CLAIM | Decrement one existing positive counter by one | Try a missing slot, empty slot, replay and a conflicting key |

After an independent attempt, compare `python3 labs/europe/lab.py --reference`. Expect “ledger verified”. The trigger forces a receipt insert to abort after the stock change. Verify slot 12 still has one remaining place. Restore the snapshot and reconcile the two committed receipts. A deliberate change to the fixture may require a corresponding change to the expected result. Keep the original run as a control.

This trace is sequential. SQLite serializes writes differently from a network database. For overlapping writers, continue with [the delivery lab](../delivery/rehearse.sh) in a disposable environment, record the isolation level, synchronization point and invariant. The larger lab also needs Docker, PHP with PDO drivers, Composer, Node and network access.

## 3. Package and check the service

Use Docker Engine with Compose v2, or Docker Desktop with your WSL2 distribution enabled. First check `docker version`, `docker context show` and `docker compose version`. Choose a local disposable context. Initial pulls require network access. Use an unused project name in place of deskstudy if needed.

```sh
cd labs/europe
docker compose -p deskstudy config
docker compose -p deskstudy up --build --exit-code-from verify
docker compose -p deskstudy logs
docker compose -p deskstudy down --rmi local
```

Expect “office summary verified” from the client and status 0 from the up command. The read-only service creates the three-city fixture on each request, serves only /ready and /offices, and does not expose a host port. The separate client waits for readiness and checks exact totals through service DNS. The teaching image uses a mutable base tag. For deployment, select and record a reviewed digest, rebuild regularly and verify provenance.

In a throwaway copy, change only the expected total in the client to 99. A healthy service must still fail this test. Restore it. Change the health path to /missing and compare the failed dependency with the incorrect response. Keep the image ID, last useful log, failure signal and clean rerun. Clean up only your own project. Run the automated version from the root with `MASTERY_COMPOSE=1 python3 -m unittest discover -s tests -p test_europe.py` when the Docker daemon is available. GitHub Actions runs the same check on a Docker-capable runner.

## 4. Independent transfer

Implement the minimum contiguous positive-length window reaching a target, first for nonnegative data and then for signed data. Count zero-sum intervals on a fresh set seven days later. Write your implementation in a private copy of `windows.py`, keeping reference and check unchanged. Run `python3 labs/europe/windows.py`. The exhaustive checks cover 2,186 input cases across two alphabets of lengths zero through six. Explain one failing trace and why the corrected invariant holds.

## Source tasks

- Use [SQLite foreign keys](https://www.sqlite.org/foreignkeys.html) to verify connection scope. Read [EXPLAIN QUERY PLAN](https://www.sqlite.org/eqp.html) to distinguish a scan from a search without testing exact plan wording.
- Compare the two-session trace with [PostgreSQL isolation](https://www.postgresql.org/docs/current/transaction-iso.html). Describe how you would retry a serialization failure.
- Draw the build graph using [Docker multi-stage builds](https://docs.docker.com/build/building/multi-stage/), then predict what [Compose startup conditions](https://docs.docker.com/compose/how-tos/startup-order/) guarantee after a service restarts. For [WSL2](https://docs.docker.com/desktop/features/wsl/), record which distribution and daemon you actually used.
