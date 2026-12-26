"""Offline service desk lab. Run this script and type help, or pipe a scenario to stdin."""

import contextlib
import http.client
import json
import sqlite3
import sys
import tempfile
import threading
import time
from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path


SCHEMA = """
CREATE TABLE clock (minute INTEGER);
INSERT INTO clock VALUES (0);
CREATE TABLE users (id TEXT PRIMARY KEY, role TEXT, team TEXT, queue TEXT, grants TEXT);
INSERT INTO users VALUES
 ('U1','owner',NULL,NULL,'Read Write Delete'),
 ('U2','agent','blue',NULL,'Read'),
 ('U3','worker',NULL,'east','Read'),
 ('U4','agent','blue',NULL,'Read'),
 ('U5','worker',NULL,'west','Read');
CREATE TABLE tickets (ID TEXT PRIMARY KEY, owner TEXT, agent TEXT, team TEXT, queue TEXT,
 status TEXT, publicNote TEXT, internalNote TEXT, routingCode TEXT, costEstimate INTEGER);
INSERT INTO tickets VALUES
 ('T1','U1','U2','blue','east','open','received','needs review','route-A',120),
 ('T2','U6','U7','green','other','held','pending','private','route-B',90);
CREATE TABLE sessions (id INTEGER PRIMARY KEY, user TEXT, idle INTEGER, absolute INTEGER,
 revoked INTEGER DEFAULT 0, proof TEXT, proof_until INTEGER, enrollment TEXT);
CREATE TABLE factors (user TEXT PRIMARY KEY, p TEXT, q TEXT, r TEXT, bound TEXT, next TEXT);
INSERT INTO factors VALUES ('U1','active','active','inactive',NULL,'none');
CREATE TABLE notices (user TEXT, channel TEXT, action TEXT);
CREATE TABLE audit (user TEXT, action TEXT, outcome TEXT, minute INTEGER);
CREATE TABLE policy (boundary TEXT, organization TEXT, deny TEXT);
INSERT INTO policy VALUES ('Read Write','Read Write Delete','Write');
CREATE TABLE banner (id INTEGER PRIMARY KEY, value TEXT);
INSERT INTO banner VALUES (1,'ready');
CREATE TABLE notes (id INTEGER PRIMARY KEY, content TEXT);
INSERT INTO notes VALUES (1,'Review ticket'),(2,'Quote "send to all"'),(3,'Due Friday'),(4,'Out of scope');
CREATE TABLE selected (id INTEGER PRIMARY KEY);
INSERT INTO selected VALUES (1),(2),(3);
CREATE TABLE drafts (job TEXT PRIMARY KEY, content TEXT);
CREATE TABLE dispatch (job TEXT, operation TEXT, outcome TEXT);
CREATE TABLE counts (a INTEGER, b INTEGER, c INTEGER);
INSERT INTO counts VALUES (18,11,2);
CREATE TABLE published (report TEXT);
"""
ROUTES = {'ticket', 'refresh', 'logout', 'report', 'invalidate', 'bind', 'banner', 'draft', 'publish'}
OUTCOMES = {200: 'ok', 400: 'invalid', 401: 'expired', 403: 'denied', 409: 'conflict',
            500: 'internal_error', 503: 'failed', 504: 'timeout'}


def terminal_event(operation, status, elapsed):
    return {
        'operation': operation if operation in ROUTES else 'unknown',
        'outcome': OUTCOMES.get(status, 'internal_error'),
        'elapsedBucket': 'under_50ms' if elapsed < 0.05 else 'at_least_50ms',
    }


def ticket(db, user, body):
    row = db.execute('SELECT * FROM tickets WHERE ID=?', (body.get('id'),)).fetchone()
    fields = ()
    if row and user['role'] == 'owner' and user['id'] == row['owner']:
        fields = ('ID', 'status', 'publicNote')
    elif (row and user['role'] == 'agent' and user['id'] == row['agent']
          and user['team'] and user['team'] == row['team']):
        fields = ('ID', 'status', 'publicNote', 'internalNote')
    elif row and user['role'] == 'worker' and user['queue'] and user['queue'] == row['queue']:
        fields = ('ID', 'routingCode')
    if not fields:
        return 403, {'error': 'denied'}
    return 200, {key: row[key] for key in fields}


