"""Final transfer exercises using disposable service, browser and native fixtures."""

from contextlib import closing, contextmanager
from http.client import HTTPConnection
from http.server import ThreadingHTTPServer
import json
from pathlib import Path
import sqlite3
import subprocess
import tempfile
from threading import Thread
import unittest

import desk
import test_admission
import test_editor
import test_protobuf


PROJECTS = Path(__file__).resolve().parents[1] / "projects"


class DeskFinals(unittest.TestCase):
    def setUp(self):
        self.root = self.enterContext(tempfile.TemporaryDirectory())
        self.service = desk.Desk(self.root)
        self.service.start()
        self.addCleanup(lambda: self.service.stop())
        self.owner = self.service.signin("U1")

    def restart(self):
        self.service.stop()
        self.service = desk.Desk(self.root)
        self.service.start()

    def sql(self, statement, values=()):
        with closing(sqlite3.connect(self.service.path)) as db, db:
            return db.execute(statement, values).fetchall()

    def post(self, operation, expected=200, sid=None, **body):
        status, result = self.service.request(sid or self.owner, operation, body)
        self.assertEqual(status, expected, (operation, result))
        return result

    def test_appsec__transfer_agent_and_queue_without_reissuing_sessions(self):
        a, b, east, west = [self.service.signin(user) for user in ("U2", "U4", "U3", "U5")]
        public = {"ID": "T1", "status": "open", "publicNote": "received"}
        agent = dict(public, internalNote="needs review")
        route = {"ID": "T1", "routingCode": "route-A"}
        self.sql("ALTER TABLE tickets ADD COLUMN margin TEXT DEFAULT 'PRIVATE_MARGIN'")
        for assignee, worker, old_assignee, old_worker in [(a, east, b, west), (b, west, a, east)]:
            self.assertEqual(self.post("ticket", id="T1"), public)
            self.assertEqual(self.post("ticket", sid=assignee, id="T1"), agent)
            self.assertEqual(self.post("ticket", sid=worker, id="T1"), route)
            for sid in (old_assignee, old_worker):
                self.assertEqual(self.post("ticket", 403, sid, id="T1"), {"error": "denied"})
            if assignee == a:
                self.sql("UPDATE tickets SET agent='U4', queue='west' WHERE ID='T1'")
                self.restart()

    def test_identity__invalidation_transaction_fails_before_commit_then_recovers(self):
        sibling = self.service.signin("U1")
        self.post("report")
        self.service.verify(self.owner, "fresh")
        self.service.advance(2)
        self.service.fault = "exception"
        self.assertEqual(self.post("invalidate", 500), {"error": "internal_error"})
        self.restart()
        self.assertEqual(self.sql("SELECT p,r,next FROM factors"), [("reported", "inactive", "verify")])
        self.assertEqual(self.sql("SELECT action FROM notices"), [])
        self.assertEqual(self.sql("SELECT action FROM audit"), [("report",)])
        self.assertEqual(self.post("refresh", sid=sibling), {"idle": 15, "absolute": 40})
        self.post("invalidate")
        self.post("refresh", 401, sibling)
        self.post("invalidate", 403)
        self.assertEqual(self.sql("SELECT action,channel FROM notices"), [("invalidate", "registered")])
        self.assertEqual(self.sql("SELECT p,r,next FROM factors"), [("invalid", "inactive", "enroll")])
        self.assertEqual(self.sql("SELECT action,outcome FROM audit ORDER BY rowid"),
                         [("report", "recorded"), ("invalidate", "done"), ("invalidate", "rejected")])

    def test_web200__interleaved_sessions_keep_distinct_deadlines_on_restart(self):
        self.service.advance(8)
        later = self.service.signin("U1")
        for minute, sid in [(14, self.owner), (20, later), (28, self.owner)]:
            self.service.advance(minute)
            self.post("ticket", sid=sid, id="T1")
        self.service.advance(34)
        self.assertEqual(self.post("refresh", sid=later), {"idle": 35, "absolute": 48})
        self.restart()
        self.service.advance(35)
        self.post("ticket", 401, later, id="T1")
        self.service.advance(39)
        self.assertEqual(self.post("refresh"), {"idle": 43, "absolute": 40})
        self.service.advance(40)
        self.post("ticket", 401, id="T1")
        self.assertEqual(self.sql("SELECT idle,absolute FROM sessions ORDER BY id"), [(43, 40), (35, 48)])

    def test_web300__wire_size_boundary_and_malformed_payloads_emit_once(self):
        # A legal JSON document can contain whitespace after the object.
        short = b'{"id":"T1","note":"SYNTHETIC_NOTE"}'.ljust(4096)
        for raw, status in [(short, 200), (short + b" ", 400),
                            (b'{"note":"SYNTHETIC_NOTE"', 400), (b'{"note":"\xff"}', 400)]:
            with closing(HTTPConnection("127.0.0.1", self.service.server.server_port, timeout=4)) as client:
                client.request("POST", "/ticket", raw,
                               {"Content-Type": "application/json", "X-Lab-Session": str(self.owner)})
                reply = client.getresponse()
                result = json.loads(reply.read())
                self.assertEqual(reply.status, status)
                self.assertEqual(reply.getheader("Cache-Control"), "no-store")
                if status == 400:
                    self.assertEqual(result, {"error": "invalid"})
        log = self.service.events.read_text(encoding="utf-8")
        self.assertNotIn("SYNTHETIC_NOTE", log)
        events = [json.loads(line) for line in log.splitlines()]
        self.assertEqual([e["outcome"] for e in events], ["ok", "invalid", "invalid", "invalid"])
        for event in events:
            self.assertEqual(set(event), {"operation", "outcome", "elapsedBucket"})
            self.assertEqual(event["operation"], "ticket")
            self.assertIn(event["elapsedBucket"], ["under_50ms", "at_least_50ms"])

    def test_cloud__exhaustive_delete_decisions_match_actual_banner_mutations(self):
        for mask in range(16):
            with self.subTest(mask=mask):
                # Identity, boundary, organization, explicit denial in ascending bit order.
                layers = ["Read Delete" if mask & bit else "Read" for bit in (1, 2, 4)]
                deny = "Delete" if mask & 8 else ""
                self.sql("UPDATE users SET grants=? WHERE id='U1'", (layers[0],))
                self.sql("UPDATE policy SET boundary=?,organization=?,deny=?", (*layers[1:], deny))
                self.sql("INSERT OR REPLACE INTO banner VALUES (1,'away')")
                allowed = mask == 7
                decision = self.post("banner", 200 if allowed else 403, action="Delete")
                self.assertEqual(decision["layers"], {
                    "identity": bool(mask & 1), "boundary": bool(mask & 2),
                    "organization": bool(mask & 4), "explicit": bool(mask & 8)})
                if not allowed:
                    self.assertEqual(decision["reason"], "explicit" if mask >= 8 else "missing")
                self.assertEqual(self.sql("SELECT value FROM banner"), [] if allowed else [("away",)])

    def test_agents__note_revision_drift_after_ambiguous_commit(self):
        self.service.fault = "timeout"
        self.post("draft", 504, job="J1")
        self.sql("UPDATE notes SET content='Due Monday' WHERE id=3")
        self.restart()
        self.assertEqual(self.post("draft", 409, job="J1"), {"outcome": "conflict"})
        self.assertEqual(self.post("draft", 403, job="J1"), {"error": "limit"})
        self.sql("INSERT INTO selected VALUES(4)")
        self.assertEqual(self.post("draft", 409, job="J2"), {"error": "incomplete"})
        self.sql("DELETE FROM selected WHERE id=4")
        self.post("draft", job="J2")
        prefix = 'Review ticket | Quote "send to all" | Due '
        self.assertEqual(self.sql("SELECT job,content FROM drafts ORDER BY job"),
                         [("J1", prefix + "Friday"), ("J2", prefix + "Monday")])
        self.assertEqual(self.sql("SELECT job,outcome FROM dispatch WHERE operation='saveDraft' ORDER BY rowid"),
                         [("J1", "timeout"), ("J1", "conflict"), ("J2", "saved")])
        self.assertEqual(self.sql("SELECT DISTINCT operation FROM dispatch ORDER BY operation"),
                         [("readSelected",), ("saveDraft",)])

    def test_privacy__minimum_group_sizes_tighten_the_disclosure_bound(self):
        self.sql("UPDATE counts SET a=5,b=5,c=1")
        self.assertEqual(self.post("publish", fields=["total"]), {"total": 11})
        self.assertEqual(self.post("publish", fields=["A"]), {"A": 5})
        self.restart()
        # Independent enumeration under A,B >= 5 and C in [0,4].
        worlds = [(5, b, c) for b in range(5, 12) for c in range(5) if 5 + b + c == 11]
        self.assertEqual(worlds, [(5, 5, 1), (5, 6, 0)])
        for key in ("B", "AC"):
            self.assertEqual(self.post("publish", 403, fields=[key]), {"error": "withheld"})
        self.assertEqual(self.post("publish", fields=["BC"]), {"BC": 6})
        self.assertEqual([json.loads(row[0]) for row in self.sql("SELECT report FROM published ORDER BY rowid")],
                         [{"total": 11}, {"A": 5}, {"BC": 6}])


