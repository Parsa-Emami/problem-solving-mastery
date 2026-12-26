"""A disposable appointment ledger. Run with --mine to test your own SQL."""
from contextlib import closing
import sqlite3
import sys

SCHEMA = """
CREATE TABLE offices(id INTEGER PRIMARY KEY, city TEXT NOT NULL UNIQUE);
CREATE TABLE slots(
  id INTEGER PRIMARY KEY, office INTEGER NOT NULL REFERENCES offices(id),
  starts INTEGER NOT NULL, remaining INTEGER NOT NULL CHECK(remaining>=0)
);
CREATE TABLE receipts(
  token TEXT PRIMARY KEY NOT NULL, slot INTEGER NOT NULL REFERENCES slots(id)
);
INSERT INTO offices VALUES (1,'Lund'),(2,'Ghent'),(3,'Oslo');
INSERT INTO slots VALUES (11,1,9,1),(12,1,9,2),(13,2,11,0);
"""
TOTALS = """SELECT o.city, count(s.id), coalesce(sum(s.remaining),0)
FROM offices o LEFT JOIN slots s ON o.id=s.office GROUP BY o.id ORDER BY o.city"""
PAGE = """SELECT starts,id FROM slots
WHERE (starts,id) > (?,?) ORDER BY starts,id LIMIT ?"""
CLAIM = "UPDATE slots SET remaining=remaining-1 WHERE id=? AND remaining>0"


def database():
    db = sqlite3.connect(":memory:")
    db.execute("PRAGMA foreign_keys = ON")
    db.executescript(SCHEMA)
    return db


def claim(db, token, slot, statement=CLAIM):
    # The receipt and the stock change must commit together.
    with db:
        old = db.execute("SELECT slot FROM receipts WHERE token=?", (token,)).fetchone()
        if old:
            return "replay" if old[0] == slot else "conflict"
        if db.execute(statement, (slot,)).rowcount != 1:
            return "unavailable"
        db.execute("INSERT INTO receipts VALUES (?,?)", (token, slot))
    return "booked"


def require(actual, expected, label):
    if actual != expected:
        raise AssertionError(f"{label}: expected {expected!r}, got {actual!r}")
    print(label, actual)


def check(totals=TOTALS, page=PAGE, update=CLAIM):
    with closing(database()) as db, closing(sqlite3.connect(":memory:")) as copy:
        require(db.execute(totals).fetchall(),
                [("Ghent",1,0), ("Lund",2,3), ("Oslo",0,0)], "outer join")
        require(db.execute(page,(9,11,2)).fetchall(), [(9,12),(11,13)], "ties")
        require(db.execute(page,(0,0,1)).fetchall(), [(9,11)], "limit")
        require(db.execute(page,(11,13,1)).fetchall(), [], "end")
        for token, slot, result in [("a",11,"booked"), ("a",11,"replay"),
                                    ("a",12,"conflict"), ("b",11,"unavailable"),
                                    ("c",77,"unavailable"), ("d",12,"booked")]:
            require(claim(db, token, slot, update), result, "claim")
        # Fail after decrement to demonstrate transactional rollback.
        db.execute("""CREATE TRIGGER stop BEFORE INSERT ON receipts
                      BEGIN SELECT RAISE(ABORT,'simulated error'); END""")
        try:
            claim(db, "e", 12, update)
        except sqlite3.IntegrityError as exc:
            require(str(exc), "simulated error", "failure")
        else:
            raise AssertionError("expected a failed insert")
        require(db.execute("SELECT id,remaining FROM slots ORDER BY id").fetchall(),
                [(11,0),(12,1),(13,0)], "atomicity")
        db.execute("DROP TRIGGER stop")
        db.execute("CREATE INDEX by_time ON slots(starts,id)")
        print("plan", db.execute("EXPLAIN QUERY PLAN "+page,(9,11,2)).fetchall())
        db.backup(copy)
        require(copy.execute("PRAGMA integrity_check").fetchone(), ("ok",), "restore")
        require(copy.execute("PRAGMA foreign_key_check").fetchall(), [], "references")
        require(copy.execute("SELECT * FROM receipts ORDER BY token").fetchall(),
                [("a",11),("d",12)], "receipts")
        require(copy.execute(totals).fetchall(),
                [("Ghent",1,0), ("Lund",2,1), ("Oslo",0,0)], "restored totals")
        print("ledger verified")


if __name__ == "__main__":
    if sys.argv[1:] == ["--mine"]:
        import student
        check(student.TOTALS, student.PAGE, student.CLAIM)
    elif sys.argv[1:] == ["--reference"]:
        check()
    else:
        sys.exit("Choose --mine or --reference")
