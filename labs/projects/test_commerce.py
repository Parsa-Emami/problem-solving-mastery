"""Exercise the storefront over real loopback HTTP with an isolated file per test."""

from concurrent.futures import ThreadPoolExecutor
from contextlib import closing, ExitStack
from email.utils import parsedate_to_datetime
from fractions import Fraction
from http.client import HTTPConnection
from itertools import permutations
import json
from pathlib import Path
import tempfile
from threading import Barrier
import unittest

import commerce


BASKET = {"total": 101, "weights": [["A", 5], ["B", 3], ["C", 2]]}
RECEIPT = {**BASKET, "source": "s", "revision": 2, "delivery": "P", "code": "D", "proof": "receipt"}


class Storefront(unittest.TestCase):
    def setUp(self):
        self.folder = self.enterContext(tempfile.TemporaryDirectory())
        self.db = Path(self.folder) / "test.sqlite"
        self.servers = self.enterContext(ExitStack())
        self.restart()

    def restart(self):
        self.servers.close()
        self.address = self.servers.enter_context(commerce.running(self.db))

    def request(self, method, path, data=None, headers=None, expect=200, gate=None):
        with closing(HTTPConnection(*self.address, timeout=5)) as conn:
            conn.connect()
            if gate:
                gate.wait(timeout=5)
            body = None if data is None else json.dumps(data)
            conn.request(method, path, body, {"Content-Type": "application/json", **(headers or {})})
            response = conn.getresponse()
            raw = response.read()
            if expect is not None:
                self.assertEqual(response.status, expect, raw)
            content = raw.decode() if path == "/" else json.loads(raw)
            return response.status, content, response.headers

    def get(self, path):
        return self.request("GET", path)[1]

    def post(self, path, data, expect=200):
        return self.request("POST", path, data, expect=expect)[1]

    def test_craft__conservation_and_ties_over_every_permutation(self):
        self.assertEqual(self.post("/allocate", BASKET), {"A": 51, "B": 30, "C": 20})
        for lines in permutations([["C", 1], ["A", 1], ["B", 1], ["Z", 0]]):
            result = self.post("/allocate", {"total": 2, "weights": lines})
            self.assertEqual(result, {"A": 1, "B": 1, "C": 0, "Z": 0})
            self.assertEqual(sum(result.values()), 2)
            for name, weight in lines:
                self.assertLess(abs(result[name] - Fraction(2 * weight, 3)), 1)

    def test_craft__exact_large_products_and_rejected_lines(self):
        big = 10**16
        self.assertEqual(self.post("/allocate", {"total": 1, "weights": [["A", big], ["B", big + 1]]}),
                         {"A": 0, "B": 1})
        for invalid in ([], [["A", 0]], [["A", -1]], [["A", True]], [["A", 1], ["A", 1]]):
            with self.subTest(invalid=invalid):
                self.post("/allocate", {"total": 2, "weights": invalid}, 400)
        self.post("/allocate", {**BASKET, "total": 0.5}, 400)

    def test_architecture__hold_correction_and_restart(self):
        missing = dict(RECEIPT, revision=1, proof=None)
        unknown = dict(missing, source="t", code="C", delivery="Q")
        for record in (missing, unknown):
            self.assertEqual(self.post("/feed", record), {"state": "hold", "invoiced": False})
        self.assertEqual(self.get("/ledger")["hold"], [missing, unknown])
        self.assertEqual(self.get("/ledger")["invoices"], [])
        self.restart()
        self.assertEqual(self.post("/feed", RECEIPT), {"state": "delivered", "invoiced": True})
        self.restart()
        self.assertEqual(self.post("/feed", RECEIPT)["state"], "duplicate")
        self.assertEqual(self.post("/feed", dict(missing, revision=0))["state"], "stale")
        self.assertFalse(self.post("/feed", dict(RECEIPT, revision=3))["invoiced"])
        ledger = self.get("/ledger")
        self.assertEqual(ledger["hold"], [unknown])
        self.assertEqual([r["kind"] for r in ledger["history"]], [None, None, "delivered", "delivered"])
        self.assertEqual(ledger["invoices"], [{"delivery": "P", "event": 3,
                                               "shares": {"A": 51, "B": 30, "C": 20}}])

    def test_architecture__translation_and_conflicting_evidence_roll_back(self):
        for rev, (code, proof, kind) in enumerate([
            ("S", None, "dispatched"), ("D", "disposal", "discarded"), ("R", None, "returned")
        ]):
            record = dict(RECEIPT, revision=rev, code=code, proof=proof)
            self.assertEqual(self.post("/feed", record), {"state": kind, "invoiced": False})
        self.assertEqual(self.get("/ledger")["invoices"], [])
        self.post("/feed", dict(RECEIPT, revision=3))
        before = self.get("/ledger")
        self.post("/feed", dict(RECEIPT, revision=3, total=10), 409)
        self.post("/feed", dict(RECEIPT, revision=4, total=10), 409)
        self.assertEqual(self.get("/ledger"), before)
        self.assertFalse(self.post("/feed", dict(RECEIPT, revision=4))["invoiced"])

    def test_architecture__consumer_needs_only_domain_events(self):
        with commerce.database(self.db, write=True) as db:
            for seq, kind in enumerate(["dispatched", "discarded", "returned", "delivered", "delivered"]):
                event = {"seq": seq, "delivery": "D-123", "kind": kind}
                self.assertEqual(commerce.bill(db, event, {"A": 42}), seq == 3)
        self.assertEqual(self.get("/ledger")["invoices"],
                         [{"delivery": "D-123", "event": 3, "shares": {"A": 42}}])

    def test_architecture__concurrent_sources_bill_once(self):
        gate = Barrier(2)

        def send(source):
            record = dict(RECEIPT, source=source)
            return self.request("POST", "/feed", record, gate=gate)[1]["invoiced"]

        with ThreadPoolExecutor(2) as pool:
            self.assertCountEqual(pool.map(send, ["one", "two"]), [True, False])
        ledger = self.get("/ledger")
        self.assertEqual(len(ledger["history"]), 2)
        self.assertEqual(len(ledger["invoices"]), 1)

    def catalog_timeline(self, force):
        rows = []
        for second in (0, 30, 60, 61, 75, 90, 120):
            self.post("/clock", {"second": second})
            if second == 75:
                self.request("PUT", "/catalog", {"title": "Krant"})
                continue
            headers = {"Accept-Language": "sv" if second == 61 else "nl"}
            if force and second == 90:
                headers["Cache-Control"] = "no-cache"
            _, body, h = self.request("GET", "/catalog", headers=headers)
            self.assertEqual(h["Vary"], "Accept-Language")
            self.assertEqual(h["Cache-Control"], "max-age=60")
            stamp = parsedate_to_datetime(h["Date"]).timestamp()
            if second == 0:
                epoch = stamp
            self.assertEqual(stamp + int(h["Age"]), epoch + second)
            rows.append((body["title"], h["X-Cache"], int(h["Age"])))
        self.assertEqual(rows[:4], [("Boek", "200", 0), ("Boek", "hit", 30),
                                    ("Boek", "304", 0), ("Bok", "200", 0)])
        self.assertEqual(self.get("/trace"), [
            [0, "nl", 200, None], [60, "nl", 304, '"nl-1"'], [61, "sv", 200, None],
            [90 if force else 120, "nl", 200, '"nl-1"']])
        return rows[4:]

    def test_design__revalidation_reuses_body_and_expires_at_sixty(self):
        self.assertEqual(self.catalog_timeline(False), [("Boek", "hit", 30), ("Krant", "200", 0)])
        self.post("/clock", {"second": 10}, 400)
        self.request("GET", "/catalog", headers={"Accept-Language": "unknown"}, expect=400)
        self.assertEqual(len(self.get("/trace")), 4)

    def test_design__forced_validation_moves_transfer_and_restart_clears_proxy(self):
        self.assertEqual(self.catalog_timeline(True), [("Krant", "200", 0), ("Krant", "hit", 30)])
        self.restart()
        self.assertEqual(self.get("/trace"), [])
        _, body, headers = self.request("GET", "/catalog")
        self.assertEqual((body["title"], headers["ETag"], headers["X-Cache"]), ("Krant", '"nl-2"', "200"))

    def test_fullstack__repeated_hour_explicit_choice_and_durable_retry(self):
        self.assertIn('type="datetime-local"', self.get("/"))
        data = {"local": "2027-10-31T02:30", "zone": "Europe/Stockholm", "id": "R"}
        self.assertEqual(self.post("/reminders", data, 409)["choices"],
                         {"120": "2027-10-31T00:30Z", "60": "2027-10-31T01:30Z"})
        self.post("/reminders", dict(data, offset=180), 422)
        self.assertEqual(self.get("/reminders"), [])
        later = dict(data, offset=60)
        saved = dict(later, utc="2027-10-31T01:30Z")
        self.assertEqual(self.post("/reminders", later), saved)
        self.restart()
        self.assertEqual(self.post("/reminders", later), saved)
        self.post("/reminders", dict(data, offset=120), 409)
        earlier = dict(data, offset=120, id="S")
        self.post("/reminders", earlier)
        self.assertEqual(self.get("/reminders"), [dict(earlier, utc="2027-10-31T00:30Z"), saved])

    def test_fullstack__spring_gap_then_user_correction(self):
        for zone in ("Europe/Amsterdam", "Europe/Oslo", "Europe/Brussels"):
            data = {"id": zone, "zone": zone, "local": "2027-03-28T02:30"}
            self.post("/reminders", data, 422)
            self.post("/reminders", dict(data, offset=120), 422)
            self.post("/reminders", dict(data, local="2027-02-29T15:00"), 400)
            fixed = dict(data, local="2027-03-28T03:30")
            self.assertEqual(self.post("/reminders", fixed),
                             dict(fixed, offset=120, utc="2027-03-28T01:30Z"))
        self.assertEqual(len(self.get("/reminders")), 3)

    def test_backend__stale_weak_missing_and_merged_writes(self):
        _, original, headers = self.request("GET", "/items/12")
        self.assertEqual(headers["ETag"], '"v7"')
        first = {"title": "Green", "quantity": original["quantity"]}
        second = {"title": "Blue", "quantity": 4}
        _, _, headers = self.request("PUT", "/items/12", first, {"If-Match": '"v7"'})
        self.assertEqual(headers["ETag"], '"v8"')
        self.request("PUT", "/items/12", second, expect=428)
        for validator in ('"v7"', 'W/"v8"'):
            _, _, headers = self.request("PUT", "/items/12", second, {"If-Match": validator}, expect=412)
            self.assertEqual(headers["ETag"], '"v8"')
        current = self.get("/items/12")
        self.assertEqual(current, dict(first, id=12, revision=8))
        merged = {"title": current["title"], "quantity": 4}
        _, _, headers = self.request("PUT", "/items/12", merged, {"If-Match": '"v8"'})
        self.assertEqual(headers["ETag"], '"v9"')
        self.restart()
        self.assertEqual(self.get("/items/12"), dict(merged, id=12, revision=9))

    def test_backend__two_synchronized_http_writers(self):
        gate = Barrier(2)

        def put(data):
            tag = self.request("GET", "/items/12")[2]["ETag"]
            status, _, headers = self.request("PUT", "/items/12", data, {"If-Match": tag},
                                              gate=gate, expect=None)
            return status, headers["ETag"], data

        attempts = [{"title": "Amber", "quantity": 1}, {"title": "Blue", "quantity": 9}]
        with ThreadPoolExecutor(2) as pool:
            results = sorted(pool.map(put, attempts), key=lambda result: result[0])
        self.assertEqual([r[:2] for r in results], [(200, '"v8"'), (412, '"v8"')])
        self.assertEqual(self.get("/items/12"), dict(results[0][2], id=12, revision=8))
