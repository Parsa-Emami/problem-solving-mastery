# Worker pool and recording failures

Use Linux with Python 3.11+ and SQLite. Each run below uses a new database. Commands start actual worker threads with separate connections. A tick is an injected scheduling boundary. The wall time printed by the batch run measures the local implementation, independent of the exercise clock.

```sh
work=$(mktemp -d)
python3 labs/projects/queue_lab.py burst "$work/late.db" --ready 60 --workers 5
python3 labs/projects/queue_lab.py burst "$work/early.db" --ready 30 --workers 4
python3 labs/projects/queue_lab.py desk "$work/desk.db"
python3 labs/projects/run.py cloudlab pen300
```

## Capacity

The service inserts 13,200 jobs per burst. Every successful job transforms the stored text, creates a receipt and debits capacity in one transaction. SQLite serializes writers. A worker can spend 20 units per tick, all workers together 80. The late plan should leave 1,200 unprocessed. The early plan clears all work. Compare both with six workers starting late. Predict the remaining rows before looking at the answer.

```sh
python3 - "$work/late.db" <<'PY'
import sqlite3, sys
cx = sqlite3.connect(sys.argv[1])
print(cx.execute('select count(*) from jobs left join results using(id) where results.id is null').fetchone())
print(cx.execute('select tick,count(*) from audit group by tick order by tick desc limit 5').fetchall())
cx.close()
PY
```

The budgets are controlled inputs. Measure service latency, locking and worker startup under a real deployment workload before making a deadline promise.

## Audit under load

For the desk, priority work costs three units, standard work two. Within a priority level the earliest ID wins. A blocked head prevents a later job from spending residual capacity. At 42 units, two windows leave four essential and 24 routine jobs. At 60 the urgent queue clears. Compare the subsequent 90-unit windows against a sustained 60-unit run and report the oldest waiting record.

The failure test installs a database trigger that refuses the second audit write. Examine the result count, audit count and remaining budget after rollback. They should all match the pre-claim snapshot. Restore recording and retry from a new connection. Keep the failing transaction and the successful retry as separate observations.
