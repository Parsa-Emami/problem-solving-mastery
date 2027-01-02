"""Observe lock contention and an old snapshot in a disposable SQLite ledger."""

import argparse
from contextlib import closing
import json
from pathlib import Path
import sqlite3
from tempfile import TemporaryDirectory


def error_name(connection, statement):
    try:
        connection.execute(statement)
    except sqlite3.OperationalError as exc:
        return exc.sqlite_errorname
    raise AssertionError("Expected SQLite to reject " + statement)


def observe(amount=7):
    with TemporaryDirectory() as directory:
        path = Path(directory) / "ledger.db"
        with closing(sqlite3.connect(path, timeout=0, isolation_level=None)) as writer, \
             closing(sqlite3.connect(path, timeout=0, isolation_level=None)) as reader:
            mode = writer.execute("PRAGMA journal_mode=WAL").fetchone()[0]
            if mode != "wal":
                raise RuntimeError(f"Expected WAL, observed {mode}")
            writer.execute("CREATE TABLE ledger (id INTEGER PRIMARY KEY, units INTEGER)")
            writer.execute("INSERT INTO ledger VALUES (1, 10)")

            def balance(connection):
                return connection.execute("SELECT units FROM ledger WHERE id=1").fetchone()[0]

            reader.execute("BEGIN")
            before = balance(reader)
            writer.execute("BEGIN IMMEDIATE")
            writer.execute("UPDATE ledger SET units=units+? WHERE id=1", (amount,))
            uncommitted = balance(reader)
            competing_writer = error_name(reader, "UPDATE ledger SET units=units+1 WHERE id=1")
            writer.execute("COMMIT")
            after_commit = balance(reader)
            stale_snapshot = error_name(reader, "UPDATE ledger SET units=units+1 WHERE id=1")
            reader.execute("ROLLBACK")

            reader.execute("BEGIN IMMEDIATE")
            fresh = balance(reader)
            reader.execute("UPDATE ledger SET units=units+1 WHERE id=1")
            reader.execute("COMMIT")
            return {
                "sqlite": sqlite3.sqlite_version,
                "journal_mode": mode,
                "initial": before,
                "during_write": uncommitted,
                "competing_writer": competing_writer,
                "after_commit_same_snapshot": after_commit,
                "stale_snapshot": stale_snapshot,
                "after_restart": fresh,
                "final": balance(writer),
            }


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--delta", type=int, default=7, help="units added by the first writer")
    print(json.dumps(observe(parser.parse_args().delta), indent=2))
