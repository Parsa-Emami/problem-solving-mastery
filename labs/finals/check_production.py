"""Exercise local releases and inspect rendered resources without accessing a cluster."""

from contextlib import closing
from http.client import HTTPConnection
import json
import os
from pathlib import Path
import socket
import sqlite3
import subprocess
import sys
import tempfile
import unittest

import cluster
import production


HERE = Path(__file__).resolve().parent


class Routing(unittest.TestCase):
    def test_all_rollout_decisions_reconcile_their_accepted_receipts(self):
        # Count successful receipts independently from stage percentages and the
        # 20 control requests at each end. Bad prices do not become receipts.
        scenarios = {
            'ok':    ('green', None,        [5,25,100], 640, 0),
            'cold':  ('blue',  'readiness', [],          40, 0),
            'down':  ('blue',  'http',      [5],        230, 10),
            'drift': ('blue',  'integrity', [5],        238, 2),
            'slow':  ('blue',  'latency',   [5],        240, 0),
            'stop':  ('blue',  'operator',  [5,25],     440, 0),
        }
        with tempfile.TemporaryDirectory() as root:
            path = Path(root)/'rollout.json'
            result = subprocess.run([sys.executable, '-IB', HERE/'production.py', 'all', '--report', path],
                                    cwd=root, capture_output=True, text=True, check=True, timeout=90)
            report = json.loads(path.read_text())
            self.assertEqual(json.loads(result.stdout), report)
        self.assertCountEqual([r['mode'] for r in report], scenarios.keys())
        for row in report:
            with self.subTest(mode=row['mode']):
                active, reason, stages, accepted, errors = scenarios[row['mode']]
                self.assertEqual((row['active'], row['reason']), (active,reason))
                self.assertEqual([s['percent'] for s in row['stages']], stages)
                for key in ('baseline', 'final'):
                    self.assertEqual(row[key]['count'], 20)
                    self.assertEqual(row[key]['errors'], 0)
                    self.assertIsNone(row[key]['reason'])
                for stage in row['stages']:
                    self.assertEqual(stage['candidate']['count'], 2*stage['percent'])
                    self.assertEqual(stage['candidate']['errors'], errors)
                    self.assertIsNone(stage['control']['reason'])
                recovery = row['recovery']
                self.assertEqual(recovery['snapshot_rows'], 20)
                self.assertEqual(recovery['replayed'], accepted-20)
                self.assertEqual(recovery['recovered'], accepted)
                self.assertEqual(recovery['lost'], 0)
                self.assertGreaterEqual(recovery['restore_ms'], 0)

    def test_readiness_transport_and_content_are_independent(self):
        with production.worker('green', 'cold') as port:
            with closing(HTTPConnection('127.0.0.1', port, timeout=3)) as client:
                client.request('GET','/live')
                response = client.getresponse()
                self.assertEqual(response.status, 200)
                self.assertEqual(json.loads(response.read())['build'], 'green')
            self.assertEqual(production.probe(port, 'green')[0], 'http')
            self.assertEqual(production.probe(port, 'green', 10)[0], 'http')
        with production.worker('blue', 'ok') as port:
            self.assertEqual(production.probe(port, 'green', 10)[0], 'integrity')
            for quantity in (1,9,10,11):
                self.assertIsNone(production.probe(port, 'blue', quantity)[0])
            for route, expected in [('/quote/0',400), ('/quote/-1',404), ('/quote/123456',404)]:
                with closing(HTTPConnection('127.0.0.1', port, timeout=3)) as client:
                    client.request('GET',route)
                    response = client.getresponse()
                    self.assertEqual(response.status, expected)
                    self.assertNotIn('cents',json.loads(response.read()))
        # Reserve a loopback port without a listener so refusal is deterministic.
        with closing(socket.socket()) as silent:
            silent.bind(('127.0.0.1',0))
            self.assertEqual(production.probe(silent.getsockname()[1], 'blue')[0], 'transport')

    def test_nearest_rank_latency_and_insufficient_evidence(self):
        assess = production.assess
        self.assertEqual(assess([], 0)['reason'], 'insufficient')
        self.assertEqual(assess([(None,1)]*9, 10)['reason'], 'insufficient')
        boundary = [(None,10)]*18 + [(None,100),(None,400)]
        self.assertEqual(assess(boundary, 20), {'count':20,'errors':0,'p95_ms':100,'reason':None})
        delayed = [(None,101),(None,400)] + [(None,10)]*18
        self.assertEqual(assess(delayed, 20)['reason'], 'latency')
        delayed[-1] = ('integrity',1)
        self.assertEqual(assess(delayed, 20)['reason'], 'integrity')


