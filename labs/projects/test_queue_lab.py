import sqlite3
from pathlib import Path
import tempfile
import unittest

from queue_lab import Work, database


class Jobs(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.path = Path(folder.name)/'jobs.db'
        self.jobs = Work(self.path)

    def test_cloudlab__late_workers_cannot_exceed_sink_limit(self):
        self.assertEqual(self.jobs.burst(60,5)['depths'],{30:1800,60:3600,120:4800,180:1200})
        with database(self.path) as cx:
            self.assertEqual(cx.execute('SELECT max(n) FROM (SELECT count(*) n FROM audit GROUP BY tick)').fetchone()[0],80)
            self.assertEqual(cx.execute('SELECT max(n) FROM (SELECT count(*) n FROM audit GROUP BY tick,worker)').fetchone()[0],20)
            self.assertEqual(cx.execute('SELECT count(*) FROM jobs').fetchone()[0],13200)
            self.assertEqual(cx.execute('SELECT count(*) FROM results JOIN audit USING(id)').fetchone()[0],12000)

    def test_cloudlab__earlier_capacity_finishes_every_real_row(self):
        self.assertEqual(self.jobs.burst(30,4)['depths'],{30:1800,60:2400,120:3600,180:0})
        self.assertEqual(Work(self.path).remaining(),[0,0,0])
        with database(self.path) as cx:
            self.assertEqual(cx.execute('SELECT count(*) FROM results').fetchone()[0],13200)
            self.assertEqual(cx.execute('SELECT title FROM results WHERE id=1').fetchone()[0],'BLÅ 0')
            self.assertEqual(cx.execute('PRAGMA foreign_key_check').fetchall(),[])

    def test_pen300__essential_first_after_two_degraded_windows(self):
        records = self.jobs.desk()
        self.assertEqual([r['backlog'] for r in records[:3]],[[2,12],[4,24],[0,36]])
        self.assertEqual(records[-1]['backlog'],[0,0])
        with database(self.path) as cx:
            self.assertEqual(cx.execute('SELECT count(*) FROM audit').fetchone()[0],7*28)
            self.assertEqual(cx.execute('SELECT min(tick) FROM jobs JOIN audit USING(id) WHERE level=1').fetchone()[0],3)

    def test_pen300__audit_error_rolls_back_entire_claim(self):
        self.jobs.add(0,urgent=3,routine=2)
        self.jobs.quota(13)
        with database(self.path) as cx:
            cx.execute("""CREATE TRIGGER outage BEFORE INSERT ON audit WHEN NEW.id=2
                       BEGIN SELECT RAISE(ABORT, 'recorder offline'); END""")
        with self.assertRaisesRegex(sqlite3.IntegrityError,'recorder offline'):
            self.jobs.worker(1,0,13)
        with database(self.path) as cx:
            for table in ('results','audit'):
                self.assertEqual(cx.execute('SELECT count(*) FROM '+table).fetchone()[0],0)
            self.assertEqual(cx.execute('SELECT left_now FROM budget').fetchone()[0],13)
            cx.execute('DROP TRIGGER outage')
        self.assertEqual(Work(self.path).worker(2,1,13),13)
        self.assertEqual(self.jobs.remaining(),[0,0,0])

    def test_pen300__insufficient_budget_does_not_skip_a_waiting_priority(self):
        self.jobs.add(1,urgent=2,routine=1)
        self.jobs.quota(2)
        self.assertEqual(self.jobs.worker(1,1,2),0)
        self.assertEqual(self.jobs.remaining(),[2,1,0])
        self.jobs.quota(8)
        self.assertEqual(self.jobs.worker(2,2,8),8)
        self.assertEqual(self.jobs.remaining(),[0,0,0])