@contextmanager
def native_fixture(base):
    # Reuse the project's isolated build or disposable cluster lifecycle only.
    # A private subclass owns the cleanup stack even when setup fails midway.
    class Fixture(base):
        pass

    try:
        Fixture.setUpClass()
        yield Fixture
    finally:
        Fixture.doClassCleanups()
        for _, error, traceback in Fixture.tearDown_exceptions:
            raise error.with_traceback(traceback)


class PlatformFinals(unittest.TestCase):
    def test_archlab__old_relay_rebuilding_known_fields_loses_explicit_presence(self):
        with native_fixture(test_protobuf.BinaryBilling) as clients:
            invoke = clients.invoke
            for legacy, cents in [("0.00", 0), ("8.07", 807)]:
                for dual in (True, False):
                    with self.subTest(cents=cents, dual=dual):
                        fields = f'order_id: "relay" total_cents: {cents}'
                        if dual:
                            fields += f' total: "{legacy}"'
                        raw = invoke("protoc", "--encode=lab.Bridge", "orders.proto", raw=fields.encode())
                        # Forwarding the original bytes preserves the optional field.
                        amount = str(cents).encode()
                        self.assertEqual(invoke("./orders", "retired", raw=raw), amount)
                        self.assertEqual(invoke("./orders", "read", raw=raw), amount)
                        # A relay rebuilding only declared v1 fields drops unknown tags.
                        decoded = invoke("protoc", "--decode=lab.Old", "orders.proto", raw=raw)
                        known = [line for line in decoded.splitlines() if line.startswith((b"order_id:", b"total:"))]
                        rebuilt = invoke("protoc", "--encode=lab.Old", "orders.proto", raw=b"\n".join(known))
                        self.assertNotEqual(raw, rebuilt)
                        invoke("./orders", "retired", raw=rebuilt, status=2)
                        if dual:
                            self.assertEqual(invoke("./orders", "read", raw=rebuilt), amount)
                        else:
                            self.assertEqual(invoke("./orders", "read", raw=rebuilt, status=2), b"")

    def test_containers__per_container_overrides_are_checked_on_server_dry_run(self):
        with native_fixture(test_admission.Admission) as cluster:
            original = json.loads(cluster.kube("get", "pod", "live", "-o", "json"))
            pod = cluster.pod("handoff")
            helper = cluster.container("reviewer")
            init = cluster.container("prepare")
            pod["spec"]["containers"].append(helper)
            pod["spec"]["initContainers"] = [init]
            cmd = ("create", "--dry-run=server", "-f", "-", "-o", "json")
            for target, field, rejected, restored in [
                (helper, "runAsNonRoot", False, True),
                (init, "seccompProfile", {"type": "Unconfined"}, {"type": "RuntimeDefault"}),
            ]:
                with self.subTest(field=field):
                    target["securityContext"][field] = rejected
                    cluster.kube(*cmd, obj=pod, denied=field)
                    target["securityContext"][field] = restored
                    trial = json.loads(cluster.kube(*cmd, obj=pod))
                    self.assertEqual(trial["metadata"]["name"], "handoff")
            saved = json.loads(cluster.kube("get", "pods", "-o", "json"))["items"]
            self.assertEqual([p["metadata"]["uid"] for p in saved], [original["metadata"]["uid"]])

    def test_reverse_90__preserve_valid_prefix_report_at_every_partial_tail(self):
        with tempfile.TemporaryDirectory() as directory:
            folder = Path(directory)
            sheet, out = folder / "synthetic.bin", folder / "rows.json"

            def publish(payload, status):
                sheet.write_bytes(payload)
                result = subprocess.run(["python3", PROJECTS / "records.py", "report", sheet, out],
                                        cwd=folder, capture_output=True, timeout=8)
                self.assertEqual(result.returncode, status, result.stderr)
                return result.stderr

            prefix = bytes.fromhex("01090102ff7f 0109ff000080")
            last = bytes.fromhex("010c00040000")
            publish(prefix, 0)
            baseline = out.read_bytes()
            self.assertEqual(json.loads(baseline)["sum"], 767)
            for cut in range(1, 6):
                with self.subTest(cut=cut):
                    error = publish(prefix + last[:cut], 2)
                    self.assertIn(b"Truncated row at byte 12", error)
                    self.assertEqual(out.read_bytes(), baseline)
            publish(prefix + last, 0)
            report = json.loads(out.read_bytes())
            self.assertEqual((report["count"], report["sum"]), (3, 1791))
            self.assertEqual([(r["channel"], r["adjusted"]) for r in report["rows"]],
                             [(9, 33280), (9, -32513), (12, 1024)])
            self.assertEqual("".join(r["repacked"] for r in report["rows"]), (prefix + last).hex())

    def test_exp301__long_utf8_input_preserves_distinct_spellings_before_final_error(self):
        with tempfile.TemporaryDirectory() as directory:
            folder = Path(directory)
            binary, notes = folder / "words", folder / "notes.txt"
            subprocess.run(["rustc", "--edition=2021", PROJECTS / "history.rs", "-o", binary],
                           cwd=folder, check=True, timeout=60)
            data = (" " * 8191 + "å leaf\na\u030a lake\nå shore\n\t\n").encode()
            notes.write_bytes(data)
            for mode, copies in [("preview", 0), ("archive", 3), ("intern", 2)]:
                result = subprocess.run([binary, mode, notes], cwd=folder, capture_output=True, timeout=5)
                self.assertEqual(result.returncode, 0, result.stderr)
                self.assertEqual(result.stdout, "å\na\u030a\nå\n\n".encode())
                self.assertEqual(result.stderr, f"records=4 owned={copies}\n".encode())
            notes.write_bytes(data + b"unfinished \xc3")
            result = subprocess.run([binary, "intern", notes], cwd=folder, capture_output=True, timeout=5)
            self.assertEqual(result.returncode, 2)
            self.assertEqual(result.stdout, b"")
            self.assertTrue(result.stderr)

    def test_stacklab__reset_reuses_number_without_approving_an_old_editor(self):
        with ThreadingHTTPServer(("127.0.0.1", 0), test_editor.Editor) as server:
            thread = Thread(target=server.serve_forever, args=(0.02,), daemon=True)
            thread.start()
            try:
                subprocess.run(["node", PROJECTS / "final-probe.mjs", str(server.server_port)],
                               check=True, timeout=60)
            finally:
                server.shutdown()
                thread.join(3)
                self.assertFalse(thread.is_alive())
