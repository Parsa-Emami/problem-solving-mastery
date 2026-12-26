"""Loopback-only storefront, fulfillment adapter and catalog reverse proxy."""

import argparse
from contextlib import closing, contextmanager
from datetime import UTC, datetime
from email.utils import formatdate
from http.client import HTTPConnection, HTTPException
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import json
import sqlite3
import tempfile
from threading import Event, Lock, Thread
from zoneinfo import ZoneInfo


class Problem(Exception):
    def __init__(self, status, message, **details):
        self.status = status
        self.body = {"error": message, **details}
        super().__init__(message)


def require(condition, message="Invalid data"):
    if not condition:
        raise Problem(400, message)


def text(value):
    require(isinstance(value, str) and value.strip() and len(value) <= 256, "Expected short text")
    return value


def natural(value):
    require(type(value) is int and 0 <= value < 2**63, "Expected a nonnegative 63-bit integer")
    return value


def encode(value):
    return json.dumps(value, sort_keys=True, separators=(",", ":"))


def allocate(total, weights):
    """Largest remainder, exact integers, stable ties by line ID."""
    natural(total)
    require(isinstance(weights, list), "Expected an array of [ID, weight] pairs")
    lines = {}
    for line in weights:
        require(isinstance(line, list) and len(line) == 2, "Invalid line")
        key = text(line[0])
        require(key not in lines, "Duplicate line ID")
        lines[key] = natural(line[1])
    denominator = sum(lines.values())
    require(denominator > 0, "Total weight must be positive")
    shares, ranking = {}, []
    for key, weight in lines.items():
        shares[key], remainder = divmod(total * weight, denominator)
        ranking.append((-remainder, key))
    for _, key in sorted(ranking)[:total - sum(shares.values())]:
        shares[key] += 1
    return shares


@contextmanager
def database(path, write=False):
    # A handler gets its own connection. Exit rolls back the entire unit on error.
    with closing(sqlite3.connect(path, isolation_level=None, timeout=5)) as db:
        db.row_factory = sqlite3.Row
        with db:
            db.execute("BEGIN IMMEDIATE" if write else "BEGIN")
            yield db


def initialize(path):
    with database(path, True) as db:
        db.execute("""CREATE TABLE IF NOT EXISTS feed (
          seq INTEGER PRIMARY KEY, source TEXT, revision INTEGER, delivery TEXT,
          raw TEXT NOT NULL, kind TEXT, UNIQUE(source, revision))""")
        db.execute("""CREATE TABLE IF NOT EXISTS invoices (
          delivery TEXT PRIMARY KEY, shares TEXT NOT NULL, event INTEGER NOT NULL)""")
        db.execute("""CREATE TABLE IF NOT EXISTS reminders (
          id TEXT PRIMARY KEY, local TEXT, zone TEXT, offset INTEGER, utc TEXT)""")
        db.execute("""CREATE TABLE IF NOT EXISTS item (
          id INTEGER PRIMARY KEY, revision INTEGER, title TEXT, quantity INTEGER)""")
        db.execute("INSERT OR IGNORE INTO item VALUES(12, 7, 'Blue', 1)")
        db.execute("""CREATE TABLE IF NOT EXISTS catalog (
          lang TEXT PRIMARY KEY, revision INTEGER, title TEXT)""")
        db.executemany("INSERT OR IGNORE INTO catalog VALUES(?, 1, ?)",
                       [('nl', 'Boek'), ('sv', 'Bok'), ('fr', 'Livre'), ('de', 'Buch')])


def bill(db, event, shares):
    """The consumer knows domain names and delivery IDs only."""
    if event["kind"] != "delivered":
        return False
    values = (event["delivery"], encode(shares), event["seq"])
    created = db.execute("""INSERT INTO invoices VALUES(?,?,?)
                            ON CONFLICT(delivery) DO NOTHING""", values).rowcount
    if not created:
        existing = db.execute("SELECT shares FROM invoices WHERE delivery=?", values[:1]).fetchone()
        if existing["shares"] != values[1]:
            raise Problem(409, "Conflicting invoice, reconcile the amounts")
    return bool(created)