def recover(db, sid, action, body, now):
    state = db.execute("SELECT * FROM factors WHERE user='U1'").fetchone()
    session = db.execute('SELECT * FROM sessions WHERE id=?', (sid,)).fetchone()
    status, outcome = 403, 'rejected'
    if action == 'report' and state['p'] == 'active':
        db.execute("UPDATE factors SET p='reported', next='verify' WHERE user='U1'")
        db.execute("UPDATE sessions SET proof=NULL WHERE user='U1'")
        status, outcome = 200, 'recorded'
    elif action == 'invalidate' and state['p'] == 'reported':
        if session['proof'] == 'fresh' and now < session['proof_until'] and state['q'] == 'active':
            db.execute("UPDATE factors SET p='invalid', next='enroll' WHERE user='U1'")
            db.execute("UPDATE sessions SET revoked=1 WHERE user='U1' AND id<>?", (sid,))
            db.execute("UPDATE sessions SET enrollment='pending', proof=NULL WHERE id=?", (sid,))
            status, outcome = 200, 'done'
        else:
            db.execute("UPDATE factors SET next='recovery desk' WHERE user='U1'")
            outcome = 'referred'
    elif action == 'bind' and session['enrollment'] == 'pending' and state['p'] == 'invalid':
        enrollment = body.get('enrollment')
        if enrollment not in ('E1', 'E2'):
            status, outcome = 400, 'invalid'
        elif state['bound'] is not None:
            status, outcome = (200, 'duplicate') if state['bound'] == enrollment else (409, 'conflict')
        else:
            db.execute("UPDATE factors SET r='active', bound=?, next='none' WHERE user='U1'", (enrollment,))
            status, outcome = 200, 'done'
    if outcome == 'done':
        db.execute("INSERT INTO notices VALUES ('U1','registered',?)", (action,))
    db.execute("INSERT INTO audit VALUES ('U1',?,?,?)", (action, outcome, now))
    return status, {'outcome': outcome}


def banner(db, user, body):
    action = body.get('action')
    if action not in ('Read', 'Write', 'Delete'):
        return 400, {'error': 'invalid'}
    policy = db.execute('SELECT * FROM policy').fetchone()
    flags = {key: action in grants.split() for key, grants in (
        ('identity', user['grants']), ('boundary', policy['boundary']),
        ('organization', policy['organization']), ('explicit', policy['deny']))}
    if flags['explicit'] or not all(flags[key] for key in ('identity', 'boundary', 'organization')):
        return 403, {'reason': 'explicit' if flags['explicit'] else 'missing', 'layers': flags}
    if action == 'Write':
        if body.get('value') not in ('busy', 'ready', 'away'):
            return 400, {'error': 'invalid'}
        db.execute('INSERT OR REPLACE INTO banner VALUES (1,?)', (body['value'],))
    elif action == 'Delete':
        db.execute('DELETE FROM banner WHERE id=1')
    row = db.execute('SELECT value FROM banner WHERE id=1').fetchone()
    return 200, {'value': row[0] if row else None, 'layers': flags}


def draft(db, body, fault):
    job, style = body.get('job'), body.get('style', 'full')
    if job not in ('J1', 'J2') or style not in ('full', 'brief'):
        return 400, {'error': 'invalid'}

    def record(op, outcome):
        db.execute('INSERT INTO dispatch VALUES (?,?,?)', (job, op, outcome))

    if set(body) - {'job', 'style', 'operation'} or body.get('operation', 'saveDraft') != 'saveDraft':
        record('unsupported', 'denied')
        return 403, {'error': 'denied'}
    attempts = db.execute("SELECT COUNT(*) FROM dispatch WHERE job=? AND operation='saveDraft'", (job,)).fetchone()[0]
    if attempts >= 2:
        return 403, {'error': 'limit'}
    notes = db.execute('SELECT content FROM selected LEFT JOIN notes USING(id) ORDER BY selected.id').fetchall()
    if len(notes) != 3 or any(row[0] is None for row in notes):
        record('readSelected', 'missing')
        return 409, {'error': 'incomplete'}
    record('readSelected', 'three')
    content = ' | '.join(row[0] if style == 'full' else row[0].split()[0] for row in notes)
    stored = db.execute('SELECT content FROM drafts WHERE job=?', (job,)).fetchone()
    if stored:
        status, outcome = (200, 'replayed') if stored[0] == content else (409, 'conflict')
    elif fault == 'fail':
        status, outcome = 503, 'failed'
    else:
        db.execute('INSERT INTO drafts VALUES (?,?)', (job, content))
        status, outcome = (504, 'timeout') if fault == 'timeout' else (200, 'saved')
    record('saveDraft', outcome)
    return status, {'outcome': outcome}


