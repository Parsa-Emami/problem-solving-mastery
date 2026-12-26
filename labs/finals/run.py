"""Run the original implementation tests and a separate capstone challenge per area."""
import argparse
import json
import sys
import unittest
from pathlib import Path

from catalog import FINALS, HERE
sys.path.insert(0, str(HERE.parent))
sys.path.insert(0, str(HERE.parent/'projects'))
from projects import run as projects


def coverage():
    original = projects.inventory()
    additional = {key:[] for key in FINALS}
    lookup = {key.replace('-', '_'):key for key in FINALS}
    suite = unittest.TestLoader().discover(str(HERE), pattern='test_*.py')
    seen = {case.id() for group in original.values() for case in group}
    for case in projects.iterate(suite):
        key, _, task = case._testMethodName.removeprefix('test_').partition('__')
        if key not in lookup or not task or case.id() in seen:
            raise ValueError('Unexpected test '+case.id())
        seen.add(case.id())
        additional[lookup[key]].append(case)
    if not all(additional.values()):
        raise ValueError('Missing final acceptance test')
    return original, additional


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('--list', action='store_true')
    cli.add_argument('--core', action='store_true', help='36 areas without browser, kind, rustc and protobuf')
    cli.add_argument('--all', action='store_true', help='all 40, creates disposable kind clusters')
    cli.add_argument('--report', type=Path)
    cli.add_argument('areas', nargs='*')
    args = cli.parse_args()
    if sum(map(bool, [args.areas, args.all, args.core, args.list])) != 1:
        cli.error('choose --list, --core, --all or a list of course IDs')
    if not set(args.areas) <= FINALS.keys() or len(set(args.areas)) != len(args.areas):
        cli.error('unknown or repeated area')
    if args.report and (args.list or args.report.exists()):
        cli.error('use a new report file with a run')
    original, additional = coverage()
    if args.list:
        for key, row in FINALS.items():
            print(key, len(original[key]), len(additional[key]), row['title'], sep='\t')
        return 0
    chosen = args.areas or [key for key in FINALS if args.all or key not in projects.NATIVE]
    results = []
    for key in chosen:
        print('Final · '+FINALS[key]['title'], file=sys.stderr, flush=True)
        base = projects.execute(key, original[key])
        extra = projects.execute(key, additional[key])
        results.append(dict(area=key, project=base, final=extra, passed=base['passed'] and extra['passed']))
    summary = dict(selected=len(chosen), passed=sum(r['passed'] for r in results),
                   projects=sum(r['project']['tests'] for r in results),
                   finals=sum(r['final']['tests'] for r in results),
                   skipped=sum(r[k]['skipped'] for r in results for k in ('project', 'final')))
    if args.report:
        with args.report.open('x') as out:
            json.dump(dict(summary=summary, areas=results), out, indent=2)
    print(json.dumps(summary))
    return int(summary['selected'] != summary['passed'])


if __name__ == '__main__':
    sys.exit(main())
