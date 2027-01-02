# An appointment ledger in two environments

Start with Python 3.10+ and the standard library. Keep a clean copy for comparison. The commands below assume the root of the repository or the extracted lab kit. The ledger uses disposable in-memory databases. Use only the synthetic records.

## 1. Reason first

Draw three tables on paper. Offices own slots and each receipt links a token to a slot. An office with no slots still exists. Two slots can share a start time. A client may retry after losing an acknowledgement. Predict the effect of replaying the same token with a different slot. List what would break if only time were used as a cursor.

## 2. Write three queries

Run `python3 labs/europe/lab.py --mine`. The initial failure is deliberate. Edit only `student.py` and rerun after each change.

| Query | Required behavior | Change to test |
| --- | --- | --- |
| TOTALS | Keep every office, including an empty office with two zeros | Insert a fourth office and compare a zero-capacity slot to no slot |
| PAGE | Order by start and id and bind the last pair plus a limit | Give three slots the same start, then take one item per page |
| CLAIM | Decrement one existing positive counter by one | Try a missing slot, empty slot, replay and a conflicting key |

After an independent attempt, compare `python3 labs/europe/lab.py --reference`. Expect “ledger verified”. The trigger forces a receipt insert to abort after the stock change. Verify slot 12 still has one remaining place. Restore the snapshot and reconcile the two committed receipts. A deliberate change to the fixture may require a corresponding change to the expected result. Keep the original run as a control.

This trace is sequential. SQLite serializes writes differently from a network database. For overlapping writers, continue with [the delivery lab](../delivery/rehearse.sh) in a disposable environment, record the isolation level, synchronization point and invariant. The larger lab also needs Docker, PHP with PDO drivers, Composer, Node and network access.

## 3. Package and check the service

Use Docker Engine with Compose v2, or Docker Desktop with your WSL2 distribution enabled. First check `docker version`, `docker context show` and `docker compose version`. Choose a local disposable context. Initial pulls require network access. Use an unused project name in place of deskstudy if needed.

```sh
cd labs/europe
docker compose -p deskstudy config
docker compose -p deskstudy up --build --exit-code-from verify
docker compose -p deskstudy logs
docker compose -p deskstudy down --rmi local
```

Expect “office summary verified” from the client and status 0 from the up command. The read-only service creates the three-city fixture on each request, serves only /ready and /offices, and does not expose a host port. The separate client waits for readiness and checks exact totals through service DNS. The teaching image uses a mutable base tag. For deployment, select and record a reviewed digest, rebuild regularly and verify provenance.

In a throwaway copy, change only the expected total in the client to 99. A healthy service must still fail this test. Restore it. Change the health path to /missing and compare the failed dependency with the incorrect response. Keep the image ID, last useful log, failure signal and clean rerun. Clean up only your own project. Run the automated version from the root with `MASTERY_COMPOSE=1 python3 -m unittest discover -s tests -p test_europe.py` when the Docker daemon is available. GitHub Actions runs the same check on a Docker-capable runner.

## 4. Independent transfer

Implement the minimum contiguous positive-length window reaching a target, first for nonnegative data and then for signed data. Count zero-sum intervals on a fresh set seven days later. Write your implementation in a private copy of `windows.py`, keeping reference and check unchanged. Run `python3 labs/europe/windows.py`. The exhaustive checks cover 2,186 input cases across two alphabets of lengths zero through six. Explain one failing trace and why the corrected invariant holds.

## Source tasks

