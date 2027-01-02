import importlib.util
import json
import os
from pathlib import Path
import shutil
import sqlite3
import subprocess
import sys
import unittest
import uuid

LAB = Path(__file__).resolve().parents[1] / 'labs' / 'europe'


class Ledger(unittest.TestCase):
    def test_commerce(self):
        setup, seed, audit, balances = (LAB / 'commerce.sql').read_text().strip().rstrip(';').split(';')
        db = sqlite3.connect(':memory:')
        self.addCleanup(db.close)
        db.execute(setup)
        db.execute(seed)
        db.commit()
        expected = [(1,'EUR',10,-100),(1,'EUR',11,-80),(1,'SEK',12,-30),
                    (2,'EUR',10,90),(2,'EUR',11,70),(2,'SEK',12,30),(3,'EUR',10,10)]
        self.assertEqual(list(db.execute(audit)), [])
        self.assertEqual(list(db.execute(balances)), expected)
        db.execute("UPDATE shop_posting SET currency_code='SEK' WHERE operation_id=10 AND line_no=3")
        self.assertEqual(db.execute('SELECT SUM(units) FROM shop_posting').fetchone(), (0,))
        self.assertEqual(list(db.execute(audit)), [(10,'EUR',-10),(10,'SEK',10)])
        db.rollback()
        self.assertEqual(list(db.execute(balances)), expected)
        with self.assertRaises(sqlite3.IntegrityError):
            db.execute(seed)

    def test_wal_write_conflict_and_stale_snapshot(self):
        for delta in (7, 11):
            with self.subTest(delta=delta):
                result = subprocess.run(
                    [sys.executable, str(LAB / "wal_trace.py"), "--delta", str(delta)],
                    capture_output=True, text=True, check=True, timeout=10,
                )
                report = json.loads(result.stdout)
                self.assertEqual(report.pop("sqlite"), sqlite3.sqlite_version)
                self.assertEqual(report, {
                    "journal_mode": "wal",
                    "initial": 10,
                    "during_write": 10,
                    "competing_writer": "SQLITE_BUSY",
                    "after_commit_same_snapshot": 10,
                    "stale_snapshot": "SQLITE_BUSY_SNAPSHOT",
                    "after_restart": 10 + delta,
                    "final": 11 + delta,
                })

    def test_data_bounds(self):
        result = subprocess.run([sys.executable, 'metrics.py'], cwd=LAB, check=True,
                                text=True, capture_output=True)
        self.assertEqual(json.loads(result.stdout),
                         {"mean_ms": {"Lund": 100, "Gent": 200}, "rejected": 2})
        notebook = json.loads((LAB / 'metrics.ipynb').read_text())
        self.assertEqual(notebook['nbformat'], 4)
        for cell in notebook['cells']:
            if cell['cell_type'] == 'code':
                compile(''.join(cell['source']), 'metrics.ipynb', 'exec')
                self.assertEqual(cell['outputs'], [])

    @unittest.skipUnless(shutil.which("java"), "requires JDK 17+")
    def test_concurrent_ledger(self):
        result = subprocess.run(['java','Booking.java'], cwd=LAB, check=True,
                                text=True, capture_output=True, timeout=40)
        self.assertIn('9 receipts, 9 events, 0 free, 7 new claims', result.stdout)

    def test_reference_and_starter(self):
        for option in ('--reference', '--mine'):
            result = subprocess.run([sys.executable, 'lab.py', option], cwd=LAB,
                                    text=True, capture_output=True)
            if option == '--reference':
                self.assertEqual(result.returncode, 0, result.stderr)
                self.assertIn('ledger verified', result.stdout)
            else:
                # The starter can pass once a learner has completed the queries.
                self.assertTrue('ledger verified' in result.stdout or
                                'AssertionError:' in result.stderr, result.stderr)

    def test_constraints(self):
        spec = importlib.util.spec_from_file_location('ledger', LAB / 'lab.py')
        module = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(module)
        db = module.database()
        self.addCleanup(db.close)
        for invalid in ("INSERT INTO slots VALUES(14,88,2,1)",
                        "UPDATE slots SET remaining=-1 WHERE id=11"):
            with self.assertRaises(module.sqlite3.IntegrityError):
                db.execute(invalid)

    @unittest.skipUnless((os.getenv("GITHUB_ACTIONS")=="true" or os.getenv("MASTERY_COMPOSE")=="1") and shutil.which("docker") and
                         subprocess.run(["docker","info"], capture_output=True).returncode == 0,
                         "requires a running Docker daemon")
    def test_compose(self):
        cmd = ["docker","compose","-p","masterytest"+uuid.uuid4().hex[:10]]
        subprocess.run(cmd+["config","--quiet"], cwd=LAB, check=True)
        self.addCleanup(subprocess.run, cmd+["down","--rmi","local"], cwd=LAB, timeout=60)
        result = subprocess.run(cmd+["up","--build","--exit-code-from","verify"],
                                cwd=LAB, text=True, capture_output=True, timeout=240)
        self.assertEqual(result.returncode, 0, result.stdout+result.stderr)
        self.assertIn('office summary verified',result.stdout+result.stderr)
