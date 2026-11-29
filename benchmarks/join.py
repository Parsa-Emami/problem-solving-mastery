"""Compare an indexed join with a sequential reference under fixed input."""

import random
import statistics
import sys
import timeit
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from solutions.python.reconcile import join_first


def scan_join(records, lookup):
    matches = []
    for key, value in records:
        for other, match in lookup:
            if key == other:
                matches.append((key, value, match))
                break
    return matches


def main():
    rng = random.Random(2026)
    for size in (200, 800, 3200):
        records = [(rng.randrange(size), index) for index in range(size)]
        lookup = [(rng.randrange(size), index) for index in range(size)]
        assert join_first(records, lookup) == scan_join(records, lookup)
        reference = statistics.median(timeit.repeat(lambda: scan_join(records, lookup), number=1, repeat=5))
        indexed = statistics.median(timeit.repeat(lambda: join_first(records, lookup), number=1, repeat=5))
        print(f"{size:4}  scan={reference:.6f}s  indexed={indexed:.6f}s  ratio={reference / indexed:.1f}x")


if __name__ == "__main__":
    main()