def ingest(path, data):
    source = text(data.get("source"))
    revision = natural(data.get("revision"))
    delivery = text(data.get("delivery"))
    code, proof = text(data.get("code")), data.get("proof")
    if proof is not None:
        text(proof)
    shares = allocate(data.get("total"), data.get("weights"))
    raw = encode(data)
    kind = {"S": "dispatched", "R": "returned"}.get(code)
    if code == "D":
        kind = {"receipt": "delivered", "disposal": "discarded"}.get(proof)

    with database(path, True) as db:
        prior = db.execute("SELECT raw FROM feed WHERE source=? AND revision=?",
                           (source, revision)).fetchone()
        if prior:
            if prior["raw"] != raw:
                raise Problem(409, "Revision already recorded with different evidence")
            return {"state": "duplicate", "invoiced": False}
        latest = db.execute("""SELECT delivery, revision FROM feed WHERE source=?
                               ORDER BY revision DESC LIMIT 1""", (source,)).fetchone()
        if latest and revision < latest["revision"]:
            return {"state": "stale", "invoiced": False}
        if latest and delivery != latest["delivery"]:
            raise Problem(409, "A source record cannot switch deliveries")
        seq = db.execute("""INSERT INTO feed(source, revision, delivery, raw, kind)
                           VALUES(?,?,?,?,?)""", (source, revision, delivery, raw, kind)).lastrowid
        if not kind:
            return {"state": "hold", "invoiced": False}
        created = bill(db, {"kind": kind, "seq": seq, "delivery": delivery}, shares)
        return {"state": kind, "invoiced": created}


def ledger(path):
    with database(path) as db:
        history = db.execute("SELECT seq, raw, kind FROM feed ORDER BY seq")
        evidence = [{"seq": row["seq"], "raw": json.loads(row["raw"]), "kind": row["kind"]}
                    for row in history]
        latest = {row["raw"]["source"]: row for row in evidence}
        invoices = [{"delivery": row["delivery"], "event": row["event"],
                     "shares": json.loads(row["shares"])}
                    for row in db.execute("SELECT * FROM invoices ORDER BY event")]
        return {"history": evidence, "hold": [r["raw"] for r in latest.values() if not r["kind"]],
                "invoices": invoices}


ZONES = ("Europe/Stockholm", "Europe/Amsterdam", "Europe/Brussels", "Europe/Oslo")