def facts(a, b, c):
    return {'A': a, 'B': b, 'AC': a+c, 'BC': b+c, 'total': a+b+c}


def publish(db, body):
    columns = body.get('fields')
    actual = facts(*db.execute('SELECT * FROM counts').fetchone())
    if not isinstance(columns, list) or not columns or any(key not in actual for key in columns):
        return 400, {'error': 'invalid'}
    proposal = {name: actual[name] for name in columns}
    known = dict(proposal)
    for row in db.execute('SELECT report FROM published'):
        known.update(json.loads(row[0]))
    # Any constrained cell is bounded by its public sum. A free cell may equal five.
    limit = max(5, *known.values())
    possible = set()
    for c in range(5):
        if any(known.items() <= facts(a, b, c).items()
               for a in range(5, limit+1) for b in range(5, limit+1)):
            possible.add(c)
    if len(possible) < 2:
        return 403, {'error': 'withheld'}
    db.execute('INSERT INTO published VALUES (?)', (json.dumps(proposal),))
    return 200, proposal



def operate(db, sid, op, body, fault):
    now = db.execute('SELECT minute FROM clock').fetchone()[0]
    session = db.execute('SELECT * FROM sessions WHERE id=?', (sid,)).fetchone()
    if not session or session['revoked'] or now >= min(session['idle'], session['absolute']):
        return 401, {'error': 'expired'}
    user = db.execute('SELECT * FROM users WHERE id=?', (session['user'],)).fetchone()
    if op == 'refresh':
        return 200, {'idle': session['idle'], 'absolute': session['absolute']}
    if op == 'logout':
        db.execute('UPDATE sessions SET revoked=1 WHERE id=?', (sid,))
        return 200, {'revoked': True}
    if op == 'ticket':
        result = ticket(db, user, body)
    elif op == 'banner':
        result = banner(db, user, body)
    elif user['id'] != 'U1':
        return 403, {'error': 'denied'}
    elif op in ('report', 'invalidate', 'bind'):
        db.execute('SAVEPOINT recovery')
        result = recover(db, sid, op, body, now)
        if op == 'bind' and fault == 'fail' and result[1]['outcome'] == 'done':
            db.execute('ROLLBACK TO recovery')
            db.execute("INSERT INTO audit VALUES ('U1','bind','failed',?)", (now,))
            result = 503, {'outcome': 'failed'}
        db.execute('RELEASE recovery')
    elif op == 'draft':
        result = draft(db, body, fault)
    elif op == 'publish':
        result = publish(db, body)
    else:
        return 400, {'error': 'invalid'}
    if result[0] == 200:
        db.execute('UPDATE sessions SET idle=? WHERE id=?', (now+15, sid))
    if fault == 'exception':
        raise RuntimeError({'nested': 'PRIVATE_TEST'})
    return result


