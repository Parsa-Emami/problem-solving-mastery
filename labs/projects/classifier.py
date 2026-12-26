"""Train a local multinomial text classifier and measure abstention on fictional messages."""

import argparse
from collections import Counter, defaultdict
import csv
from fractions import Fraction
import hashlib
import io
import json
import math
from pathlib import Path
import re
import tempfile
import unicodedata


TEXT_COLUMNS = ['id', 'group', 'text', 'label']
POLICY_COLUMNS = ['id', 'label', 'A', 'B']
VERSION = 'multinomial-v1'


def check(ok, message):
    if not ok:
        raise ValueError(message)


def digest(data):
    return hashlib.sha256(data).hexdigest()


def tokens(text):
    return re.findall(r'[^\W\d_]+', unicodedata.normalize('NFC', text.casefold()))


def write_csv(path, columns, rows):
    with path.open('x', encoding='utf-8', newline='') as stream:
        writer = csv.writer(stream)
        writer.writerow(columns)
        writer.writerows(rows)


def samples(directory):
    directory.mkdir(parents=True, exist_ok=True)
    train = {
        ('nl', 'billing'): ['factuur bedrag fout', 'betaling factuur dubbel', 'bedrag betalen factuur', 'betaling bedrag terug'],
        ('nl', 'delivery'): ['pakket bezorging laat', 'pakket adres wijzigen', 'zending pakket kwijt', 'bezorging zending volgen'],
        ('sv', 'billing'): ['faktura fel belopp', 'betalning dubbel faktura', 'belopp betala faktura', 'betalning belopp tillbaka'],
        ('sv', 'delivery'): ['paket sen leverans', 'paket ny adress', 'försändelse paket saknas', 'leverans spåra försändelse'],
    }
    test = {
        ('nl', 'billing'): ['nieuwe factuur', 'betaling bedrag', 'factuur dubbel bedrag', 'help graag'],
        ('nl', 'delivery'): ['pakket volgen', 'bezorging wijzigen', 'zending laat', 'waar is het pakket'],
        ('sv', 'billing'): ['min faktura', 'belopp betalning', 'dubbel betalning', 'hjälp tack'],
        ('sv', 'delivery'): ['paket spåra', 'sen försändelse', 'leverans adress', 'var är mitt paket'],
    }
    for name, source in [('train', train), ('test', test)]:
        records = [(group, text, label) for (group, label), texts in source.items() for text in texts]
        write_csv(directory / (name + '.csv'), TEXT_COLUMNS, [(f'{name}{i}', *item) for i, item in enumerate(records)])
    policies = []
    for i in range(100):
        true, wrong = ('billing', 'delivery') if i % 2 else ('delivery', 'billing')
        policies.append([f'p{i}', true, wrong if i < 9 else true if i < 90 else '',
                         wrong if i < 2 else true if i < 60 else ''])
    write_csv(directory / 'policies.csv', POLICY_COLUMNS, policies)


def read(path, columns):
    data = path.read_bytes()
    reader = csv.DictReader(io.StringIO(data.decode('utf-8-sig')), strict=True)
    check(reader.fieldnames == columns, 'Unexpected CSV columns or order')
    seen, bags, records = set(), set(), []
    for row in reader:
        check(None not in row and None not in row.values(), 'Malformed CSV row')
        for name, value in row.items():
            if name == 'text' or (name in ('A', 'B') and not value):
                continue
            check(re.fullmatch(r'[A-Za-z0-9][A-Za-z0-9_-]{0,47}', value), 'Invalid synthetic ID or class')
        check(row['id'] not in seen, 'Repeated ID')
        seen.add(row['id'])
        if 'text' in row:
            words = tokens(row['text'])
            check(words, 'Empty message')
            bag = digest(' '.join(sorted(words)).encode())
            check(bag not in bags, 'Repeated bag of words')
            bags.add(bag)
            row.update(words=words, bag=bag)
        records.append(row)
    check(records, 'Empty dataset')
    return records, digest(data)


def train(source, destination):
    rows, fingerprint = read(source, TEXT_COLUMNS)
    docs = Counter()
    counts = defaultdict(Counter)
    for row in rows:
        label = row['label']
        docs[label] += 1
        counts[label].update(row['words'])
    check(len(docs) >= 2, 'Training requires at least two classes')
    model = dict(version=VERSION, source=fingerprint, documents=docs, counts=counts,
                 train_ids=[r['id'] for r in rows], train_bags=[r['bag'] for r in rows],
                 groups=sorted({r['group'] for r in rows}))
    with destination.open('x', encoding='utf-8') as stream:
        json.dump(model, stream, ensure_ascii=False, indent=2, sort_keys=True)


def predictor(model):
    check(model['version'] == VERSION, 'Unknown model format')
    docs, counts = model['documents'], model['counts']
    check(docs.keys() == counts.keys() and len(docs) >= 2, 'Invalid class inventory')
    vocabulary = set().union(*(counter.keys() for counter in counts.values()))
    totals = {key: sum(counter.values()) + len(vocabulary) for key, counter in counts.items()}

    def score(words, threshold):
        known = [w for w in words if w in vocabulary]
        if not known:
            return '', None
        scores = {}
        for label, frequency in docs.items():
            prior = math.log(frequency / sum(docs.values()))
            scores[label] = prior + sum(math.log((1 + counts[label].get(w, 0)) / totals[label]) for w in known)
        winner = max(scores, key=scores.get)
        peak = scores[winner]
        confidence = 1 / sum(math.exp(value - peak) for value in scores.values())
        if confidence < threshold or list(scores.values()).count(peak) != 1:
            return '', confidence
        return winner, confidence

    return score


