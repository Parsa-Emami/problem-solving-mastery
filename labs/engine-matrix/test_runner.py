"""Offline tests of the ledger experiment and transcript checker. No Docker."""
import os
import sqlite3
import unittest
from unittest.mock import patch

import run


def simulate(engine, mutate=lambda query: query):
    # Only the shared fixture and invariant queries run here. SQLite needs
    # explicit BEGIN after COMMIT, including for the Oracle and Db2 variants.
    db = sqlite3.connect(":memory:", isolation_level=None)
    rows = []
    try:
        for statement in run.statements(engine):
            if statement in {"COMMIT", "START TRANSACTION", "BEGIN TRANSACTION"}:
                statement = "BEGIN"
            statement = statement.removesuffix(" ENGINE=InnoDB")
            for row in db.execute(mutate(statement)):
                rows.append(" ".join(map(str, row)))
        return rows
    finally:
        db.close()


class TestRunner(unittest.TestCase):
    def test_invariants(self):
        for engine in run.IMAGES:
            with self.subTest(engine=engine):
                self.assertEqual(simulate(engine), run.EXPECTED)

    def test_no_rollback_detected(self):
        rows = simulate("mariadb", lambda q: "COMMIT" if q == "ROLLBACK" else q)
        self.assertIn("LAB_GLOBAL 0", rows)
        self.assertIn("LAB_AFTER 2", rows)
        with self.assertRaises(ValueError):
            run.verify("mariadb", "LAB_VERSION 11.8.5-MariaDB\n" + "\n".join(rows))

    def test_strict_transcript(self):
        examples = {"mariadb": "11.8.5-MariaDB", "sqlserver": "16.0.4185.3",
                    "db2": "Db2 v12.1.0.0", "oracle": "23.26.1.0.0"}
        for engine, version in examples.items():
            with self.subTest(engine=engine):
                transcript = "\n".join(["LAB_VERSION " + version, *run.EXPECTED])
                self.assertEqual(run.verify(engine, transcript.replace(" ", "\t ")), version)
                for invalid in (transcript.replace(version, "0.0"),
                                transcript.replace("EUR -10\n", "EUR 10\n"),
                                transcript.replace("LAB_END 7", ""),
                                transcript + "\nLAB_END 7"):
                    with self.assertRaises(ValueError):
                        run.verify(engine, invalid)

    @patch.dict(os.environ, {}, clear=True)
    @patch("subprocess.run")
    def test_licensed_images_blocked_before_pull(self, execute):
        for engine in ("sqlserver", "db2"):
            with self.assertRaisesRegex(ValueError, "Blocked before pull"):
                run.run(engine)
        execute.assert_not_called()


if __name__ == "__main__":
    unittest.main()
