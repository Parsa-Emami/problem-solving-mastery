"""Run a disposable inventory service and independent client checks on loopback."""
import argparse
import json
import sqlite3
from contextlib import contextmanager
from http.client import HTTPConnection
from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path
from tempfile import TemporaryDirectory
from threading import Event, Thread
from time import perf_counter


@contextmanager
def database(path):
    db = sqlite3.connect(path, timeout=2)
    try:
        with db:
            yield db
    finally:
        db.close()


def initialize(path):
    with database(path) as db:
        db.execute("CREATE TABLE items (operation TEXT PRIMARY KEY, name TEXT NOT NULL)")


def service(path, unavailable):
    class Handler(BaseHTTPRequestHandler):
        def log_message(self, *args):
            pass

        def reply(self, status, data):
            body = json.dumps(data).encode()
            self.send_response(status)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)

        def do_GET(self):
            if self.path == "/healthz":
                return self.reply(200, "alive")
            if self.path not in ("/items", "/readyz"):
                return self.reply(404, "unknown path")
            if unavailable.is_set():
                return self.reply(503, "dependency unavailable")
            with database(path) as db:
                rows = db.execute("SELECT operation,name FROM items ORDER BY operation").fetchall()
            self.reply(200, rows if self.path == "/items" else "ready")

        def do_POST(self):
            if self.path != "/items":
                return self.reply(404, "unknown path")
            if unavailable.is_set():
                return self.reply(503, "dependency unavailable")
            length = int(self.headers["Content-Length"])
            item = json.loads(self.rfile.read(length))
            key, name = item["operation"], item["name"]
            with database(path) as db:
                inserted = db.execute("INSERT OR IGNORE INTO items VALUES (?,?)", (key, name)).rowcount
                original = db.execute("SELECT name FROM items WHERE operation=?", (key,)).fetchone()[0]
            if name != original:
                return self.reply(409, "conflicting retry")
            self.reply(201 if inserted else 200, [key, original])

    return Handler


@contextmanager
def running(path):
    unavailable = Event()
    with HTTPServer(("127.0.0.1", 0), service(path, unavailable)) as server:
        thread = Thread(target=server.serve_forever, args=(0.02,), daemon=True)
        thread.start()

        def call(endpoint, item=None):
            client = HTTPConnection(*server.server_address, timeout=3)
            try:
                if item is None:
                    client.request("GET", endpoint)
                else:
                    client.request("POST", endpoint, json.dumps(item))
                response = client.getresponse()
                return response.status, json.loads(response.read())
            finally:
                client.close()
        try:
            yield call, unavailable
        finally:
            server.shutdown()
            thread.join()


def require(condition, message):
    if not condition:
        raise RuntimeError(message)


def readiness(call, failure):
    results = []
    for broken in (False, True, False):
        failure.set() if broken else failure.clear()
        results.append([call(path)[0] for path in ("/healthz", "/readyz", "/items")])
    require(results == [[200]*3, [200, 503, 503], [200]*3], "Probe contract failed")
    return {"columns": ["live", "ready", "read"], "before_during_after": results}


def retry(call):
    item = {"operation": "demo-1", "name": "book"}
    first, receipt = call("/items", item)
    again, copy = call("/items", item)
    conflict = call("/items", dict(item, name="pen"))[0]
    rows = call("/items")[1]
    require((first, again, conflict) == (201, 200, 409), "Unexpected retry status")
    require(receipt == copy and rows == [receipt], "Duplicate or inconsistent item")
    return {"created_replayed_conflict": [first, again, conflict], "rows": rows}


def restore(call, original):
    snapshot = original.with_name("snapshot.db")
    restored = original.with_name("recovered.db")
    expected = call("/items")[1]
    with database(original) as db, database(snapshot) as backup:
        db.backup(backup)
    call("/items", {"operation": "demo-2", "name": "lamp"})
    latest = call("/items")[1]
    with running(restored) as (probe, _):
        start = perf_counter()
        with database(snapshot) as backup, database(restored) as db:
            backup.backup(db)
            integrity = db.execute("PRAGMA integrity_check").fetchone()[0]
        status, observed = probe("/items")
        elapsed = (perf_counter() - start) * 1000
    require(status == 200 and observed == expected and integrity == "ok", "Restore check failed")
    require(len(latest) == len(observed) + 1, "Expected one post-snapshot row")
    return {"copy_to_verified_read_ms": round(elapsed, 3), "integrity": integrity,
            "at_snapshot": expected, "restored": observed, "after_snapshot": latest}


def budget(total, bad, target_per_thousand):
    if total < 1 or not 0 <= bad <= total or not 1 <= target_per_thousand <= 1000:
        raise ValueError("Invalid event count or objective")
    allowed = total * (1000 - target_per_thousand) // 1000
    return {"eligible": total, "bad": bad, "allowed": allowed, "remaining": allowed - bad,
            "decision": "hold" if bad > allowed else "within target"}


def run(case, total=10000, bad=13, target=999):
    results = {}
    if case in ("budget", "all"):
        results["simulated_budget"] = budget(total, bad, target)
    if case == "budget":
        return results
    with TemporaryDirectory() as root:
        path = Path(root) / "inventory.db"
        initialize(path)
        with running(path) as (call, failure):
            if case in ("probes", "all"):
                results["probes"] = readiness(call, failure)
            if case in ("retry", "restore", "all"):
                results["retry"] = retry(call)
            if case in ("restore", "all"):
                results["restore"] = restore(call, path)
    return results


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("case", choices=["probes", "retry", "restore", "budget", "all"])
    parser.add_argument("--total", type=int, default=10000)
    parser.add_argument("--bad", type=int, default=13)
    parser.add_argument("--target-per-thousand", type=int, default=999)
    args = parser.parse_args()
    try:
        print(json.dumps(run(args.case, args.total, args.bad, args.target_per_thousand), indent=2))
    except ValueError as exc:
        parser.error(str(exc))
