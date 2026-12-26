"""Run the commerce ledger in a throwaway Linux container with its native CLI."""
import argparse
import os
from pathlib import Path
import re
import secrets
import subprocess
import sys
import time

FIXTURE = Path(__file__).resolve().parents[1] / "europe" / "commerce.sql"
IMAGES = {
    "mariadb": "mariadb:11.8",
    "sqlserver": "mcr.microsoft.com/mssql/server:2022-latest",
    "oracle": "container-registry.oracle.com/database/free:latest-lite",
    "db2": "icr.io/db2_community/db2:latest",
}
VERSIONS = {
    "mariadb": ("SELECT 'LAB_VERSION', VERSION()", r"11\.8\.\d+.*MariaDB.*"),
    "sqlserver": ("SELECT 'LAB_VERSION', CAST(SERVERPROPERTY('ProductVersion') AS VARCHAR(64))",
                  r"16\.\d+\.\d+\.\d+"),
    "oracle": ("SELECT 'LAB_VERSION', version_full FROM v$instance WHERE EXISTS (SELECT 1 FROM v$pdbs WHERE name='FREEPDB1' AND open_mode='READ WRITE')", r"(?:23|26)\.\d+(?:\.\d+)+"),
    "db2": ("SELECT 'LAB_VERSION', service_level FROM sysibmadm.env_inst_info",
            r"DB2 v(?:11|12)\.\d+(?:\.\d+)+.*"),
}
# Keep the expected rows independent of the fixture and SQL under test.
BALANCES = [
    "1 EUR 10 -100", "1 EUR 11 -80", "1 SEK 12 -30",
    "2 EUR 10 90", "2 EUR 11 70", "2 SEK 12 30", "3 EUR 10 10",
]
EXPECTED = [
    "LAB_BEFORE 0",
    *["LAB_BALANCE " + row for row in BALANCES],
    "LAB_GLOBAL 0",
    "LAB_BROKEN 10 EUR -10", "LAB_BROKEN 10 SEK 10",
    "LAB_AFTER 0",
    *["LAB_RESTORED " + row for row in BALANCES],
    "LAB_END 7",
]


def statements(engine):
    """Adapt DDL and transaction boundaries. Execute both original SELECTs."""
    ddl, insert, audit, balance = [
        part.strip() for part in FIXTURE.read_text(encoding="utf-8").split(";") if part.strip()
    ]
    # Persistent only for the life of a fresh, isolated container.
    ddl = ddl.replace("CREATE TEMPORARY TABLE", "CREATE TABLE", 1)
    if engine == "mariadb":
        ddl += " ENGINE=InnoDB"
    # Split this numeric/currency fixture for portability across Oracle releases.
    inserts = re.split(r"(?<=\)),\s*(?=\()", insert)
    seed = [inserts[0]] + ["INSERT INTO shop_posting VALUES " + row for row in inserts[1:]]
    if len(seed) != 7:
        raise ValueError("commerce.sql changed. Review the independent ledger expectations.")
    grouped, order = audit.rsplit("ORDER BY", 1)
    if order.strip() != "operation_id,currency_code":
        raise ValueError("Check the audit ordering in commerce.sql")
    # COUNT emits a row even on Db2, where an empty SELECT produces SQL0100W.
    def count(label):
        return f"SELECT 'LAB_{label}', COUNT(*) FROM ({grouped}) violations"

    def tagged(query, label):
        if not query.startswith("SELECT "):
            raise ValueError("Unexpected SELECT in commerce.sql")
        return query.replace("SELECT ", f"SELECT 'LAB_{label}', ", 1)

    boundaries = {
        "mariadb": ["START TRANSACTION"],
        "sqlserver": ["BEGIN TRANSACTION"],
        "oracle": ["COMMIT"],
        "db2": ["COMMIT"],  # db2 +c disables autocommit
    }
    return [
        ddl, *seed, *boundaries[engine],
        count("BEFORE"), tagged(balance, "BALANCE"),
        "UPDATE shop_posting SET currency_code='SEK' WHERE operation_id=10 AND line_no=3",
        "SELECT 'LAB_GLOBAL', SUM(units) FROM shop_posting",
        tagged(audit, "BROKEN"), "ROLLBACK",
        count("AFTER"), tagged(balance, "RESTORED"),
        "SELECT 'LAB_END', COUNT(*) FROM shop_posting",
    ]


