"""Isolated recovery drill with real SQLite files and a separate validation process."""

import argparse
import contextlib
import json
import os
import sqlite3
import subprocess
import sys
import tempfile
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path


@contextlib.contextmanager
def connect(path):
    with contextlib.closing(sqlite3.connect(path)) as db, db:
        db.row_factory = sqlite3.Row
        yield db


def backup(source, destination):
    with connect(source) as src, connect(destination) as dst:
        src.backup(dst)


def validate(path):
    """Check the staged database in this process. The write probe never persists."""
    if not path.is_file():
        raise FileNotFoundError('Missing staged database')
    with connect(path) as db:
        integrity = db.execute('PRAGMA integrity_check').fetchone()[0]
        rows = [list(row) for row in db.execute('SELECT id,amount FROM orders ORDER BY id')]
        db.execute('BEGIN')
        db.execute('INSERT INTO orders VALUES (999,5)')
        probe = db.execute('SELECT amount FROM orders WHERE id=999').fetchone()[0]
        db.rollback()
        removed = not db.execute('SELECT 1 FROM orders WHERE id=999').fetchone()
    return {'pid': os.getpid(), 'integrity': integrity, 'write': probe == 5 and removed,
            'read': [101, 15] in rows, 'count': len(rows), 'sum': sum(row[1] for row in rows),
            'matches': rows == [[101,15], [102,24], [103,11]]}


