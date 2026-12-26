"""Local release and migration project. Only work in a fresh exercise directory."""
import argparse
import csv
from hashlib import sha256
import json
from pathlib import Path
import sqlite3
import subprocess
import sys
import time


def run(*args, cwd=None):
    return subprocess.run(args, cwd=cwd, capture_output=True, check=True).stdout


def digest(data):
    return sha256(data).hexdigest()


def save(path, value):
    raw = json.dumps(value, ensure_ascii=False, sort_keys=True)
    tmp = path.with_suffix('.tmp')
    tmp.write_text(raw, encoding='utf-8')
    tmp.replace(path)


def load(path):
    return json.loads(path.read_text(encoding='utf-8'))


def build(root):
    # The working tree is deliberately separate from the release artifact and signing key.
    src = root / 'source'
    src.mkdir()
    run('git', 'init', '-q', cwd=src)
    (src/'orders.csv').write_text('id,cents\nA,705\nB,0\nC,109\n')
    (src/'requirements.txt').write_text('# No third party dependencies\n')
    run('git', 'add', '--', 'orders.csv', 'requirements.txt', cwd=src)
    run('git', '-c', 'user.name=Lab', '-c', 'user.email=lab@example.invalid',
        '-c', 'commit.gpgsign=false', 'commit', '-qm', 'First order export', cwd=src)
    revision = run('git', 'rev-parse', 'HEAD', cwd=src).decode().strip()
    archive = run('git', 'archive', '--format=tar', revision, cwd=src)
    (root/'build.tar').write_bytes(archive)
    key = root/'lab.key'
    run('openssl', 'genpkey', '-algorithm', 'ED25519', '-out', key)
    run('openssl', 'pkey', '-in', key, '-pubout', '-out', root/'lab.pub')
    return {'subject': digest(archive), 'builder': 'export-local', 'revision': revision, 'mode': 'release'}


def attest(root, evidence, name='export'):
    path = root/(name+'.json')
    save(path, evidence)
    sig = root/(name+'.sig')
    run('openssl', 'pkeyutl', '-sign', '-rawin', '-inkey', root/'lab.key', '-in', path, '-out', sig)
    return path


def promote(root, request, records, checks, build_id, attempt):
    if blockers(checks, build_id, attempt):
        raise ValueError('checks')
    revision = run('git', 'rev-parse', 'HEAD', cwd=root/'source').decode().strip()
    archive = (root/'build.tar').read_bytes()
    if request != {'subject': digest(archive), 'builder': 'export-local', 'revision': revision, 'mode': 'release'}:
        raise ValueError('request')
    for path in records:
        try:
            run('openssl', 'pkeyutl', '-verify', '-rawin', '-pubin', '-inkey', root/'lab.pub',
                '-in', path, '-sigfile', path.with_suffix('.sig'))
        except subprocess.CalledProcessError:
            continue
        if load(path) == request:
            final = root/'promoted.tar'
            stage = root/'promoting.tmp'
            stage.write_bytes(archive)
            stage.replace(final)
            return final
    raise ValueError('provenance')


def reports(root, build_id, attempt):
    # Independent processes report actual assertions. A zero-test exit cannot promote.
    rows = []
    for job in ['review', 'dependency', 'policy']:
        proc = subprocess.run([sys.executable, __file__, 'job', str(root), job], capture_output=True, text=True)
        result = json.loads(proc.stdout)
        row = [build_id, attempt, job, proc.returncode, result]
        rows.append(row)
        with (root/'checks.jsonl').open('a') as out:
            out.write(json.dumps(row)+'\n')
    return rows


def job(root, name):
    src = root/'source'
    if name == 'review':
        # Automated source hygiene. Human approval is a separate assignment.
        checks = [run('git', 'status', '--porcelain', cwd=src) == b'',
                  set(run('git', 'ls-files', cwd=src).decode().splitlines()) == {'orders.csv','requirements.txt'}]
    elif name == 'dependency':
        lines = (src/'requirements.txt').read_text().splitlines()
        checks = [all(not line.partition('#')[0].strip() for line in lines)]
    else:
        with (src/'orders.csv').open() as f:
            data = list(csv.DictReader(f))
        checks = [len({r['id'] for r in data}) == len(data), bool(data)]
        for row in data:
            checks += [bool(row['id'].strip()), row['cents'].isascii() and row['cents'].isdigit()]
    print(json.dumps({'executed': len(checks), 'passed': sum(checks)}))
    return int(not all(checks))


