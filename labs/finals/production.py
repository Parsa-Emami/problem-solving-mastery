"""Exercise a real two-process HTTP rollout, reconcile receipts and time a clean restore."""
import argparse
from contextlib import closing, contextmanager
from http.client import HTTPConnection, HTTPException
import json
import math
from pathlib import Path
import sqlite3
import subprocess
import sys
import tempfile
import time

STAGES = (5, 25, 100)
MODES = ('ok', 'cold', 'down', 'drift', 'slow', 'stop')
EXPECTED = {1: 100, 9: 900, 10: 970, 11: 1067}


@contextmanager
def worker(build, mode):
    process = subprocess.Popen([sys.executable, str(Path(__file__).with_name('quote.py')), build, mode],
                               stdout=subprocess.PIPE, text=True)
    try:
        yield int(process.stdout.readline())
    finally:
        process.terminate()
        try:
            process.wait(4)
        except subprocess.TimeoutExpired:
            process.kill()
            process.wait()
        process.stdout.close()


def probe(port, build, quantity=None):
    start = time.monotonic()
    path = '/ready' if quantity is None else '/quote/'+str(quantity)
    with closing(HTTPConnection('127.0.0.1', port, timeout=2)) as conn:
        try:
            conn.request('GET', path)
            response = conn.getresponse()
            data = json.loads(response.read())
            valid = (response.status == 200 and isinstance(data, dict) and data.get('build') == build
                     and (quantity is None or data.get('cents') == EXPECTED[quantity]))
            error = None if valid else ('http' if response.status != 200 else 'integrity')
        except (HTTPException, OSError, ValueError):
            error = 'transport'
    return error, (time.monotonic()-start)*1000


def assess(samples, required):
    elapsed = sorted(ms for _, ms in samples)
    p95 = elapsed[math.ceil(len(elapsed)*.95)-1] if elapsed else None
    errors = [err for err, _ in samples if err]
    reason = None
    if len(samples) < required or not samples:
        reason = 'insufficient'
    elif errors:
        reason = errors[0]
    elif p95 > 100:
        reason = 'latency'
    return dict(count=len(samples), p95_ms=round(p95, 3) if elapsed else None,
                errors=len(errors), reason=reason)


def restore(snapshot, journal, expected):
    """A missing suffix or reordered receipt must fail even when totals still match."""
    start = time.monotonic()
    if [tuple(entry) for entry in journal] != expected:
        raise RuntimeError('receipt mismatch')
    with closing(sqlite3.connect(snapshot)) as src, closing(sqlite3.connect(snapshot.with_suffix('.new'))) as dst:
        src.backup(dst)
        count = dst.execute('SELECT count(*) FROM receipts').fetchone()[0]
        with dst:
            dst.executemany('INSERT INTO receipts VALUES (?,?,?)', journal[count:])
        if dst.execute('PRAGMA integrity_check').fetchone() != ('ok',):
            raise RuntimeError('storage integrity error')
        recovered = dst.execute('SELECT * FROM receipts ORDER BY seq').fetchall()
        if recovered != expected:
            raise RuntimeError('receipt mismatch')
    return dict(snapshot_rows=count, replayed=len(expected)-count, recovered=len(recovered),
                lost=0, restore_ms=round((time.monotonic()-start)*1000, 3))


def rehearse(mode):
    if mode not in MODES:
        raise ValueError(mode)
    stages, log, reason = [], [], None
    with tempfile.TemporaryDirectory() as tmp, worker('blue', 'ok') as blue, \
            worker('green', 'ok' if mode == 'stop' else mode) as green, \
            closing(sqlite3.connect(Path(tmp)/'ledger')) as db:
        snapshot = Path(tmp)/'snapshot'
        db.execute('CREATE TABLE receipts(seq INTEGER PRIMARY KEY, build TEXT, cents INTEGER)')

        def request(build, n):
            quantity = list(EXPECTED)[n % len(EXPECTED)]
            sample = probe(green if build == 'green' else blue, build, quantity)
            if sample[0] is None:
                row = (len(log)+1, build, EXPECTED[quantity])
                db.execute('INSERT INTO receipts VALUES (?,?,?)', row)
                log.append(row)
            return sample

        baseline = assess([request('blue', i) for i in range(20)], 20)
        if baseline['reason']:
            raise RuntimeError('no healthy baseline')
        db.commit()
        with closing(sqlite3.connect(snapshot)) as dst:
            db.backup(dst)
        if probe(green, 'green')[0]:
            reason = 'readiness'
        for percent in STAGES:
            if reason:
                break
            batches = {'blue': [], 'green': []}
            for i in range(200):
                name = 'green' if i % (100//percent) == 0 else 'blue'
                batch = batches[name]
                batch.append(request(name, len(batch)))
            candidate = assess(batches['green'], percent*2)
            control = assess(batches['blue'], (100-percent)*2) if percent < 100 else baseline
            reason = control['reason'] or candidate['reason']
            if mode == 'stop' and percent == 25:
                reason = 'operator'
            stages.append(dict(percent=percent, candidate=candidate, control=control))
            db.commit()
        active = 'blue' if reason else 'green'
        final = assess([request(active, i) for i in range(20)], 20)
        if final['reason']:
            raise RuntimeError('unhealthy after routing decision')
        db.commit()
        expected = db.execute('SELECT * FROM receipts ORDER BY seq').fetchall()
        journal = Path(tmp)/'journal.json'
        journal.write_text(json.dumps(log))
        recovery = restore(snapshot, json.loads(journal.read_text()), expected)
        return dict(mode=mode, stages=stages, baseline=baseline, active=active, reason=reason,
                    final=final, recovery=recovery)


if __name__ == '__main__':
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('mode', choices=(*MODES, 'all'))
    cli.add_argument('--report', type=Path)
    args = cli.parse_args()
    data = [rehearse(mode) for mode in (MODES if args.mode == 'all' else [args.mode])]
    if args.report:
        with args.report.open('x') as out:
            json.dump(data, out, indent=2)
    print(json.dumps(data, indent=2))