class Recovery(unittest.TestCase):
    def setUp(self):
        self.snapshot = Path(self.enterContext(tempfile.TemporaryDirectory()))/'snapshot'
        self.rows = [(1,'blue',100),(2,'blue',900),(3,'green',970),(4,'green',1067)]
        with closing(sqlite3.connect(self.snapshot)) as db, db:
            db.execute('CREATE TABLE receipts(seq INTEGER PRIMARY KEY, build TEXT, cents INTEGER)')
            db.executemany('INSERT INTO receipts VALUES (?,?,?)', self.rows[:2])

    def read(self, path):
        self.assertTrue(path.is_file())
        with closing(sqlite3.connect(path.as_uri()+'?mode=ro', uri=True)) as db:
            self.assertEqual(db.execute('PRAGMA integrity_check').fetchone(), ('ok',))
            return db.execute('SELECT * FROM receipts ORDER BY seq').fetchall()

    def test_independent_restore_replays_suffix_and_can_repeat(self):
        for _ in range(2):
            data = production.restore(self.snapshot, self.rows, self.rows)
            self.assertEqual((data['snapshot_rows'], data['replayed'], data['recovered'], data['lost']),
                             (2,2,4,0))
            self.assertEqual(self.read(self.snapshot), self.rows[:2])
            self.assertEqual(self.read(self.snapshot.with_suffix('.new')), self.rows)

    def test_missing_extra_duplicate_and_balanced_misallocation_fail(self):
        cases = {
            'missing': self.rows[:-1],
            'extra': self.rows+[(5,'green',970)],
            'duplicate': self.rows[:3]+[self.rows[2]],
            'reordered': self.rows[:2]+self.rows[2:][::-1],
            'wrong prefix': [(1,'blue',99)]+self.rows[1:],
            'reassigned': self.rows[:2]+[(3,'green',1067),(4,'green',970)],
            'wrong build': self.rows[:2]+[(3,'blue',970),self.rows[3]],
        }
        for incident, journal in cases.items():
            with self.subTest(incident=incident):
                with self.assertRaisesRegex(RuntimeError,'receipt mismatch'):
                    production.restore(self.snapshot, journal, self.rows)
                self.assertEqual(self.read(self.snapshot), self.rows[:2])
                self.assertFalse(self.snapshot.with_suffix('.new').exists())
        self.assertEqual(production.restore(self.snapshot, self.rows, self.rows)['lost'], 0)

    def test_wrong_snapshot_prefix_cannot_be_repaired_by_valid_journal_tail(self):
        with closing(sqlite3.connect(self.snapshot)) as db, db:
            db.execute("UPDATE receipts SET build='green' WHERE seq=1")
        with self.assertRaisesRegex(RuntimeError,'receipt mismatch'):
            production.restore(self.snapshot, self.rows, self.rows)
        self.assertEqual(self.read(self.snapshot), [(1,'green',100), self.rows[1]])


