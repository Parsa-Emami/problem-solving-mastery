"""Grade a submitted program against a separate, versioned set of unseen inputs."""
import argparse
from collections import Counter
from datetime import datetime, timezone
import hashlib
import io
import json
from pathlib import Path
import random
import re
import sys
from time import monotonic
from zipfile import BadZipFile, ZipFile

from execution import EngineError, FILES, MAX_BYTES, SubmissionError, run

ROOT = Path(__file__).resolve().parent
BANDS = ('baseline', 'boundary', 'conflict', 'recovery', 'transfer')
FORMS = {'practice': 4, 'review': 2}
VERSION = 'practice40-v1'
RANDOM = random.SystemRandom()


def check(condition, reason):
    if not condition:
        raise ValueError(reason)


def digest(raw):
    return hashlib.sha256(raw).hexdigest()


def unique(pairs):
    obj = dict(pairs)
    check(len(obj) == len(pairs), 'Repeated JSON key.')
    return obj


def parse(raw):
    def invalid(_):
        raise ValueError('Only integers are supported.')
    return json.loads(raw, object_pairs_hook=unique, parse_float=invalid, parse_constant=invalid)


def canonical(value):
    """Compare structure and types. Ignore JSON object property order."""
    return json.dumps(value, sort_keys=True, separators=(',', ':'), ensure_ascii=True,
                      allow_nan=False).encode('ascii')


def fingerprint(salt, value):
    return digest(salt.encode('ascii')+b'\0'+canonical(value))


def catalog(root=ROOT):
    result = {}
    for name in ('delivery', 'assurance', 'platform'):
        group = parse((root/(name+'.json')).read_bytes())
        check(not result.keys() & group.keys(), 'Duplicate project.')
        result.update(group)
    check(len(result) == 40 and all(re.fullmatch('[a-z0-9-]+', key) for key in result),
          'Invalid project inventory.')
    return result


def brief(key, spec):
    return '\n\n'.join(['# '+key+' · '+spec['title'], spec['task'], '## Input', spec['input'],
                        '## Rules', '\n'.join(f'{i}. {x}' for i, x in enumerate(spec['rules'], 1)),
                        '## Return value', spec['output'], '## Sample input only',
                        chr(96)*3+'json\n'+json.dumps(spec['sample'], ensure_ascii=False, indent=2)+'\n'+chr(96)*3,
                        'Implement solve(data) in solve.py or solve.mjs. See the kit README before running.'])+'\n'


def read_bank(path, scope, specs, manifest):
    check(path.is_file(), 'Missing private bank '+path.name+'. Keep the ZIP intact beside assess.py or use --bank.')
    check(path.stat().st_size <= 24*1024*1024, 'Oversized bank.')
    raw = path.read_bytes()
    check(manifest['version'] == VERSION and manifest['contracts'] == digest(canonical(specs)),
          'The public contracts have changed. Use the matching practice kit.')
    check(digest(raw) == manifest[scope], 'Wrong or altered bank. Check the selected mode and kit version.')
    with ZipFile(io.BytesIO(raw)) as archive:
        check(archive.namelist() == ['cases.json'] and archive.getinfo('cases.json').file_size <= 48*1024*1024,
              'Invalid bank layout.')
        data = parse(archive.read('cases.json'))
    check(data['scope'] == scope and data['version'] == VERSION and data['contracts'] == manifest['contracts']
          and data['areas'].keys() == specs.keys(), 'Mismatched bank.')
    for key, forms in data['areas'].items():
        seen = {canonical(specs[key]['sample'])}
        check(len(forms) == FORMS[scope], 'Incomplete forms.')
        for form in forms:
            check(Counter(row[0] for row in form) == Counter(dict.fromkeys(BANDS, 4)), 'Unbalanced form.')
            for band, value, salt, proof in form:
                encoded = canonical(value)
                check(isinstance(value, dict) and encoded not in seen and re.fullmatch('[0-9a-f]{32}', salt)
                      and re.fullmatch('[0-9a-f]{64}', proof), 'Invalid or repeated question.')
                seen.add(encoded)
    return data['areas']


def replies(language, source, inputs, local):
    raw = run(language, source, inputs, local)
    try:
        values = parse(raw.decode('utf-8'))
        check(type(values) is list and len(values) == len(inputs), 'Wrong result count.')
        return values
    except (ValueError, RecursionError):
        raise SubmissionError('invalid-output') from None


def grade(rows, language, source, local=False):
    started = monotonic()
    passes = dict.fromkeys(BANDS, 0)
    blockers = []
    indices = list(range(len(rows)))
    RANDOM.shuffle(indices)
    reverse = indices[::-1]
    try:
        first, second = [dict(zip(order, replies(language, source, [rows[i][1] for i in order], local)))
                         for order in (indices, reverse)]
        for i, (band, _, salt, wanted) in enumerate(rows):
            if canonical(first[i]) != canonical(second[i]):
                if 'unstable-output' not in blockers:
                    blockers.append('unstable-output')
            elif not isinstance(first[i], (list, dict)):
                if 'missing-result' not in blockers:
                    blockers.append('missing-result')
            elif fingerprint(salt, first[i]) == wanted:
                passes[band] += 1
    except SubmissionError as exc:
        blockers.append(str(exc))
    except RecursionError:
        blockers.append('invalid-output')
    passed = sum(passes.values())
    points = 5*passed
    if points < 95:
        blockers.append('below-95')
    for band in BANDS:
        if passes[band] < (4 if band in ('conflict', 'recovery') else 3):
            blockers.append('repeat-'+band)
    return dict(passed=passed, points=points, total=20, bands=passes, elapsed_ms=round((monotonic()-started)*1000),
                blockers=blockers, technical_target=not blockers)


