"""Compare these solutions with your tested reasoning after an independent try."""

from collections import Counter


def peak_overlap(windows):
    changes = Counter()
    for start, end in windows:
        if end < start:
            raise ValueError("End before start")
        if start != end:
            changes[start] += 1
            changes[end] -= 1

    running = peak = 0
    for moment in sorted(changes):
        running += changes[moment]
        peak = max(peak, running)
    return peak


def rollout_waves(dependencies):
    dependents = {name: [] for name in dependencies}
    remaining = {}
    for task, prerequisites in dependencies.items():
        required = set(prerequisites)
        remaining[task] = len(required)
        for name in required:
            if name not in dependents:
                raise ValueError(f"Unknown prerequisite: {name}")
            dependents[name].append(task)

    ready = sorted(task for task, count in remaining.items() if count == 0)
    waves = []
    processed = 0
    while ready:
        waves.append(ready)
        processed += len(ready)
        following = []
        for task in ready:
            for dependent in dependents[task]:
                remaining[dependent] -= 1
                if remaining[dependent] == 0:
                    following.append(dependent)
        ready = sorted(following)
    if processed != len(dependencies):
        raise ValueError("Dependency cycle")
    return waves


def longest_streak(values, target):
    earliest = {0: 0}
    prefix = best = 0
    for index, value in enumerate(values, start=1):
        prefix += value
        left = earliest.get(prefix - target)
        if left is not None:
            best = max(best, index - left)
        earliest.setdefault(prefix, index)
    return best
