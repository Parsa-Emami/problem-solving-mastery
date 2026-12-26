"""Local synthetic assurance ledger. Run with --help for the file-based workflow."""

import argparse
from collections import defaultdict
import json
from pathlib import Path
import random
import re
import sqlite3
import tempfile


def require(ok, message):
    if not ok:
        raise ValueError(message)


def fields(row, required, optional=''):
    names = set(required.split())
    require(names <= row.keys() <= names.union(optional.split()), f'Expected fields {required} with optional {optional}')


def number(value):
    require(type(value) is int and 0 <= value <= 1_000_000_000, 'Expected a nonnegative bounded integer')
    return value


def tag(value):
    require(isinstance(value, str) and re.fullmatch(r'[A-Za-z0-9][A-Za-z0-9_-]{0,47}', value),
            'Use short fictional identifiers with letters, digits, underscores and hyphens')
    return value


def flag(value):
    require(type(value) is bool, 'Expected a JSON boolean')
    return value


def tickets(rows):
    register = {}
    for row in rows:
        fields(row, 'id owner opened closed confirmed')
        key = tag(row['id'])
        tag(row['owner'])
        start = number(row['opened'])
        require(number(row['closed']) >= start, 'Closure precedes opening')
        end = row['confirmed']
        elapsed = None if end is None else number(end) - start
        require(elapsed is None or elapsed >= 0, 'Confirmation precedes opening')
        old = register.get(key)
        if old:
            require(all(old[k] == row[k] for k in ('opened', 'closed', 'owner')), 'Different ticket identity')
            require(old['confirmed'] in (None, end), 'Confirmation already recorded')
        if elapsed is None:
            status, action = 'unverified', 'Obtain an independent removal confirmation'
        elif elapsed > 240:
            status, action = 'late', 'Investigate the delayed removal with the access owner'
        else:
            status, action = 'timely', 'Retain evidence and sample the next cohort'
        register[key] = dict(row, elapsed=elapsed, status=status, action=action)
    timely = sum(r['status'] == 'timely' for r in register.values())
    unknown = sum(r['status'] == 'unverified' for r in register.values())
    size = len(register)
    complete = timely == size
    return {
        'target': 'Every removal independently confirmed within 240 minutes of opening',
        'register': register, 'timely_bounds': [timely, timely + unknown, size],
        'all_timely': complete,
    }, 'Every ticket in the batch met the four-hour target.' if complete else None


def custody(rows):
    register = {}
    day = 0
    for row in rows:
        fields(row, 'day id custodian purpose scope expiry hold receipt', 'released_by')
        key = tag(row['id'])
        require(number(row['day']) >= day, 'Custody updates must be chronological')
        day = row['day']
        tag(row['custodian'])
        tag(row['purpose'])
        flag(row['scope'])
        expiry = number(row['expiry'])
        hold, receipt = row['hold'], row['receipt']
        if hold is not None:
            tag(hold)
            require(hold != row['custodian'], 'Exception authority must be independent')
        old = register.get(key)
        if old:
            require(all(old[k] == row[k] for k in ('custodian', 'purpose', 'scope', 'expiry')),
                    'Exhibit identity or scope changed')
            require(old['receipt'] in (None, receipt), 'Cannot rewrite a receipt')
        disposal_floor = old['disposal_floor'] if old else expiry
        if old and old['hold'] is not None and old['hold'] != hold:
            require(row.get('released_by') == old['hold'] and hold is None, 'Hold release requires the authority')
            disposal_floor = max(disposal_floor, day)
        else:
            require('released_by' not in row, 'Unexpected hold release')
        if receipt is not None:
            require(disposal_floor <= number(receipt) <= day and not hold and row['scope'], 'Invalid disposal receipt')
        register[key] = dict(row, disposal_floor=disposal_floor)
    for row in register.values():
        if not row['scope']:
            status = 'restricted'
        elif row['hold']:
            status = 'preserve'
        elif row['receipt'] is not None:
            status = 'receipt verified'
        elif day < row['expiry']:
            status = 'retain'
        elif day == row['expiry']:
            status = 'disposal pending'
        else:
            status = 'overdue pending receipt'
        row.update(status=status, access='restricted' if not row['scope'] else 'custodian only')
    counts = [r['status'] for r in register.values()]
    handoff = [
        f"{counts.count('receipt verified')} disposals independently evidenced. Check outstanding receipts.",
        f"{counts.count('restricted')} restricted. Notify the scope owner.",
        f"{counts.count('preserve')} under hold. Only the hold authority can release them.",
    ]
    return {'as_of_day': day, 'register': register, 'handoff': handoff,
            'disposal_executor': 'custodian', 'exceptions': 'scope owner or documented hold authority'}, None


