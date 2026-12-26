# One ledger on four SQL engines

Predict how a perfectly balanced total can hide a posting to the wrong currency. Then prove it in a real transaction on each engine. Work from the repository root in a disposable Linux x86-64 environment with Python 3.10+, Docker Engine and enough memory and disk space for one image at a time. The images are for learning and testing. Use only the supplied synthetic data.

## Start with a control

Read [commerce.sql](../europe/commerce.sql). On paper, give each account a separate running balance for each currency. Why does account 1 reach −80 EUR and −30 SEK? Rows share the same timestamp. Explain the role of the operation and line numbers before looking at the reference values in [run.py](run.py).

Run `python3 labs/engine-matrix/test_runner.py`. These offline tests check the shared query logic in SQLite and the result parser, including an intentionally committed error. Only the engine commands below run the vendor servers. The MariaDB and Oracle Free commands use public images without submitting a license acceptance flag. If a registry asks for acceptance, stop.

## Run one engine at a time

SQL Server and Db2 require an explicit choice by a person authorized to agree to the vendor terms. Review the linked terms and the edition and image documentation first. The named variable must equal `Y` for that invocation only if you accept. No flag is set by default. The runner stops before pulling the corresponding image if the flag is absent. SQL Server receives its EULA variable and Db2 receives its license variable only when starting the authorized engine.

| Command | Image | Opt-in variable | Vendor references |
| --- | --- | --- | --- |
| `python3 labs/engine-matrix/run.py mariadb` | `mariadb:11.8` | none | [Image configuration](https://mariadb.com/docs/server/server-management/automated-mariadb-deployment-and-administration/docker-and-mariadb/mariadb-server-docker-official-image-environment-variables) |
| `python3 labs/engine-matrix/run.py sqlserver` | `mcr.microsoft.com/mssql/server:2022-latest` | `LAB_ACCEPT_SQLSERVER` | [Developer edition and sqlcmd](https://learn.microsoft.com/en-us/sql/linux/quickstart-install-connect-docker?view=sql-server-ver16) · [License terms](https://www.microsoft.com/en-us/useterms) |
| `python3 labs/engine-matrix/run.py oracle` | `container-registry.oracle.com/database/free:latest-lite` | none · subject to Free Use Terms | [Free image](https://container-registry.oracle.com/ords/ocr/ba/database/free) · [Free Use Terms](https://www.oracle.com/downloads/licenses/oracle-free-license.html) |
| `python3 labs/engine-matrix/run.py db2` | `icr.io/db2_community/db2:latest` | `LAB_ACCEPT_DB2` | [Community on Linux](https://www.ibm.com/docs/en/db2/12.1.x?topic=system-linux) · [License agreements](https://www.ibm.com/terms) |

Each run pulls one tag, resolves its digest, then uses that digest in a fresh container. No host folders, published ports or external container network are needed. An ephemeral password is passed through named environment variables. A Docker administrator can still see container settings. Never substitute a real password or publish complete container metadata. Only the lab container and its anonymous volumes are removed on exit. The Oracle listener uses a temporary internal Docker network, removed after the run. The image stays cached.

The Db2 experiment adds only `IPC_OWNER` to the standard Docker capabilities. IBM's Linux recipe uses broader privileges. Some hosts or image versions may refuse to initialize with this restricted configuration. Record the actual error and mark the run blocked in that case. Keep privilege escalation disabled. A timeout, missing engine, registry failure or failed permission check provides no proof of the ledger result.

## Read the evidence

1. Check the server version and resolved image digest. Readiness requires a successful version query through the bundled client.
2. The first audit must return zero groups. Compare the seven ordered balance rows with your prediction. The fixture uses an ordinary table in a throwaway database to accommodate differences in temporary table lifetime.
3. The transaction changes only the currency of line 3 in operation 10. The global sum stays zero. The grouped audit must return precisely EUR −10 and SEK +10 for operation 10. Summing unlike currencies is a deliberately weak control.
4. Roll back in the same session. The audit must be empty again, and all seven balances must match their original values in order. MariaDB uses InnoDB and an explicit transaction, SQL Server uses an explicit transaction in tempdb, Oracle commits the fixture first, and Db2 runs with autocommit disabled.
5. Save the command, Git revision, digest, server version, grouped differences, restored rows and terminal exit status. Count a pass only with a final `PASS` line and exit code zero.

## Independent challenge

In a private copy, remove currency from the audit grouping while retaining valid SQL. Predict which assertion will fail. Repeat with the rollback changed to a commit. Finally add a transfer that leaves each currency balanced globally while two distinct operations are wrong. Write its expected rows independently and verify that grouping by currency alone misses the defect. Revert the experiment and capture the clean result again.

Passing this lab establishes these single-session semantics for the recorded builds. To study overlapping writers, continue with [the contention lab](../delivery/contend.php) and document lock order, isolation and observed retries separately.