class ClusterContract(unittest.TestCase):
    def test_render_is_local_and_service_routes_only_to_the_managed_pods(self):
        # A path with no executables makes accidental invocation of cluster tools fail.
        with tempfile.TemporaryDirectory() as root:
            rendered = subprocess.check_output([sys.executable,'-IB', HERE/'cluster.py','--render'],
                                               cwd=root, env={**os.environ, 'PATH':root}, timeout=10)
            self.assertEqual(list(Path(root).iterdir()), [])
        resources = json.loads(rendered)
        self.assertEqual(resources, cluster.manifests('mastery-quote:example'))
        self.assertCountEqual([o['kind'] for o in resources], ['Deployment','Service','PodDisruptionBudget'])
        specs = {item['kind']:item['spec'] for item in resources}
        deployment = specs['Deployment']
        service = specs['Service']
        budget = specs['PodDisruptionBudget']
        for obj in resources:
            self.assertEqual(obj['metadata']['name'], 'quote')
            self.assertEqual(obj['metadata'].get('namespace','final'), 'final')
        labels = deployment['template']['metadata']['labels']
        self.assertEqual(labels, {'app':'quote'})
        self.assertEqual(deployment['selector'], {'matchLabels':labels})
        self.assertEqual(service['selector'], labels)
        self.assertEqual(budget['selector'], {'matchLabels':labels})
        self.assertEqual(service.get('type','ClusterIP'), 'ClusterIP')
        self.assertFalse(service.get('externalIPs'))
        self.assertFalse(service.get('publishNotReadyAddresses'))
        self.assertEqual(service['ports'], [{'port':8080,'targetPort':8080}])
        self.assertEqual(budget['minAvailable'], 1)
        self.assertEqual(deployment['replicas'], 2)
        self.assertGreater(deployment['minReadySeconds'], 0)
        self.assertEqual(deployment['strategy'], {
            'type':'RollingUpdate','rollingUpdate':{'maxUnavailable':0,'maxSurge':1}})

    def test_unprivileged_pod_and_disposable_image_contract(self):
        deployment, = [o for o in cluster.manifests('mastery-quote:isolated') if o['kind']=='Deployment']
        pod = deployment['spec']['template']['spec']
        self.assertIs(pod['automountServiceAccountToken'], False)
        for field in ('hostNetwork','hostPID','hostIPC','volumes','initContainers','ephemeralContainers'):
            self.assertFalse(pod.get(field))
        security = pod['securityContext']
        self.assertIs(security['runAsNonRoot'], True)
        self.assertEqual(security['runAsUser'], 65532)
        self.assertEqual(security['seccompProfile']['type'], 'RuntimeDefault')
        container, = pod['containers']
        self.assertEqual(container['image'], 'mastery-quote:isolated')
        self.assertEqual(container['imagePullPolicy'], 'Never')
        self.assertEqual(container['args'], ['blue','ok'])
        self.assertEqual(container['ports'], [{'containerPort':8080}])
        context = container['securityContext']
        self.assertIs(context['allowPrivilegeEscalation'], False)
        self.assertIs(context['readOnlyRootFilesystem'], True)
        self.assertEqual(context['capabilities']['drop'], ['ALL'])
        self.assertFalse(context['capabilities'].get('add'))
        self.assertFalse(context.get('privileged'))
        self.assertFalse(container.get('volumeMounts'))
        for field, path in [('livenessProbe','/live'), ('readinessProbe','/ready')]:
            self.assertEqual(container[field]['httpGet'], {'path':path,'port':8080})
        for field in ('limits','requests'):
            self.assertEqual(set(container['resources'][field]), {'cpu','memory'})

    def test_image_uses_unprivileged_user_and_explicit_pod_mode(self):
        lines = [s.strip() for s in (HERE/'Dockerfile').read_text().splitlines() if s.strip()]
        self.assertIn('COPY quote.py /srv/quote.py', lines)
        self.assertEqual([s for s in lines if s.startswith('USER ')], ['USER 65532:65532'])
        entry, = [s.partition(' ')[2] for s in lines if s.startswith('ENTRYPOINT ')]
        self.assertEqual(json.loads(entry), ['python','-IB','/srv/quote.py','--pod'])


if __name__ == '__main__':
    unittest.main()
