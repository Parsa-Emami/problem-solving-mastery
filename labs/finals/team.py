"""Prepare and evaluate private, version-bound review evidence. Never contact a remote."""
import argparse
import json
from pathlib import Path
import subprocess
import sys

from catalog import FINALS, RUBRIC, unique
from run import coverage

ROLES = ('peer', 'ops')
RECORDS = ('objective_and_scope', 'delegation_and_capacity', 'decision_and_dissent',
           'baseline_and_change', 'handoff_and_readback', 'incident_timeline',
           'recovery_and_reconciliation', 'coaching_and_followup', 'blind_replay_day7', 'transfer_day30')
GATES = ('metric_met', 'data_reconciled', 'risk_closed', 'handoff_accepted', 'independent_replay')


def require(ok, reason):
    if not ok:
        raise ValueError(reason)


def save(path, data):
    with path.open('x', encoding='utf-8') as out:
        print(json.dumps(data, ensure_ascii=False, indent=2), file=out)


def git(root, *args):
    return subprocess.run(['git', '-C', str(root), *args], check=True, text=True,
                          capture_output=True, timeout=15).stdout.strip()


def init(root, key):
    root.mkdir(mode=0o700)
    git(root, 'init', '-q')
    save(root/'submission.json', dict(area=key, brief=FINALS[key], rubric=RUBRIC,
                                      evidence=dict.fromkeys(RECORDS, '')))
    (root/'change.md').write_text('', encoding='utf-8')
    print('Complete submission.json and change.md. Include tests.json, rollout.json and cluster.json.')


def text(value):
    return isinstance(value, str) and len(value.strip()) >= 20


def reports(key, tests, release, cluster):
    rows = [row for row in tests['areas'] if row['area'] == key]
    require(len(rows) == 1 and rows[0]['passed'] is True, 'missing or failed domain')
    for kind, tests_by_area in zip(('project', 'final'), coverage()):
        actual = rows[0][kind]
        planned = [case.id() for case in tests_by_area[key]]
        require(actual['area'] == key and actual['passed'] is True and actual['skipped'] == 0
                and actual['planned'] == actual['tests'] == len(planned)
                and actual['methods'] == planned, 'incomplete '+kind+' run')
    required = {'ok': None, 'cold': 'readiness', 'down': 'http', 'drift': 'integrity',
                'slow': 'latency', 'stop': 'operator'}
    require(len(release) == len(required) and {r['mode'] for r in release} == required.keys(),
            'run all six release modes')
    for r in release:
        mode = r['mode']
        stages = {'ok': [5, 25, 100], 'cold': [], 'stop': [5, 25]}.get(mode, [5])
        require(r['reason'] == required[mode] and r['active'] == ('green' if mode == 'ok' else 'blue')
                and [s['percent'] for s in r['stages']] == stages, 'unexpected route')
        receipts = 40
        for s in r['stages']:
            c = s['candidate']
            control = s['control']
            require(c['count'] == 2*s['percent'] and control['reason'] is None
                    and control['errors'] == 0 and 0 <= control['p95_ms'] <= 100
                    and control['count'] == (200-c['count'] or 20)
                    and c['errors'] == {'drift': 2, 'down': 10}.get(mode, 0)
                    and (c['p95_ms'] > 100 if mode == 'slow' else 0 <= c['p95_ms'] <= 100)
                    and c['reason'] == (required[mode] if mode != 'stop' else None), 'bad sample')
            receipts += 200-c['errors']
        for measurement in (r['baseline'], r['final']):
            require(measurement['count'] == 20 and not measurement['errors'] and
                    measurement['reason'] is None and 0 <= measurement['p95_ms'] <= 100, 'unhealthy service')
        db = r['recovery']
        require(db['lost'] == 0 and db['snapshot_rows'] == 20
                and db['recovered'] == receipts == db['snapshot_rows']+db['replayed']
                and 0 <= db['restore_ms'] <= 5000, 'recovery outside exercise budget')
    stable = cluster['green']['pods']
    require(not set(cluster['blue']['pods']).intersection(stable)
            and cluster['restored']['pods'] == stable and cluster['blocked']['status'] == '503'
            and cluster['blocked']['rejected'] not in stable, 'missing rollback proof')
    for phase in ('blue', 'green', 'blocked', 'restored'):
        version = 'blue' if phase == 'blue' else 'green'
        receipt = cluster[phase]['receipt']
        names = cluster[version]['pods']
        require(len(set(names)) == 2 and receipt['build'] == version and receipt['cents'] == 970
                and receipt['instance'] in names, 'unexpected service reply')


