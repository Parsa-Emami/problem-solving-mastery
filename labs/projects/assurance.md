# Evidence ledger and incident handoff

Run a synthetic investigation from the repository root with Python 3.11 or later. This exercise reads fabricated JSON and writes a local SQLite database and report folders. Use short fictional identifiers. Keep actual people, attachments, credentials, devices and network traffic out of the exercise.

## Run two revisions

Use a fresh working directory. These commands import the order count, publish a bulletin, correct a duplicate import and recover the original bulletin in a different directory.

```sh
tool="$PWD/labs/projects/assurance.py"
work=$(mktemp -d)
python3 "$tool" sample "$work/input"
python3 "$tool" ingest "$work/case.db" ir200 checkout "$work/input/ir200-start.json"
python3 "$tool" report "$work/case.db" checkout "$work/out"
python3 "$tool" ingest "$work/case.db" ir200 checkout "$work/input/ir200-change.json"
python3 "$tool" report "$work/case.db" checkout "$work/out"
diff -u "$work/out/checkout/r0001/public.txt" "$work/out/checkout/r0002/public.txt" || true
python3 "$tool" export "$work/case.db" checkout 1 "$work/recovered"
cmp "$work/out/checkout/r0001/public.txt" "$work/recovered/checkout/r0001/public.txt"
python3 -m unittest discover -s labs/projects -p 'test_assurance.py'
```

The importer takes a JSON array. Each input file commits as one batch. The first ingest binds a run name to an area. Keep that run name when adding evidence. To compare a different hypothesis, start a fresh run. Each report records the highest evidence sequence used, its previous revision and a decision. A committed snapshot can be exported to a fresh directory if writing the files fails.

Open `internal.json` to see the decision and evidence summary. A hold produces no public file. A released `public.txt` uses controlled language and aggregate facts. A draft incident update can be released while the incident stays open. For custody, only `reviewer.txt` is suitable for the fictional reviewer. The database, internal report and detection review queue are private exercise material. Nothing is sent.

## Replay another area

```sh
area=soc200
for stage in start change
do
  python3 "$tool" ingest "$work/case.db" "$area" trial "$work/input/$area-$stage.json"
  python3 "$tool" report "$work/case.db" trial "$work/out"
done
```

Use a different run name in place of `trial` for each replay. To resolve the disputed event, copy the changed JSON row, keep event minute 6, set observed minute to 13 and add `authority` with value `source-owner` and `reason` with value `clock-review`. Ingest the edited array on the same run and create revision 3. The original 3-event publication remains reproducible while the new count drops to 2.

Inspect the durable record using the standard library.

```sh
python3 - "$work/case.db" <<'PY'
import sqlite3, sys
db = sqlite3.connect(sys.argv[1])
for row in db.execute("SELECT run,revision,through_seq,public IS NOT NULL FROM reports ORDER BY run,revision"):
    print(row)
for row in db.execute("SELECT seq,received,payload FROM evidence WHERE run='trial' ORDER BY seq"):
    print(row)
db.close()
PY
```

## Break and repair each workflow

| Area | Change the generated array | Evidence to inspect |
| --- | --- | --- |
| ceh | Leave confirmation absent despite ticket closure. Add the confirmation at minute 240. | The range narrows from one or two timely removals to two of three. A late removal still blocks the all-timely claim. Investigate that delay and require independent confirmation before closure. |
| pen200 | Release C on day 9 first with a wrong authority, then with the documented owner. Attempt a receipt dated during the hold. | Both invalid batches roll back. A and C remain overdue until valid receipt days arrive. B remains restricted. Check the three-line reviewer handoff for exposure of identifiers. |
| pen210 | Add a signed transfer and a stale export. Supply a fresh complete export removing B and an updated row for C marked transferred with the training assignment. | Missing removal, custody and register corrections have separate blockers. Each open row names an owner and next shift deadline. |
| soc200 | Replay matching IDs across two services, then correct the event that crosses a reporting window. | Preserve provisional counts at minute 7, the late key, repeats and both conflicting timestamps. Only source-owner selection of a recorded version releases the hold. |
| th200 | Review the ten sampled silent IDs. Try changing a known label or inserting a new ID into this fixed batch. | The import rejects a batch change. The upper recall bound falls from 12/15 to 12/17. The 75 percent claim needs the lower bound to pass. Sampling uses seed 42 and sorted IDs. |
| ir200 | After the correction, report zero pending orders. Append separate `reconciled`, `checkout` and `payment` events with chronological minutes through 29. | A new order count invalidates previous checks. Require three current confirmations for closure. Keep attempt totals and correction reasons in the private log. |
| detection | Compare a Boolean false, an absent field and the string false. Add the conflicting v1 row and the unmapped schema. | Only Boolean false maps to a v2 denial. Read `reviews.csv` for one row per definite denied job. Cutover requires matching v1 and v2 evidence for every job. Re-test a repaired feed on a fresh run. |
| social-90 | Change cards C8 and C14 of the third round to escalated. Replay on a new run. | Eight hits plus six unnecessary escalations exceed capacity. Seven hits plus five unnecessary escalations pass both local targets. |

For the third paper round use C1 through C8 for eight exceptions such as missing required approval, disputed ownership, missing receipt, conflicting totals, lost paperwork, unknown destination, an overdue review and a duplicate charge. Use C9 through C20 for routine requests covering hours, status, instructions, copies, schedules, receipt lookup, directions, contact hours, appointment changes, approved corrections, reminders and confirmations. Shuffle before scoring. Use the same difficulty mix across rounds. Leave uncertainty questions available separately. Record no individual performance.

## Limits

SQLite persists each accepted row and report. A person with write access to the database can modify it. Authority names, signed handovers and receipts are synthetic assertions. This tool verifies consistency only. A hold applies to the current revision. Earlier exports remain historical records. No files are destroyed, no external alerts are dispatched and no network or hardware checks take place.
