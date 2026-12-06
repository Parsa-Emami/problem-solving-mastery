import unittest

from labs.principal.score import benchmark, drill


class PrincipalLabTests(unittest.TestCase):
    def test_policies_preserve_confirmed_scores(self):
        for policy, fresh, stale, unavailable, database_reads in [
            ("fallback", 20, 0, 0, 8),
            ("stale", 14, 6, 0, 2),
            ("reject", 14, 0, 6, 2),
        ]:
            with self.subTest(policy=policy):
                counts = drill(20, 4, 10, policy)
                self.assertEqual(
                    (counts["fresh"], counts["stale"], counts["unavailable"],
                     counts["database_reads"], counts["confirmed_scores"]),
                    (fresh, stale, unavailable, database_reads, 4),
                )
                self.assertGreaterEqual(counts["p95_us"], 0)

    def test_benchmark_uses_equivalent_inputs(self):
        result = benchmark(10, 20)
        self.assertEqual((result["size"], result["lookups"]), (10, 20))
        self.assertGreaterEqual(result["lookup_us"], 0)
