"""Local integration witnesses for three course contracts. Only synthetic data."""
import concurrent.futures
from contextlib import closing
from http.client import HTTPConnection
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import json
import os
from pathlib import Path
import re
import shutil
import sqlite3
import struct
import subprocess
import tempfile
from threading import Barrier, Event, Thread
import unittest

ROOT = Path(__file__).resolve().parents[1]


class Fieldwork(unittest.TestCase):
    def test_backend_competing_if_match(self):
        """Two independent HTTP clients, two SQLite connections, one conditional update."""
        with tempfile.TemporaryDirectory() as work:
            db = Path(work) / "items.sqlite"
            with closing(sqlite3.connect(db, isolation_level=None)) as conn:
                conn.execute("CREATE TABLE item(id INTEGER PRIMARY KEY, rev INTEGER, title TEXT, qty INTEGER)")
                conn.execute("INSERT INTO item VALUES (12,7,'Blue',1)")
            ready, committed = Barrier(2, timeout=8), Event()

            class Handler(BaseHTTPRequestHandler):
                def log_message(self, *args):
                    pass

                def reply(self, status, tag, body=None):
                    raw = json.dumps(body).encode() if body is not None else b""
                    self.send_response(status)
                    self.send_header("Content-Length", str(len(raw)))
                    if tag is not None:
                        self.send_header("ETag", tag)
                    self.end_headers()
                    self.wfile.write(raw)

                def do_GET(self):
                    with closing(sqlite3.connect(db)) as cx:
                        rev, title, qty = cx.execute("SELECT rev,title,qty FROM item WHERE id=12").fetchone()
                    self.reply(200, f'"v{rev}"', [title, qty])

                def do_PUT(self):
                    # This fixture accepts a single strong version tag, not the full HTTP grammar.
                    match = re.fullmatch(r'"v([1-9][0-9]{0,7})"', self.headers.get("If-Match", ""))
                    base = int(match[1]) if match else None
                    title, qty = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
                    with closing(sqlite3.connect(db, timeout=6, isolation_level=None)) as cx:
                        if base == 7:
                            ready.wait()
                            if title == "Blue" and not committed.wait(7):
                                return self.reply(503, None)
                        result = cx.execute("UPDATE item SET title=?,qty=?,rev=rev+1 WHERE id=12 AND rev=?",
                                            (title, qty, base))
                        if not result.rowcount:
                            rev, = cx.execute("SELECT rev FROM item WHERE id=12").fetchone()
                            return self.reply(412, f'"v{rev}"')
                        committed.set()
                        self.reply(200, f'"v{base+1}"')

            with ThreadingHTTPServer(("127.0.0.1", 0), Handler) as service:
                thread = Thread(target=service.serve_forever, args=(0.05,), daemon=True)
                thread.start()

                def request(tag=None, data=None):
                    with closing(HTTPConnection(*service.server_address, timeout=12)) as conn:
                        if data is None:
                            conn.request("GET", "/items/12")
                        else:
                            conn.request("PUT", "/items/12", json.dumps(data), {"If-Match": tag})
                        reply = conn.getresponse()
                        raw = reply.read()
                        return reply.status, reply.getheader("ETag"), json.loads(raw) if raw else None

                try:
                    a, b = request(), request()
                    self.assertEqual(a, b)
                    self.assertEqual(a, (200, '"v7"', ["Blue", 1]))
                    with concurrent.futures.ThreadPoolExecutor(max_workers=2) as pool:
                        one = pool.submit(request, a[1], ["Green", 1])
                        two = pool.submit(request, b[1], ["Blue", 2])
                        self.assertEqual(one.result(), (200, '"v8"', None))
                        self.assertEqual(two.result(), (412, '"v8"', None))
                    self.assertEqual(request('W/"v8"', ["Blue", 2]), (412, '"v8"', None))
                    current = request()
                    self.assertEqual(current, (200, '"v8"', ["Green", 1]))
                    self.assertEqual(request(current[1], [current[2][0], 2]), (200, '"v9"', None))
                    self.assertEqual(request(), (200, '"v9"', ["Green", 2]))
                finally:
                    service.shutdown()
                    thread.join(5)
                    self.assertFalse(thread.is_alive())

    def test_reverse_90_six_byte_record(self):
        for raw, expected in (("01023412feff", (1, 2, 4660, -2)), ("010300010080", (1, 3, 256, -32768))):
            data = bytes.fromhex(raw)
            decoded = struct.unpack("<BBHh", data)
            self.assertEqual(decoded, expected)
            self.assertEqual(struct.pack("<BBHh", *decoded), data)
            self.assertNotEqual(struct.unpack(">BBHh", data), decoded)
            with self.assertRaises(struct.error):
                struct.unpack("<BBHh", data[:-1])

    @unittest.skipUnless(shutil.which("rustc") or os.getenv("GITHUB_ACTIONS") == "true", "needs rustc")
    def test_exp301_compile_and_reject_borrow(self):
        with tempfile.TemporaryDirectory() as tmp:
            args = ["rustc", "--edition=2021", str(ROOT / "labs/fieldwork/preview.rs"), "-o", "preview"]
            subprocess.run([*args, "--test"], cwd=tmp, check=True, timeout=60)
            subprocess.run([str(Path(tmp) / "preview")], cwd=tmp, check=True, timeout=20)
            bad = subprocess.run([*args, "--cfg", "rejected_borrow", "--error-format=json"],
                                 cwd=tmp, capture_output=True, text=True, timeout=60)
            self.assertNotEqual(bad.returncode, 0)
            diagnostics = [json.loads(line) for line in bad.stderr.splitlines()]
            codes = [(d.get("code") or {}).get("code") for d in diagnostics if d.get("code")]
            self.assertEqual(codes, ["E0502"], bad.stderr)


if __name__ == "__main__":
    unittest.main()
