"""File and SQLite integration tests for the local assurance project."""

import contextlib
import io
import json
from pathlib import Path
import sqlite3
import tempfile
import unittest

import assurance


class Handoff(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name)
        self.db = self.root / 'ledger.db'
        self.samples = self.root / 'inputs'
        self.command('sample', self.samples)

    def command(self, *args):
        with contextlib.redirect_stdout(io.StringIO()), contextlib.redirect_stderr(io.StringIO()):
            assurance.main(list(map(str, args)))

    def source(self, area, stage='start'):
        return json.loads((self.samples / f'{area}-{stage}.json').read_text())

    def ingest(self, area, rows='start', run=None):
        if isinstance(rows, str):
            path = self.samples / f'{area}-{rows}.json'
        else:
            path = self.root / 'batch.json'
            path.write_text(json.dumps(rows))
        self.command('ingest', self.db, area, run or area, path)

    def snapshot(self, run, rev=1, release=False):
        self.command('report', self.db, run, self.root)
        self.folder = self.root / run / f'r{rev:04}'
        data = json.loads((self.folder / 'internal.json').read_text())
        self.assertEqual(data['revision'], rev)
        self.assertEqual(data['decision'], 'release' if release else 'hold')
        self.assertEqual((self.folder / 'public.txt').exists(), release)
        self.public = (self.folder / 'public.txt').read_text() if release else None
        return data['result']

    def stored(self, query):
        with contextlib.closing(sqlite3.connect(self.db)) as db:
            return db.execute(query).fetchall()

    def test_ceh__inclusive_deadline_and_bounds(self):
        self.ingest('ceh')
        report = self.snapshot('ceh')
        self.assertEqual(report['timely_bounds'], [1, 2, 3])
        self.assertEqual(report['register']['C']['status'], 'unverified')
        self.ingest('ceh', 'change')
        report = self.snapshot('ceh', 2)
        self.assertEqual(report['timely_bounds'], [2, 2, 3])
        self.assertFalse(report['all_timely'])
        self.assertEqual(report['register']['C']['elapsed'], 240)
        self.assertEqual(report['register']['B']['status'], 'late')

    def test_ceh__batch_rollback_and_separate_runs(self):
        good = self.source('ceh')[0]
        self.ingest('ceh', [good], 'first')
        with self.assertRaises(SystemExit):
            self.ingest('ceh', [dict(good, id='B'), dict(good, opened=50)], 'first')
        self.ingest('ceh', run='second')
        with self.assertRaises(SystemExit):
            self.ingest('soc200', run='first')
        self.assertEqual(self.stored('SELECT run,count(*) FROM evidence GROUP BY run ORDER BY run'),
                         [('first', 1), ('second', 3)])
        self.snapshot('first', release=True)
        self.snapshot('second')

    def test_pen200__summary_does_not_expose_exhibits(self):
        self.ingest('pen200')
        items = self.snapshot('pen200')['register']
        self.assertEqual([items[k]['status'] for k in 'ABC'], ['disposal pending', 'restricted', 'preserve'])
        reviewer = (self.folder / 'reviewer.txt').read_text()
        self.assertEqual(len(reviewer.splitlines()), 3)
        self.assertNotIn('assessment', reviewer)
        self.assertNotIn('records', reviewer)

    def test_pen200__release_requires_authority_and_receipt(self):
        self.ingest('pen200')
        change = self.source('pen200', 'change')[0]
        with self.assertRaises(SystemExit):
            self.ingest('pen200', [dict(change, released_by='other')])
        self.ingest('pen200', 'change')
        items = self.snapshot('pen200')['register']
        for key in 'AC':
            self.assertEqual(items[key]['status'], 'overdue pending receipt')
        with self.assertRaises(SystemExit):
            self.ingest('pen200', [dict(self.source('pen200')[2], day=10, hold=None, receipt=8)])
        self.ingest('pen200', [dict(self.source('pen200')[0], day=10, receipt=10)])
        self.assertEqual(self.snapshot('pen200', 2)['register']['A']['status'], 'receipt verified')

    def test_pen210__physical_receipt_is_insufficient(self):
        self.ingest('pen210')
        records = self.snapshot('pen210')['register']
        self.assertEqual(records['A']['blockers'], [])
        self.assertIn('confirm removal from management', records['B']['blockers'])
        self.ingest('pen210', 'change')
        records = self.snapshot('pen210', 2)['register']
        self.assertIn('obtain a fresh complete export', records['B']['blockers'])
        self.assertIn('verify new management assignment', records['C']['blockers'])

    def test_pen210__fresh_export_and_authorized_transfer(self):
        self.ingest('pen210')
        b, c = self.source('pen210', 'change')
        self.ingest('pen210', [dict(b, fresh=True, assignment=None), dict(c, status='transferred', assignment='training')])
        self.snapshot('pen210', release=True)
        self.ingest('pen210', [dict(b, fresh=True, assignment=None, receipt='X')])
        self.assertTrue(self.snapshot('pen210', 2)['register']['B']['blockers'])

    def test_soc200__dedup_and_late_evidence(self):
        self.ingest('soc200')
        report = self.snapshot('soc200', release=True)
        self.assertEqual([report['provisional'], report['corrected']], [2, 3])
        self.assertEqual(report['late'], [['desk', '8']])
        self.assertEqual(len(report['duplicates']), 1)
        self.assertEqual(len(report['history']), 4)
        self.assertNotIn('desk', self.public)

    def test_soc200__hold_until_owner_correction_and_replay(self):
        self.ingest('soc200')
        self.snapshot('soc200', release=True)
        original = self.public
        self.ingest('soc200', 'change')
        self.assertEqual(self.snapshot('soc200', 2)['unresolved'], [['desk', '8']])
        row = dict(self.source('soc200', 'change')[0], observed=13, reason='clock')
        with self.assertRaises(SystemExit):
            self.ingest('soc200', [dict(row, authority='other')])
        self.ingest('soc200', [dict(row, authority='source-owner')])
        resolved = self.snapshot('soc200', 3, True)
        self.assertEqual(resolved['corrected'], 2)
        self.assertEqual(resolved['corrections'][0]['previous'], 4)
        self.assertEqual(self.stored('SELECT through_seq FROM reports ORDER BY revision'), [(4,), (5,), (6,)])
        self.command('export', self.db, 'soc200', 1, self.root / 'copy')
        self.assertEqual((self.root / 'copy/soc200/r0001/public.txt').read_text(), original)
        with self.assertRaises(SystemExit):
            self.command('export', self.db, 'soc200', 1, self.root)

    def test_th200__sampling_and_updated_bounds(self):
        self.ingest('th200')
        result = self.snapshot('th200')
        self.assertEqual(result['precision'], [12, 20])
        self.assertEqual(result['recall_low'], [12, 65])
        self.assertEqual(result['recall_high'], [12, 15])
        self.assertTrue(result['possible_75'])
        self.assertEqual(result['sample'], [r['id'] for r in self.source('th200', 'change')])
        self.ingest('th200', 'change')
        updated = self.snapshot('th200', 2)
        self.assertEqual(updated['recall_low'], [12, 57])
        self.assertEqual(updated['recall_high'], [12, 17])
        self.assertFalse(updated['possible_75'])
        self.assertFalse(set(updated['sample']) & set(result['sample']))

    def test_th200__unknown_alerts_and_unreviewed_silent_records(self):
        row = {'id': 'r', 'alert': True, 'label': 'unknown'}
        with self.assertRaises(SystemExit):
            self.ingest('th200', [row])
        self.ingest('th200', [dict(row, alert=False)])
        self.assertIsNone(self.snapshot('th200')['recall_high'])
        with self.assertRaises(SystemExit):
            self.ingest('th200', [dict(row, id='a', label='relevant')])
        self.ingest('th200', [dict(row, alert=False, label='benign'), dict(row, id='a', label='relevant')], 'other')
        self.snapshot('other', release=True)

    def test_ir200__sanitized_correction_and_private_history(self):
        self.ingest('ir200')
        self.snapshot('ir200', release=True)
        self.assertIn('20 pending orders', self.public)
        self.ingest('ir200', 'change')
        changed = self.snapshot('ir200', 2, True)
        self.assertEqual([item['pending'] for item in changed['order_history']], [20, 12])
        self.assertIn('12 pending orders', self.public)
        self.assertLessEqual(len(self.public.split()), 65)
        for private in ('80', '400', 'duplicate-import', '20 pending', 'refund'):
            self.assertNotIn(private, self.public)
        self.assertIn('payment owner', changed['open_owners'])

    def test_ir200__late_ledger_invalidates_previous_check(self):
        self.ingest('ir200')
        self.ingest('ir200', [dict(kind='checkout', at=14), dict(kind='orders', at=15, pending=0, reason='recount'),
                              dict(kind='reconciled', at=16), dict(kind='payment', at=17)])
        self.assertEqual(self.snapshot('ir200', release=True)['open_owners'], ['checkout owner'])
        self.assertIn('10:30', self.public)
        self.ingest('ir200', [dict(kind='checkout', at=18)])
        self.assertTrue(self.snapshot('ir200', 2, True)['resolved'])
        self.assertNotIn('Next update', self.public)

    def test_detection__false_absent_and_conflicting_schemas(self):
        self.ingest('detection')
        initial = self.snapshot('detection')
        self.assertEqual(initial['unknown'], ['J3'])
        self.assertEqual(initial['reviews'], ['J1', 'J4'])
        self.ingest('detection', 'change')
        changed = self.snapshot('detection', 2)
        self.assertEqual(changed['unknown'], ['J3', 'J5'])
        self.assertEqual(changed['conflicts'], ['J2'])
        self.assertEqual((self.folder / 'reviews.csv').read_text().splitlines(), ['job', 'J1', 'J4'])

    def test_detection__pair_required_before_cutover(self):
        a, b = self.source('detection')[:2]
        self.ingest('detection', [a])
        self.assertFalse(self.snapshot('detection')['cutover'])
        self.ingest('detection', [b])
        self.assertTrue(self.snapshot('detection', 2, True)['cutover'])
        self.ingest('detection', [dict(b, permitted='false')])
        self.assertFalse(self.snapshot('detection', 3)['cutover'])

    def test_social_90__capacity_and_matched_recovery(self):
        self.ingest('social-90')
        rounds = self.snapshot('social-90')['rounds']
        self.assertEqual(rounds['before']['appropriate'], [6, 10])
        self.assertEqual(rounds['after']['appropriate'], [7, 15])
        self.assertEqual(rounds['after']['over_capacity'], 3)
        self.ingest('social-90', 'change')
        latest = self.snapshot('social-90', 2, True)['rounds']['third']
        self.assertEqual(latest['appropriate'], [7, 12])
        self.assertTrue(latest['pass'])

    def test_social_90__all_hits_can_still_exceed_capacity(self):
        cards = self.source('social-90', 'change')
        with self.assertRaises(SystemExit):
            self.ingest('social-90', cards[:-1])
        cards[7]['escalated'] = cards[13]['escalated'] = True
        self.ingest('social-90', cards)
        result = self.snapshot('social-90')['rounds']['third']
        self.assertEqual(result['appropriate'], [8, 14])
        self.assertFalse(result['pass'])
