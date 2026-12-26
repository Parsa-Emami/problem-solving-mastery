"""SQLite job service. Worker capacity is a controllable budget per logical tick."""
import argparse
from concurrent.futures import ThreadPoolExecutor
from contextlib import closing, contextmanager
import json
from pathlib import Path
import sqlite3
import time


@contextmanager
def database(path):
    with closing(sqlite3.connect(path, timeout=10)) as cx, cx:
        cx.execute('PRAGMA foreign_keys=ON')
        yield cx


class Work:
    def __init__(self, path):
        self.path = path
        with database(path) as cx:
            cx.execute('PRAGMA journal_mode=WAL')
            cx.executescript("""
              CREATE TABLE IF NOT EXISTS jobs(id INTEGER PRIMARY KEY, level INTEGER, body TEXT, queued INTEGER);
              CREATE INDEX IF NOT EXISTS priority ON jobs(level,id);
              CREATE TABLE IF NOT EXISTS audit(id INTEGER PRIMARY KEY REFERENCES jobs, tick INTEGER, worker INTEGER);
              CREATE TABLE IF NOT EXISTS results(id INTEGER PRIMARY KEY REFERENCES audit, title TEXT);
              CREATE TABLE IF NOT EXISTS budget(id INTEGER PRIMARY KEY, left_now INTEGER CHECK(left_now>=0));
              INSERT OR IGNORE INTO budget VALUES(1,0);
            """)

    def add(self, tick, urgent=0, routine=0, batch=0):
        with database(self.path) as cx:
            cx.executemany('INSERT INTO jobs(level,body,queued) VALUES(?,?,?)',
                           [(kind, json.dumps({'title':'  blå '+str(i)+'  '}),tick)
                            for kind, n in enumerate((urgent,routine,batch)) for i in range(n)])

    def quota(self, units):
        with database(self.path) as cx:
            cx.execute('UPDATE budget SET left_now=? WHERE id=1',(units,))

    @staticmethod
    def process(cx, worker, tick, allowance):
        # Competing worker connections. Claim, debit, audit and delivery share a commit.
        with cx:
            cx.execute('BEGIN IMMEDIATE')
            left, = cx.execute('SELECT left_now FROM budget WHERE id=1').fetchone()
            funds = min(allowance,left)
            if not funds:
                return 0
            jobs = cx.execute("""
                SELECT id,level,body FROM jobs
                WHERE NOT EXISTS (SELECT 1 FROM results WHERE results.id=jobs.id)
                ORDER BY level,id LIMIT ?
            """,(funds,)).fetchall()
            spent = 0
            for ident, level, body in jobs:
                cost = (3,2,1)[level]
                if spent+cost > funds:
                    break  # Strict priority. Never skip an unaffordable head job.
                title = json.loads(body)['title'].strip().upper()
                cx.execute('INSERT INTO audit VALUES(?,?,?)',(ident,tick,worker))
                cx.execute('INSERT INTO results VALUES(?,?)',(ident,title))
                spent += cost
            cx.execute('UPDATE budget SET left_now=left_now-? WHERE id=1',(spent,))
        return spent

    def worker(self, worker, tick, allowance):
        with database(self.path) as cx:
            return self.process(cx,worker,tick,allowance)

    def remaining(self):
        with database(self.path) as cx:
            counts = dict(cx.execute("""SELECT level,count(*) FROM jobs LEFT JOIN results USING(id)
                                          WHERE results.id IS NULL GROUP BY level"""))
        return [counts.get(i,0) for i in range(3)]

    def burst(self, ready=60, total=4):
        if not 0 <= ready <= 120 or not 2 <= total <= 12:
            raise ValueError('expected 0..120 seconds and 2..12 workers')
        depths = {}
        started = time.monotonic()
        with ThreadPoolExecutor(max_workers=total) as pool:
            for tick in range(180):
                self.add(tick,batch=100 if tick < 120 else 20)
                self.quota(80)
                active = total if tick >= ready else 2
                futures = [pool.submit(self.worker,w,tick,20) for w in range(active)]
                for f in futures:
                    f.result()
                if tick+1 in (30,60,120,180):
                    depths[tick+1] = self.remaining()[2]
        return {'depths':depths,'elapsed_seconds':round(time.monotonic()-started,4)}

    def desk(self):
        rows = []
        for tick, limit in enumerate([42,42,60,90,90,90,90]):
            self.add(tick,urgent=16,routine=12)
            self.quota(limit)
            used = self.worker(1,tick,limit)
            rows.append({'tick':tick,'units':used,'backlog':self.remaining()[:2]})
        return rows


if __name__ == '__main__':
    p = argparse.ArgumentParser()
    p.add_argument('mode', choices=['burst','desk'])
    p.add_argument('new_database',type=Path)
    p.add_argument('--ready', type=int, default=60)
    p.add_argument('--workers',type=int,default=4)
    args = p.parse_args()
    if not 0 <= args.ready <= 120 or not 2 <= args.workers <= 12:
        p.error('expected 0..120 seconds and 2..12 workers')
    args.new_database.touch(exist_ok=False)
    service = Work(args.new_database)
    data = service.burst(args.ready,args.workers) if args.mode=='burst' else service.desk()
    print(json.dumps(data,indent=2))