def inventory(rows):
    register = {}
    for row in rows:
        fields(row, 'id status receipt assignment destination handover fresh complete')
        key = tag(row['id'])
        require(row['status'] in ('retired', 'transferred'), 'Invalid inventory status')
        for name in ('receipt', 'assignment', 'destination', 'handover'):
            if row[name] is not None:
                tag(row[name])
        fresh = flag(row['fresh'])
        complete = flag(row['complete'])
        target = row['destination']
        blockers = []
        if target is None:
            if row['receipt'] != key or row['handover'] is not None:
                blockers.append('verify disposal receipt and custody')
            if row['assignment'] is not None:
                blockers.append('confirm removal from management')
        else:
            if row['receipt'] is not None or row['handover'] != target:
                blockers.append('reconcile custody with signed handover')
            if row['assignment'] != target:
                blockers.append('verify new management assignment')
        if not fresh or not complete:
            blockers.append('obtain a fresh complete export')
        if row['status'] != ('transferred' if target else 'retired'):
            blockers.append('correct register')
        register[key] = dict(row, blockers=blockers, follow_up='inventory owner by next shift' if blockers else None)
    ok = not any(r['blockers'] for r in register.values())
    return {'register': register}, 'Custody and assignment records agree for this batch.' if ok else None


def arrivals(rows):
    versions = defaultdict(set)
    selected = {}
    late, repeats, revisions = [], [], []
    blocked = set()
    provisional = 0
    last = -1
    for row in rows:
        fields(row, 'service id event observed', 'authority reason')
        key = (tag(row['service']), tag(row['id']))
        event, seen = number(row['event']), number(row['observed'])
        require(seen >= event and seen > last, 'Observation times must advance in arrival order')
        last = seen
        if 'authority' in row or 'reason' in row:
            require(row.get('authority') == 'source-owner' and key in blocked and event in versions[key],
                    'Only the source owner may select a recorded conflicting version')
            tag(row.get('reason'))
            revisions.append(dict(row, previous=selected[key]))
            selected[key] = event
            blocked.remove(key)
        elif event in versions[key]:
            repeats.append(row)
        elif key in selected:
            blocked.add(key)
        else:
            selected[key] = event
            if event < 5:
                if seen <= 7:
                    provisional += 1
                else:
                    late.append(key)
        versions[key].add(event)
    count = sum(t < 5 for t in selected.values())
    result = {'provisional': provisional if last >= 7 else None, 'corrected': count, 'late': late,
              'duplicates': repeats, 'unresolved': sorted(blocked), 'corrections': revisions,
              'history': rows, 'as_of': last}
    return result, None if blocked or last < 7 else f'{count} distinct events in the first five minutes.'


def labels(rows):
    batch = {}
    for row in rows:
        fields(row, 'id alert label')
        key = tag(row['id'])
        alert = flag(row['alert'])
        label = row['label']
        require(label in ('relevant', 'benign', 'unknown'), 'Invalid batch label')
        require(not alert or label != 'unknown', 'All alerts must be reviewed')
        if key in batch:
            require(batch[key]['alert'] == alert and batch[key]['label'] in ('unknown', label),
                    'Batch identity or known label changed')
        batch[key] = row
    table = {}
    for value, name in ((True, 'alerts'), (False, 'silent')):
        table[name] = {label: sum(r['alert'] == value and r['label'] == label for r in batch.values())
                       for label in ('relevant', 'benign', 'unknown')}
    hits = table['alerts']['relevant']
    alerts = hits + table['alerts']['benign']
    known = hits + table['silent']['relevant']
    worst = known + table['silent']['unknown']
    unknown = sorted(k for k, r in batch.items() if r['label'] == 'unknown')
    sample = random.Random(42).sample(unknown, min(10, len(unknown)))
    result = {'table': table, 'precision': [hits, alerts] if alerts else None,
              'recall_low': [hits, worst] if worst else None, 'recall_high': [hits, known] if known else None,
              'possible_75': (4 * hits >= 3 * known if known else False) if worst else None,
              'sample': sample, 'seed': 42, 'selection': 'sample without replacement from sorted unknown IDs',
              'caution': 'Convenience labels can miss relevant silent records.'}
    proven = worst > 0 and hits * 4 >= 3 * worst
    return result, 'Batch recall is at least 75 percent.' if proven else None


