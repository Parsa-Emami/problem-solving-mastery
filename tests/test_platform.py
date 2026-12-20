import unittest

from labs.platform.rehearse import run, budget


class PlatformTest(unittest.TestCase):
    def test_probe_sequence(self):
        rows = run("probes")["probes"]["before_during_after"]
        self.assertEqual(rows, [[200, 200, 200], [200, 503, 503], [200, 200, 200]])

    def test_duplicate_and_conflicting_retries(self):
        result = run("retry")["retry"]
        self.assertEqual(result["created_replayed_conflict"], [201, 200, 409])
        self.assertEqual(result["rows"], [["demo-1", "book"]])

    def test_snapshot_recovers_exact_rows(self):
        result = run("restore")["restore"]
        self.assertEqual(result["integrity"], "ok")
        self.assertEqual(result["restored"], result["at_snapshot"])
        self.assertEqual(result["after_snapshot"][1], ["demo-2", "lamp"])
        self.assertGreaterEqual(result["copy_to_verified_read_ms"], 0)

    def test_budget_boundary_and_floor(self):
        self.assertEqual(budget(10000, 10, 999)["remaining"], 0)
        self.assertEqual(budget(10000, 11, 999)["decision"], "hold")
        self.assertEqual(budget(999, 1, 999)["allowed"], 0)
        for invalid in [(0, 0, 999), (1, 2, 999), (10, -1, 999), (100, 2, 1001)]:
            with self.assertRaises(ValueError):
                budget(*invalid)