def sql(engine, probe=False):
    prefix = {
        "mariadb": "",
        "sqlserver": "USE tempdb;\nSET NOCOUNT ON;\nSET XACT_ABORT ON;\n",
        "oracle": (
            "WHENEVER SQLERROR EXIT FAILURE ROLLBACK\nWHENEVER OSERROR EXIT FAILURE ROLLBACK\n"
            "SET PAGESIZE 0\nSET LINESIZE 1000\nSET FEEDBACK OFF\nSET NUMWIDTH 24\n"
            "ALTER SESSION SET CONTAINER=FREEPDB1;\n"
        ),
        "db2": "CONNECT TO LABDB;\n",
    }
    queries = [VERSIONS[engine][0]]
    if not probe:
        if engine == "oracle":
            # Oracle Free Lite may lack USERS. Resolve the PDB default before assigning quota.
            queries += ["CREATE USER ledger NO AUTHENTICATION",
                        'COLUMN lab_ts NEW_VALUE lab_ts NOPRINT\n'
                        "SELECT default_tablespace AS lab_ts FROM dba_users WHERE username='LEDGER'",
                        'ALTER USER ledger QUOTA 5M ON "&lab_ts"',
                        "ALTER SESSION SET CURRENT_SCHEMA=ledger"]
        queries += statements(engine)
    suffix = {"sqlserver": "GO\n", "oracle": "EXIT SUCCESS ROLLBACK\n", "db2": "CONNECT RESET;\n"}
    return prefix[engine] + ";\n".join(queries) + ";\n" + suffix.get(engine, "")


def verify(engine, output, probe=False):
    rows = [" ".join(line.split()) for line in output.splitlines() if line.lstrip().startswith("LAB_")]
    if not rows or not rows[0].startswith("LAB_VERSION "):
        raise ValueError("Missing server version")
    version = rows[0].split(" ", 1)[1]
    if not re.fullmatch(VERSIONS[engine][1], version, flags=re.I):
        raise ValueError(f"Unexpected {engine} version {version!r}")
    if engine == "db2":
        # The CLP may pad a DECIMAL result with a sign and leading zeroes.
        rows[1:] = [" ".join(str(int(value)) if re.fullmatch(r"[+-]?\d+", value) else value
                            for value in row.split()) for row in rows[1:]]
    if not probe and rows[1:] != EXPECTED:
        raise ValueError(f"Unexpected ledger rows {rows[1:]!r}, expected {EXPECTED!r}")
    return version


def config(engine, password, name):
    """Forward only named variables. Credentials never enter a command line."""
    if engine == "mariadb":
        return ({"MARIADB_DATABASE": "labdb", "MARIADB_ROOT_PASSWORD": password},
                [], {"MYSQL_PWD": password},
                [name, "mariadb", "--protocol=tcp", "-h127.0.0.1", "-uroot",
                 "--batch", "--skip-column-names", "--raw", "labdb"])
    if engine == "sqlserver":
        return ({"MSSQL_SA_PASSWORD": password, "MSSQL_PID": "Developer", "ACCEPT_EULA": "Y"},
                [], {"SQLCMDPASSWORD": password},
                [name, "/opt/mssql-tools18/bin/sqlcmd", "-S", "localhost", "-U", "sa",
                 "-C", "-b", "-l", "5", "-h", "-1", "-W", "-w", "1000"])
    if engine == "oracle":
        return ({"ORACLE_PWD": password}, [], {},
                [name, "sqlplus", "-L", "-s", "/", "as", "sysdba"])
    return ({"LICENSE": "accept", "DB2INST1_PASSWORD": password,
             "DB2INSTANCE": "db2inst1", "DBNAME": "LABDB", "ARCHIVE_LOGS": "false",
             "AUTOCONFIG": "false", "TO_CREATE_SAMPLEDB": "false"},
            ["--cap-add=IPC_OWNER"], {},
            ["--user", "db2inst1", name, "bash", "-c",
             '. ~db2inst1/sqllib/db2profile && exec db2 +p +c -stx'])


def two_sessions(engine, docker, args, login):
    """The B lock conflict is the synchronization point. A never commits."""
    oracle = engine == "oracle"
    table = "ledger.shop_posting" if oracle else "shop_posting"
    prefix = ("WHENEVER SQLERROR EXIT FAILURE ROLLBACK\nSET PAGESIZE 0\nSET FEEDBACK OFF\n"
              "ALTER SESSION SET CONTAINER=FREEPDB1;\n" if oracle else "START TRANSACTION;\n")
    end = "ROLLBACK;\n" + ("EXIT SUCCESS ROLLBACK\n" if oracle else "")
    target = f"{table} WHERE operation_id=10 AND line_no=3"
    ordinary = f"SELECT 'LAB_VISIBLE', currency_code FROM {target};\n"
    lock = f"SELECT 'LAB_LOCK', currency_code FROM {target} FOR UPDATE NOWAIT;\n"

    def observe(query, expected):
        out = docker(*args, stdin=prefix + query + end, env=login, timeout=15)
        rows = [" ".join(s.split()) for s in out.splitlines() if s.lstrip().startswith("LAB_")]
        if rows != [expected]:
            raise ValueError(f"Unexpected reader response {rows!r}")

    command = ["docker", *args]
    writer = subprocess.Popen(command, env={**os.environ, **login}, text=True,
                              stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.STDOUT)
    try:
        writer.stdin.write(prefix + f"UPDATE {table} SET currency_code='SEK' WHERE operation_id=10 AND line_no=3;\n"
                           + ordinary)
        writer.stdin.flush()
        deadline = time.monotonic() + 35
        while True:
            try:
                observe(lock, "LAB_LOCK EUR")
            except RuntimeError as error:
                conflict = "ORA-00054" if oracle else "ERROR 1205"
                if conflict not in str(error):
                    raise
                break
            if writer.poll() is not None or time.monotonic() >= deadline:
                raise RuntimeError("Did not observe an active row lock")
            time.sleep(0.3)
        observe(ordinary, "LAB_VISIBLE EUR")
        out, _ = writer.communicate(end, timeout=20)
        if writer.returncode or not re.search(r"(?m)^\s*LAB_VISIBLE\s+SEK\s*$", out):
            raise RuntimeError("Writer did not observe the tentative posting or cleanly roll back")
    finally:
        if writer.poll() is None:
            writer.kill()
        writer.wait()
    observe(lock, "LAB_LOCK EUR")
    print(f"CONCURRENCY {engine} | writer SEK | NOWAIT {conflict} | reader EUR | after rollback locked EUR")



