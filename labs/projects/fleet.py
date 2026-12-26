"""Small, isolated service fleet. No Docker or external addresses."""
import argparse
from contextlib import closing
from http.client import HTTPConnection, HTTPException
from http.server import BaseHTTPRequestHandler, HTTPServer
import json
from pathlib import Path
import re
import sqlite3
import subprocess
import sys
import time


def init(root):
    root.mkdir(mode=0o700)
    with closing(sqlite3.connect(root/'catalog.db')) as db, db:
        db.execute("CREATE TABLE data(id INTEGER PRIMARY KEY,title TEXT)")
        db.execute("INSERT INTO data VALUES (1,'Blue')")
    (root/'.fleet-lab').write_text('fleet-v1')


def lab(root, name=None):
    marker = root/'.fleet-lab'
    if (root.is_symlink() or marker.is_symlink() or not marker.is_file()
            or marker.read_text() != 'fleet-v1'):
        raise ValueError('Use a fresh fleet directory created by init')
    if name is not None and not re.fullmatch('[A-Za-z][A-Za-z0-9_-]{0,31}', name):
        raise ValueError('Use a single worker name')
    if any(path.is_symlink() for path in root.iterdir()):
        raise ValueError('Linked lab files are not supported')
    return root.resolve()


def serve(root, name, version, warmup=0, defect=False):
    root = lab(root, name)
    # A deterministic startup gate counts probe intervals, not wall-clock seconds.
    remaining = warmup
    booted = not remaining

    class Handler(BaseHTTPRequestHandler):
        def log_message(self, *args):
            pass

        def do_GET(self):
            nonlocal remaining, booted
            status, body = 200, version
            if self.path == '/started' and not booted:
                if remaining:
                    remaining -= 1
                    status, body = 503, 'starting'
                else:
                    booted = True
            elif self.path in ('/ready','/item') and not booted:
                status, body = 503, 'starting'
            elif self.path in ('/ready','/item'):
                try:
                    with closing(sqlite3.connect((root/'catalog.db').as_uri()+'?mode=ro',uri=True)) as db:
                        title, = db.execute('SELECT title FROM data WHERE id=1').fetchone()
                    if self.path == '/item':
                        body = 'inconsistent' if defect else title
                except (sqlite3.Error, TypeError):
                    status, body = 503, 'unavailable'
            elif self.path not in ('/live','/started'):
                status, body = 404, 'unknown'
            if self.path == '/item':
                with (root/(name+'.jsonl')).open('a') as file:
                    file.write(json.dumps([time.time(),status,version])+'\n')
            raw = body.encode()
            self.send_response(status)
            self.send_header('Content-Length',str(len(raw)))
            self.end_headers()
            self.wfile.write(raw)

    with HTTPServer(('127.0.0.1',0),Handler) as server:
        port = root/(name+'.port')
        tmp = port.with_suffix('.new')
        with tmp.open('x') as file:
            file.write(str(server.server_port))
        tmp.replace(port)
        server.serve_forever()


class Instance:
    def __init__(self, root, name):
        self.root, self.name, self.proc = lab(root,name), name, None

    def start(self, version='v1', warmup=0, defect=False):
        if self.proc:
            raise RuntimeError('already started')
        lab(self.root, self.name)
        if version not in ('v1','v2') or type(warmup) is not int or warmup < 0:
            raise ValueError('Unsupported startup configuration')
        self.version, self.warmup, self.defect = version, warmup, defect
        self.startup_misses = 0
        self.live_misses = 0
        self.booted = not warmup
        port = self.root/(self.name+'.port')
        if port.exists():
            raise FileExistsError('Worker name is already in use')
        before = time.monotonic()
        cmd = [sys.executable,__file__,'serve',self.root,self.name,version,'--warmup',str(warmup)]
        if defect:
            cmd.append('--defect')
        self.proc = subprocess.Popen(cmd,stdout=subprocess.DEVNULL)
        try:
            while not port.exists():
                if self.proc.poll() is not None or time.monotonic()-before > 8:
                    raise RuntimeError('startup failed')
                time.sleep(.01)
            self.port = int(port.read_text())
            if self.booted and self.get('/started') != (200,version):
                raise RuntimeError('bad startup response')
        except BaseException:
            self.stop()
            raise
        return time.monotonic()-before

    def stop(self):
        if self.proc:
            self.proc.terminate()
            try:
                self.proc.wait(timeout=1)
            except subprocess.TimeoutExpired:
                self.proc.kill()
                self.proc.wait(timeout=4)
            self.proc = None
            (self.root/(self.name+'.port')).unlink(missing_ok=True)

    def get(self, path, timeout=2):
        if not self.proc or self.proc.poll() is not None:
            return 0, 'stopped'
        try:
            with closing(HTTPConnection('127.0.0.1',self.port,timeout=timeout)) as client:
                client.request('GET',path)
                response = client.getresponse()
                return response.status, response.read().decode()
        except (OSError, HTTPException):
            return 0, 'no response'


