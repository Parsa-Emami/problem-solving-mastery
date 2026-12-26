import contextlib
import json
import os
import sqlite3
import tempfile
import unittest

import recovery


OLD = [(101,15), (102,24)]
NEW = [*OLD, (103,11)]


def orders(path):
    with contextlib.closing(sqlite3.connect(path)) as db:
        return db.execute('SELECT * FROM orders ORDER BY id').fetchall()


class RecoveryTests(unittest.TestCase):
    def setUp(self):
        root = tempfile.TemporaryDirectory()
        self.addCleanup(root.cleanup)
        self.root = root.name
        self.drill = recovery.Drill(self.root)

    def evidence(self, actor):
        return [json.loads(row['evidence']) for row in self.drill.evidence() if row['actor'] == actor]

    def test_red_readiness_90__late_ack_blocks_backup_after_restart(self):
        d = self.drill
        d.card('safety', 'stop', 8)
        d.card('owner-a', 'ack', 9)
        self.assertEqual(d.card('owner-b', 'ack', 12), 'late')
        self.assertEqual(d.card('safety', 'release', 12), 'held')
        self.assertEqual(self.evidence('recorder'), [
            {'deadline': 10, 'missing_or_late': ['b'], 'authorized': True}])
        self.assertEqual(recovery.Drill(self.root).stage(), 'held')
        self.assertFalse(d.snapshot.exists())
        self.assertFalse(d.candidate.exists())
        self.assertEqual(orders(d.live), OLD)

    def test_red_readiness_90__timely_retest_requires_independent_safety_release(self):
        d = self.drill
        d.card('safety', 'stop', 8)
        d.card('owner-a', 'ack', 9)
        d.card('owner-b', 'ack', 10)
        self.assertEqual(d.card('coordinator', 'release', 11), 'held')
        self.assertEqual(self.evidence('recorder'), [
            {'deadline': 10, 'missing_or_late': [], 'authorized': False}])
        self.assertEqual(d.stage(), 'held')
        self.assertEqual(d.card('safety', 'release', 11), 'released')
        self.assertEqual(d.stage(), 'staged')
        self.assertEqual(orders(d.candidate), NEW)

    def test_red_readiness_90__fresh_round_drops_old_ack_and_gates_promotion(self):
        d = self.drill
        d.stage()
        d.card('safety', 'stop', 49)
        d.card('owner-a', 'ack', 49)
        d.card('safety', 'stop', 50)
        d.card('owner-b', 'ack', 50)
        self.assertEqual(d.card('owner-b', 'ack', 51), 'duplicate')
        self.assertEqual(d.card('safety', 'release', 51), 'held')
        self.assertEqual(self.evidence('recorder')[-1]['missing_or_late'], ['a'])
        d = recovery.Drill(self.root)
        self.assertEqual(d.finish(51), 'held')
        self.assertEqual(self.evidence('primary'), [])
        self.assertEqual(orders(d.live), OLD)
        d.card('owner-a', 'ack', 52)
        self.assertEqual(d.card('safety', 'release', 52), 'released')
        self.assertEqual(d.finish(52), 'promoted')
        self.assertEqual(orders(d.live), NEW)
        self.assertEqual([row['round'] for row in d.evidence() if row['actor'] == 'owner-a'], [1,2])

    def test_response__backup_restore_replay_and_independent_signoff(self):
        d = self.drill
        self.assertEqual(d.stage(), 'staged')
        self.assertEqual(self.evidence('operator'), [
            {'approval': 5, 'restore': 37, 'preparation': 25, 'replay': 49, 'available': 0}])
        self.assertEqual(orders(d.snapshot), OLD)
        self.assertEqual(orders(d.live), OLD)
        self.assertEqual(orders(d.candidate), NEW)
        self.assertEqual(recovery.Drill(self.root).finish(49), 'promoted')
        proof, = self.evidence('primary')
        self.assertNotEqual(proof.pop('pid'), os.getpid())
        self.assertEqual(proof, {'integrity': 'ok', 'read': True, 'write': True, 'matches': True,
                                 'count': 3, 'sum': 50, 'slack': 3})
        self.assertEqual(d.evidence()[-1]['minute'], 57)
        self.assertEqual(orders(d.live), NEW)
        self.assertEqual(orders(d.candidate), NEW)
        self.assertEqual(orders(d.snapshot), OLD)
        self.assertEqual(d.finish(57), 'held')

    def test_response__late_signoff_misses_objective_even_with_faster_storage(self):
        for fast, ready in [(False,49), (True,39)]:
            with self.subTest(fast=fast), tempfile.TemporaryDirectory() as root:
                d = recovery.Drill(root)
                d.stage(fast, 'late')
                self.assertEqual(d.finish(ready), 'waiting')
                self.assertEqual(d.finish(54), 'waiting')
                self.assertNotIn('validation', [row['event'] for row in d.evidence()])
                self.assertEqual(recovery.Drill(root).finish(55), 'held')
                validation = d.evidence()[-2]
                self.assertEqual((validation['actor'], validation['minute']), ('late',63))
                self.assertEqual(json.loads(validation['evidence'])['slack'], -3)
                self.assertEqual(orders(d.live), OLD)

    def test_response__qualified_alternate_meets_objective_without_speedup(self):
        d = self.drill
        d.stage(validator='alternate')
        self.assertEqual(d.finish(49), 'promoted')
        self.assertEqual(self.evidence('alternate')[0]['slack'], 3)
        self.assertEqual(orders(d.live), NEW)

    def test_response__wrong_rows_with_correct_counts_and_sum_hold_traffic(self):
        d = self.drill
        d.journal.write_text('[[104,11]]')
        d.stage()
        self.assertEqual(d.finish(49), 'held')
        evidence, = self.evidence('primary')
        self.assertEqual((evidence['count'], evidence['sum'], evidence['matches']), (3,50,False))
        self.assertEqual(orders(d.live), OLD)

    def test_response__post_copy_health_failure_rolls_back_durable_rows(self):
        d = self.drill
        d.stage()
        self.assertEqual(d.finish(49, fail_health=True), 'rolled_back')
        self.assertEqual(orders(recovery.Drill(self.root).live), OLD)
        self.assertEqual(orders(d.candidate), NEW)
        self.assertTrue(self.evidence('primary')[0]['matches'])

    def test_response__failed_validator_never_promotes(self):
        d = self.drill
        d.stage()
        d.candidate.unlink()
        self.assertEqual(d.finish(49), 'held')
        self.assertEqual(self.evidence('primary')[0]['status'], 'validator_failed')
        self.assertEqual(orders(d.live), OLD)


if __name__ == '__main__':
    unittest.main()
