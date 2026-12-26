"""Independent references for the evolving window contract. Python standard library."""
from collections import Counter, deque
from itertools import accumulate, product


def reference(values, target):
    sums = list(accumulate(values, initial=0))
    lengths = [j - i for j in range(1, len(sums)) for i in range(j)
               if sums[j] - sums[i] >= target]
    return min(lengths, default=0)


def shortest(values, target):
    queue = deque()
    best = len(values) + 1
    for j, current in enumerate(accumulate(values, initial=0)):
        while queue and current - queue[0][1] >= target:
            best = min(best, j - queue.popleft()[0])
        while queue and current <= queue[-1][1]:
            queue.pop()
        queue.append((j, current))
    return best if best <= len(values) else 0


def zero_count(values):
    prior = Counter({0: 1})
    matches = 0
    for total in accumulate(values):
        matches += prior[total]
        prior[total] += 1
    return matches


def check():
    count = 0
    for alphabet in ((0, 1, 3), (-1, 0, 5)):
        for length in range(7):
            for values in product(alphabet, repeat=length):
                if shortest(values, 5) != reference(values, 5):
                    raise AssertionError(values)
                expected = sum(sum(values[i:j]) == 0 for j in range(1, length+1) for i in range(j))
                if zero_count(values) != expected:
                    raise AssertionError(values)
                count += 1
    print(count, "input cases verified")


if __name__ == "__main__":
    check()