def book(path, data):
    key = text(data.get("id"))
    local, name = text(data.get("local")), text(data.get("zone"))
    require(name in ZONES, "Select one of the supported European zones")
    zone = ZoneInfo(name)
    try:
        wall = datetime.strptime(local, "%Y-%m-%dT%H:%M")
    except ValueError:
        raise Problem(400, "Enter a valid date and time") from None
    require(wall.isoformat(timespec="minutes") == local and 2000 <= wall.year <= 2099,
            "Use minute precision in years 2000 through 2099")
    choices = {}
    for fold in (0, 1):
        instant = wall.replace(tzinfo=zone, fold=fold).astimezone(UTC)
        back = instant.astimezone(zone)
        if back.replace(tzinfo=None) == wall:
            minutes = int(back.utcoffset().total_seconds() // 60)
            choices[minutes] = instant.strftime("%Y-%m-%dT%H:%MZ")
    if not choices:
        raise Problem(422, "This time does not occur on that date. Choose a different time.")
    if len(choices) > 1 and "offset" not in data:
        raise Problem(409, "This time occurs twice. Choose an offset in minutes.", choices=choices)
    offset = data.get("offset", next(iter(choices)))
    if type(offset) is not int or offset not in choices:
        raise Problem(422, "Offset does not match this local time", choices=choices)
    reminder = {"id": key, "local": local, "zone": name, "offset": offset, "utc": choices[offset]}
    with database(path, True) as db:
        db.execute("""INSERT INTO reminders VALUES(:id,:local,:zone,:offset,:utc)
                      ON CONFLICT(id) DO NOTHING""", reminder)
        saved = dict(db.execute("SELECT * FROM reminders WHERE id=?", (key,)).fetchone())
        if saved != reminder:
            raise Problem(409, "This ID already has a different reminder")
        return saved


def item(path, replacement=None, expected=None):
    with database(path, replacement is not None) as db:
        status = 200
        if replacement is not None:
            if expected is None:
                raise Problem(428, "Send the current strong If-Match tag")
            title, quantity = text(replacement.get("title")), natural(replacement.get("quantity"))
            result = db.execute("""UPDATE item SET revision=revision+1, title=?, quantity=?
                                   WHERE id=12 AND '"v' || revision || '"' = ?""",
                                (title, quantity, expected))
            if not result.rowcount:
                status = 412
        row = dict(db.execute("SELECT * FROM item WHERE id=12").fetchone())
        return status, row, {"ETag": f'"v{row["revision"]}"'}


class Handler(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def send(self, status, value, headers=None):
        # Preserve the origin Date on cache hits while increasing Age.
        age = int((headers or {}).get("Age", 0))
        self.send_response_only(status)
        self.send_header("Date", formatdate(self.server.app.epoch + self.server.app.now - age, usegmt=True))
        for key, val in (headers or {}).items():
            self.send_header(key, val)
        body = value if isinstance(value, bytes) else encode(value).encode()
        if status != 304:
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        if status != 304:
            self.wfile.write(body)

    def read_json(self):
        require(self.headers.get_content_type() == "application/json", "Use application/json")
        size = int(self.headers.get("Content-Length", "0"))
        require(0 < size <= 65536, "Body must be 1 to 65536 bytes")
        data = json.loads(self.rfile.read(size))
        require(isinstance(data, dict), "Expected an object")
        return data

    def handle_route(self):
        try:
            self.route(self.server.app)
        except Problem as exc:
            self.send(exc.status, exc.body)
        except (ValueError, RecursionError):
            self.send(400, {"error": "Malformed request"})
        except (OSError, HTTPException):
            self.send(502, {"error": "Origin unavailable"})
        except sqlite3.Error:
            self.send(503, {"error": "Storage error"})

    do_GET = do_POST = do_PUT = handle_route


class Origin(Handler):
    def route(self, app):
        if self.command != "GET" or self.path != "/catalog":
            raise Problem(404, "Unknown origin route")
        lang = self.headers.get("Accept-Language", "nl")
        with database(app.path) as db:
            row = db.execute("SELECT * FROM catalog WHERE lang=?", (lang,)).fetchone()
        require(row, "Unsupported language")
        etag = f'"{lang}-{row["revision"]}"'
        validator = self.headers.get("If-None-Match")
        status = 304 if validator == etag else 200
        app.trace.append([app.now, lang, status, validator])
        self.send(status, {"lang": lang, "title": row["title"]},
                  {"Vary": "Accept-Language", "ETag": etag, "Cache-Control": "max-age=60"})


class Store:
    def __init__(self, path):
        self.path = path
        self.epoch = 1_800_000_000
        self.now = 0
        self.cache = {}
        self.trace = []
        self.lock = Lock()
        initialize(path)

    def catalog(self, lang, force):
        # Only /catalog is cacheable and the origin contract varies only by language.
        cached = self.cache.get(lang)
        if cached and not force and self.now - cached["at"] < cached["lifetime"]:
            result = "hit"
        else:
            headers = {"Accept-Language": lang}
            if cached:
                headers["If-None-Match"] = cached["ETag"]
            with closing(HTTPConnection(*self.origin, timeout=3)) as conn:
                conn.request("GET", "/catalog", headers=headers)
                response = conn.getresponse()
                body = response.read()
                if response.status not in (200, 304) or response.getheader("Vary") != "Accept-Language":
                    raise Problem(502, "Unexpected origin response")
                if response.status == 304:
                    if not cached or cached["ETag"] != response.getheader("ETag"):
                        raise Problem(502, "Unusable validator")
                    body = cached["body"]
                policy = response.getheader("Cache-Control")
                cached = {"body": body, "at": self.now, "ETag": response.getheader("ETag"),
                          "lifetime": int(policy.removeprefix("max-age="))}
                self.cache[lang] = cached
                result = str(response.status)
        return 200, cached["body"], {
            "Age": str(self.now - cached["at"]), "ETag": cached["ETag"], "X-Cache": result,
            "Vary": "Accept-Language", "Cache-Control": f'max-age={cached["lifetime"]}'}


FORM = """<!doctype html><html lang="en"><meta charset="utf-8"><title>Pickup reminder</title>
<h1>Schedule a pickup reminder</h1>
<form id="booking">
<label>Reminder ID <input name="id" value="R1" required></label>
<label>Local time <input type="datetime-local" name="local" value="2027-10-31T02:30" required></label>
<label>Zone <select name="zone">""" + "".join(f"<option>{name}</option>" for name in ZONES) + """
</select></label>
<label>Minutes east of UTC <select name="offset"><option value="">Automatic if unique</option>
<option>120</option><option>60</option></select></label>
<button>Schedule</button></form><p role="status" id="result"></p>
<script>
document.querySelector('form').onsubmit = async event => {
  event.preventDefault()
  const form = Object.fromEntries(new FormData(event.target))
  if (form.offset) form.offset = Number(form.offset)
  else delete form.offset
  const result = document.getElementById('result')
  try {
    const response = await fetch('/reminders', {method:'POST',
      headers:{'Content-Type':'application/json'}, body:JSON.stringify(form)})
    const data = await response.json()
    result.textContent = response.ok
      ? data.id + ' scheduled for ' + data.local + ' in ' + data.zone + ' at ' + data.utc
      : data.error + (data.choices ? ' ' + JSON.stringify(data.choices) : '')
  } catch { result.textContent = 'Connection failed. Retry with the same reminder ID.' }
}
</script></html>"""


class Gateway(Handler):
    def route(self, app):
        key = self.command, self.path
        data = self.read_json() if self.command != "GET" else None
        if key == ("GET", "/"):
            body = FORM.encode()
            self.send_response(200)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
        elif key == ("POST", "/allocate"):
            self.send(200, allocate(data.get("total"), data.get("weights")))
        elif key == ("POST", "/feed"):
            self.send(200, ingest(app.path, data))
        elif key == ("GET", "/ledger"):
            self.send(200, ledger(app.path))
        elif key == ("POST", "/reminders"):
            self.send(200, book(app.path, data))
        elif key == ("GET", "/reminders"):
            with database(app.path) as db:
                self.send(200, [dict(row) for row in db.execute("SELECT * FROM reminders ORDER BY utc, id")])
        elif self.path == "/items/12" and self.command in ("GET", "PUT"):
            self.send(*item(app.path, data, self.headers.get("If-Match")))
        elif key == ("POST", "/clock"):
            with app.lock:
                second = natural(data.get("second"))
                require(app.now <= second <= 86_400, "Use a nondecreasing second within one day")
                app.now = second
                self.send(200, {"second": second})
        elif key == ("GET", "/trace"):
            with app.lock:
                self.send(200, app.trace)
        elif self.path == "/catalog" and self.command in ("GET", "PUT"):
            lang = self.headers.get("Accept-Language", "nl")
            require(lang in ("nl", "sv", "fr", "de"), "Use nl, sv, fr or de")
            with app.lock:
                if data is None:
                    directives = self.headers.get("Cache-Control", "").lower().split(",")
                    self.send(*app.catalog(lang, any(x.strip() == "no-cache" for x in directives)))
                else:
                    # An origin-side change intentionally leaves fresh proxy entries intact.
                    with database(app.path, True) as db:
                        db.execute("UPDATE catalog SET title=?, revision=revision+1 WHERE lang=?",
                                   (text(data.get("title")), lang))
                    self.send(200, {"updated": lang})
        else:
            raise Problem(404, "Unknown route")


@contextmanager
def listener(handler, app):
    with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server:
        server.app = app
        thread = Thread(target=server.serve_forever, kwargs={"poll_interval": 0.01})
        thread.start()
        try:
            yield server.server_address
        finally:
            server.shutdown()
            thread.join()


@contextmanager
def running(path):
    app = Store(path)
    with listener(Origin, app) as app.origin, listener(Gateway, app) as address:
        yield address


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--db", help="Keep state in this SQLite file instead of temporary storage")
    args = parser.parse_args()
    with tempfile.TemporaryDirectory() as directory:
        with running(args.db or directory + "/shop.db") as (host, port):
            print(f"http://{host}:{port}", flush=True)
            try:
                Event().wait()
            except KeyboardInterrupt:
                pass


if __name__ == "__main__":
    main()
