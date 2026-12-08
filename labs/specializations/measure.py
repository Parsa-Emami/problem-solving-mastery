"""Score a toy classifier on built-in, synthetic evidence rows. No network or file collection."""
import json

# (case ID, split, ground truth, observed value). None means absent telemetry.
ROWS = (
    ("D01", "train", True, 9), ("D02", "train", True, 5),
    ("D03", "train", False, 6), ("D04", "train", False, 2),
    ("D05", "train", False, None), ("D06", "holdout", True, 8),
    ("D07", "holdout", True, 4), ("D08", "holdout", False, 5),
    ("D09", "holdout", False, 1), ("D10", "holdout", True, None),
)


def score(split: str, threshold: int) -> dict:
    counts = dict(tp=0, fp=0, tn=0, fn=0, missing=0)
    for _case, stage, expected, signal in ROWS:
        if stage != split:
            continue
        if signal is None:
            counts["missing"] += 1
            continue
        observed = signal >= threshold
        counts[("tp" if expected else "fp") if observed else ("fn" if expected else "tn")] += 1
    tp, fp, fn = (counts[key] for key in ("tp", "fp", "fn"))
    return {**counts, "precision": tp / (tp + fp) if tp + fp else None,
            "recall_on_observed": tp / (tp + fn) if tp + fn else None}


if __name__ == "__main__":
    print(json.dumps({stage: {limit: score(stage, limit) for limit in (5, 7)}
                      for stage in ("train", "holdout")}, indent=2))