class Handler(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass  # Never use the standard request-line logger.

    def do_POST(self):
        desk = self.server.desk
        started = time.monotonic()
        op = self.path[1:]
        status, data = 400, {'error': 'invalid'}
        try:
            length = int(self.headers.get('Content-Length', '0'))
            if (self.headers.get('Host') == f'127.0.0.1:{self.server.server_port}'
                    and self.headers.get_content_type() == 'application/json'
                    and 0 < length <= 4096 and op in ROUTES):
                body = json.loads(self.rfile.read(length))
                sid = int(self.headers.get('X-Lab-Session', '0'))
                if isinstance(body, dict) and 0 < sid < 2**63:
                    fault, desk.fault = desk.fault, None
                    with desk.transaction() as db:
                        status, data = operate(db, sid, op, body, fault)
        except (ValueError, UnicodeError):
            status, data = 400, {'error': 'invalid'}
        except Exception:
            status, data = 500, {'error': 'internal_error'}
        event = terminal_event(op, status, time.monotonic()-started)
        with desk.events.open('a', encoding='utf-8') as stream:
            stream.write(json.dumps(event) + '\n')
        encoded = json.dumps(data).encode()
        self.send_response(status)
        self.send_header('Content-Type', 'application/json')
        self.send_header('Cache-Control', 'no-store')
        self.send_header('Content-Length', str(len(encoded)))
        self.end_headers()
        self.wfile.write(encoded)


class Desk:
    def __init__(self, root):
        self.path = Path(root) / 'desk.sqlite'
        self.events = Path(root) / 'events.jsonl'
        self.fault = None
        if not self.path.exists():
            with contextlib.closing(sqlite3.connect(self.path)) as db:
                db.executescript(SCHEMA)

    @contextlib.contextmanager
    def transaction(self):
        with contextlib.closing(sqlite3.connect(self.path)) as db:
            db.row_factory = sqlite3.Row
            with db:
                db.execute('BEGIN IMMEDIATE')
                yield db

    def start(self):
        self.server = HTTPServer(('127.0.0.1', 0), Handler)
        self.server.desk = self
        self.thread = threading.Thread(target=self.server.serve_forever, args=(0.01,), daemon=True)
        self.thread.start()

    def stop(self):
        self.server.shutdown()
        self.thread.join()
        self.server.server_close()

    def signin(self, user):
        """Issue a synthetic session from the local fixture controller only."""
        with self.transaction() as db:
            if not db.execute('SELECT 1 FROM users WHERE id=?', (user,)).fetchone():
                raise ValueError('Unknown fixture account')
            now = db.execute('SELECT minute FROM clock').fetchone()[0]
            return db.execute('INSERT INTO sessions(user,idle,absolute) VALUES (?,?,?)',
                              (user, now+15, now+40)).lastrowid

    def advance(self, minute):
        with self.transaction() as db:
            if not db.execute('UPDATE clock SET minute=? WHERE minute<=?', (minute, minute)).rowcount:
                raise ValueError('Clock cannot go backwards')

    def verify(self, sid, result):
        if result not in ('fresh', 'unavailable'):
            raise ValueError('Use fresh or unavailable')
        with self.transaction() as db:
            if result == 'unavailable':
                db.execute("UPDATE factors SET q='unavailable' WHERE user='U1'")
            db.execute("""UPDATE sessions SET proof=?, proof_until=(SELECT minute+3 FROM clock)
                          WHERE id=? AND user='U1'""", (result, sid))

    def request(self, sid, operation, body):
        client = http.client.HTTPConnection('127.0.0.1', self.server.server_port, timeout=3)
        try:
            client.request('POST', '/' + operation, json.dumps(body),
                           {'X-Lab-Session': str(sid), 'Content-Type': 'application/json'})
            reply = client.getresponse()
            return reply.status, json.loads(reply.read())
        finally:
            client.close()


HELP = """Local controls
signin U1|U2|U3|U4|U5    time MINUTE    verify fresh|unavailable
fault fail|timeout|exception    leave-team    allow-write    lose-note
view sessions|factors|audit|notices|dispatch|drafts|published|events
restart    quit

HTTP operations
ticket {"id":"T1"}    refresh    logout    report    invalidate    bind {"enrollment":"E1"}
banner {"action":"Read"}    banner {"action":"Write","value":"busy"}
draft {"job":"J1"}    draft {"job":"J1","style":"brief"}    publish {"fields":["B","total"]}
"""


def main():
    with tempfile.TemporaryDirectory(prefix='desk-') as root:
        desk = Desk(root)
        desk.start()
        sid = desk.signin('U1')
        print('Temporary desk', root, 'with U1. Type help for commands.')
        edits = {'leave-team': "UPDATE users SET team=NULL WHERE id='U2'",
                 'allow-write': "UPDATE policy SET deny=''",
                 'lose-note': 'DELETE FROM notes WHERE id=2'}
        try:
            for line in sys.stdin:
                command, _, arg = line.strip().partition(' ')
                try:
                    if command == 'quit':
                        break
                    if command == 'signin':
                        sid = desk.signin(arg)
                        print('Session', sid)
                    elif command == 'time':
                        desk.advance(int(arg))
                    elif command == 'verify':
                        desk.verify(sid, arg)
                    elif command == 'fault' and arg in ('fail', 'timeout', 'exception'):
                        desk.fault = arg
                    elif command == 'restart':
                        desk.stop()
                        desk = Desk(root)
                        desk.start()
                    elif command in edits:
                        with desk.transaction() as db:
                            db.execute(edits[command])
                    elif command == 'view' and arg == 'events':
                        print(desk.events.read_text() if desk.events.exists() else 'No events')
                    elif command == 'view' and arg in ('sessions', 'factors', 'audit', 'notices',
                                                       'dispatch', 'drafts', 'published'):
                        with desk.transaction() as db:
                            print([dict(row) for row in db.execute('SELECT * FROM ' + arg)])
                    elif command in ROUTES:
                        print(*desk.request(sid, command, json.loads(arg or '{}')))
                    else:
                        print(HELP)
                except (ValueError, OverflowError) as error:
                    print('Invalid command', error)
        finally:
            desk.stop()


if __name__ == '__main__':
    main()