class Drill:
    def __init__(self, root):
        self.root = Path(root)
        self.control = self.root / 'control.sqlite'
        self.live = self.root / 'live.sqlite'
        self.snapshot = self.root / 'snapshot.sqlite'
        self.candidate = self.root / 'candidate.sqlite'
        self.journal = self.root / 'journal.json'
        self.manifest = self.root / 'environment.json'
        if self.control.exists():
            return
        with connect(self.live) as db:
            db.execute('CREATE TABLE orders (id INTEGER PRIMARY KEY, amount INTEGER NOT NULL)')
            db.executemany('INSERT INTO orders VALUES (?,?)', [(101,15), (102,24)])
        self.journal.write_text('[[103,11]]')
        with connect(self.control) as db:
            db.executescript("""
                CREATE TABLE run (round INTEGER, paused INTEGER, stop INTEGER, a INTEGER, b INTEGER,
                                  last INTEGER, stage TEXT, ready INTEGER, available INTEGER, validator TEXT);
                INSERT INTO run VALUES (0,0,NULL,NULL,NULL,0,'initial',NULL,NULL,NULL);
                CREATE TABLE log (round INTEGER, minute INTEGER, actor TEXT, event TEXT, evidence TEXT);
            """)

    def evidence(self):
        with connect(self.control) as db:
            return [dict(row) for row in db.execute('SELECT * FROM log ORDER BY rowid')]

    @contextlib.contextmanager
    def gate(self):
        # Serialize checkpoints and stop decisions. A stop takes effect between checkpoints.
        with connect(self.control) as db:
            db.execute('BEGIN IMMEDIATE')
            yield db, db.execute('SELECT * FROM run').fetchone()

    @staticmethod
    def record(db, minute, actor, event, **evidence):
        db.execute('INSERT INTO log SELECT round,?,?,?,? FROM run',
                   (minute, actor, event, json.dumps(evidence, sort_keys=True)))
        return event

    def card(self, actor, action, minute):
        if actor not in ('safety', 'coordinator', 'owner-a', 'owner-b', 'recorder'):
            raise ValueError('Unknown role')
        with self.gate() as (db, run):
            if type(minute) is not int or minute < run['last']:
                raise ValueError('Time must be monotonic')
            db.execute('UPDATE run SET last=?', (minute,))
            if actor == 'safety' and action == 'stop':
                db.execute('UPDATE run SET round=round+1,paused=1,stop=?,a=NULL,b=NULL', (minute,))
                return self.record(db, minute, actor, 'paused', deadline=minute+2)
            if not run['paused']:
                return self.record(db, minute, actor, 'no_stop')
            deadline = run['stop'] + 2
            if action == 'ack' and actor in ('owner-a', 'owner-b'):
                key = 'a' if actor == 'owner-a' else 'b'
                if run[key] is not None:
                    return self.record(db, minute, actor, 'duplicate')
                db.execute(f'UPDATE run SET {key}=?', (minute,))
                return self.record(db, minute, actor, 'ack' if minute <= deadline else 'late')
            missed = [key for key in ('a','b') if run[key] is None or run[key] > deadline]
            approved = actor == 'safety' and action == 'release'
            if approved and not missed:
                db.execute('UPDATE run SET paused=0')
                decision = 'released'
            else:
                decision = 'held'
            self.record(db, minute, actor, decision)
            return self.record(db, minute, 'recorder', decision, deadline=deadline,
                               missing_or_late=missed, authorized=approved)

    def stage(self, fast=False, validator='primary'):
        availability = {'primary': 0, 'late': 55, 'alternate': 48}[validator]
        with self.gate() as (db, run):
            if run['paused'] or run['stage'] != 'initial':
                return 'held'
            # Approval and the backup take place before parallel restore and preparation.
            backup(self.live, self.snapshot)
            with ThreadPoolExecutor(max_workers=2) as pool:
                restore = pool.submit(backup, self.snapshot, self.candidate)
                prepare = pool.submit(self.manifest.write_text, json.dumps({'table': 'orders', 'version': 1}))
                restore.result()
                prepare.result()
            if json.loads(self.manifest.read_text()) != {'table': 'orders', 'version': 1}:
                raise ValueError('Environment not ready')
            with connect(self.candidate) as candidate:
                candidate.executemany('INSERT INTO orders VALUES (?,?)', json.loads(self.journal.read_text()))
            start = run['last']
            approval = start+5
            restored, prepared = approval+(22 if fast else 32), approval+20
            ready = max(restored, prepared)+12
            db.execute("""UPDATE run SET stage='staged', ready=?, last=?, available=?, validator=?""",
                       (ready, ready, availability, validator))
            return self.record(db, ready, 'operator', 'staged', approval=approval, restore=restored,
                               preparation=prepared, replay=ready, available=availability)

    def finish(self, minute, fail_health=False):
        with self.gate() as (db, run):
            if run['paused'] or run['stage'] != 'staged':
                return 'held'
            if type(minute) is not int or minute < run['last']:
                raise ValueError('Time must be monotonic')
            db.execute('UPDATE run SET last=?', (minute,))
            if minute < run['available']:
                return self.record(db, minute, 'operator', 'waiting', available=run['available'])
            finish = minute + 8
            db.execute('UPDATE run SET last=?', (finish,))
            try:
                proc = subprocess.run([sys.executable, '-I', '-B', str(Path(__file__).resolve()),
                                       '--check', str(self.candidate)], capture_output=True, text=True,
                                      timeout=10, check=True)
                proof = json.loads(proc.stdout)
                good = (proof['integrity'] == 'ok' and proof['read'] and proof['write'] and proof['matches']
                        and proof['count'] == 3 and proof['sum'] == 50 and proof['pid'] != os.getpid())
            except (subprocess.SubprocessError, OSError, ValueError, KeyError):
                proof, good = {'status': 'validator_failed'}, False
            self.record(db, finish, run['validator'], 'validation', **proof, slack=60-finish)
            if not good or finish > 60:
                return self.record(db, finish, 'operator', 'held')
            # Attach both files to the control transaction. The candidate is isolated
            # from other writers by the exercise workspace, and rechecked on copy.
            db.execute('ATTACH DATABASE ? AS target', (str(self.live),))
            db.execute('ATTACH DATABASE ? AS candidate', (str(self.candidate),))
            db.execute('SAVEPOINT promotion')
            db.execute('DELETE FROM target.orders')
            db.execute('INSERT INTO target.orders SELECT * FROM candidate.orders')
            rows = [tuple(row) for row in db.execute('SELECT * FROM target.orders ORDER BY id')]
            if fail_health or rows != [(101,15), (102,24), (103,11)]:
                db.execute('ROLLBACK TO promotion')
                result = 'rolled_back'
            else:
                db.execute("UPDATE run SET stage='promoted'")
                result = 'promoted'
            db.execute('RELEASE promotion')
            return self.record(db, finish, 'operator', result)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', type=Path, help=argparse.SUPPRESS)
    parser.add_argument('--validator', choices=('primary','late','alternate'), default='primary')
    parser.add_argument('--fast', action='store_true')
    parser.add_argument('--fail-health', action='store_true')
    parser.add_argument('--pause', choices=('missed','unauthorized','released'))
    options = parser.parse_args()
    if options.check:
        print(json.dumps(validate(options.check)))
        return
    with tempfile.TemporaryDirectory(prefix='recovery-') as root:
        drill = Drill(root)
        drill.stage(options.fast, options.validator)
        ready = drill.evidence()[-1]['minute']
        if options.pause:
            drill.card('safety', 'stop', ready)
            drill.card('owner-a', 'ack', ready+1)
            drill = Drill(root)
            drill.card('owner-b', 'ack', ready+(4 if options.pause == 'missed' else 2))
            role = 'coordinator' if options.pause == 'unauthorized' else 'safety'
            ready += 4 if options.pause == 'missed' else 3
            drill.card(role, 'release', ready)
        result = drill.finish(ready, options.fail_health)
        if result == 'waiting':
            result = drill.finish(55, options.fail_health)
        for row in drill.evidence():
            print(json.dumps(row))
        with connect(drill.live) as db:
            print(result, [tuple(r) for r in db.execute('SELECT * FROM orders ORDER BY id')])


if __name__ == '__main__':
    main()
