"""Exercise the local classifier through its CSV and saved model interface."""

import contextlib
import csv
import io
import json
from pathlib import Path
import tempfile
import unittest

import classifier


class ClassifierProject(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name)
        self.model = self.root / 'model.json'
        self.source = self.root / 'test.csv'
        self.out = self.root / 'reports'
        self.cli('sample', self.root)
        self.cli('train', self.root / 'train.csv', self.model)

    def cli(self, *args):
        with contextlib.redirect_stdout(io.StringIO()), contextlib.redirect_stderr(io.StringIO()):
            classifier.main(list(map(str, args)))

    def evaluate(self, *args):
        self.cli('evaluate', self.model, self.source, self.out, *args)

    def metrics(self, rev=1):
        return json.loads((self.out / f'r{rev:04}/metrics.json').read_text())

    def read(self, path):
        with path.open(encoding='utf-8', newline='') as stream:
            return list(csv.reader(stream))

    def replace(self, rows):
        with self.source.open('w', encoding='utf-8', newline='') as stream:
            csv.writer(stream).writerows(rows)

    def test_ai300__training_and_held_out_inference(self):
        saved = json.loads(self.model.read_text())
        self.assertEqual(saved['documents'], {'billing': 8, 'delivery': 8})
        self.assertEqual(saved['counts']['billing']['factuur'], 3)
        self.assertNotIn('nieuwe', saved['counts']['billing'])
        self.evaluate('--capacity', 2)
        report = self.metrics()
        self.assertTrue(report['promote'])
        self.assertEqual(report['overall']['coverage'], 14 / 16)
        self.assertEqual(report['groups']['sv']['answered'], 7)
        self.assertEqual(report['groups']['nl']['answered'], 7)
        self.assertNotEqual(report['train'], report['test'])
        guesses = self.read(self.out / 'r0001/predictions.csv')
        self.assertEqual(guesses[1][:3], ['test0', 'nl', 'billing'])
        self.assertAlmostEqual(float(guesses[1][3]), 4 / 5)
        self.assertEqual(self.read(self.out / 'r0001/review.csv')[1:], [['test3', 'nl'], ['test11', 'sv']])

    def test_ai300__queue_overflow_blocks_promotion_and_keeps_revision(self):
        self.evaluate('--capacity', 1)
        first = self.metrics()
        self.assertFalse(first['promote'])
        self.assertEqual(first['blockers'], ['review capacity'])
        self.assertEqual(first['overall']['excess'], 1)
        self.evaluate('--threshold', 1)
        self.assertEqual(self.metrics(), first)
        second = self.metrics(2)
        self.assertEqual(second['overall']['deferred'], 16)
        self.assertIsNone(second['overall']['conditional_error'])
        self.assertIn('sv insufficient answers', second['blockers'])
        self.assertFalse(second['promote'])

    def test_ai300__subgroup_errors_block_an_acceptable_average_without_leaking_labels(self):
        self.evaluate()
        rows = self.read(self.source)
        rows[9][-1] = rows[10][-1] = 'delivery'
        self.replace(rows)
        self.evaluate()
        report = self.metrics(2)
        self.assertAlmostEqual(report['overall']['conditional_error'], 2 / 14)
        self.assertAlmostEqual(report['groups']['sv']['conditional_error'], 2 / 7)
        self.assertEqual(report['blockers'], ['sv error limit'])
        self.assertFalse(report['promote'])
        self.assertEqual((self.out / 'r0001/predictions.csv').read_bytes(),
                         (self.out / 'r0002/predictions.csv').read_bytes())

    def test_ai300__training_leakage_rejected_and_missing_group_blocks(self):
        rows = self.read(self.source)
        self.replace([rows[0], ['new', 'nl', 'fout BEDRAG factuur!', 'billing']])
        with self.assertRaises(SystemExit):
            self.evaluate()
        self.assertFalse(self.out.exists())
        self.replace(rows[:9])
        self.evaluate()
        self.assertIn('sv missing train or test coverage', self.metrics()['blockers'])
        self.assertFalse(self.metrics()['promote'])

    def test_ai300__policy_costs_capacity_and_exact_tie(self):
        self.cli('compare', self.root / 'policies.csv', self.out)
        first = self.metrics()
        self.assertEqual(first['feasible'], ['A'])
        self.assertEqual(first['models']['A']['cost'], 82)
        self.assertEqual(first['models']['B']['cost'], 56)
        self.assertEqual(first['models']['B']['excess'], 5)
        self.assertEqual(first['models']['B']['conditional_error'], 2 / 60)
        self.assertIsNone(first['tie_cost'])
        self.cli('compare', self.root / 'policies.csv', self.out, '--cost', 4, '--capacity', 45)
        changed = self.metrics(2)
        self.assertEqual(changed['feasible'], ['A', 'B'])
        self.assertEqual([changed['models'][k]['cost'] for k in 'AB'], [46, 48])
        self.assertEqual(changed['cheapest'], ['A'])
        self.assertEqual(changed['tie_cost'], '30/7')
        self.cli('compare', self.root / 'policies.csv', self.out, '--capacity', 9)
        self.assertEqual(self.metrics(3)['cheapest'], [])
