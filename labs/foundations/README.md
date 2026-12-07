# Foundation implementation drills

Edit the three functions in [starter.py](starter.py). Run the checks from the repository root with Python 3. They fail against the untouched starter.

```sh
MASTERY_CHECK_STARTER=1 python3 -m unittest discover -s tests -p 'test_foundation_drills.py'
```

| Drill | Evidence | Transfer |
| --- | --- | --- |
| Peak concurrent reservations | A boundary fixture and comparison with the pointwise oracle | Add per-tenant capacities and explain which part of the invariant survives. |
| Dependency waves | A trace through a cycle and a long valid chain | Limit each wave to a fixed worker budget and explain why a valid schedule may be suboptimal. |
| Longest target-sum segment | A negative-value counterexample and exhaustive small oracle | Return the earliest start among ties while retaining linear time. |

Before looking at the [reference implementations](reference.py), write a hypothesis, pass the checks and explain the complexity. Then compare your reasoning with the reference. Record the smallest counterexample you missed and return to the transfer prompt several days later. Checks run locally against synthetic inputs.

These drills connect [Invariant under transfer](https://parsa-emami.github.io/problem-solving-mastery/#exercise/PSM-00-Q16), [Count valid schedules](https://parsa-emami.github.io/problem-solving-mastery/#exercise/PSM-00-Q13), [A contiguous capacity spike](https://parsa-emami.github.io/problem-solving-mastery/#exercise/PSM-00-Q09) and [Principal algorithmic reasoning](https://parsa-emami.github.io/problem-solving-mastery/#exercise/PSM90-REASONING-02).
