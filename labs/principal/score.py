"""A local fixture for delivery, score durability, and cache failures."""
import argparse
import heapq
import json
import sqlite3
from itertools import cycle
from statistics import median
from time import perf_counter_ns


def leaderboard(db):
    return list(db.execute(
        "SELECT player, SUM(points) FROM scores GROUP BY player "
        "ORDER BY SUM(points) DESC, player LIMIT 3"
    ))


def drill(reads, failure_at, recover_at, policy):
    db = sqlite3.connect(":memory:")
    try:
        db.execute("CREATE TABLE scores (event INTEGER PRIMARY KEY, player TEXT, points INTEGER)")
        deliveries = [(1, "ada", 10), (3, "lin", 4), (1, "ada", 10), (2, "pat", 7)]
        for event in deliveries:
            db.execute("INSERT OR IGNORE INTO scores VALUES (?, ?, ?)", event)
        db.commit()
        assert db.execute("SELECT COUNT(*), SUM(points) FROM scores").fetchone() == (3, 21)

        cached = leaderboard(db)
        updated = False
        outcomes = {"fresh": 0, "stale": 0, "unavailable": 0, "database_reads": 1}
        timings = []
        for read in range(reads):
            started = perf_counter_ns()
            offline = failure_at <= read < recover_at
            if offline and not updated:
                db.execute("INSERT INTO scores VALUES (4, 'lin', 20)")
                db.commit()
                updated = True
            if read == recover_at:
                cached = leaderboard(db)
                outcomes["database_reads"] += 1
            if offline and policy == "reject":
                outcomes["unavailable"] += 1
            elif offline and policy == "stale":
                outcomes["stale"] += 1
            else:
                if offline:
                    leaderboard(db)
                    outcomes["database_reads"] += 1
                outcomes["fresh"] += 1
            timings.append((perf_counter_ns() - started) / 1000)
        outcomes["confirmed_scores"] = db.execute("SELECT COUNT(*) FROM scores").fetchone()[0]
        outcomes["median_us"] = round(median(timings), 2)
        outcomes["p95_us"] = round(heapq.nsmallest((95 * reads + 99) // 100, timings)[-1], 2)
        return outcomes
    finally:
        db.close()


def benchmark(size, lookups):
    scores = list(enumerate(range(size)))
    keys = [value for _, value in zip(range(lookups), cycle(range(size - 1, -1, -1)))]
    started = perf_counter_ns()
    scan = [next(points for player, points in scores if player == key) for key in keys]
    scan_us = (perf_counter_ns() - started) / 1000
    started = perf_counter_ns()
    index = dict(scores)
    build_us = (perf_counter_ns() - started) / 1000
    started = perf_counter_ns()
    indexed = [index[key] for key in keys]
    lookup_us = (perf_counter_ns() - started) / 1000
    assert scan == indexed == keys
    return {"size": size, "lookups": lookups, "scan_us": scan_us, "build_us": build_us, "lookup_us": lookup_us}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--reads", type=int, default=200)
    parser.add_argument("--policy", choices=["fallback", "stale", "reject"], default="fallback")
    parser.add_argument("--benchmark", type=int, metavar="SIZE")
    args = parser.parse_args()
    if not 5 <= args.reads <= 100_000 or args.benchmark is not None and not 1 <= args.benchmark <= 20_000:
        parser.error("Use 5–100,000 reads and at most 20,000 benchmark rows.")
    if args.benchmark:
        result = benchmark(args.benchmark, min(args.reads, 500))
    else:
        result = drill(args.reads, args.reads // 5, 3 * args.reads // 5, args.policy)
    print(json.dumps(result, sort_keys=True))


if __name__ == "__main__":
    main()
