"""Worked example for the week-five inventory reconciliation pattern."""

from collections import Counter


def inventory_difference(expected, observed):
    """Return positive missing and surplus counts, ignoring encounter order."""
    expected_counts, observed_counts = Counter(expected), Counter(observed)
    return expected_counts - observed_counts, observed_counts - expected_counts


def join_first(records, lookup):
    """Match (key, value) records to the first lookup value for the same key."""
    first_by_key = {}
    for key, value in lookup:
        first_by_key.setdefault(key, value)
    return [(key, value, first_by_key[key]) for key, value in records if key in first_by_key]