def frozen(root):
    require(git(root, 'rev-parse', '--show-toplevel') == str(root.resolve()), 'use the packet root')
    require(not git(root, 'status', '--porcelain'), 'commit outstanding work before review')
    rev = git(root, 'log', '-1', '--format=%H', '--', '.', ':(exclude)peer.json', ':(exclude)ops.json')
    require(rev, 'no submission')
    def load(name):
        return json.loads(git(root, 'show', rev+':'+name+'.json'), object_pairs_hook=unique)
    submission = load('submission')
    key = submission['area']
    require(key in FINALS and submission['brief'] == FINALS[key] and submission['rubric'] == RUBRIC,
            'wrong brief or rubric revision')
    records = submission['evidence']
    require(set(records) == set(RECORDS) and all(map(text, records.values()))
            and len(set(records.values())) == len(RECORDS), 'complete distinct evidence entries')
    require(text(git(root, 'show', rev+':change.md')), 'include the implementation diff or private change reference')
    reports(key, load('tests'), load('rollout'), load('cluster'))
    return key, rev


def prepare(root, role):
    key, rev = frozen(root)
    # A new release may replace an obsolete ballot only after a deliberate git rm.
    save(root/(role+'.json'), dict(area=key, revision=rev, role=role, decision='hold',
                                   gates=dict.fromkeys(GATES, False), levels=dict.fromkeys(RUBRIC, 0),
                                   evidence=dict.fromkeys(RUBRIC, ''), challenge='', observation=''))


def score(votes):
    reasons = []
    for v in votes:
        require(v['decision'] in ('hold', 'approve') and v['gates'].keys() == set(GATES), 'invalid decision')
        if v['decision'] != 'approve' or not all(x is True for x in v['gates'].values()):
            reasons.append(v['role']+' withheld clearance')
        require(v['levels'].keys() == v['evidence'].keys() == RUBRIC.keys()
                and all(type(n) is int and 0 <= n <= 4 for n in v['levels'].values()), 'invalid levels')
        require(all(map(text, v['evidence'].values())) and len(set(v['evidence'].values())) == len(RUBRIC)
                and text(v['challenge']) and text(v['observation']), 'missing review evidence')
    require(len({v['challenge'].strip().casefold() for v in votes}) == 2, 'repeat independent challenges')
    levels = {}
    for key in RUBRIC:
        a, b = [v['levels'][key] for v in votes]
        levels[key] = min(a, b)
        if abs(a-b) > 1:
            reasons.append('moderate '+key)
        if levels[key] < 3:
            reasons.append('rework '+key)
    total = 5*sum(levels.values())
    if total < 95:
        reasons.append('below target')
    return dict(points=total, levels=levels, reasons=reasons, status='hold' if reasons else 'review-target-met')


def check(root):
    key, rev = frozen(root)
    authors = {git(root, 'show', '-s', '--format=%ae', rev).casefold()}
    votes = []
    for role in ROLES:
        name = role+'.json'
        commit = git(root, 'log', '-1', '--format=%H', '--', name)
        require(commit and commit != rev, 'missing '+role+' review')
        git(root, 'merge-base', '--is-ancestor', rev, commit)
        require(git(root, 'diff-tree', '--no-commit-id', '--name-only', '-r', commit) == name,
                'use a separate commit for '+role)
        author = git(root, 'show', '-s', '--format=%ae', commit).casefold()
        require(author and author not in authors, 'use three distinct Git authors')
        authors.add(author)
        vote = json.loads(git(root, 'show', 'HEAD:'+name), object_pairs_hook=unique)
        require((vote['area'], vote['revision'], vote['role']) == (key, rev, role), 'stale or misdirected review')
        votes.append(vote)
    return dict(area=key, revision=rev, **score(votes))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest='action', required=True)
    for action in ('init', 'review', 'check'):
        sub = commands.add_parser(action)
        sub.add_argument('directory', type=Path)
        if action == 'init':
            sub.add_argument('area', choices=FINALS)
        if action == 'review':
            sub.add_argument('role', choices=ROLES)
    args = parser.parse_args()
    try:
        if args.action == 'init':
            init(args.directory, args.area)
        elif args.action == 'review':
            prepare(args.directory, args.role)
        else:
            result = check(args.directory)
            print(json.dumps(result, indent=2))
            return int(result['status'] == 'hold')
    except (ValueError, KeyError, OSError, TypeError, AttributeError, subprocess.SubprocessError) as error:
        print('HOLD ·', error, file=sys.stderr)
        return 2
    return 0


if __name__ == '__main__':
    sys.exit(main())
