import json
from pathlib import Path
import tempfile
import unittest

import release as r


class Delivery(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name)
        self.request = r.build(self.root)

    def gate(self, rows, paths):
        return r.promote(self.root, self.request, paths, rows, 18, 1)

    def test_devsecops__real_jobs_and_zero_coverage(self):
        rows = r.reports(self.root, 18, 1)
        path = r.attest(self.root, self.request)
        self.assertEqual([json.loads(l) for l in (self.root/'checks.jsonl').read_text().splitlines()], rows)
        empty = [18,1,'policy',0,{'executed':0,'passed':0}]
        for other in [[], [empty], [[17,*rows[-1][1:]]], [[18,2,*rows[-1][2:]]]]:
            with self.assertRaisesRegex(ValueError, 'checks'):
                self.gate(rows[:2]+other, [path])
        self.assertFalse((self.root/'promoted.tar').exists())
        self.assertTrue(self.gate(rows+[rows[-1]], [path]).is_file())

    def test_devsecops__conflicting_run_and_dependency_drift(self):
        rows = r.reports(self.root, 18, 1)
        bad = [18,1,'policy',1,{'executed':8,'passed':7}]
        for history in [[bad]+rows, rows+[bad]]:
            self.assertEqual(r.blockers(history, 18, 1), {'policy':'conflict'})
        (self.root/'source/requirements.txt').write_text('unexpected-package\n')
        new = r.reports(self.root, 18, 2)
        self.assertEqual(set(r.blockers(rows+new, 18, 2)), {'review','dependency'})

    def test_supply__each_record_verified_as_a_whole(self):
        rows = r.reports(self.root, 18, 1)
        candidates = [r.attest(self.root, {**self.request, k:'other'}, k)
                      for k in ['builder','revision','mode','subject']]
        partial = {k:v for k,v in self.request.items() if k != 'mode'}
        candidates.append(r.attest(self.root, partial, 'partial'))
        with self.assertRaisesRegex(ValueError, 'provenance'):
            self.gate(rows, candidates)
        self.assertFalse((self.root/'promoted.tar').exists())
        candidates.append(r.attest(self.root, self.request))
        self.assertEqual(self.gate(rows, candidates).read_bytes(), (self.root/'build.tar').read_bytes())

    def test_supply__changed_evidence_and_different_archive_cannot_replace_release(self):
        rows = r.reports(self.root, 18, 1)
        path = r.attest(self.root, self.request)
        final = self.gate(rows, [path])
        original = final.read_bytes()
        path.write_bytes(path.read_bytes()+b' ')
        with self.assertRaisesRegex(ValueError, 'provenance'):
            self.gate(rows, [path])
        r.attest(self.root, self.request)
        (self.root/'build.tar').write_bytes(b'wrong archive')
        with self.assertRaisesRegex(ValueError,'request'):
            self.gate(rows, [path])
        self.assertEqual(final.read_bytes(), original)

    def migration(self):
        m = r.Migration(self.root)
        self.addCleanup(m.db.close)
        return m

    def test_principal_90__three_consumers_retire_and_reopen(self):
        m = self.migration()
        m.convert()
        m.prove('A', 1)
        m.prove('B', 2)
        with self.assertRaisesRegex(ValueError,'parity'):
            m.retire(2)
        m.prove('C', 2)
        self.assertEqual(m.read('B', True, 2), ['B'])
        with self.assertRaisesRegex(ValueError,'parity'):
            m.retire(2)
        m.prove('B', 2)
        self.assertEqual(m.retire(2), {'retired':2,'net_q4':8,'break_even':4})
        after = self.migration()
        with self.assertRaises(PermissionError):
            after.read('A', True, 3)
        self.assertEqual(after.read('A', False, 3), 814)

    def test_principal_90__changed_snapshot_and_postponement(self):
        m = self.migration()
        m.convert()
        for name in 'ABC':
            m.prove(name, 2)
        with self.assertRaisesRegex(ValueError,'parity'):
            m.retire(2, start_c=2)
        m.new.write_text(m.new.read_text().replace('705','706'))
        with self.assertRaisesRegex(ValueError,'parity'):
            m.retire(3, start_c=2)
        with self.assertRaisesRegex(ValueError,'mismatch'):
            m.prove('C', 3)
        self.assertTrue(m.enabled())
        m.convert()
        m.prove('C', 3)
        self.assertEqual(m.retire(3, start_c=2), {'retired':3,'net_q4':-4,'break_even':5})

    def test_devsecops__isolates_git_and_preserves_failed_job_evidence(self):
        import os
        from unittest.mock import patch
        parent = self.root/'source'
        previous = r.run('git','rev-parse','HEAD',cwd=parent)
        nested = self.root/'second'
        nested.mkdir()
        env = {'GIT_DIR':str(parent/'.git'), 'GIT_WORK_TREE':str(parent),
               'GIT_INDEX_FILE':str(parent/'.git/index')}
        with patch.dict(os.environ,env):
            r.build(nested)
            self.assertTrue((nested/'source/.git').is_dir())
        self.assertEqual(r.run('git','rev-parse','HEAD',cwd=parent),previous)
        (parent/'orders.csv').write_text('bad,shape\nA,B\n')
        rows = r.reports(self.root,18,1)
        self.assertEqual(rows[2][-1]['error'],'no valid report')
        self.assertIn('policy',r.blockers(rows,18,1))
        self.assertEqual(len((self.root/'checks.jsonl').read_text().splitlines()),3)
