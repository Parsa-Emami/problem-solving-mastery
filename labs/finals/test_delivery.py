"""Acceptance exercises against the real local storefront, release, fleet, queue and UDP labs."""

from concurrent.futures import ThreadPoolExecutor
from contextlib import closing
from http.client import HTTPConnection
import json
from pathlib import Path
import sqlite3
import tarfile
import tempfile
from threading import Barrier
import unittest

import commerce
import fleet
import name_service
import queue_lab
import release


class DeliveryFinals(unittest.TestCase):
    def setUp(self):
        self.root = Path(self.enterContext(tempfile.TemporaryDirectory()))

    def store(self):
        return commerce.running(self.root / 'store.db')

    def call(self, address, path, data=None, *, method=None, headers=None, status=200, gate=None):
        with closing(HTTPConnection(*address, timeout=5)) as connection:
            connection.connect()
            if gate:
                gate.wait(timeout=5)
            payload = json.dumps(data) if data is not None else None
            connection.request(method or ('POST' if payload else 'GET'), path, payload,
                               {'Content-Type': 'application/json', **(headers or {})})
            response = connection.getresponse()
            raw = response.read()
            self.assertEqual(response.status, status, raw)
            return (raw.decode() if path == '/' else json.loads(raw)), response.headers

    def test_craft__rescaled_weights_at_the_money_limit_reconcile_with_the_invoice(self):
        total = 2**63-1
        # Dividing products by 12 leaves remainders 11, 4 and 9. A and C take one extra cent.
        split = {'A': 3843071682022823253, 'B': 3074457345618258602, 'C': 2305843009213693952, 'Z': 0}
        weights = [['A',5], ['B',4], ['C',3], ['Z',0]]
        scaled = [[key, weight * 10**18] for key, weight in reversed(weights)]
        with self.store() as shop:
            for lines in (weights, scaled):
                shares, _ = self.call(shop, '/allocate', {'total':total, 'weights':lines})
                self.assertEqual(shares, split)
                self.assertTrue(all(type(value) is int for value in shares.values()))
                self.assertEqual(sum(shares.values()), total)
            order = dict(source='rebate', revision=9, delivery='split', code='D', proof='receipt',
                         total=total, weights=scaled)
            self.call(shop, '/feed', dict(order, total=total+1), status=400)
            self.assertEqual(self.call(shop, '/ledger')[0]['history'], [])
            self.call(shop, '/feed', order)
        with self.store() as shop:
            self.assertEqual(self.call(shop, '/ledger')[0]['invoices'],
                             [{'delivery':'split', 'shares':split, 'event':1}])

    def test_architecture__equal_gross_different_beneficiaries_and_a_corrected_partner(self):
        receipt = dict(source='warehouse', revision=11, delivery='parcel-4', code='D',
                       proof='receipt', total=900, weights=[['north',2], ['south',1]])
        pending = dict(receipt, source='carrier', revision=1, proof=None)
        with self.store() as shop:
            self.call(shop, '/feed', receipt)
            self.call(shop, '/feed', pending)
            before = self.call(shop, '/ledger')[0]
            self.assertEqual(before['hold'], [pending])
            conflict = dict(receipt, source='carrier', revision=2, weights=[['north',1], ['south',2]])
            self.call(shop, '/feed', conflict, status=409)
            self.call(shop, '/feed', dict(conflict, delivery='other'), status=409)
        with self.store() as shop:
            self.assertEqual(self.call(shop, '/ledger')[0], before)
            correction = dict(receipt, source='carrier', revision=2)
            self.assertEqual(self.call(shop, '/feed', correction)[0], {'state':'delivered','invoiced':False})
            ledger = self.call(shop, '/ledger')[0]
            self.assertEqual(ledger['hold'], [])
            self.assertEqual([r['raw'] for r in ledger['history']], [receipt,pending,correction])
            self.assertEqual(ledger['invoices'], [
                {'delivery':'parcel-4','event':1,'shares':{'north':600,'south':300}}])

    def test_design__concurrent_expiry_fetches_each_variant_once_after_an_edit(self):
        with self.store() as shop:
            def read(locale, gate=None):
                body, headers = self.call(shop, '/catalog', headers={'Accept-Language':locale}, gate=gate)
                return body['lang'], body['title'], headers['ETag'], headers['X-Cache'], headers['Age']

            self.assertEqual(read('fr'), ('fr','Livre','"fr-1"','200','0'))
            self.assertEqual(read('de'), ('de','Buch','"de-1"','200','0'))
            self.call(shop, '/clock', {'second':59})
            self.call(shop, '/catalog', {'title':'Guide'}, method='PUT', headers={'Accept-Language':'fr'})
            self.call(shop, '/catalog', {'title':''}, method='PUT', headers={'Accept-Language':'de'}, status=400)
            self.assertEqual(read('fr'), ('fr','Livre','"fr-1"','hit','59'))
            self.call(shop, '/clock', {'second':60})
            gate = Barrier(4)
            with ThreadPoolExecutor(4) as pool:
                rows = list(pool.map(lambda lang: read(lang, gate), ['fr','de','fr','de']))
            self.assertCountEqual(rows, [
                ('fr','Guide','"fr-2"','200','0'), ('fr','Guide','"fr-2"','hit','0'),
                ('de','Buch','"de-1"','304','0'), ('de','Buch','"de-1"','hit','0')])
            trace = self.call(shop, '/trace')[0]
            self.assertEqual(len(trace), 4)
            self.assertCountEqual(trace[2:], [[60,'fr',200,'"fr-1"'], [60,'de',304,'"de-1"']])

    def test_fullstack__preserve_booking_context_across_midnight_and_location_changes(self):
        appointment = {'id':'pickup-9', 'local':'2028-03-01T00:15', 'zone':'Europe/Brussels'}
        expected = dict(appointment, utc='2028-02-29T23:15Z', offset=60)
        with self.store() as shop:
            page, _ = self.call(shop, '/')
            for element in ('name="zone"', 'name="offset"', 'role="status"', 'Europe/Brussels','Europe/Oslo'):
                self.assertIn(element, page)
            self.call(shop, '/reminders', dict(appointment, offset=120), status=422)
            self.assertEqual(self.call(shop, '/reminders', appointment)[0], expected)
        with self.store() as shop:
            oslo = dict(appointment, zone='Europe/Oslo')
            self.call(shop, '/reminders', oslo, status=409)
            self.assertEqual(self.call(shop, '/reminders', dict(appointment, offset=60))[0], expected)
            self.assertEqual(self.call(shop, '/reminders')[0], [expected])
            self.call(shop, '/reminders', dict(oslo, id='pickup-8'))
            self.assertEqual(self.call(shop, '/reminders')[0],
                             [dict(expected, zone='Europe/Oslo', id='pickup-8'), expected])

    def test_backend__restoring_original_fields_does_not_restore_a_stale_write_token(self):
        old = {'title':'Blue', 'quantity':1}
        requested = {'title':'Blue', 'quantity':11}

        def put(shop, data, version, status=200):
            return self.call(shop, '/items/12', data, method='PUT', headers={'If-Match':version}, status=status)

        with self.store() as shop:
            original, headers = self.call(shop, '/items/12')
            self.assertEqual(original, dict(old,id=12,revision=7))
            tag = headers['ETag']
            _, edited = put(shop, {'title':'Black','quantity':0}, tag)
            _, restored = put(shop, old, edited['ETag'])
            self.assertEqual(restored['ETag'], '"v9"')
        with self.store() as shop:
            current, fresh = put(shop, requested, tag, 412)
            self.assertEqual(current, dict(old,id=12,revision=9))
            self.assertEqual(fresh['ETag'], '"v9"')
            saved, final = put(shop, requested, fresh['ETag'])
            self.assertEqual(saved, dict(requested,id=12,revision=10))
            self.assertEqual(final['ETag'], '"v10"')
            self.assertEqual(put(shop, requested, fresh['ETag'], 412)[0], saved)
            self.assertEqual(self.call(shop, '/items/12')[0], saved)

    def test_devsecops__failed_duplicate_order_policy_requires_a_distinct_retry(self):
        request = release.build(self.root)
        statement = release.attest(self.root, request)
        orders = self.root/'source/orders.csv'
        original = orders.read_bytes()
        orders.write_bytes(original.replace(b'C,109', b'A,109'))
        first = release.reports(self.root, 31, 1)
        self.assertEqual(first[-1], [31,1,'policy',1,{'executed':8,'passed':7}])
        orders.write_bytes(original)
        same = release.reports(self.root, 31, 1)
        history = first + same
        self.assertEqual(release.blockers(history,31,1), {'review':'conflict','policy':'conflict'})
        with self.assertRaisesRegex(ValueError, 'checks'):
            release.promote(self.root, request, [statement], history, 31, 1)
        self.assertFalse((self.root/'promoted.tar').exists())
        history += release.reports(self.root, 31, 2)
        saved = [json.loads(line) for line in (self.root/'checks.jsonl').read_text().splitlines()]
        self.assertEqual(saved, history)
        self.assertEqual(len(saved), 9)
        final = release.promote(self.root, request, [statement], saved, 31, 2)
        with tarfile.open(final) as archive:
            self.assertEqual(archive.extractfile('orders.csv').read(), original)

    def test_supply__an_identical_statement_from_an_unapproved_build_station_is_held(self):
        request = release.build(self.root)
        checks = release.reports(self.root, 44, 3)
        spare = self.root/'spare'
        spare.mkdir()
        release.build(spare)
        other = release.attest(spare, request)
        authorized = release.attest(self.root, request)
        self.assertEqual(other.read_bytes(), authorized.read_bytes())
        self.assertNotEqual((self.root/'lab.pub').read_bytes(), (spare/'lab.pub').read_bytes())
        with self.assertRaisesRegex(ValueError, 'provenance'):
            release.promote(self.root, request, [other], checks, 44, 3)
        self.assertFalse((self.root/'promoted.tar').exists())
        final = release.promote(self.root, request, [other,authorized], checks, 44, 3)
        self.assertEqual(final.read_bytes(), (self.root/'build.tar').read_bytes())
        self.assertFalse((self.root/'promoting.tmp').exists())

    def test_principal_90__two_matching_reports_cannot_hide_an_order_swap(self):
        release.build(self.root)
        migration = release.Migration(self.root)
        self.addCleanup(migration.db.close)
        migration.convert()
        swapped = [{'order':'A','minor':109}, {'order':'B','minor':0}, {'order':'C','minor':705}]
        migration.new.write_text(''.join(json.dumps(row)+'\n' for row in swapped))
        for team in 'AB':
            migration.prove(team, 2)
        with self.assertRaisesRegex(ValueError, 'consumer mismatch'):
            migration.prove('C', 2)
        with self.assertRaisesRegex(ValueError, 'fresh parity'):
            migration.retire(2)
        self.assertEqual(migration.read('C', True, 2), [('A',705),('B',0),('C',109)])
        migration.convert()
        migration.prove('C', 3)
        with self.assertRaisesRegex(ValueError, 'fresh parity'):
            migration.retire(3)
        self.assertTrue(migration.enabled())
        for team in 'AB':
            migration.prove(team, 3)
        self.assertEqual(migration.retire(3), {'retired':3, 'net_q4':-4, 'break_even':5})
        with self.assertRaises(PermissionError):
            migration.read('C', True, 4)
        self.assertEqual(migration.read('C', False, 4), [('A',705),('B',0),('C',109)])

    def test_devops_60__a_replacement_must_finish_bootstrap_even_during_catalog_loss(self):
        root = self.root/'startup'
        fleet.init(root)
        node = fleet.Instance(root, 'payments')
        self.addCleanup(node.stop)
        monitor = fleet.Monitor()
        node.start('v2', warmup=11)
        self.assertEqual([monitor.probe(node) for _ in range(12)], ['starting']*11+['ready'])
        child = node.proc
        child.terminate()
        child.wait(timeout=5)
        (root/'catalog.db').rename(root/'offline')
        self.assertEqual([monitor.probe(node) for _ in range(3)], ['removed','removed','restarted'])
        replacement = node.proc
        self.assertIsNot(replacement, child)
        self.assertEqual([monitor.probe(node) for _ in range(11)], ['starting']*11)
        self.assertEqual(node.get('/ready'), (503,'starting'))
        self.assertEqual([monitor.probe(node) for _ in range(4)], ['removed']*4)
        self.assertEqual(node.get('/live'), (200,'v2'))
        (root/'offline').rename(root/'catalog.db')
        self.assertEqual(monitor.probe(node), 'ready')
        self.assertIs(node.proc, replacement)
        self.assertEqual(node.get('/item'), (200,'Blue'))

    def test_ops__unequal_shards_and_future_events_change_the_paging_decision(self):
        root = self.root/'telemetry'
        fleet.init(root)

        def log(name, second, status, count):
            with (root/(name+'.jsonl')).open('a') as output:
                output.write((json.dumps([second,status,'v2'])+'\n') * count)

        log('bulk', 6200, 503, 18)
        log('bulk', 6200, 200, 882)
        log('bulk', 7150, 200, 99)
        log('small', 7180, 503, 1)
        log('ahead', 7600, 503, 100)
        initial = fleet.alert(root, 7200)
        self.assertEqual(initial, {'windows':[[19,1000],[1,100]], 'burn':[19,10], 'decision':'observe'})
        page = root/'pending.page'
        self.assertFalse(page.exists())
        log('small', 7181, 503, 1)
        triggered = fleet.alert(root, 7200)
        self.assertEqual(triggered['decision'], 'page')
        self.assertEqual(triggered['windows'], [[20,1001],[2,101]])
        self.assertEqual(fleet.alert(root, 7500)['decision'], 'unknown')
        self.assertEqual(json.loads(page.read_text()), triggered)

    def test_patch__incorrect_baseline_blocks_the_entire_wave_before_version_change(self):
        root = self.root/'rollout'
        fleet.init(root)
        catalog = root/'catalog.db'
        with closing(sqlite3.connect(catalog)) as db, db:
            db.execute("UPDATE data SET title='Old catalog'")
        with self.assertRaisesRegex(RuntimeError, 'initial read failed'):
            fleet.rollout(root, return_spare=True)
        self.assertFalse((root/'rollout.json').exists())
        self.assertEqual(list(root.glob('*.port')), [])
        logs = list(root.glob('*.jsonl'))
        self.assertEqual([path.name for path in logs], ['node0.jsonl'])
        self.assertEqual(json.loads(logs[0].read_text())[1:], [200,'v1'])
        with closing(sqlite3.connect(catalog)) as db, db:
            db.execute("UPDATE data SET title='Blue'")
        recovered = fleet.rollout(root, return_spare=True)
        delivered = [name for wave in recovered['waves'] for name in wave['patched']]
        self.assertCountEqual(delivered, [f'node{i}' for i in range(11)])
        self.assertEqual(recovered['remaining'], [])
        self.assertTrue(all(w['online_during'] >= 9 for w in recovered['waves']))
        self.assertEqual(list(root.glob('*.port')), [])

    def test_cloudlab__sink_throttling_survives_a_scheduler_restart_and_concurrent_retries(self):
        path = self.root/'sink.db'
        work = queue_lab.Work(path)

        def compete(tick):
            gate = Barrier(5)

            def claim(worker):
                gate.wait(timeout=5)
                return work.worker(worker, tick, 20)

            with ThreadPoolExecutor(5) as pool:
                return sorted(pool.map(claim, range(5)))

        work.add(0, batch=101)
        work.quota(37)
        self.assertEqual(compete(0), [0,0,0,17,20])
        work = queue_lab.Work(path)
        self.assertEqual(compete(0), [0]*5)
        self.assertEqual(work.remaining(), [0,0,64])
        work.add(1, batch=59)
        work.quota(80)
        self.assertEqual(compete(1), [0,20,20,20,20])
        self.assertEqual(work.remaining(), [0,0,43])
        work.quota(80)
        self.assertEqual(compete(2), [0,0,3,20,20])
        self.assertEqual(work.remaining(), [0,0,0])
        with queue_lab.database(path) as db:
            self.assertEqual(db.execute('SELECT tick,COUNT(*) FROM audit GROUP BY tick ORDER BY tick').fetchall(),
                             [(0,37),(1,80),(2,43)])
            self.assertEqual(db.execute('SELECT COUNT(*) FROM jobs JOIN audit USING(id) JOIN results USING(id)')
                             .fetchone(), (160,))
            self.assertEqual(db.execute('SELECT left_now FROM budget').fetchone(), (37,))

    def test_pen300__failed_delivery_preserves_prior_commits_and_drops_only_the_open_batch(self):
        path = self.root/'desk.db'
        work = queue_lab.Work(path)
        work.add(0, urgent=3, routine=2)
        work.quota(13)
        self.assertEqual(work.worker(1, 0, 3), 3)
        with queue_lab.database(path) as db:
            db.execute("""CREATE TRIGGER pause BEFORE INSERT ON results WHEN NEW.id=4
                        BEGIN SELECT RAISE(ABORT, 'delivery offline'); END""")
        with self.assertRaisesRegex(sqlite3.IntegrityError, 'delivery offline'):
            work.worker(2, 0, 10)
        with queue_lab.database(path) as db:
            self.assertEqual(db.execute('SELECT * FROM audit').fetchall(), [(1,0,1)])
            self.assertEqual(db.execute('SELECT id FROM results').fetchall(), [(1,)])
            self.assertEqual(db.execute('SELECT left_now FROM budget').fetchone(), (10,))
            db.execute('DROP TRIGGER pause')
        work = queue_lab.Work(path)
        self.assertEqual(work.remaining(), [2,2,0])
        self.assertEqual(work.worker(3, 1, 10), 10)
        self.assertEqual(work.worker(4, 1, 10), 0)
        with queue_lab.database(path) as db:
            self.assertEqual(db.execute('SELECT id,worker FROM audit JOIN results USING(id) ORDER BY id').fetchall(),
                             [(1,1),(2,3),(3,3),(4,3),(5,3)])
            self.assertEqual(db.execute('SELECT left_now FROM budget').fetchone(), (0,))

    def test_network__shortening_the_authority_lifetime_preserves_prior_negative_leases(self):
        with name_service.authority(ttl=75, minimum=90) as server:
            old, recent, fresh = (name_service.Resolver(server) for _ in range(3))
            self.assertEqual(old.ask(10), ('NXDOMAIN',75,'authority'))
            server.minimum = 5
            self.assertEqual(recent.ask(20), ('NXDOMAIN',5,'authority'))
            server.minimum = 0
            self.assertEqual(fresh.ask(24), ('NXDOMAIN',0,'authority'))
            server.published = True
            self.assertEqual(old.ask(24), ('NXDOMAIN',61,'cache'))
            self.assertEqual(recent.ask(24), ('NXDOMAIN',1,'cache'))
            self.assertEqual(fresh.ask(24), ('192.0.2.17',30,'authority'))
            self.assertEqual(recent.ask(25), ('192.0.2.17',30,'authority'))
            self.assertEqual(old.ask(84), ('NXDOMAIN',1,'cache'))
            self.assertEqual(server.hits, 5)
            self.assertEqual(old.ask(85), ('192.0.2.17',30,'authority'))
            self.assertEqual(server.hits, 6)


if __name__ == '__main__':
    unittest.main()
