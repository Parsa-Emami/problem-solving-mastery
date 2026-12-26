"""Final acceptance scenarios against the executable projects and their on-disk artifacts."""

import contextlib
import csv
import io
import json
from math import comb
from pathlib import Path
import sqlite3
import subprocess
import tempfile
import unittest

import assurance
import classifier
import recovery


STREAM = Path(__file__).resolve().parents[1] / 'projects' / 'stream.mjs'


class AssuranceFinals(unittest.TestCase):
    def setUp(self):
        self.root = Path(self.enterContext(tempfile.TemporaryDirectory()))
        self.db = self.root / 'evidence.sqlite'
        self.reports = self.root / 'reports'

    def cli(self, program, *args):
        with contextlib.redirect_stdout(io.StringIO()), contextlib.redirect_stderr(io.StringIO()):
            program.main(list(map(str, args)))

    def ingest(self, area, rows, run='batch'):
        source = self.root / 'evidence.json'
        source.write_text(json.dumps(rows), encoding='utf-8')
        self.cli(assurance, 'ingest', self.db, area, run, source)

    def snapshot(self, revision, release=False, run='batch'):
        self.cli(assurance, 'report', self.db, run, self.reports)
        folder = self.reports / run / f'r{revision:04}'
        report = json.loads((folder / 'internal.json').read_text(encoding='utf-8'))
        self.assertEqual(report['decision'], 'release' if release else 'hold')
        self.assertEqual((folder / 'public.txt').exists(), release)
        return folder, report['result']

    def test_ceh__disputed_rewrite_rolls_back_other_confirmation(self):
        a = dict(id='west', owner='lead1', opened=120, closed=150, confirmed=160)
        b = dict(id='east', owner='lead2', opened=220, closed=226, confirmed=None)
        self.ingest('ceh', [a, b])
        _, initial = self.snapshot(1)
        self.assertEqual(initial['timely_bounds'], [1, 2, 2])
        confirmed = dict(b, confirmed=460)
        with self.assertRaises(SystemExit):
            self.ingest('ceh', [confirmed, dict(a, confirmed=152)])
        with contextlib.closing(sqlite3.connect(self.db)) as ledger:
            self.assertEqual(ledger.execute('SELECT count(*) FROM evidence').fetchone()[0], 2)
        self.assertEqual(self.snapshot(2)[1], initial)
        self.ingest('ceh', [confirmed, confirmed])
        _, revised = self.snapshot(3, True)
        self.assertEqual(revised['timely_bounds'], [2, 2, 2])
        self.assertEqual(revised['register']['east']['elapsed'], 240)

    def test_pen200__second_hold_resets_receipt_floor(self):
        item = dict(id='EX42', custodian='keeper', purpose='appeal', scope=True, expiry=6,
                    day=5, hold='first', receipt=None)
        released = dict(item, day=8, hold=None, released_by='first')
        self.ingest('pen200', [item, released, dict(item, day=9, hold='second')])
        _, held = self.snapshot(1)
        self.assertEqual(held['register']['EX42']['status'], 'preserve')
        self.ingest('pen200', [dict(released, day=12, released_by='second')])
        with self.assertRaises(SystemExit):
            self.ingest('pen200', [dict(item, day=13, hold=None, receipt=11)])
        _, pending = self.snapshot(2)
        self.assertEqual(pending['register']['EX42']['disposal_floor'], 12)
        self.assertEqual(pending['register']['EX42']['status'], 'overdue pending receipt')
        self.ingest('pen200', [dict(item, day=13, hold=None, receipt=12)])
        folder, closed = self.snapshot(3)
        self.assertEqual(closed['register']['EX42']['status'], 'receipt verified')
        summary = (folder / 'reviewer.txt').read_text()
        self.assertEqual(len(summary.splitlines()), 3)
        self.assertNotRegex(summary, r'EX42|keeper|appeal|second')

    def test_pen210__signed_transfer_with_disposal_and_incomplete_retirement(self):
        transfer = dict(id='T', status='transferred', destination='lab', handover='lab',
                        receipt='T', assignment='lab', fresh=True, complete=True)
        retired = dict(id='R', status='retired', destination=None, handover=None,
                       receipt='R', assignment=None, fresh=True, complete=False)
        self.ingest('pen210', [transfer, retired])
        _, initial = self.snapshot(1)
        self.assertEqual(initial['register']['T']['blockers'], ['reconcile custody with signed handover'])
        self.assertEqual(initial['register']['R']['blockers'], ['obtain a fresh complete export'])
        self.ingest('pen210', [dict(transfer, receipt=None)])
        _, partial = self.snapshot(2)
        self.assertIsNone(partial['register']['T']['follow_up'])
        self.assertIn('next shift', partial['register']['R']['follow_up'])
        self.ingest('pen210', [dict(retired, complete=True)])
        _, done = self.snapshot(3, True)
        self.assertEqual([row['blockers'] for row in done['register'].values()], [[], []])

    def test_soc200__offsetting_corrections_still_need_both_source_decisions(self):
        a = dict(id='X', service='alpha', event=5, observed=6)
        b = dict(id='X', service='beta', event=4, observed=7)
        self.ingest('soc200', [a])
        self.assertIsNone(self.snapshot(1)[1]['provisional'])
        self.ingest('soc200', [b])
        original, first = self.snapshot(2, True)
        self.assertEqual(first['provisional'], 1)
        before = (original / 'public.txt').read_bytes()
        self.ingest('soc200', [dict(a, event=3, observed=8), dict(b, event=5, observed=9)])
        _, disputed = self.snapshot(3)
        self.assertEqual(disputed['unresolved'], [['alpha', 'X'], ['beta', 'X']])
        fix = dict(authority='source-owner', reason='clock')
        self.ingest('soc200', [dict(b, event=5, observed=10, **fix)])
        _, partial = self.snapshot(4)
        self.assertEqual(partial['corrected'], 0)
        self.assertEqual(partial['unresolved'], [['alpha', 'X']])
        with self.assertRaises(SystemExit):
            self.ingest('soc200', [dict(a, event=1, observed=11, **fix)])
        self.ingest('soc200', [dict(a, event=3, observed=11, **fix)])
        latest, corrected = self.snapshot(5, True)
        self.assertEqual([r['previous'] for r in corrected['corrections']], [4, 5])
        self.assertEqual(corrected['corrected'], 1)
        self.assertEqual(len(corrected['history']), 6)
        for folder in (original, latest):
            self.assertEqual((folder / 'public.txt').read_bytes(), before)

    def test_th200__exact_floor_with_residual_unknowns_and_immutable_hits(self):
        hits = [dict(id=f'H{i}', alert=True, label='relevant') for i in range(6)]
        silent = [dict(id=f'S{i}', alert=False, label='unknown') for i in range(3)]
        self.ingest('th200', hits + silent)
        _, before = self.snapshot(1)
        self.assertEqual(before['recall_low'], [6, 9])
        self.assertTrue(before['possible_75'])
        reviewed = dict(silent[0], label='benign')
        with self.assertRaises(SystemExit):
            self.ingest('th200', [reviewed, dict(hits[0], label='benign')])
        self.assertEqual(self.snapshot(2)[1], before)
        self.ingest('th200', [reviewed])
        _, proven = self.snapshot(3, True)
        self.assertEqual(proven['recall_low'], [6, 8])
        self.assertEqual(proven['recall_high'], [6, 6])
        self.assertCountEqual(proven['sample'], ['S1', 'S2'])

    def test_ir200__reopen_after_published_closure_and_correct_backdated_check(self):
        def approvals(start):
            return [dict(kind=kind, at=start + i) for i, kind in enumerate(('checkout', 'payment', 'reconciled'))]

        clear = dict(kind='orders', at=8, pending=0, reason='matched')
        self.ingest('ir200', [dict(kind='dashboard', at=0, failed=17, attempts=201), clear, *approvals(9)])
        old, initial = self.snapshot(1, True)
        self.assertTrue(initial['resolved'])
        closure = (old / 'public.txt').read_text()
        self.ingest('ir200', [dict(clear, at=16, pending=3, reason='new-import')])
        with self.assertRaises(SystemExit):
            self.ingest('ir200', [dict(kind='payment', at=14)])
        folder, open_case = self.snapshot(2, True)
        self.assertEqual(open_case['verified'], {})
        self.assertCountEqual(open_case['open_owners'], ['ledger owner', 'checkout owner', 'payment owner'])
        update = (folder / 'public.txt').read_text()
        self.assertIn('3 pending orders', update)
        self.assertIn('10:30', update)
        self.assertLessEqual(len(update.split()), 65)
        self.assertNotRegex(update, r'new-import|201|Checkout is working')
        self.ingest('ir200', [dict(clear, at=20), *approvals(21)])
        _, final = self.snapshot(3, True)
        self.assertTrue(final['resolved'])
        self.assertEqual([r['pending'] for r in final['order_history']], [0, 3, 0])
        self.assertEqual((old / 'public.txt').read_text(), closure)

    def test_detection__mixed_fields_and_numeric_booleans_cannot_qualify(self):
        good = [dict(job='A', schema='v1', decision='deny'), dict(job='A', schema='v2', permitted=False)]
        b = [dict(job='B', schema='v1', decision='deny'), dict(job='B', schema='v2', permitted=False)]
        c = [dict(job='C', schema='v1', decision='allow'), dict(job='C', schema='v2', permitted=True)]
        self.ingest('detection', [*good, b[0], dict(b[1], permitted=0), dict(c[0], permitted=True), c[1]])
        folder, rejected = self.snapshot(1)
        self.assertEqual(rejected['unknown'], ['B', 'C'])
        self.assertFalse(rejected['cutover'])
        self.assertEqual((folder / 'reviews.csv').read_text().splitlines(), ['job', 'A'])
        self.ingest('detection', [*good, *c, *b, b[1]], run='fixed')
        fixed, result = self.snapshot(1, True, run='fixed')
        self.assertTrue(result['cutover'])
        self.assertEqual((fixed / 'reviews.csv').read_text().splitlines(), ['job', 'A', 'B'])
        self.assertEqual(self.snapshot(2)[1], rejected)

    def test_social_90__silence_has_no_precision_and_duplicate_deck_cannot_supersede(self):
        def round_rows(name, hits, extra=0):
            return [dict(round=name, card=f'card{i}', relevant=i < 8, escalated=i < hits or 8 <= i < 8 + extra)
                    for i in range(20)]

        self.ingest('social-90', round_rows('quiet', 0))
        _, initial = self.snapshot(1)
        self.assertIsNone(initial['rounds']['quiet']['appropriate'])
        self.assertEqual(initial['rounds']['quiet']['missed'], 8)
        self.ingest('social-90', round_rows('selective', 6))
        _, second = self.snapshot(2)
        self.assertEqual(second['rounds']['selective']['appropriate'], [6, 6])
        improved = round_rows('coached', 7, 2)
        with self.assertRaises(SystemExit):
            self.ingest('social-90', improved[:-1] + [improved[-2]])
        self.assertEqual(self.snapshot(3)[1], second)
        self.ingest('social-90', improved)
        _, latest = self.snapshot(4, True)
        self.assertEqual(latest['rounds']['coached']['appropriate'], [7, 9])
        self.assertEqual(latest['rounds']['coached']['missed'], 1)

    def test_ai300__equal_scores_and_unknown_words_consume_distinct_review_slots(self):
        train, test = self.root / 'train.csv', self.root / 'test.csv'
        model = self.root / 'model.json'
        header = 'id,group,text,label\n'
        train.write_text(header + 'a,nl,rood rood jas,warm\nb,nl,blauw blauw trui,cool\n'
                         'c,sv,röd röd jacka,warm\nd,sv,blå blå tröja,cool\n', encoding='utf-8')
        test.write_text(header + 'e,nl,rood licht,warm\nf,nl,blauw donker,cool\ng,nl,rood blauw,cool\n'
                        'h,sv,röd ljus,warm\ni,sv,blå mörk,cool\nj,sv,okänd,warm\n', encoding='utf-8')
        self.cli(classifier, 'train', train, model)
        for revision, slots in enumerate((2, 1), start=1):
            self.cli(classifier, 'evaluate', model, test, self.reports, '--capacity', slots, '--threshold', 0.5)
            folder = self.reports / f'r{revision:04}'
            data = json.loads((folder / 'metrics.json').read_text())
            self.assertEqual(data['overall']['answered'], 4)
            self.assertEqual(data['overall']['wrong'], 0)
            self.assertEqual([data['groups'][g]['answered'] for g in ('nl', 'sv')], [2, 2])
            self.assertEqual(data['promote'], slots == 2)
            self.assertEqual(data['blockers'], [] if slots == 2 else ['review capacity'])
            with (folder / 'predictions.csv').open(newline='') as stream:
                confidence = {r['id']: r['confidence'] for r in csv.DictReader(stream) if not r['predicted']}
            self.assertEqual(confidence, {'g': '0.5', 'j': ''})
            self.assertEqual((folder / 'review.csv').read_text().splitlines(), ['id,group', 'g,nl', 'j,sv'])

    def orders(self, path):
        with contextlib.closing(sqlite3.connect(path)) as db:
            return db.execute('SELECT id, amount FROM orders ORDER BY id').fetchall()

    def test_response__rollback_revalidation_exhausts_last_minute_of_slack(self):
        original = [(101, 15), (102, 24)]
        restored = [*original, (103, 11)]
        for start, expected in [(52, 'promoted'), (53, 'held')]:
            with self.subTest(start=start):
                folder = self.root / str(start)
                folder.mkdir()
                drill = recovery.Drill(folder)
                self.assertEqual(drill.stage(fast=True), 'staged')
                self.assertEqual(drill.finish(39, fail_health=True), 'rolled_back')
                reopened = recovery.Drill(folder)
                self.assertEqual(self.orders(reopened.live), original)
                self.assertEqual(self.orders(reopened.candidate), restored)
                self.assertEqual(reopened.finish(start), expected)
                proofs = [r for r in reopened.evidence() if r['event'] == 'validation']
                self.assertEqual([r['minute'] for r in proofs], [47, start + 8])
                self.assertEqual(json.loads(proofs[-1]['evidence'])['slack'], 52 - start)
                self.assertEqual(self.orders(reopened.live), restored if start == 52 else original)
                self.assertEqual(self.orders(reopened.snapshot), original)

    def test_red_readiness_90__timely_acknowledgements_cannot_extend_recovery_deadline(self):
        drill = recovery.Drill(self.root)
        self.assertEqual(drill.stage(), 'staged')
        self.assertEqual(drill.card('safety', 'stop', 49), 'paused')
        self.assertEqual(drill.card('owner-b', 'ack', 50), 'ack')
        self.assertEqual(drill.card('owner-a', 'ack', 51), 'ack')
        self.assertEqual(drill.card('coordinator', 'release', 51), 'held')
        self.assertEqual(drill.finish(51), 'held')
        self.assertNotIn('validation', [r['event'] for r in drill.evidence()])
        reopened = recovery.Drill(self.root)
        self.assertEqual(reopened.card('safety', 'release', 53), 'released')
        self.assertEqual(reopened.finish(53), 'held')
        records = [json.loads(r['evidence']) for r in reopened.evidence() if r['actor'] == 'recorder']
        self.assertEqual([r['authorized'] for r in records], [False, True])
        self.assertEqual([r['missing_or_late'] for r in records], [[], []])
        self.assertEqual(reopened.evidence()[-1]['minute'], 61)
        self.assertEqual(self.orders(reopened.live), [(101, 15), (102, 24)])

    def publish(self, mode, payload, *options, reject=False, alias=False):
        source, target = self.root / 'feed', self.root / 'publication'
        source.write_bytes(payload)
        if alias:
            target = self.root / 'linked-feed'
            target.hardlink_to(source)
        before = target.read_bytes() if target.exists() else None
        result = subprocess.run(['node', STREAM, mode, source, target, *map(str, options)],
                                capture_output=True, timeout=15, cwd=self.root)
        self.assertEqual(source.read_bytes(), payload)
        self.assertEqual(list(self.root.glob('.report-*')), [])
        if reject:
            self.assertNotEqual(result.returncode, 0)
            self.assertTrue(result.stderr)
            self.assertEqual(target.read_bytes(), before)
            return
        self.assertEqual(result.returncode, 0, result.stderr)
        return json.loads(target.read_bytes())

    def test_node__valid_replacement_character_survives_but_damage_and_aliases_fail(self):
        data = '�!\r\n\n🧵\nö'.encode()
        for size in [1, 3, 7]:
            self.assertEqual(self.publish('lines', data, '--limit', 4, '--chunk', size), ['�!', '', '🧵', 'ö'])
        self.publish('lines', data[:-1], '--limit', 4, '--chunk', 1, reject=True)
        self.publish('lines', data, '--limit', 4, reject=True, alias=True)
        self.assertEqual(json.loads((self.root / 'publication').read_bytes()), ['�!', '', '🧵', 'ö'])

    def test_interview_90__local_winners_omit_the_global_winner(self):
        left = b'west\nmid\nwest\nwest\nmid\n'
        right = b'east\neast\nmid\nmid\neast\n'
        self.assertEqual(self.publish('labels', left, '--k', 1)[0]['label'], 'west')
        self.assertEqual(self.publish('labels', right, '--k', 1)[0]['label'], 'east')
        combined = self.publish('labels', left + right, '--k', 2, '--chunk', 3)
        self.assertEqual(combined, [{'label': 'mid', 'count': 4, 'first': 1},
                                    {'label': 'west', 'count': 3, 'first': 0}])
        self.publish('labels', left + right + b'oversized', '--limit', 4, '--k', 2, reject=True)
        reversed_order = self.publish('labels', right + left, '--k', 2, '--chunk', 7)
        self.assertEqual(reversed_order, [{'label': 'mid', 'count': 4, 'first': 2},
                                          {'label': 'east', 'count': 3, 'first': 0}])

    def test_mastery_24__rectangular_checkpoint_oracle_and_atomic_invalid_cost(self):
        # Every path crosses the barrier once. Its prefix and suffix are independent.
        height, width, wall, opening = 36, 42, 17, 21
        grid = [[0] * width for _ in range(height)]
        grid[wall] = [None] * width
        grid[wall][opening] = 7
        transpose = list(zip(*grid))
        prefix = comb(wall - 1 + opening, opening)
        down, right = height - wall - 2, width - opening - 1
        suffix = comb(down + right, right)
        self.assertGreater(prefix * suffix, 2 ** 53)
        expected = {'cost': '7', 'count': str(prefix * suffix)}
        sealed = [*grid[:wall], [None] * width, *grid[wall + 1:]]
        data = '\n\n'.join('\n'.join(json.dumps(row) for row in board)
                             for board in (grid, transpose, sealed)).encode()
        self.assertEqual(self.publish('grid', data, '--chunk', 17),
                         [expected, expected, {'cost': None, 'count': '0'}])
        self.publish('grid', data + b'\n\n[7.000000000000000001]', '--chunk', 31, reject=True)