def metrics(pairs, cost, capacity=None):
    answered = [truth != guess for truth, guess in pairs if guess]
    wrong = sum(answered)
    deferred = len(pairs) - len(answered)
    result = dict(size=len(pairs), answered=len(answered), wrong=wrong, deferred=deferred,
                  coverage=len(answered) / len(pairs), conditional_error=wrong / len(answered) if answered else None,
                  cost=cost * wrong + deferred)
    if capacity is not None:
        result['excess'] = max(deferred - capacity, 0)
    return result


def store(directory, report, predictions=None):
    directory.mkdir(parents=True, exist_ok=True)
    revision = 1
    while (directory / f'r{revision:04}').exists():
        revision += 1
    dest = directory / f'r{revision:04}'
    with tempfile.TemporaryDirectory(dir=directory) as staging:
        folder = Path(staging)
        report['revision'] = revision
        (folder / 'metrics.json').write_text(json.dumps(report, indent=2, sort_keys=True, allow_nan=False), encoding='utf-8')
        if predictions is not None:
            write_csv(folder / 'predictions.csv', ['id', 'group', 'predicted', 'confidence'], predictions)
            write_csv(folder / 'review.csv', ['id', 'group'], [p[:2] for p in predictions if not p[2]])
        folder.rename(dest)
    print(dest)


def evaluate(args):
    data = args.model.read_bytes()
    model = json.loads(data)
    score = predictor(model)
    rows, fingerprint = read(args.source, TEXT_COLUMNS)
    ids, bags = set(model['train_ids']), set(model['train_bags'])
    predictions, all_pairs = [], []
    by_group = defaultdict(list)
    for row in rows:
        check(row['id'] not in ids and row['bag'] not in bags, 'Training and test sets overlap')
        predicted, confidence = score(row['words'], args.threshold)
        predictions.append([row['id'], row['group'], predicted, confidence])
        check(row['label'] in model['documents'], 'Test label missing from training')
        pair = (row['label'], predicted)
        all_pairs.append(pair)
        by_group[row['group']].append(pair)
    overall = metrics(all_pairs, args.cost, args.capacity)
    groups = {key: metrics(pairs, args.cost) for key, pairs in by_group.items()}
    blockers = ['review capacity'] if overall['excess'] else []
    for group in sorted(set(model['groups']) | groups.keys()):
        if group not in groups or group not in model['groups']:
            blockers.append(f'{group} missing train or test coverage')
            continue
        result = groups[group]
        if result['answered'] < args.min_answers:
            blockers.append(f'{group} insufficient answers')
        if result['conditional_error'] is not None and result['conditional_error'] > args.max_error:
            blockers.append(f'{group} error limit')
    policy = dict(capacity=args.capacity, error_cost=args.cost, threshold=args.threshold,
                  min_answers=args.min_answers, max_error=args.max_error)
    store(args.dir, dict(model=digest(data), version=VERSION, train=model['source'], test=fingerprint,
                         policy=policy, overall=overall, groups=groups, blockers=blockers,
                         promote=not blockers), predictions)


def compare(args):
    rows, fingerprint = read(args.source, POLICY_COLUMNS)
    results = {key: metrics([(r['label'], r[key]) for r in rows], args.cost, args.capacity) for key in ('A', 'B')}
    feasible = [key for key in results if not results[key]['excess']]
    best = min((results[key]['cost'] for key in feasible), default=None)
    winners = [key for key in feasible if results[key]['cost'] == best]
    a, b = results.values()
    difference = a['wrong'] - b['wrong']
    tie = None
    if len(feasible) == 2:
        if difference:
            value = Fraction(b['deferred'] - a['deferred'], difference)
            if value >= 0:
                tie = str(value)
        elif a['deferred'] == b['deferred']:
            tie = 'all'
    store(args.dir, dict(source=fingerprint, models=results, capacity=args.capacity,
                         error_cost=args.cost, feasible=feasible, cheapest=winners, tie_cost=tie))


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest='command', required=True)
    commands.add_parser('sample').add_argument('dir', type=Path)
    fit = commands.add_parser('train')
    fit.add_argument('source', type=Path)
    fit.add_argument('model', type=Path)
    for name in ('evaluate', 'compare'):
        cmd = commands.add_parser(name)
        if name == 'evaluate':
            cmd.add_argument('model', type=Path)
            cmd.add_argument('--threshold', type=float, default=0.65)
            cmd.add_argument('--max-error', type=float, default=0.20)
            cmd.add_argument('--min-answers', type=int, default=2)
        cmd.add_argument('source', type=Path)
        cmd.add_argument('dir', type=Path)
        cmd.add_argument('--capacity', type=int, default=35)
        cmd.add_argument('--cost', type=int, default=8)
    args = parser.parse_args(argv)
    try:
        if args.command == 'sample':
            return samples(args.dir)
        if args.command == 'train':
            return train(args.source, args.model)
        check(args.capacity >= 0 and args.cost >= 0, 'Costs and capacity cannot be negative')
        if args.command == 'compare':
            return compare(args)
        check(0 <= args.threshold <= 1 and 0 <= args.max_error <= 1 and args.min_answers > 0, 'Invalid policy')
        evaluate(args)
    except (OSError, csv.Error, ValueError, KeyError, TypeError, AttributeError, ArithmeticError) as error:
        parser.error(str(error))


if __name__ == '__main__':
    main()
