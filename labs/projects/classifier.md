# Train a support classifier and budget human review

Use Python 3.11 or later from the repository root. All messages are fictional. The experiment writes a fitted model, individual decisions, a review queue and revisioned metrics. Promotion is a recorded local decision. It never deploys a model or answers a user.

## Fit and evaluate

```sh
tool="$PWD/labs/projects/classifier.py"
work=$(mktemp -d)
python3 "$tool" sample "$work"
python3 "$tool" train "$work/train.csv" "$work/model.json"
python3 "$tool" evaluate "$work/model.json" "$work/test.csv" "$work/scores" --capacity 2
python3 "$tool" evaluate "$work/model.json" "$work/test.csv" "$work/scores" --capacity 1
cat "$work/scores/r0001/review.csv"
cat "$work/scores/r0002/metrics.json"
python3 -m unittest discover -s labs/projects -p 'test_classifier.py'
```

The training and test CSV files each contain 16 Dutch and Swedish messages. Each row has a unique ID, a language group, text and a billing or delivery label. The trainer counts documents per class and occurrences of each word. The saved model records counts, split fingerprints and training IDs. It refuses to overwrite an existing model. Use a new filename for a new training run.

The evaluator case-folds text, keeps Unicode letter sequences and ignores unseen words. For each class it adds the log prior to the sum of log probabilities for known words. Each word receives one smoothing count. A score normalizes the class likelihoods over the candidate labels. Ties, messages with no known words and scores below the threshold go to review. The first held-out row has one known word with three occurrences in billing and zero in delivery. Equal class sizes and smoothing give a score of 4/5 for billing.

The evaluator rejects overlapping IDs and repeated normalized word bags. It scores each message before inspecting the true label. The group is used for evaluation only. Each revision records model and data fingerprints, the active policy, overall metrics, subgroup results and blockers.

## Test the release decision

1. Check `predictions.csv` for a blank prediction on each unfamiliar message. The first run answers 14 of 16 messages. The second run needs two reviews with only one slot, so promotion is blocked.
2. Set `--threshold 1` and inspect the 16-row queue. Error among answered cases is undefined when no case is answered. The minimum answer count blocks promotion.
3. On a copy of the test CSV, change the labels of test8 and test9 to delivery. Keep the text fixed. Compare prediction files. The overall error becomes 2/14 while Swedish error becomes 2/7. The default per-group ceiling of 20 percent blocks promotion. Restore the original labels.
4. Try a reordered training message under a fresh ID. Check that evaluation fails before writing a revision. For a new experiment, collect a genuinely different fictional test set and reserve a separate development split for threshold tuning.

The local minimum of two answered cases per group makes the exercise quick. Before expanding coverage, compare representative sample sizes, abstention rates and error severity across languages. Check confidence calibration on independent data. A tiny classroom test cannot establish deployment safety.

## Compare the original two routing policies

The separate `policies.csv` contains 100 paired decisions on the same labeled cases. Blank predictions represent deferrals. This file reproduces the original policy exercise independently of model training.

```sh
python3 "$tool" compare "$work/policies.csv" "$work/policies"
python3 "$tool" compare "$work/policies.csv" "$work/policies" --capacity 45 --cost 4
cat "$work/policies/r0002/metrics.json"
```

Each error costs the configured amount and each deferred case costs one unit. First exclude queues above capacity, then compare costs.

| Policy | Answered | Errors among answers | Reviews | Cost at 8 | Cost at 4 |
| --- | --- | --- | --- | --- | --- |
| A | 90/100 | 9/90 | 10 | 82 | 46 |
| B | 60/100 | 2/60 | 40 | 56 | 48 |

At 35 slots only A fits. At 45 slots either fits. Solving `9x + 10 = 2x + 40` gives a tie at `30/7` units per error. Try an error cost of five and explain why B now wins. Lower capacity to nine to verify that neither option qualifies.