- Use [SQLite foreign keys](https://www.sqlite.org/foreignkeys.html) to verify connection scope. Read [EXPLAIN QUERY PLAN](https://www.sqlite.org/eqp.html) to distinguish a scan from a search without testing exact plan wording.
- Compare the two-session trace with [PostgreSQL isolation](https://www.postgresql.org/docs/current/transaction-iso.html). Describe how you would retry a serialization failure.
- Draw the build graph using [Docker multi-stage builds](https://docs.docker.com/build/building/multi-stage/), then predict what [Compose startup conditions](https://docs.docker.com/compose/how-tos/startup-order/) guarantee after a service restarts. For [WSL2](https://docs.docker.com/desktop/features/wsl/), record which distribution and daemon you actually used.
## 5. Java and Spring service track

[Eight Java sessions](https://parsa-emami.github.io/problem-solving-mastery/#academy/europe/java) extend the same model. Use JDK 17+ for the reference and JDK 21+ for the optional virtual thread comparison. Run `java labs/europe/Booking.java`. The first two claims use identical tokens in different tenant namespaces. A fixed pool of eight workers processes 64 submissions with 16 further identities against seven available seats. The winning identities may change. The totals must stay at nine distinct events and no free seat. Replaying an accepted request after capacity reaches zero must still succeed as a replay.

Before reading the synchronized method, write a replacement from these rules. Change the starting capacity, multiply repeated submissions and try a conflicting payload. Record the changed expected totals first. The event list has no durable commit protocol and a JVM lock does not coordinate multiple replicas. The Spring assignments require independent implementation.

| Session | Source exercise |
| --- | --- |
| 1–3 | Compare records, collections and streams in [Dev.java](https://dev.java/learn/). Use [virtual threads](https://docs.oracle.com/en/java/javase/21/core/virtual-threads.html) to design the bounded blocking experiment. |
| 4 | Build the [REST controller](https://spring.io/guides/gs/rest-service) with [constructor injection](https://docs.spring.io/spring-framework/reference/core/beans/dependencies/factory-collaborators.html), [validation](https://docs.spring.io/spring-boot/reference/io/validation.html) and an [OpenAPI contract](https://spec.openapis.org/oas/latest.html). |
| 5 | Replace the map with [JPA](https://spring.io/guides/gs/accessing-data-jpa/). Use [Flyway](https://documentation.red-gate.com/flyway) migrations and [Testcontainers](https://java.testcontainers.org/) to test two processes against one real database. |
| 6 | Use a local [Keycloak](https://www.keycloak.org/getting-started/getting-started-docker) test realm, verify [Spring Security](https://docs.spring.io/spring-security/reference/servlet/oauth2/resource-server/jwt.html) configuration and test membership independently of sign-in. |
| 7–8 | Extend the transaction, retry and replay cases in the [Principal labs](../principal/README.md). Apply the same failure to a local queue and trace the resulting delivery. |

## 6. Full-stack crosswalk and a data exercise

The [15 full-stack sessions](https://parsa-emami.github.io/problem-solving-mastery/#academy/europe/fullstack) are original assignments aligned in sequence with the [public IBM Full Stack Software Developer outline](https://www.coursera.org/professional-certificates/ibm-full-stack-cloud-developer), inspected 26 December 2026. This maps public skill areas and does not imply access to the private lessons, assessment questions, course credit or a certificate.

| Sessions | How to use the sources |
| --- | --- |
| 1–4 | Review a change with the [project contract](../../docs/europe.md). Use browser developer tools to inspect form behavior, semantic labels and keyboard focus. Include the Git diff and a tested revert. |
| 5–6 | Split state using [React](https://react.dev/learn/thinking-in-react). Define the HTTP boundary using [Express routing](https://expressjs.com/en/guide/routing.html). Add one delayed result and one failed dependency. |
| 7 | Run `python3 labs/europe/metrics.py` using the standard library. From labs/europe open metrics.ipynb in [Jupyter](https://jupyter.org/try) or a local environment with NumPy and pandas. Use [arrays](https://numpy.org/doc/stable/user/absolute_beginners.html) and [grouped statistics](https://pandas.pydata.org/docs/getting_started/intro_tutorials/index.html). Restart the kernel and run every cell in order. All input is a local HTML string. |
| 8–9 | Test the boundary with [Flask’s test client](https://flask.palletsprojects.com/en/stable/testing/). Adapt the [Django tutorial](https://docs.djangoproject.com/en/stable/intro/tutorial01/) to the ledger and compare [Bootstrap form feedback](https://getbootstrap.com/docs/5.3/forms/validation/) with server-side validation. |
| 10–11 | Draw an [OpenShift topology](https://cloud.ibm.com/docs/openshift?topic=openshift-getting-started). Use [Istio](https://istio.io/latest/docs/concepts/traffic-management/) to design a traffic split. Compare responsibilities with [Code Engine](https://cloud.ibm.com/docs/codeengine?topic=codeengine-getting-started) and use [Cloudant](https://cloud.ibm.com/docs/Cloudant?topic=Cloudant-getting-started-with-cloudant) to reason about document conflicts. Keep simulation and live execution separate. No provisioning is required. |
| 12–15 | Rehearse a failed release, use [a professional review](../../docs/professional-reviews.md), compare two independent solutions and defend your case in the [interview program](../../docs/interview-mastery-90.md). |

The notebook and the Java ledger are executable references. Web frameworks, identity providers, public cloud deployments and broker exercises are learner projects. Keep credentials out of the training tree.

## 7. Commerce and currency reconciliation

Use the [16-week course](https://parsa-emami.github.io/problem-solving-mastery/#academy/europe/db16) alongside the booking lab. The first four weeks use [commerce.sql](commerce.sql) on SQLite. Run `python3 -m unittest discover -s tests -p test_europe.py -k test_commerce` from the project root. The [existing isolated delivery rehearsal](../delivery/rehearse.sh) also invokes [commerce.php](commerce.php) against its disposable PostgreSQL and MySQL sessions. Its command is `bash labs/delivery/rehearse.sh` and requires Docker Compose, PHP with both PDO drivers, Composer, Node and the browser dependencies. Use a disposable local environment with the lab ports free. Teardown removes the rehearsal containers and volumes.

A posting is one signed amount expressed in the minor units of a single currency. In operation 10 the payer loses 100 EUR units, the seller receives 90 and the fee account receives 10. Operation 11 returns 20. Operation 12 is in SEK. The two EUR operations deliberately share an integer time. Before running the query, draw account 1 in two columns by currency. In EUR the successive balances must be −100 and −80. In SEK the only balance is −30.

1. Run the first SELECT. The expected result is zero rows because each operation balances within each currency.
2. In a transaction change only line 3 of operation 10 from EUR to SEK. The global SUM still looks right. Explain why the first SELECT now yields two rows. Roll back and check the original balances.
3. Replace the running window with one ordered only by time. Explain which rows can tie. A particular execution can appear correct even when the requested order is incomplete.
4. Design a durable posting interface. Record an operation ID and its payload, validate a full balanced batch atomically, and replay an identical request without a second posting. An operation with no lines cannot be found by grouping postings alone. Include the parent operation table in that check.
5. Ask someone to introduce a second fee, an empty operation or the same line key twice. Compare the statement results, the invariant and the error behavior.

The local and delivery checks above cover SQLite, PostgreSQL and MySQL. The [native comparison laboratory](../engine-matrix/README.md) extends the same fixture to MariaDB and Oracle Free, including concurrent readers and lock contention. SQL Server and Db2 are separate unverified exercises that require explicit license acceptance. Record versions, configuration and execution evidence for each run. The simplified integer exercise omits conversion, tax rules, durable settlement, policy approval and the operational controls required by a financial system.

### SQLite WAL snapshot and write conflict

Use Python 3.11+ so the driver reports the SQLite error names. Run from a clean checkout or the extracted kit.

~~~sh
python3 labs/europe/wal_trace.py
python3 labs/europe/wal_trace.py --delta 11
~~~

Before running, predict the balance after each transaction event. The reader sees 10 while the writer holds the lock and receives SQLITE_BUSY if it tries to write then. The same reader still sees 10 after the other connection commits. Its attempted upgrade now returns SQLITE_BUSY_SNAPSHOT. Starting over in a fresh transaction reads 17 and commits 18. With the changed delta, those last two results become 21 and 22. Keep the initial prediction, actual error names and fresh-read value. Ask a peer to choose another delta and reproduce the trace in a clean copy. Read the [SQLite isolation guide](https://sqlite.org/isolation.html).

This execution exercises SQLite WAL. For MariaDB and Oracle Free, use the observed conflict and rollback recorded in the [engine matrix](../engine-matrix/README.md). For a PostgreSQL 19 logical replication promotion, independently test the first generated identity on the new writer. A caught-up ledger can still have an unsafe sequence. Check which publisher versions and tracked sequences support refresh in the [versioned PostgreSQL documentation](https://www.postgresql.org/docs/19/logical-replication-restrictions.html). Record a design prediction separately from a server run.

## 8. Laravel and Docker Compose

Use the [three-day Laravel workshop](laravel/README.md) to trace Nginx, PHP-FPM, MySQL, Redis and a separate queue worker. The delivery workflow runs the same four checks under Docker.
