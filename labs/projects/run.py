"""Run the selected project contracts. Never replace missing implementations with models."""
import argparse
import json
from pathlib import Path
import sys
import time
import unittest

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
CATALOG = json.loads((ROOT/'site/data/workshop/projects.json').read_text(encoding='utf-8'))
NATIVE = {'archlab','containers','exp301','stacklab'}


def iterate(suite):
    for part in suite:
        if isinstance(part,unittest.TestSuite):
            yield from iterate(part)
        else:
            yield part


def inventory():
    modules = unittest.TestLoader().discover(str(HERE),pattern='test_*.py')
    names = {area.replace('-','_'):area for area in CATALOG}
    table = {area:[] for area in CATALOG}
    for case in iterate(modules):
        key, sep, description = case._testMethodName.removeprefix('test_').partition('__')
        if not sep or not description or key not in names:
            raise ValueError('Unmapped test or failed import '+case.id())
        table[names[key]].append(case)
    if len(table)!=40 or len(names)!=40:
        raise ValueError('Course inventory changed')
    for area, cases in table.items():
        if len(cases)<2 or len({c.id() for c in cases})!=len(cases):
            raise ValueError('Missing or duplicate integration tests for '+area)
    return table


def execute(area, cases):
    started = time.monotonic()
    print('Running '+area, file=sys.stderr, flush=True)
    result = unittest.TextTestRunner(verbosity=2).run(unittest.TestSuite(cases))
    passed = result.wasSuccessful() and result.testsRun==len(cases) and not result.skipped and not result.expectedFailures
    return {'area':area,'passed':bool(passed),'tests':result.testsRun,'planned':len(cases),
            'skipped':len(result.skipped),'seconds':round(time.monotonic()-started,3),
            'methods':[c.id() for c in cases]}


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('areas',nargs='*',help='one or more IDs from --list')
    cli.add_argument('--list',action='store_true')
    cli.add_argument('--core',action='store_true',help='36 areas without Chromium, rustc, protoc or kind')
    cli.add_argument('--all',action='store_true',help='all 40 areas, including a disposable kind cluster')
    cli.add_argument('--report',type=Path,help='new JSON file for this run')
    args = cli.parse_args()
    if sum(map(bool,[args.areas,args.list,args.core,args.all]))!=1:
        cli.error('choose --list, --core, --all or one or more course IDs')
    if len(set(args.areas))!=len(args.areas) or not set(args.areas)<=CATALOG.keys():
        cli.error('unknown or repeated area, see --list')
    table = inventory()
    if args.list:
        for key, cases in table.items():
            print(key,len(cases),CATALOG[key][0]+'.md',sep='\t')
        return 0
    if args.report and args.report.exists():
        cli.error('use a new report path')
    chosen = args.areas or [key for key in table if args.all or key not in NATIVE]
    results = [execute(key,table[key]) for key in chosen]
    totals = {'selected':len(chosen),'passed':sum(x['passed'] for x in results),
              'tests':sum(x['tests'] for x in results),'skipped':sum(x['skipped'] for x in results)}
    summary = {'summary':totals,'areas':results}
    if args.report:
        with args.report.open('x',encoding='utf-8') as out:
            json.dump(summary,out,indent=2)
    print(json.dumps(totals))
    return 0 if totals['selected']==totals['passed'] else 1


if __name__=='__main__':
    sys.exit(main())