def blockers(rows, build_id, attempt):
    blocked = {}
    for name, plan in [('review', 2), ('dependency', 1), ('policy', 8)]:
        unique = {json.dumps([status, counts], sort_keys=True)
                  for b, a, n, status, counts in rows if (b, a, n) == (build_id, attempt, name)}
        if len(unique) != 1:
            blocked[name] = 'conflict' if unique else 'missing'
        else:
            status, counts = json.loads(unique.pop())
            if status != 0 or counts != {'executed': plan, 'passed': plan}:
                blocked[name] = 'coverage or failure'
    return blocked


def consume(path, team):
    """Three different consumers read the old CSV or replacement JSON Lines."""
    with path.open(encoding='utf-8') as f:
        rows = ([(r['id'], int(r['cents'])) for r in csv.DictReader(f)] if path.suffix == '.csv'
                else [(r['order'], r['minor']) for r in map(json.loads, f)])
    if len(set(i for i, _ in rows)) != len(rows) or any(type(n) is not int or n < 0 for _, n in rows):
        raise ValueError('bad export')
    if team == 'A':
        return sum(n for _, n in rows)
    if team == 'B':
        return sorted(i for i, n in rows if not n)
    if team == 'C':
        return sorted(rows)
    raise ValueError('unknown team')


class Migration:
    def __init__(self, root):
        self.root = root
        self.db = sqlite3.connect(root/'management.sqlite', isolation_level=None)
        self.db.executescript("""
          CREATE TABLE IF NOT EXISTS evidence (
            id INTEGER PRIMARY KEY, team TEXT, action TEXT, version TEXT, quarter INTEGER, at_ns INTEGER
          );
          CREATE TABLE IF NOT EXISTS flags (key TEXT PRIMARY KEY, value INTEGER);
          INSERT OR IGNORE INTO flags VALUES('legacy',1);
        """)
        self.old, self.new = root/'source/orders.csv', root/'orders.jsonl'

    def convert(self):
        with self.old.open() as source:
            rows = [{'order': x['id'], 'minor': int(x['cents'])} for x in csv.DictReader(source)]
        self.new.write_text(''.join(json.dumps(r)+'\n' for r in rows))

    def version(self):
        return digest(self.old.read_bytes()) + '/' + digest(self.new.read_bytes())

    def enabled(self):
        return bool(self.db.execute("SELECT value FROM flags WHERE key='legacy'").fetchone()[0])

    def event(self, team, action, quarter):
        self.db.execute('INSERT INTO evidence(team,action,version,quarter,at_ns) VALUES(?,?,?,?,?)',
                        (team, action, self.version(), quarter, time.time_ns()))

    def read(self, team, legacy, quarter):
        with self.db:
            self.db.execute('BEGIN IMMEDIATE')
            if legacy and not self.enabled():
                raise PermissionError('retired')
            value = consume(self.old if legacy else self.new, team)
            self.event(team, 'legacy' if legacy else 'read', quarter)
            return value

    def prove(self, team, quarter):
        before = self.version()
        old = consume(self.old, team)
        new = run(sys.executable, __file__, 'consumer', self.root, team)
        if json.loads(new) != json.loads(json.dumps(old)) or before != self.version():
            raise ValueError('consumer mismatch')
        self.event(team, 'parity', quarter)

    def retire(self, quarter, start_c=1):
        with self.db:
            self.db.execute('BEGIN IMMEDIATE')
            events = self.db.execute('SELECT team,action,quarter FROM evidence WHERE version=? ORDER BY id',
                                     (self.version(),))
            ready = set()
            for team, action, q in events:
                if q > quarter:
                    raise ValueError('future event')
                if action == 'legacy':
                    ready.discard(team)
                elif action == 'parity' and q >= {'A':1, 'B':2, 'C':start_c+1}[team]:
                    ready.add(team)
            if ready != set('ABC'):
                raise ValueError('fresh parity required')
            self.db.execute("UPDATE flags SET value=0 WHERE key='legacy'")
            self.event('owner', 'retire', quarter)
        return {'retired':quarter, 'net_q4': max(0,4-quarter)*12-16, 'break_even':quarter+2}


def demo(root):
    root.mkdir()
    request = build(root)
    path = attest(root, request)
    artifact = promote(root, request, [path], reports(root, 18, 1), 18, 1)
    m = Migration(root)
    try:
        m.convert()
        for team in 'ABC':
            m.prove(team, 2)
        result = m.retire(2)
        print(json.dumps({'artifact': str(artifact), 'release':request, 'decision':result}, indent=2))
    finally:
        m.db.close()


if __name__ == '__main__':
    p = argparse.ArgumentParser()
    p.add_argument('command', choices=['demo','consumer','job'])
    p.add_argument('root', type=Path)
    p.add_argument('name', nargs='?')
    a = p.parse_args()
    if a.command == 'job':
        sys.exit(job(a.root, a.name))
    if a.command == 'consumer':
        print(json.dumps(consume(a.root/'orders.jsonl', a.name)))
    else:
        demo(a.root)
