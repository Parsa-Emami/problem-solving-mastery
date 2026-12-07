"""Implement each contract, then run the foundation drill tests."""


def peak_overlap(windows):
    """Return peak concurrency for half-open [start, end) integer windows.

    Empty windows consume no capacity. Raise ValueError when an end is
    before its start. The input can be a single-use iterable.
    """
    raise NotImplementedError


def rollout_waves(dependencies):
    """Return sorted waves of tasks, with prerequisites in earlier waves.

    Each mapping key names a task. Raise ValueError for a missing task or
    a dependency cycle. A duplicated dependency has the same effect as one.
    """
    raise NotImplementedError


def longest_streak(values, target):
    """Return the length of the longest contiguous segment summing to target.

    Values and the target can be negative. Return 0 if no segment qualifies.
    The input can be a single-use iterable.
    """
    raise NotImplementedError
