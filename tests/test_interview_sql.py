import sqlite3
import unittest
from pathlib import Path


class InterviewSqlFixtureTest(unittest.TestCase):
    def setUp(self):
        self.database = sqlite3.connect(":memory:")
        self.addCleanup(self.database.close)
        path = Path(__file__).resolve().parents[1] / "site/data/interview/orders.sql"
        self.database.executescript(path.read_text(encoding="utf-8"))

    def test_fixture_preserves_edge_cases_and_tenant_integrity(self):
        db = self.database
        self.assertEqual(db.execute("PRAGMA foreign_key_check").fetchall(), [])
        with self.assertRaises(sqlite3.IntegrityError):
            db.execute("INSERT INTO orders VALUES (999,2,1,'2026-01-01','pending')")
        self.assertEqual(db.execute("SELECT COUNT(*) FROM orders WHERE tenant_id=4").fetchone()[0], 0)
        self.assertEqual(db.execute("SELECT COUNT(*) FROM payments WHERE order_id=101").fetchone()[0], 2)
        self.assertEqual(db.execute("SELECT COUNT(*) FROM orders WHERE id NOT IN (SELECT order_id FROM order_items)").fetchone()[0], 1)