def bulletin(rows):
    ledger, checks = [], {}
    at = -1
    retries = False
    for i, row in enumerate(rows):
        minute = number(row.get('at'))
        require(at <= minute < 30, 'Use chronological minutes in the first half hour')
        at = minute
        kind = row.get('kind')
        if i == 0:
            fields(row, 'at kind failed attempts')
            require(kind == 'dashboard' and at == 0 and number(row['attempts']) >= number(row['failed']) > 0,
                    'Start with failed attempts at minute zero')
        elif kind == 'orders':
            fields(row, 'at kind pending reason')
            number(row['pending'])
            tag(row['reason'])
            ledger.append(row)
            checks.clear()
        elif kind in ('retries', 'reconciled', 'checkout', 'payment'):
            fields(row, 'at kind')
            if kind == 'retries':
                retries = True
            else:
                require(ledger, 'Confirmations need an order count')
                checks[kind] = at
        else:
            raise ValueError('Unexpected incident update')
    pending = ledger[-1]['pending'] if ledger else None
    owners = []
    if pending != 0 or 'reconciled' not in checks:
        owners.append('ledger owner')
    if 'checkout' not in checks:
        owners.append('checkout owner')
    if 'payment' not in checks:
        owners.append('payment owner')
    advice = 'Check your order history before retrying.'
    if owners:
        count = f'We have confirmed {pending} pending orders.' if ledger else 'We are checking pending orders.'
        payment = 'Payment status verified.' if 'payment' in checks else 'Payment status is being checked.'
        checkpoint = '10:15' if at < 15 else '10:30'
        public = f'Some checkout attempts failed. {count} {payment} {advice} Next update at {checkpoint}.'
    else:
        public = 'Checkout is working. The order ledger is reconciled and payment status has been verified.'
    return {'attempts': rows[0], 'retries_known': retries, 'order_history': ledger, 'verified': checks,
            'at': at, 'open_owners': owners, 'resolved': not owners, 'support': advice}, public


def detection(rows):
    normalized, jobs = [], defaultdict(set)
    for row in rows:
        fields(row, 'job schema', 'decision permitted')
        job, schema = tag(row['job']), tag(row['schema'])
        result = 'unknown'
        if schema == 'v1' and 'permitted' not in row and row.get('decision') in ('allow', 'deny'):
            result = row['decision']
        if schema == 'v2' and 'decision' not in row and type(row.get('permitted')) is bool:
            result = 'allow' if row['permitted'] else 'deny'
        normalized.append({'job': job, 'schema': schema, 'result': result})
        jobs[job].add(result)
    denied = sorted(job for job, outcomes in jobs.items() if outcomes == {'deny'})
    unknown = sorted(job for job, outcomes in jobs.items() if 'unknown' in outcomes)
    conflicts = sorted(job for job, outcomes in jobs.items() if outcomes >= {'deny', 'allow'})
    dual = {r['job'] for r in normalized if r['schema'] == 'v1'} & {
        r['job'] for r in normalized if r['schema'] == 'v2'}
    ready = not unknown and not conflicts and len(dual) == len(jobs)
    return {'normalized': normalized, 'reviews': denied, 'unknown': unknown, 'conflicts': conflicts,
            'missing_pair': sorted(jobs.keys() - dual), 'cutover': ready}, (
        f'Dual publishing verified with {len(denied)} distinct denial reviews.' if ready else None)


