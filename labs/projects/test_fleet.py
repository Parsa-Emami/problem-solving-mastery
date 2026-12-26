import json
import os
from pathlib import Path
import signal
import tempfile
import time
import unittest

import fleet


class Fleet(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name)/'fleet'
        fleet.init(self.root)

    def worker(self, name='first', **options):
        w = fleet.Instance(self.root,name)
        self.addCleanup(w.stop)
        self.assertGreater(w.start(**options),0)
        return w

    def test_ops__server_logs_and_single_page(self):
        worker = self.worker()
        self.assertEqual(worker.get('/item'),(200,'Blue'))
        self.assertEqual(fleet.alert(self.root,time.time())['decision'],'observe')
        (self.root/'catalog.db').rename(self.root/'backup')
        self.assertEqual(worker.get('/item')[0],503)
        self.assertEqual(fleet.alert(self.root,time.time())['decision'],'page')
        pending = self.root/'pending.page'
        first = pending.read_text()
        self.assertEqual(json.loads(first)['windows'],[[1,2],[1,2]])
        worker.get('/item')
        fleet.alert(self.root,time.time())
        self.assertEqual(first,pending.read_text())

    def test_ops__inclusive_threshold_missing_and_expired(self):
        history = self.root/'service.jsonl'
        def write(when,bad,total):
            with history.open('a') as f:
                for index in range(total):
                    f.write(json.dumps([when,503 if index<bad else 200,'v2'])+'\n')
        write(0,100,100)
        write(1,20,500)
        self.assertEqual(fleet.alert(self.root,3600)['decision'],'unknown')
        write(3500,7,500)
        self.assertEqual(fleet.alert(self.root,3600)['burn'],[27,14])
        self.assertEqual(fleet.alert(self.root,3600)['decision'],'page')
        write(3600,0,1)
        self.assertEqual(fleet.alert(self.root,3600)['decision'],'observe')

    def test_devops_60__startup_gate_outage_and_recovery_on_one_child(self):
        report = fleet.observe(self.root)
        self.assertEqual(json.loads((self.root/'probes.json').read_text()),report)
        rows = report['timeline']
        self.assertEqual([r['second'] for r in rows],list(range(5,101,5)))
        self.assertEqual([r['state'] for r in rows],['starting']*8+['ready']*5+['removed']*6+['ready'])
        self.assertEqual(len({r['pid'] for r in rows}),1)
        self.assertEqual([r['canary'] for r in rows if 'canary' in r],
                         [[200,'Blue'],[503,'unavailable'],[200,'Blue']])
        self.assertTrue((self.root/'catalog.db').is_file())
        self.assertFalse((self.root/'watch.port').exists())

    def test_devops_60__twelfth_startup_miss_stops_only_the_affected_worker(self):
        healthy = self.worker()
        slow = self.worker('slow',warmup=12)
        process = slow.proc
        monitor = fleet.Monitor()
        self.assertEqual(slow.get('/ready'),(503,'starting'))
        self.assertEqual(slow.get('/live'),(200,'v1'))
        with self.assertRaises(FileExistsError):
            fleet.Instance(self.root,'first').start()
        self.assertEqual([monitor.probe(slow) for _ in range(11)],['starting']*11)
        self.assertIsNone(process.poll())
        self.assertEqual(monitor.probe(slow),'startup timeout')
        self.assertIsNotNone(process.poll())
        slow.stop()
        self.assertEqual(monitor.probe(slow),'stopped')
        self.assertEqual(healthy.get('/item'),(200,'Blue'))

    def test_devops_60__uninitialized_roots_and_unsafe_paths_are_refused(self):
        outside = self.root.parent/'outside.port'
        outside.write_text('preserve')
        for name in ('../outside',str(outside.with_suffix('')),'subdir/worker',''):
            with self.subTest(name=name), self.assertRaises(ValueError):
                fleet.Instance(self.root,name)
        with self.assertRaises(ValueError):
            fleet.Instance(self.root.parent,'outside')
        (self.root/'first.port').symlink_to(outside)
        with self.assertRaises(ValueError):
            fleet.Instance(self.root,'first')
        self.assertEqual(outside.read_text(),'preserve')

    def test_devops_60__database_is_not_liveness(self):
        worker = self.worker()
        process = worker.proc
        monitor = fleet.Monitor()
        self.assertEqual(monitor.probe(worker),'ready')
        (self.root/'catalog.db').rename(self.root/'backup')
        self.assertEqual([monitor.probe(worker) for _ in range(4)],['removed']*4)
        self.assertIs(process,worker.proc)
        (self.root/'backup').rename(self.root/'catalog.db')
        self.assertEqual(monitor.probe(worker),'ready')

    def test_devops_60__stalled_child_replaced_after_three_misses(self):
        worker = self.worker(version='v2')
        healthy = self.worker('healthy')
        old = worker.proc
        monitor = fleet.Monitor()
        os.kill(old.pid,signal.SIGSTOP)
        for _ in range(2):
            self.assertEqual(monitor.probe(worker),'removed')
            self.assertEqual(monitor.probe(healthy),'ready')
        self.assertIsNone(old.poll())
        self.assertEqual(monitor.probe(worker),'restarted')
        self.assertIsNotNone(old.poll())
        self.assertNotEqual(worker.proc.pid,old.pid)
        self.assertEqual(worker.get('/ready'),(200,'v2'))
        self.assertEqual(worker.get('/item'),(200,'Blue'))

    def test_patch__maintain_floor_and_finish_with_spare(self):
        result = fleet.rollout(self.root,return_spare=True)
        self.assertEqual(json.loads((self.root/'rollout.json').read_text()),result)
        self.assertEqual([len(w['patched']) for w in result['waves']],[2,2,3,3,1])
        self.assertEqual(result['remaining'],[])
        self.assertGreaterEqual(min(w['online_during'] for w in result['waves']),9)
        self.assertEqual(result['waves'][-1]['minute'],60)

    def test_patch__unverified_release_is_quarantined(self):
        result = fleet.rollout(self.root,fail=True)
        self.assertEqual(len(result['waves']),1)
        self.assertEqual(result['waves'][0]['after'],10)
        self.assertEqual(result['waves'][0]['failed'],['node0'])
        self.assertEqual(result['waves'][0]['checks']['node0'],
                         {'ready':[200,'v2'], 'item':[200,'inconsistent']})
        self.assertEqual(result['waves'][0]['checks']['node1'],
                         {'ready':[200,'v2'], 'item':[200,'Blue']})
        self.assertEqual([json.loads(row)[1:] for row in (self.root/'node0.jsonl').read_text().splitlines()],
                         [[200,'v1'],[200,'v2']])
        self.assertEqual(len(result['remaining']),10)
        self.assertIn('node0',result['remaining'])

    def test_patch__fixed_window_leaves_one(self):
        result = fleet.rollout(self.root)
        self.assertEqual(result['remaining'],['node10'])
        self.assertEqual([w['online_during'] for w in result['waves']],[9]*5)