def submission(root, key, language):
    directory = root/'attempts'/key
    path = directory/FILES[language]
    check(path.resolve() == path and path.is_file(), 'Expected a regular file at '+str(path))
    check(path.stat().st_size <= MAX_BYTES, 'Submission exceeds 256 KiB.')
    return path.read_bytes()


def evaluate(key, forms, source, language, scope, numbers, local, manifest):
    # Bind all rounds to the same snapshot, including when grading a directory.
    check(not local or scope == 'practice', 'Review mode requires Docker on the reviewer machine.')
    rounds = []
    for number in numbers:
        result = grade(forms[number-1], language, source, local)
        rounds.append(dict(form=number, **result))
    return dict(area=key, language=language, sha256=digest(source), mode=scope,
                engine='local' if local else 'docker', bank=manifest[scope], rounds=rounds,
                meets_target=all(row['technical_target'] for row in rounds),
                both_review_forms=scope == 'review' and {x['form'] for x in rounds} == {1,2}
                and all(row['technical_target'] for row in rounds))


def record(path, attempts):
    report = dict(version=VERSION, timestamp=datetime.now(timezone.utc).isoformat(),
                  assessments=attempts, selected=len(attempts),
                  passed=sum(row['meets_target'] for row in attempts))
    with path.open('x', encoding='utf-8') as out:
        json.dump(report, out, ensure_ascii=True, indent=2)
        out.write('\n')
    return report


def display(attempt):
    for row in attempt['rounds']:
        summary = ' '.join(k+'='+str(v)+'/4' for k,v in row['bands'].items())
        decision = ', '.join(row['blockers']) or 'technical target met'
        print(f"{attempt['area']} · {attempt['mode']} {row['form']} · {row['points']}/100 · {summary} · {decision}",
              flush=True)


def main():
    specs = catalog()
    cli = argparse.ArgumentParser(description=__doc__)
    actions = cli.add_subparsers(dest='command', required=True)
    actions.add_parser('list')
    for name in ('show', 'sample', 'grade', 'review'):
        sub = actions.add_parser(name)
        sub.add_argument('area', choices=sorted(specs)+(['all'] if name in ('grade', 'review') else []))
        if name == 'show':
            continue
        sub.add_argument('--lang', choices=list(FILES), default='py')
        if name != 'review':
            sub.add_argument('--local', action='store_true', help='trusted personal code only, no isolation')
        if name == 'sample':
            sub.add_argument('--input', type=Path, help='your own JSON object')
        else:
            if name == 'grade':
                sub.add_argument('--round', choices=('1','2','3','4','all'), default='1')
            sub.add_argument('--bank', type=Path)
            sub.add_argument('--report', type=Path)
    args = cli.parse_args()
    if args.command == 'list':
        for key in sorted(specs):
            print(key, specs[key]['title'], sep='\t')
        return 0
    if args.command == 'show':
        print(brief(args.area, specs[args.area]))
        return 0
    if args.command == 'sample':
        value = parse(args.input.read_bytes()) if args.input else specs[args.area]['sample']
        check(isinstance(value, dict), 'The input must be a JSON object.')
        result, = replies(args.lang, submission(ROOT, args.area, args.lang), [value], args.local)
        check(isinstance(result, (dict,list)), 'Implement solve(data) and return an object or array.')
        print(json.dumps(result, ensure_ascii=True, indent=2))
        print('Your output only. No score.', file=sys.stderr)
        return 0
    scope = 'review' if args.command == 'review' else 'practice'
    local = getattr(args, 'local', False)
    numbers = list(range(1,FORMS[scope]+1)) if getattr(args,'round','all') == 'all' else [int(args.round)]
    manifest = parse((ROOT/'sealed.json').read_bytes())
    path = args.bank or ROOT/('Mastery40-'+scope.title()+'.zip')
    bank = read_bank(path, scope, specs, manifest)
    areas = sorted(specs) if args.area == 'all' else [args.area]
    if args.report:
        target = args.report
    else:
        folder = ROOT/'reports'
        folder.mkdir(exist_ok=True)
        target = folder/(args.area+'-'+scope+'-'+datetime.now(timezone.utc).strftime('%Y%m%dT%H%M%S%fZ')+'.json')
    check(not target.exists() and target.parent.is_dir(), 'Provide a fresh report filename in an existing directory.')
    attempts = []
    for key in areas:
        item = evaluate(key, bank[key], submission(ROOT, key, args.lang), args.lang, scope, numbers, local, manifest)
        attempts.append(item)
        display(item)
    report = record(target, attempts)
    print(f"Technical target · {report['passed']}/{report['selected']} · saved {target}")
    return int(report['passed'] != report['selected'])


if __name__ == '__main__':
    try:
        sys.exit(main())
    except (OSError, ValueError, KeyError, TypeError, BadZipFile, EngineError, SubmissionError, RecursionError) as exc:
        print('No score ·', exc, file=sys.stderr)
        sys.exit(2)
