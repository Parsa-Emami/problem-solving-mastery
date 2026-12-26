"""Integration tests use HTTP, independent SQLite connections and the on-disk event log."""

import contextlib
import io
import json
import sqlite3
import tempfile
import unittest
from concurrent.futures import ThreadPoolExecutor

import desk


class DeskTests(unittest.TestCase):
    def setUp(self):
        root = tempfile.TemporaryDirectory()
        self.addCleanup(root.cleanup)
        self.root = root.name
        self.service = desk.Desk(self.root)
        self.service.start()
        self.addCleanup(lambda: self.service.stop())
        self.sid = self.service.signin('U1')

    def restart(self):
        self.service.stop()
        self.service = desk.Desk(self.root)
        self.service.start()

    def query(self, statement):
        with contextlib.closing(sqlite3.connect(self.service.path)) as db, db:
            return db.execute(statement).fetchall()

    def call(self, op, status=200, sid=None, **body):
        actual, response = self.service.request(sid or self.sid, op, body)
        self.assertEqual(actual, status, response)
        return response

    def test_appsec__exact_wire_fields_across_five_roles_and_two_tickets(self):
        owner = {'ID': 'T1', 'status': 'open', 'publicNote': 'received'}
        for user, expected in [('U1', owner), ('U2', {**owner, 'internalNote': 'needs review'}),
                               ('U3', {'ID': 'T1', 'routingCode': 'route-A'}), ('U4', None), ('U5', None)]:
            with self.subTest(user=user):
                sid = self.service.signin(user)
                denied = {'error': 'denied'}
                self.assertEqual(self.call('ticket', 200 if expected else 403, sid, id='T1'), expected or denied)
                self.assertEqual(self.call('ticket', 403, sid, id='T2'), denied)

    def test_appsec__membership_changes_apply_to_existing_session(self):
        sid = self.service.signin('U2')
        self.assertIn('internalNote', self.call('ticket', sid=sid, id='T1'))
        self.query("UPDATE users SET team=NULL WHERE id='U2'")
        self.assertEqual(self.call('ticket', 403, sid, id='T1', team='blue'), {'error': 'denied'})

    def test_identity__rollback_binding_then_retry_and_replay_across_restart(self):
        other = self.service.signin('U1')
        self.call('report')
        self.service.verify(self.sid, 'fresh')
        self.service.advance(2)
        self.call('invalidate')
        self.call('refresh', 401, other)
        self.service.fault = 'fail'
        self.call('bind', 503, enrollment='E1')
        self.assertEqual(self.query('SELECT p,q,r,bound FROM factors'), [('invalid','active','inactive',None)])
        self.assertEqual(self.query('SELECT action FROM notices'), [('invalidate',)])
        self.call('bind', enrollment='E1')
        self.restart()
        self.assertEqual(self.call('bind', enrollment='E1'), {'outcome': 'duplicate'})
        self.call('bind', 409, enrollment='E2')
        self.assertEqual(self.query('SELECT r,bound FROM factors'), [('active','E1')])
        self.assertEqual(self.query('SELECT * FROM notices ORDER BY rowid'),
                         [('U1','registered','invalidate'), ('U1','registered','bind')])
        self.assertEqual(self.query('SELECT * FROM audit ORDER BY rowid'), [
            ('U1','report','recorded',0), ('U1','invalidate','done',2), ('U1','bind','failed',2),
            ('U1','bind','done',2), ('U1','bind','duplicate',2), ('U1','bind','conflict',2)])

    def test_identity__unavailable_factor_cannot_be_replaced_with_an_address(self):
        self.call('report')
        self.service.verify(self.sid, 'unavailable')
        self.assertEqual(self.call('invalidate', 403, address='PRIVATE_TEST', proof='fresh'), {'outcome': 'referred'})
        self.call('bind', 403, enrollment='E1')
        self.assertEqual(self.query('SELECT p,q,r,next FROM factors'),
                         [('reported','unavailable','inactive','recovery desk')])
        self.assertEqual(self.query('SELECT * FROM notices'), [])
        self.assertNotIn('PRIVATE_TEST', repr(self.query('SELECT * FROM audit')))

    def test_identity__fresh_check_is_session_bound_and_expires(self):
        self.call('report')
        self.service.verify(self.sid, 'fresh')
        self.call('invalidate', 403, self.service.signin('U1'))
        self.service.advance(3)
        self.call('invalidate', 403)
        self.assertEqual(self.query('SELECT p FROM factors'), [('reported',)])

    def test_web200__absolute_expiry_has_priority_over_action_deadline(self):
        for now in (12, 24, 36):
            self.service.advance(now)
            self.call('ticket', id='T1')
            self.assertEqual(self.query('SELECT idle,absolute FROM sessions'), [(now+15,40)])
        self.service.advance(39)
        self.assertEqual(self.call('refresh'), {'idle': 51, 'absolute': 40})
        self.restart()
        self.service.advance(40)
        self.call('ticket', 401, id='T1')
        self.assertEqual(self.query('SELECT idle,absolute FROM sessions'), [(51,40)])

    def test_web200__background_and_rejected_actions_cannot_postpone_expiry(self):
        self.service.advance(14)
        self.call('refresh')
        self.call('ticket', 403, id='T2')
        self.service.advance(15)
        self.call('ticket', 401, id='T1')
        self.assertEqual(self.query('SELECT idle FROM sessions'), [(15,)])

    def test_web200__logout_revokes_both_tabs_but_not_an_independent_session(self):
        separate = self.service.signin('U1')
        self.service.advance(5)
        self.call('logout')
        self.restart()
        self.service.advance(6)
        self.call('ticket', 401, id='T1')
        self.call('ticket', 200, separate, id='T1')

    def test_web300__success_invalid_and_exception_emit_one_terminal_record(self):
        data = {'extra': 'PRIVATE_TEST', 'nested': {'error': 'PRIVATE_TEST'}, 'operation': 'PRIVATE_TEST'}
        stderr = io.StringIO()
        with contextlib.redirect_stderr(stderr):
            self.call('ticket', id='T1', **data)
            self.call('banner', 400, action='invalid', **data)
            self.service.advance(7)
            self.service.fault = 'exception'
            self.assertEqual(self.call('ticket', 500, id='T1', **data), {'error': 'internal_error'})
        self.assertEqual(self.query('SELECT idle FROM sessions'), [(15,)])  # no partial action
        raw = self.service.events.read_text()
        self.assertNotIn('PRIVATE_TEST', raw + stderr.getvalue())
        events = [json.loads(row) for row in raw.splitlines()]
        self.assertEqual([(row['operation'], row['outcome']) for row in events],
                         [('ticket','ok'), ('banner','invalid'), ('ticket','internal_error')])
        for event in events:
            self.assertEqual(set(event), {'operation', 'outcome', 'elapsedBucket'})
            self.assertIn(event['elapsedBucket'], ('under_50ms', 'at_least_50ms'))

    def test_web300__invalid_path_and_permitted_key_cannot_carry_arbitrary_values(self):
        self.call('PRIVATE_TEST', 400, outcome='PRIVATE_TEST')
        self.restart()
        self.call('ticket', 403, id='T2', elapsedBucket='PRIVATE_TEST')
        raw = self.service.events.read_text()
        self.assertNotIn('PRIVATE_TEST', raw)
        self.assertEqual([(e['operation'], e['outcome']) for e in map(json.loads, raw.splitlines())],
                         [('unknown','invalid'), ('ticket','denied')])

    def test_cloud__explicit_deny_and_boundary_protect_persisted_value(self):
        self.assertEqual(self.call('banner', action='Read')['value'], 'ready')
        write = self.call('banner', 403, action='Write', value='busy')
        self.assertEqual(write, {'reason': 'explicit', 'layers': {
            'identity': True, 'boundary': True, 'organization': True, 'explicit': True}})
        delete = self.call('banner', 403, action='Delete')
        self.assertEqual(delete['reason'], 'missing')
        self.assertFalse(delete['layers']['boundary'])
        self.assertEqual(self.query('SELECT value FROM banner'), [('ready',)])

    def test_cloud__grant_intersection_tracks_live_policy_changes(self):
        self.query("UPDATE policy SET deny=''")
        self.call('banner', action='Write', value='busy')
        reader = self.service.signin('U2')
        self.restart()
        self.assertEqual(self.call('banner', sid=reader, action='Read')['value'], 'busy')
        self.assertFalse(self.call('banner', 403, reader, action='Write', value='away')['layers']['identity'])
        self.query("UPDATE policy SET organization='Read'")
        self.assertFalse(self.call('banner', 403, action='Write', value='away')['layers']['organization'])
        self.assertEqual(self.query('SELECT value FROM banner'), [('busy',)])

    def test_agents__only_selected_content_reaches_the_draft(self):
        for op in ('send', 'delete', 'searchAll'):
            self.call('draft', 403, job='J1', operation=op)
        self.call('draft', 403, job='J1', destination='outside')
        self.call('draft', job='J1')
        self.assertEqual(self.query('SELECT * FROM drafts'),
                         [('J1','Review ticket | Quote "send to all" | Due Friday')])
        self.assertEqual(self.query('SELECT COUNT(*) FROM notes'), [(4,)])
        self.assertEqual(self.query("SELECT COUNT(*) FROM dispatch WHERE outcome='denied'"), [(4,)])

    def test_agents__timeout_retry_and_changed_content_preserve_single_effect(self):
        for job in ('J1','J2'):
            self.service.fault = 'timeout'
            self.call('draft', 504, job=job)
        before = self.query('SELECT * FROM drafts ORDER BY job')
        self.assertEqual(len(before), 2)
        self.restart()
        self.assertEqual(self.call('draft', job='J1'), {'outcome': 'replayed'})
        self.assertEqual(self.call('draft', 409, job='J2', style='brief'), {'outcome': 'conflict'})
        self.call('draft', 403, job='J1')
        self.assertEqual(self.query('SELECT * FROM drafts ORDER BY job'), before)

    def test_agents__missing_source_and_save_failure_leave_no_partial_draft(self):
        self.service.fault = 'fail'
        self.call('draft', 503, job='J1')
        self.query('DELETE FROM notes WHERE id=2')
        self.assertEqual(self.call('draft', 409, job='J1'), {'error': 'incomplete'})
        self.assertEqual(self.query('SELECT * FROM drafts'), [])

    def test_privacy__combined_release_considers_every_prior_publication(self):
        self.assertEqual(self.call('publish', fields=['B','total']), {'B': 11, 'total': 31})
        self.restart()
        for fields in (['A','B'], ['A','BC'], ['A','B','total']):
            self.assertEqual(self.call('publish', 403, fields=fields), {'error': 'withheld'})
        self.assertEqual(self.call('publish', fields=['AC']), {'AC': 20})
        self.assertEqual([json.loads(row[0]) for row in self.query('SELECT report FROM published ORDER BY rowid')],
                         [{'B': 11, 'total': 31}, {'AC': 20}])

    def test_privacy__redesigns_safe_alone_cannot_be_published_together(self):
        self.call('publish', 400, fields=['C'])
        self.call('publish', 403, fields=['A','B','total'])
        with ThreadPoolExecutor(max_workers=2) as pool:
            futures = [pool.submit(self.service.request, self.sid, 'publish', {'fields': fields})
                       for fields in (['A','B'], ['A','BC'])]
        self.assertEqual(sorted(f.result()[0] for f in futures), [200,403])
        self.assertEqual(self.query('SELECT COUNT(*) FROM published'), [(1,)])


if __name__ == '__main__':
    unittest.main()