def coaching(rows):
    rounds = defaultdict(dict)
    for row in rows:
        fields(row, 'round card relevant escalated')
        name, card = tag(row['round']), tag(row['card'])
        flag(row['relevant'])
        flag(row['escalated'])
        require(card not in rounds[name], 'Duplicate card in one round')
        rounds[name][card] = row
    matrices = {}
    for name, cards in rounds.items():
        require(len(cards) == 20 and sum(c['relevant'] for c in cards.values()) == 8, 'Use eight relevant and twelve routine cards')
        hits = sum(c['escalated'] and c['relevant'] for c in cards.values())
        false = sum(c['escalated'] and not c['relevant'] for c in cards.values())
        total = hits + false
        matrices[name] = {'hits': hits, 'missed': 8 - hits, 'unnecessary': false, 'routine': 12 - false,
                          'appropriate': [hits, total] if total else None, 'over_capacity': max(0, total - 12),
                          'pass': hits >= 7 and total <= 12}
    last = next(reversed(matrices))
    return {'rounds': matrices, 'latest': last,
            'coaching': 'Keep asking when unsure. Use a separate clarification channel for routine questions.'}, (
        'The latest matched round met both the escalation and capacity targets.' if matrices[last]['pass'] else None)


AREAS = {'ceh': tickets, 'pen200': custody, 'pen210': inventory, 'soc200': arrivals,
         'th200': labels, 'ir200': bulletin, 'detection': detection, 'social-90': coaching}


def examples():
    a = dict(id='A', owner='access', opened=0, closed=45, confirmed=45)
    b = dict(a, id='B', closed=260, confirmed=260)
    c = dict(a, id='C', closed=20, confirmed=None)
    yield 'ceh', [a, b, c], [dict(c, confirmed=240)]
    a = dict(id='A', day=7, custodian='records', purpose='assessment', scope=True, expiry=7, hold=None, receipt=None)
    c = dict(a, id='C', hold='owner')
    yield 'pen200', [a, dict(a, id='B', scope=False), c], [dict(c, day=9, hold=None, released_by='owner')]
    a = dict(id='A', status='retired', receipt='A', assignment=None, destination=None, handover=None, fresh=True, complete=True)
    b = dict(a, id='B', receipt='B', assignment='office')
    c = dict(a, id='C', receipt=None, destination='training')
    yield 'pen210', [a, b, c], [dict(b, fresh=False), dict(c, handover='training')]
    a = dict(service='desk', id='7', event=2, observed=3)
    d = dict(service='desk', id='8', event=4, observed=11)
    yield 'soc200', [a, dict(a, service='mail', event=3, observed=4), dict(a, observed=6), d], [
        dict(d, event=6, observed=12)]
    batch = [dict(id=f'R{i:03}', alert=i < 20, label=label) for i, label in enumerate(
        ['relevant']*12 + ['benign']*8 + ['relevant']*3 + ['benign']*27 + ['unknown']*50)]
    chosen = random.Random(42).sample(batch[50:], 10)
    yield 'th200', batch, [dict(row, label='relevant' if i < 2 else 'benign') for i, row in enumerate(chosen)]
    yield 'ir200', [dict(kind='dashboard', at=0, failed=80, attempts=400), dict(kind='retries', at=8),
                    dict(kind='orders', at=12, pending=20, reason='initial')], [
        dict(kind='orders', at=14, pending=12, reason='duplicate-import')]
    yield 'detection', [dict(job='J1', schema='v1', decision='deny'), dict(job='J1', schema='v2', permitted=False),
                        dict(job='J2', schema='v2', permitted=True), dict(job='J3', schema='v2'),
                        dict(job='J4', schema='v1', decision='deny')], [
        dict(job='J2', schema='v1', decision='deny'), dict(job='J5', schema='v3', decision='allow')]

    def cards(name, hits, unnecessary):
        return [dict(round=name, card=f'C{i + 1}', relevant=i < 8, escalated=i < hits or 8 <= i < 8 + unnecessary)
                for i in range(20)]
    yield 'social-90', cards('before', 6, 4) + cards('after', 7, 8), cards('third', 7, 5)


SCHEMA = """
CREATE TABLE IF NOT EXISTS runs(
    run TEXT PRIMARY KEY, area TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS evidence(
    run TEXT REFERENCES runs, seq INTEGER, payload TEXT NOT NULL,
    received TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, PRIMARY KEY(run,seq)
);
CREATE TABLE IF NOT EXISTS reports(
    run TEXT REFERENCES runs, revision INTEGER, through_seq INTEGER NOT NULL,
    snapshot TEXT NOT NULL, public TEXT, created TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY(run,revision)
);
"""


def unique_keys(pairs):
    data = dict(pairs)
    require(len(pairs) == len(data), 'Ambiguous JSON object')
    return data


