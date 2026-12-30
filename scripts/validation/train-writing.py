"""Offline development. Do not supply examiner scores, prompt IDs or text as predictors."""
import csv
import hashlib
import io
import json
from pathlib import Path
import re
import subprocess
import sys
import zipfile

import numpy as np
from sklearn.ensemble import GradientBoostingRegressor
from sklearn.model_selection import GroupKFold
from sklearn.preprocessing import StandardScaler
from sklearn.svm import LinearSVR

root = Path(__file__).resolve().parents[2]
if len(sys.argv) != 3:
    raise SystemExit("Usage: python3 scripts/validation/train-writing.py DATASET.zip OFFICIAL_DIR")
archive = Path(sys.argv[1])
if hashlib.sha256(archive.read_bytes()).hexdigest() != "2da87a418ae21f7386030615341c465a80bafe12f6f88bdf65d7cc0568922de0":
    raise ValueError("Review the changed development archive first")
with zipfile.ZipFile(archive) as z:
    data = list(csv.DictReader(io.TextIOWrapper(z.open('ielts_writing_dataset.csv'), encoding='utf8')))


def tokens(text):
    return re.findall('[a-z0-9]+', text.lower())


def shingles(text, width):
    seq = tokens(text)
    return set(zip(*(seq[i:] for i in range(width))))


# Only the original alternating reports and essays. The later mixed-source
# block contains teacher commentary and even verdicts inside answer fields.
paired = data[:1284]
if len(paired) != 1284 or any(int(r['Task_Type']) != i % 2 + 1 for i, r in enumerate(paired)):
    raise ValueError('Check development source boundaries')
contamination = re.compile(r'https?://|www\.|\bielts\b|\bband[ :]*\d|examiner|teacher.s comment', re.I)
clean = [r for r in paired if not contamination.search(r['Essay']) and not r['Examiner_Commen'].strip()]

# Deduplicate before folds. Discard shorter near copies irrespective of their score.
unique, grams, seen = [], [], set()
for row in sorted(clean, key=lambda r: -len(tokens(r['Essay']))):
    key = tuple(tokens(row['Essay']))
    if not key or key in seen:
        continue
    seen.add(key)
    gram = shingles(row['Essay'], 6)
    if not gram or any(len(g & gram) >= 0.65 * len(gram) for g in grams):
        continue
    grams.append(gram)
    unique.append(row)
inputs = [dict(answer=r['Essay'], prompt=r['Question'], task=int(r['Task_Type'])) for r in unique]
features = json.loads(subprocess.check_output(
    ['node', root/'scripts/validation/writing-features.mjs', Path(sys.argv[2]).resolve()],
    input=json.dumps(inputs).encode()))
eligible = [(r, f) for r, f in zip(unique, features, strict=True) if f is not None]
x = np.asarray([f for _, f in eligible])
y = np.asarray([float(r['Overall']) for r, _ in eligible])
if x.shape != (786, 47) or not np.isfinite(x).all() or not np.isin(y, np.arange(0, 9.5, .5)).all():
    raise ValueError("Unexpected features or labels. Check the pinned development and replay inputs.")
# Connected components of equal or substantially overlapping prompts.
prompts = list(dict.fromkeys(' '.join(tokens(r['Question'])) for r, _ in eligible))
clusters = list(range(len(prompts)))
terms = [shingles(p, 3) for p in prompts]
for i, a in enumerate(terms):
    for j, b in enumerate(terms[:i]):
        if len(a & b) / max(len(a | b), 1) >= .5:
            old, new = clusters[i], clusters[j]
            clusters = [new if c == old else c for c in clusters]
mapping = dict(zip(prompts, clusters))
groups = np.array([mapping[' '.join(tokens(r['Question']))] for r, _ in eligible])
model = GradientBoostingRegressor(random_state=906, learning_rate=.045,
    n_estimators=160, min_samples_leaf=14, max_depth=3, subsample=.85, loss="huber")
linear = LinearSVR(C=.01, dual='auto', max_iter=5000, random_state=906)
scale = StandardScaler()


def fit(features, labels):
    # Damp the dominance of the middle bands. Derive weights in-fold only.
    bin_id = np.clip(labels, 4.5, 8.)
    weights = 1/np.sqrt([sum(bin_id == k)+8 for k in bin_id])
    weights /= weights.mean()
    model.fit(features, labels, sample_weight=weights)
    linear.fit(scale.fit_transform(features), labels-6, sample_weight=weights)


def estimate(features):
    # Constrain extrapolation of unusual inputs in the linear component.
    z = np.clip(scale.transform(features), -5, 5)
    return .5*(model.predict(features) + linear.predict(z) + 6)


prediction = np.zeros(len(x))
for train, test in GroupKFold(5).split(x, y, groups):
    assert not set(groups[train]) & set(groups[test])
    fit(x[train], y[train])
    prediction[test] = estimate(x[test])
errors = np.floor(np.clip(prediction, 0, 9)*2+.5)/2-y
macro = np.mean([np.mean(abs(errors[np.clip(y, 4.5, 8.) == k])) for k in np.arange(4.5, 8.5, .5)])
print(json.dumps(dict(source=len(data), clean=len(clean), distinct=len(unique), used=len(x), topics=len(set(groups)),
                      mae=np.mean(abs(errors)), macro=macro, bias=np.mean(errors), half=int(sum(abs(errors)<=.5)))))
fit(x, y)


def export(tree, i=0):
    if tree.children_left[i] == -1:
        return round(float(tree.value[i, 0, 0])*model.learning_rate, 9)
    return [int(tree.feature[i]), round(float(tree.threshold[i]), 10),
            export(tree, tree.children_left[i]), export(tree, tree.children_right[i])]


regression = dict(linear=dict(mean=scale.mean_.tolist(), scale=scale.scale_.tolist(),
                              bias=float(linear.intercept_[0])+6, weights=linear.coef_.tolist()),
                  intercept=float(model.init_.constant_[0, 0]),
                  trees=[export(e[0].tree_) for e in model.estimators_])
(root/'site/ielts/writing-estimator.mjs').write_text(
    '// Generated by scripts/validation/train-writing.py. See docs/ielts-writing-validation.md.\n'
    'export const writingModel='+json.dumps(regression, separators=(',', ':'))+';\n')