class Monitor:
    def probe(self, instance):
        if not instance.proc:
            return 'stopped'
        if not instance.booted:
            if instance.get('/started') != (200,instance.version):
                instance.startup_misses += 1
                if instance.startup_misses >= 12:
                    instance.stop()
                    return 'startup timeout'
                return 'starting'
            instance.booted = True
        live = instance.get('/live',timeout=.2)[0]==200
        instance.live_misses = 0 if live else instance.live_misses+1
        if instance.live_misses >= 3:
            instance.stop()
            instance.start(instance.version, instance.warmup, instance.defect)
            return 'restarted'
        return 'ready' if live and instance.get('/ready')[0]==200 else 'removed'


def alert(root, now):
    root = lab(root)
    windows = [[0,0],[0,0]]
    for path in root.glob('*.jsonl'):
        with path.open() as events:
            for line in events:
                occurred, status, _ = json.loads(line)
                for counter, seconds in zip(windows,[3600,300]):
                    if 0 <= now-occurred < seconds:
                        counter[0] += status >= 500
                        counter[1] += 1
    burn = [1000*bad/total if total else None for bad,total in windows]
    action = ('unknown' if None in burn else 'page' if min(burn)>=14 else 'observe')
    report = {'windows':windows,'burn':burn,'decision':action}
    # A local spool file stands in for delivery to a human.
    pending = root/'pending.page'
    if action == 'page':
        try:
            with pending.open('x') as file:
                json.dump(report,file)
        except FileExistsError:
            pass
    return report


def rollout(root, return_spare=False, fail=False):
    start = time.monotonic()
    # Each patch stops a real worker, replaces its running version, probes it
    # and only readmits it after a known value. The exercise budget is logical.
    workers = [Instance(root,'node'+str(i)) for i in range(12)]
    pending = workers[:11]
    approved = set()
    rows = []
    clock = 0
    try:
        for inst in pending:
            inst.start()
            if inst.get('/item')!=(200,'Blue'):
                raise RuntimeError('initial read failed')
            approved.add(inst)

        def available():
            return sum(w.get('/ready')[0]==200 for w in approved)

        while pending and clock+12 <= 60:
            if return_spare and clock==24:
                spare = workers[-1]
                spare.start()
                approved.add(spare)
            batch = pending[:max(0,available()-9)]
            if not batch:
                break
            for w in batch:
                approved.remove(w)
                w.stop()
            floor = available()
            if floor<9:
                raise RuntimeError('under service floor')
            for w in batch:
                w.start('v2', defect=fail and w==workers[0])
            failed = []
            checks = {}
            for w in batch:
                ready = w.get('/ready')
                item = w.get('/item')
                checks[w.name] = {'ready':list(ready), 'item':list(item)}
                if ready==(200,'v2') and item==(200,'Blue'):
                    approved.add(w)
                    pending.remove(w)
                else:
                    w.stop()
                    failed.append(w.name)
            clock += 12
            rows.append({'minute':clock,'patched':[w.name for w in batch if w in approved],
                         'online_during':floor, 'after':available(), 'failed':failed, 'checks':checks})
            if failed:
                break
        result = {'waves':rows,'remaining':[w.name for w in pending],
                  'duration_seconds':round(time.monotonic()-start,4)}
        (root/'rollout.json').write_text(json.dumps(result,indent=2))
        return result
    finally:
        for worker in workers:
            worker.stop()


def observe(root):
    worker = Instance(root,'watch')
    monitor = Monitor()
    catalog, offline = root/'catalog.db', root/'catalog.offline'
    rows = []
    try:
        launch = worker.start(warmup=8)
        for second in range(5,101,5):
            if second == 70:
                catalog.rename(offline)
            if second == 100:
                offline.rename(catalog)
            state = monitor.probe(worker)
            row = {'second':second, 'state':state, 'pid':worker.proc.pid if worker.proc else None}
            if second in (45,70,100):
                # Independent canary requests include the outage in the HTTP error stream.
                row['canary'] = list(worker.get('/item'))
                row['alert'] = alert(root,time.time())['decision']
            rows.append(row)
        report = {'launch_seconds':launch, 'timeline':rows}
        (root/'probes.json').write_text(json.dumps(report,indent=2))
        return report
    finally:
        worker.stop()
        if offline.exists() and not catalog.exists():
            offline.rename(catalog)


if __name__ == '__main__':
    cli = argparse.ArgumentParser()
    cli.add_argument('mode',choices=['serve','rollout','fault','spare','observe'])
    cli.add_argument('directory',type=Path)
    cli.add_argument('name',nargs='?',default='watch')
    cli.add_argument('version',nargs='?',default='v1')
    cli.add_argument('--warmup',type=int,default=0)
    cli.add_argument('--defect',action='store_true')
    a = cli.parse_args()
    root = a.directory.absolute()
    if a.mode=='serve':
        serve(root,a.name,a.version,a.warmup,a.defect)
    else:
        init(root)
        if a.mode=='observe':
            print(json.dumps(observe(root),indent=2))
        else:
            print(json.dumps(rollout(root,a.mode=='spare',a.mode=='fault'),indent=2))