def ingest(db, run, area, path):
    new = json.loads(path.read_text(encoding='utf-8'), object_pairs_hook=unique_keys)
    require(isinstance(new, list) and new and all(type(r) is dict for r in new), 'Supply a nonempty JSON array of records')
    db.execute('INSERT OR IGNORE INTO runs VALUES(?,?)', (run, area))
    current, prior = load(db, run)
    require(current == area, 'Run already belongs to another area')
    AREAS[area](prior + new)
    if area == 'th200' and prior:
        require({r['id'] for r in new} <= {r['id'] for r in prior}, 'Review only the fixed batch')
    db.executemany('INSERT INTO evidence(run,seq,payload) VALUES(?,?,?)',
                   ((run, n, json.dumps(row, allow_nan=False)) for n, row in enumerate(new, len(prior) + 1)))


def load(db, run):
    match = db.execute('SELECT area FROM runs WHERE run=?', (run,)).fetchone()
    require(match, 'Unknown run')
    records = db.execute('SELECT payload FROM evidence WHERE run=? ORDER BY seq', (run,))
    return match[0], [json.loads(payload) for payload, in records]


def report(db, run):
    area, rows = load(db, run)
    require(rows, 'No evidence')
    result, public = AREAS[area](rows)
    revision = db.execute('SELECT coalesce(max(revision),0)+1 FROM reports WHERE run=?', (run,)).fetchone()[0]
    snapshot = dict(area=area, run=run, revision=revision, through_seq=len(rows), result=result,
                    decision='release' if public else 'hold', previous=revision - 1 or None)
    db.execute('INSERT INTO reports(run,revision,through_seq,snapshot,public) VALUES(?,?,?,?,?)',
               (run, revision, len(rows), json.dumps(snapshot, indent=2), public))
    return revision


def export(db, run, revision, target):
    found = db.execute('SELECT snapshot,public FROM reports WHERE run=? AND revision=?', (run, revision)).fetchone()
    require(found, 'Unknown revision')
    saved, public = found
    snapshot = json.loads(saved)
    dest = target / run / f'r{revision:04}'
    dest.parent.mkdir(parents=True, exist_ok=True)
    require(not dest.exists(), 'Revision already exported here')
    with tempfile.TemporaryDirectory(dir=dest.parent) as temp:
        folder = Path(temp)
        (folder / 'internal.json').write_text(saved + '\n', encoding='utf-8')
        if public:
            (folder / 'public.txt').write_text(public + '\n', encoding='utf-8')
        if snapshot['area'] == 'pen200':
            (folder / 'reviewer.txt').write_text('\n'.join(snapshot['result']['handoff']) + '\n', encoding='utf-8')
        if snapshot['area'] == 'detection':
            (folder / 'reviews.csv').write_text('job\n' + ''.join(j + '\n' for j in snapshot['result']['reviews']),
                                                encoding='utf-8')
        folder.rename(dest)
    print(dest)


def execute(args):
    if args.command == 'sample':
        args.dir.mkdir(parents=True, exist_ok=True)
        for area, initial, change in examples():
            for name, rows in [('start', initial), ('change', change)]:
                with (args.dir / f'{area}-{name}.json').open('x', encoding='utf-8') as output:
                    json.dump(rows, output, indent=2)
        return
    run = tag(args.run)
    db = sqlite3.connect(args.db)
    try:
        db.execute('PRAGMA foreign_keys=ON')
        db.executescript(SCHEMA)
        with db:
            db.execute('BEGIN IMMEDIATE')
            if args.command == 'ingest':
                ingest(db, run, args.area, args.source)
                return
            revision = report(db, run) if args.command == 'report' else args.revision
        # A stored snapshot can be exported again even if a disk write fails.
        export(db, run, revision, args.dir)
    finally:
        db.close()


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest='command', required=True)
    commands.add_parser('sample').add_argument('dir', type=Path)
    for name in ('ingest', 'report', 'export'):
        cmd = commands.add_parser(name)
        cmd.add_argument('db', type=Path)
        if name == 'ingest':
            cmd.add_argument('area', choices=AREAS)
        cmd.add_argument('run')
        if name == 'export':
            cmd.add_argument('revision', type=int)
        cmd.add_argument('source' if name == 'ingest' else 'dir', type=Path)
    try:
        execute(parser.parse_args(argv))
    except (OSError, ValueError, sqlite3.Error) as error:
        parser.error(str(error))


if __name__ == '__main__':
    main()
