# Local service desk

Use Python 3.11 or later from the repository root. All records are invented. Never enter a real credential, address, recipient, or customer record.

```sh
python3 -m unittest discover -s labs/projects -p 'test_desk.py' -v
python3 labs/projects/desk.py
```

Enter one command per line. Use `help` to see commands. The console starts as owner U1. It sends JSON POSTs to an ephemeral HTTP port on 127.0.0.1. The fixture controller alone can advance time, issue synthetic session labels, change data and set the next fault. Use `restart` to reopen the same SQLite file with a new server. Use `quit` and start the script again for a clean exercise. The temporary directory shown at startup and its event file disappear on exit.

## First experiment

Run this sequence in a new desk. Before each request, predict the status, response keys, and whether the idle deadline should move.

```text
ticket {"id":"T1"}
signin U2
ticket {"id":"T1"}
leave-team
time 7
ticket {"id":"T1"}
restart
refresh
view sessions
view events
quit
```

The owner receives three fields. The assigned agent receives four before losing team membership. The final read returns 403 without a ticket. Refresh still shows minute 15 for the idle deadline. Compare the database and the last two events. Neither event contains ticket data.

## Seven repair exercises

Start each exercise from a new desk. Reproduce the failure, explain the violated rule and make the smallest correction in a disposable copy. Run the corresponding tests again. Keep the HTTP status, observable effect and regression test name with your explanation.

### appsec

Repeat the first experiment with U3, U4 and U5. Only U3 gets ID and routingCode for T1. None gets T2. For a failing demonstration, replace the owner's explicit projection with the entire stored row. The exact-response test catches costEstimate and staff fields. Restore the projection and check current membership on every read.

### identity

Run `report`, `verify fresh`, `invalidate`, `fault fail`, then `bind {"enrollment":"E1"}`. Inspect `view factors`, `view notices` and `view audit`. The failed bind must leave Q active, R inactive and one registered-channel notice. Repeat the bind twice. The first succeeds and the second reports a duplicate. Try E2 and expect a conflict. Remove the recovery savepoint rollback in a copy to expose the partial change, then restore it. In a new desk try `verify unavailable` after reporting. Invalidation refers the case to the recovery desk. A new address cannot approve it.

### web200

Set `time 12`, `time 24` and `time 36`, calling `ticket {"id":"T1"}` after each. Check `refresh` at 39 and repeat the ticket request at 40. The absolute deadline wins over the idle deadline of 51. Change the expiry comparison to strict greater-than, observe the equality tests fail and restore inclusive expiry. In separate runs try refresh at 14 followed by a ticket at 15, then logout at 5 followed by a restart and a ticket at 6. Both tickets must return 401.

### web300

Try `ticket {"id":"T1","extra":"PRIVATE_TEST"}`, `banner {"action":"invalid"}`, then `fault exception` followed by another valid ticket. Use `view events`. Expect exactly three records with outcomes ok, invalid and internal_error. Temporarily add a fourth field containing the marker to the event constructor. Then put the marker in the operation field instead. Both experiments must fail. Restore the fixed schema and enumerated values. Verify the failed request left no database changes.

### cloud

Run `banner {"action":"Read"}`, `banner {"action":"Write","value":"busy"}` and `banner {"action":"Delete"}`. The explicit denial blocks Write and the boundary blocks Delete. Run `allow-write` and repeat the write as U1, then as U2. U2 can read the new value but cannot replace it. Omit the identity layer in a copy to reproduce the failure. Reinstate all three checks and explicit-denial precedence.

### agents

Run `fault timeout`, `draft {"job":"J1"}`, `restart`, and the same draft command again. Observe one durable row with `view drafts`. For J2, issue a full draft then `draft {"job":"J2","style":"brief"}`. Expect 409 and an unchanged original. Temporarily ignore the stored-content comparison and check that the conflict test fails. Restore the comparison. Use `view dispatch` to see accepted and denied operations. In a new desk try `lose-note` before a draft. The missing note blocks publication of a partial draft.

### privacy

Run `publish {"fields":["B","total"]}`, restart and request `publish {"fields":["A","BC"]}`. Combining the reports would reveal C as 13 minus 11. The second release is withheld. Try `publish {"fields":["AC"]}` instead and inspect `view published`. The combined value 20 still allows every C from zero through four. Temporarily skip reading publication history, observe the regression, then restore the check within the same transaction as publication.

## Scope

The process serializes HTTP requests. Use it only in a trusted local sandbox. Session labels are predictable classroom IDs. The clock, fresh proof, delivery notices and timeout are fixtures. There is no identity provider, cloud account, email transport or language model. The dispatcher reads a fixed three-note selection per attempt, permits two save attempts per job and has no external actions. The publication guard assumes a single immutable period with A and B each at least five and C below five. It checks exact recovery only. Other datasets, outside knowledge and statistical inference require a separate review.