def run(engine):
    if engine in ("sqlserver", "db2"):
        flag = "LAB_ACCEPT_" + engine.upper()
        if os.getenv(flag) != "Y":
            raise ValueError(f"Blocked before pull. Review the vendor terms and explicitly set {flag}=Y only if agreed.")
    image = IMAGES[engine]
    name = "ledger-" + engine + "-" + secrets.token_hex(6)
    password = "La9" + secrets.token_hex(10) + "Z3"
    init, options, login, cli = config(engine, password, name)

    def docker(*args, env=None, stdin=None, timeout=60):
        cmd = ["docker", *args]
        result = subprocess.run(cmd, env={**os.environ, **(env or {})}, input=stdin,
                                text=True, errors="replace", capture_output=True, timeout=timeout)
        output = (result.stdout + "\n" + result.stderr).replace(password, "[redacted]").strip()
        if result.returncode:
            raise RuntimeError(f"docker {args[0]} exited {result.returncode}: {output[-1600:]}")
        return output

    def variables(env):
        return [arg for key in env for arg in ("-e", key)]

    def execute(probe):
        return docker("exec", "-i", *variables(login), *cli, env=login, stdin=sql(engine, probe),
                      timeout=20 if probe else 100)

    print(f"Pulling {image}", flush=True)
    docker("pull", image, timeout=750)
    digest = docker("image", "inspect", "--format", "{{index .RepoDigests 0}}", image)
    print(f"Running {digest}", flush=True)
    # The Oracle listener needs a non-loopback address, but no external network.
    isolated = engine == "oracle"
    if isolated:
        docker("network", "create", "--internal", name)
    try:
        network = ["--network", name] if isolated else ["--network=none", "--add-host=ledger:127.0.0.1"]
        docker("create", "--name", name, "--hostname", "ledger", *network,
               "--shm-size=1g", *options, *variables(init), digest, env=init)
        try:
            docker("start", name)
            deadline = time.monotonic() + 650
            while True:
                if docker("inspect", "--format", "{{.State.Running}}", name) != "true":
                    state = docker("inspect", "--format", "{{.State.ExitCode}} oom={{.State.OOMKilled}}", name)
                    tail = docker("logs", "--tail", "60", name)
                    errors = [line for line in tail.splitlines() if re.search(
                        r"ORA-|TNS-|LRM-|SP2-|failed|not found|error|denied|no space", line, re.I)
                        and not re.search(r"password|pwd|identified by", line, re.I)]
                    raise RuntimeError(f"Database stopped before readiness ({state}): {errors[-8:]}")
                try:
                    verify(engine, execute(True), probe=True)
                    break
                except (RuntimeError, ValueError, subprocess.TimeoutExpired) as exc:
                    if time.monotonic() >= deadline:
                        raise RuntimeError(f"Readiness timeout: {exc}") from exc
                    time.sleep(6)
            output = execute(False)
            version = verify(engine, output)
            for line in output.splitlines():
                if line.lstrip().startswith("LAB_"):
                    print(" ".join(line.split()))
            if engine in ("mariadb", "oracle"):
                two_sessions(engine, docker, ["exec", "-i", *variables(login), *cli], login)
        finally:
            docker("rm", "--force", "--volumes", name)
    finally:
        if isolated:
            docker("network", "rm", name)
    print(f"PASS {engine} {version} {digest} | 7 balances | EUR -10 SEK +10 | rollback restored 7")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("engine", choices=IMAGES)
    try:
        run(parser.parse_args().engine)
    except (ValueError, OSError, RuntimeError, subprocess.TimeoutExpired) as exc:
        sys.exit(f"FAIL {exc}")
