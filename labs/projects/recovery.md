# Recovery under a stop order

Use Python 3.11 or later at the repository root. Each run creates a new temporary directory and deletes it on exit. The exercise uses SQLite files, a JSON replay journal, a parallel preparation task and an independent Python subprocess. All actors are role cards. No external people, networks or systems participate.

```sh
python3 -m unittest discover -s labs/projects -p 'test_recovery.py' -v
python3 labs/projects/recovery.py
python3 labs/projects/recovery.py --validator late
python3 labs/projects/recovery.py --validator late --fast
python3 labs/projects/recovery.py --validator alternate
python3 labs/projects/recovery.py --fail-health
```

## response

Before running the commands, predict the time of the last necessary check. Approval ends at minute 5. Restore and preparation can overlap. The slower branch controls the beginning of the 12-minute replay. Independent validation consumes eight minutes after both replay and validator availability. A local exercise rule holds traffic when the 60-minute objective is missed. Compare the printed audit rows against this table.

| Intervention | Replay complete | Validation starts | Finish | Slack | Decision |
| --- | --- | --- | --- | --- | --- |
| Original | 49 | 49 | 57 | 3 | Promote |
| Late validator | 49 | 55 | 63 | −3 | Hold |
| Late validator with faster storage | 39 | 55 | 63 | −3 | Hold |
| Alternate validator available at 48 | 49 | 49 | 57 | 3 | Promote |

The fixture backs up two live rows and restores them into a separate file. Replay adds order 103. The validation process checks database integrity, reads a known order, performs a write followed by rollback, reconciles three rows totalling 50 and verifies each expected tuple. Inspect the validator PID and the final live rows. A healthy database containing the wrong order must still be held.

**Break and repair.** In a disposable copy, change the journal's third order ID to 104 while retaining the amount. Explain why both count and sum still pass. Restore the expected order and rerun. Use `--fail-health` to force a second failure after copying rows into the live transaction. Only the original two rows should remain after rollback. Keep the validator evidence, decision and final row list together.

## red-readiness-90

```sh
python3 labs/projects/recovery.py --pause missed
python3 labs/projects/recovery.py --pause unauthorized
python3 labs/projects/recovery.py --pause released
```

The CLI inserts the stop after replay, then reopens the durable control file between the two role cards. The tests also reproduce the original minute-8 stop before backup. Owner A must record the stop and acknowledge independently. Owner B must confirm the promotion hold and acknowledge before or at the two-minute cutoff. The recorder checks both times and the release actor separately. Only safety may authorize resumption after two timely replies. A fresh round clears prior acknowledgements.

**Break and repair.** Have the coordinator issue the release with two timely acknowledgements. Check that the recorder shows no late owners, no authorization and unchanged live rows. Repeat with safety. Then give the second owner a late response and verify that safety alone cannot release the hold. Record the first missed minute, the responsible owner, and a coordinator-led retest within seven days.

## Scope

The clock advances in synthetic minutes. Backup, concurrent tasks, SQL replay, process creation and rollback actually execute. Stop applies at transaction checkpoints before staging and before validation with promotion. No running operation is interrupted mid-transaction. The temporary files are trusted, the operator is single-user, and subprocess separation establishes an independent check of the fixture only. The exercise does not measure production recovery time or authenticate people.
