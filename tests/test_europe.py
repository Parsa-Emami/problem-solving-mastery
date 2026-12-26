import os
import importlib.util
from pathlib import Path
import shutil
import subprocess
import sys
import unittest
import uuid

LAB = Path(__file__).resolve().parents[1] / 'labs' / 'europe'


class Ledger(unittest.TestCase):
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
