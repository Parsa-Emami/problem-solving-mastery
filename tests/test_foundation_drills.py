import itertools
import os
import unittest

from labs.foundations import reference, starter


solutions = starter if os.environ.get("MASTERY_CHECK_STARTER") == "1" else reference


class FoundationDrills(unittest.TestCase):
    def test_windows_use_half_open_boundaries(self):
        self.assertEqual(solutions.peak_overlap(iter([(1, 4), (2, 4), (4, 7), (3, 3)])), 2)
        self.assertEqual(solutions.peak_overlap([(1, 1)]), 0)
        self.assertEqual(solutions.peak_overlap([]), 0)
        with self.assertRaises(ValueError):
            solutions.peak_overlap([(4, 1)])

    def test_windows_match_a_small_pointwise_oracle(self):
        windows = list(itertools.combinations_with_replacement(range(-2, 3), 2))
        for fixture in itertools.combinations_with_replacement(windows, 3):
            expected = max(sum(start <= moment < end for start, end in fixture) for moment in range(-2, 3))
            self.assertEqual(solutions.peak_overlap(iter(fixture)), expected, fixture)

    def test_waves_wait_for_all_prerequisites(self):
        work = {"verify": ["deploy", "logs"], "build": [], "logs": [], "deploy": ["build", "build"]}
        self.assertEqual(solutions.rollout_waves(work), [["build", "logs"], ["deploy"], ["verify"]])
        self.assertEqual(solutions.rollout_waves({}), [])
        with self.assertRaises(ValueError):
            solutions.rollout_waves({"a": ["missing"]})
        with self.assertRaises(ValueError):
            solutions.rollout_waves({"a": ["b"], "b": ["a"], "other": []})
        with self.assertRaises(ValueError):
            solutions.rollout_waves({"self": ["self"]})

    def test_waves_scale_to_a_long_dependency_chain(self):
        work = {str(i): [str(i - 1)] for i in range(1, 1200)}
        work["0"] = []
        self.assertEqual(solutions.rollout_waves(work), [[str(i)] for i in range(1200)])

    def test_segments_match_an_exhaustive_oracle_with_negatives(self):
        for size in range(6):
            for fixture in itertools.product((-2, 0, 1), repeat=size):
                for target in (-2, 0, 3):
                    expected = max(
                        (end - start for start in range(size) for end in range(start + 1, size + 1)
                         if sum(fixture[start:end]) == target),
                        default=0,
                    )
                    self.assertEqual(solutions.longest_streak(iter(fixture), target), expected, (fixture, target))
