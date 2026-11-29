from itertools import product
from unittest import TestCase

from solutions.python.reconcile import inventory_difference, join_first


class ReconcileTests(TestCase):
    def test_multiplicity_differences(self):
        self.assertEqual(inventory_difference(["a", "a", "b"], ["a", "c"]), ({"a": 1, "b": 1}, {"c": 1}))

    def test_empty_lists(self):
        self.assertEqual(inventory_difference([], []), ({}, {}))

    def test_join_matches_a_separate_oracle(self):
        sequences = [
            list(enumerate(keys))
            for keys in product("abc", repeat=3)
        ]
        for records, lookup in product(sequences, repeat=2):
            by_key = [(key, index) for index, key in records]
            choices = [(key, index) for index, key in lookup]
            oracle = [
                (key, value, next(other for candidate, other in choices if key == candidate))
                for key, value in by_key
                if any(key == candidate for candidate, _ in choices)
            ]
            self.assertEqual(join_first(by_key, choices), oracle)
