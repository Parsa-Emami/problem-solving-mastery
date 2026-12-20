# DevOps 60 · Build and operate a small platform

[Open the workspace](https://parsa-emami.github.io/problem-solving-mastery/#devops/workspace) · [Networking lab](devops-networking.md)

Create a small inventory API with FastAPI, PostgreSQL as the authoritative store, Redis as a disposable cache and Nginx as the reverse proxy. Take one revision through a Linux service, Compose, a CI build and an isolated kind cluster. Each exercise advances the same project. Commit your own code and evidence to a private practice repository if you want version history. Public deployment and paid cloud resources are optional.

Use a disposable VM with snapshots. Bind test endpoints to loopback. Keep all fixtures synthetic. Confirm the workspace, namespace and resource owner before changing state. Keep local environment files, secrets, private keys, infrastructure state and raw logs out of the portfolio. Use an isolated Git remote for offline reconciliation.

## Begin on a phone or terminal

Each day includes an interactive case, explanation and a local walkthrough. **Weekly planner** can save all lessons for offline use. Practice in a local checkout or use the [browser terminal instructions and first service](../labs/platform/README.md). The starter uses a disposable Python and SQLite rehearsal. Build the full service below as the continuing project.

Run the phone models on days 2, 8, 19, 22, 34, 41, 49, 53 and 58. Change an input until the rule flips and explain the boundary. Save actual runtime evidence separately. Pair CI with [supply chain](security-2027.md), Kubernetes with the controller migration review, and SRE with detection and response.

The December 2026 review adds [workflow isolation](https://docs.github.com/en/actions/reference/security/secure-use), [build provenance](https://slsa.dev/spec/v1.2/provenance), [Ingress NGINX migration](https://kubernetes.io/blog/2025/11/11/ingress-nginx-retirement/), [telemetry minimization](https://opentelemetry.io/docs/security/handling-sensitive-data/) and [AI-assisted delivery measurement](https://dora.dev/research/2025/dora-report/) to the practice path.

## Start with a contract

Implement the following endpoints. Limit delay and failure handlers to a local test build. A health check should tell you whether the process is alive. A readiness check answers whether it can serve its current contract. Test the distinction by making the database temporarily unavailable in the sandbox.

```text
GET  /healthz
GET  /readyz
GET  /items
POST /items
GET  /metrics
GET  /slow?ms=500
GET  /fail
```

Serve one synthetic item, then a missing item. Record response codes and durations. Define how to handle duplicate writes, stale reads and retry deadlines before adding a cache. For example, after a successful write followed by a lost response, one retry with the same operation identity should leave one durable item. Verify the persisted count and result after restarting the service.

## Suggested repository structure

```text
devops-lab-platform/
├── app/
│   ├── src/
│   ├── tests/
│   ├── requirements.txt
│   └── Dockerfile
├── nginx/
│   └── nginx.conf
├── compose/
│   ├── compose.yaml
│   └── .env.example
├── scripts/
│   ├── bootstrap.sh
│   ├── backup.sh
│   ├── restore.sh
│   ├── healthcheck.sh
│   ├── smoke-test.sh
│   └── ci.sh
├── systemd/
│   └── devops-api.service
├── ansible/
│   ├── inventory/
│   ├── roles/
│   └── site.yml
├── tofu/
│   ├── modules/
│   ├── environments/
│   └── README.md
├── kubernetes/
│   ├── base/
│   └── policies/
├── helm/
│   └── devops-api/
├── gitops/
│   ├── dev/
│   └── argocd/
├── observability/
│   ├── prometheus/
│   ├── grafana/
│   └── otel/
├── runbooks/
│   ├── api-down.md
│   ├── db-down.md
│   ├── disk-full.md
│   └── high-latency.md
├── docs/
│   ├── architecture.md
│   ├── decisions/
│   ├── slo.md
│   └── postmortems/
├── .github/workflows/
├── Makefile
└── README.md
```

## Daily routine

Use two to three hours for the essential track. Spend 15 minutes recalling a previous failure, 30 on the closest reading, 60 building and 15–75 testing and recording evidence. For the four-to-six-hour option, also rehearse failure, restore clean state and repeat without notes. Split large labs over several planner sessions. Keep timed interviews uninterrupted.

Every submission should identify the source revision, tool versions, lab topology, expected result, actual signal, rejected hypothesis, correction and recovery check. Mark paper exercises, emulator results and runtime measurements separately. The examples below assume a matching scratch setup. Adapt paths and versions before running them.

## Phase 1 · Linux and Git

Manage a local service, permissions and history.

### [Day 1 · Linux paths and storage](https://parsa-emami.github.io/problem-solving-mastery/#devops/exercise/DEVOPS-01)

A hard link names an inode while a symlink stores a path. A deleted but open file can still occupy space.

1. Inventory Git, Python and Docker in an Ubuntu VM. Map /etc, /var, /proc, /sys, /tmp and home. Rename a file with both link types.
2. Explain which link survives with inode numbers and reconcile df with du.

Read [OSTEP · Processes and files](https://pages.cs.wisc.edu/~remzi/OSTEP/) after recording your prediction.

### [Day 2 · Service identities and modes](https://parsa-emami.github.io/problem-solving-mastery/#devops/exercise/DEVOPS-02)

Access depends on effective identity and directory traversal. A creation mask removes permissions from requested mode.

1. Create a lab service user. Compare 0666 with masks 0022 and 0077 and test access as two VM users.
2. Show both modes, a denied read and the minimum permission needed for traversal.

Read [OSTEP · Processes and files](https://pages.cs.wisc.edu/~remzi/OSTEP/) after recording your prediction.

### [Day 3 · Process lifetime](https://parsa-emami.github.io/problem-solving-mastery/#devops/exercise/DEVOPS-03)

A graceful signal allows cleanup. Forced termination cannot run a handler. A parent can observe termination status.

1. Run a sleep child in a disposable shell. Record process group, parent and status before and after stopping only that child.
2. Distinguish signal from normal exit and design a bounded shutdown policy.

Read [OSTEP · Processes and files](https://pages.cs.wisc.edu/~remzi/OSTEP/) after recording your prediction.

### [Day 4 · Supervise a local API](https://parsa-emami.github.io/problem-solving-mastery/#devops/exercise/DEVOPS-04)

Started and ready are different states. Ordering controls startup sequence while restart policy governs failure.

1. Create a systemd unit for a loopback Python service. Test startup, controlled failure and VM reboot. Inspect the journal.
2. Show the boot log and the first successful request with timestamps. Bound the restart rate.

Read [Linux / systemd](https://www.freedesktop.org/software/systemd/man/latest/systemctl.html) after recording your prediction.

### [Day 5 · Shell contracts](https://parsa-emami.github.io/problem-solving-mastery/#devops/exercise/DEVOPS-05)

Word splitting changes argument boundaries. A pipeline can obscure earlier errors unless status propagates.

1. Write healthcheck.sh and backup.sh. Test spaces in paths, missing input and a failed pipeline with pipefail.
2. Capture stderr and status. Prove a failed copy cannot replace a valid backup.

Read [Bash](https://www.gnu.org/software/bash/manual/) after recording your prediction.

### [Day 6 · Python operations CLI](https://parsa-emami.github.io/problem-solving-mastery/#devops/exercise/DEVOPS-06)

Reliable automation has a stable schema, meaningful status and bounded waits.

1. Use argparse, JSON and subprocess with a deadline in a venv. Summarize local disk, memory and process fixtures.
2. Test a missing field, a timeout and valid input. Keep diagnostics out of JSON.

Read [Python](https://docs.python.org/3/library/argparse.html) after recording your prediction.

### [Day 7 · Git archaeology](https://parsa-emami.github.io/problem-solving-mastery/#devops/exercise/DEVOPS-07)

Bisection needs a repeatable predicate between known good and bad endpoints. Revert preserves shared history.

1. Create eight toy commits with one regression. Use a deterministic test with git bisect, then revert on a branch.
2. Submit the first failing revision, test log and a case where intermittent failure misleads bisection.

Read [Git · Bisect](https://git-scm.com/docs/git-bisect) after recording your prediction.

### Linux reference setup

Create the service user and install the test API in the indicated working directory first. Give that user access only to required paths. The environment file belongs outside version control. Compare the first startup to a fresh VM boot.

```ini
[Unit]
Description=DevOps Lab API
After=network.target postgresql.service

[Service]
User=devops
WorkingDirectory=/opt/devops-api
EnvironmentFile=/etc/devops-api.env
ExecStart=/opt/devops-api/.venv/bin/uvicorn app:app --host 127.0.0.1 --port 8000
Restart=on-failure
RestartSec=3

[Install]
WantedBy=multi-user.target
```



```bash
systemctl status devops-api
journalctl -u devops-api -n 100 --no-pager
ss -lntp
ps aux
top
free -h
df -h
du -sh /var/* 2>/dev/null
ip addr
ip route
curl -v http://127.0.0.1:8000/healthz
```

**Phase gate** — Prove automatic startup after a VM reboot and isolate a regression with Git bisection.

[Linux / systemd](https://www.freedesktop.org/software/systemd/man/latest/systemctl.html) · [Bash](https://www.gnu.org/software/bash/manual/) · [Python](https://docs.python.org/3/library/argparse.html) · [Git](https://git-scm.com/docs) · [MIT · The Missing Semester](https://missing.csail.mit.edu/) · [OSTEP · Processes and files](https://pages.cs.wisc.edu/~remzi/OSTEP/) · [Git · Bisect](https://git-scm.com/docs/git-bisect)

## Phase 2 · Networking and data

Trace a request from name resolution to persistent rows.

### [Day 8 · Address planning](https://parsa-emami.github.io/problem-solving-mastery/#devops/exercise/DEVOPS-08)

A /26 leaves six host bits and contains 64 addresses. Forwarding uses the longest matching prefix within a table.

1. Partition 10.42.8.0/24 into three ranges including a /26 and a /28. Run the routes fixture.
2. Record network, host range, broadcast and return path for three flows.

Read [Linux route selection](https://man7.org/linux/man-pages/man8/ip-route.8.html) after recording your prediction.

### [Day 9 · Sockets and transport](https://parsa-emami.github.io/problem-solving-mastery/#devops/exercise/DEVOPS-09)

An established TCP connection can still time out waiting for data. UDP lacks a comparable handshake.

1. Run transport, refused and timeout. Compare client stages and local ss output with a UDP diagram.
2. Explain LISTEN, ESTABLISHED and TIME_WAIT and how to verify application health.

Read [RFC 9293 · TCP](https://www.rfc-editor.org/rfc/rfc9293) after recording your prediction.

### [Day 10 · Name resolution](https://parsa-emami.github.io/problem-solving-mastery/#devops/exercise/DEVOPS-10)

A resolver may consult local files and caches before DNS. A and AAAA entries can expire independently.

1. Compare getent on localhost with the synthetic dns case. Sketch CNAME, authority and TTL handling.
2. Explain a disagreement with a DNS-only lookup and a limit of the fixture.

Read [RFC 1034 · DNS](https://www.rfc-editor.org/rfc/rfc1034) after recording your prediction.

### [Day 11 · HTTP semantics](https://parsa-emami.github.io/problem-solving-mastery/#devops/exercise/DEVOPS-11)

Method, headers and status describe an outcome. A working connection can carry an unsuccessful application response.

1. Run ready, unhealthy and upstream. Compare GET and HEAD on your loopback service with curl.
2. Submit traces for 200, 502 and 503 and state one remaining uncertainty for each.

Read [HTTP](https://www.rfc-editor.org/rfc/rfc9110) after recording your prediction.

### [Day 12 · TLS identity and SSH trust](https://parsa-emami.github.io/problem-solving-mastery/#devops/exercise/DEVOPS-12)

A trusted chain and matching service name are separate requirements. SSH host identity and user access are also distinct.

1. Create a short-lived lab certificate for localhost. Compare correct and incorrect names with an isolated trust file. Map SSH checks on a VM.
2. Record verification outcomes without retaining key material.

Read [RFC 8446 · TLS](https://www.rfc-editor.org/rfc/rfc8446) after recording your prediction.

### [Day 13 · Nginx upstreams](https://parsa-emami.github.io/problem-solving-mastery/#devops/exercise/DEVOPS-13)

A reverse proxy makes a separate upstream choice. Connection reuse can distort a small distribution sample.

1. Route loopback Nginx to local API instances A and B. Count labels over 20 requests. Pause and restore B.
2. Give counts, failure behavior and client recovery time. Explain what equal counts cannot prove.

Read [Nginx](https://nginx.org/en/docs/) after recording your prediction.

### [Day 14 · Restore a dataset](https://parsa-emami.github.io/problem-solving-mastery/#devops/exercise/DEVOPS-14)

A database backup protects authoritative rows. A cache can be rebuilt. A successful export alone cannot certify recovery.

1. Load synthetic orders into PostgreSQL. Add an index and cache a summary in Redis. Restore to a fresh database and rebuild the cache.
2. Compare sorted row digests, constraints, ownership, cache totals and elapsed time.

Read [PostgreSQL](https://www.postgresql.org/docs/current/backup.html) after recording your prediction.

### Proxy and restore rehearsal

Run two local API instances, exposing an instance ID in a test response. Validate configuration before reload. Separate the downstream status from upstream logs.

```nginx
upstream api_backend {
    server 127.0.0.1:8001;
    server 127.0.0.1:8002;
}

server {
    listen 127.0.0.1:8080;

    location / {
        proxy_pass http://api_backend;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    }
}
```

Restore only to a new disposable database. Use a private temporary directory for the synthetic dump. Compare constraints, sorted query output and the newest accepted row before calling the drill successful.

```bash
pg_dump -Fc -d devopsdb -f backup.dump
createdb devopsdb_restored
pg_restore -d devopsdb_restored backup.dump
```

**Phase gate** — Explain DNS, TCP and TLS with evidence. Restore and compare data in a separate database.

[HTTP](https://www.rfc-editor.org/rfc/rfc9110) · [Nginx](https://nginx.org/en/docs/) · [PostgreSQL](https://www.postgresql.org/docs/current/backup.html) · [Redis](https://redis.io/docs/latest/operate/oss_and_stack/management/persistence/) · [RFC 9293 · TCP](https://www.rfc-editor.org/rfc/rfc9293) · [RFC 1034 · DNS](https://www.rfc-editor.org/rfc/rfc1034) · [RFC 8446 · TLS](https://www.rfc-editor.org/rfc/rfc8446) · [Linux route selection](https://man7.org/linux/man-pages/man8/ip-route.8.html)

## Phase 3 · Docker and Compose

Build an isolated stack with explicit persistence and failure behavior.

### [Day 15 · Image versus container](https://parsa-emami.github.io/problem-solving-mastery/#devops/exercise/DEVOPS-15)

An image supplies reusable layers. A container adds process isolation and a writable layer with a separate lifetime.

1. Package the API with pinned inputs. Run two instances and change a scratch file in one. Recreate it.
2. Explain shared and private state with image identity and observed outputs.

Read [Docker](https://docs.docker.com/) after recording your prediction.

### [Day 16 · Build context and cache](https://parsa-emami.github.io/problem-solving-mastery/#devops/exercise/DEVOPS-16)

A layer depends on its inputs. Separate dependencies from frequently changed source to enable reuse.

1. Compare single-stage and multi-stage Dockerfiles with a narrow .dockerignore. Change one line and rebuild.
2. Report cold and warm time, sizes and a runtime check for an absent build toolchain.

Read [Docker](https://docs.docker.com/) after recording your prediction.

### [Day 17 · Volume ownership](https://parsa-emami.github.io/problem-solving-mastery/#devops/exercise/DEVOPS-17)

Named volumes can outlive containers. Bind mounts couple a process to host paths and permissions.

1. Insert two synthetic rows and replace only the database container. Compare reusing its volume to using a new empty one.
2. Show row counts, volume identities and a recovery plan for volume loss.

Read [Docker](https://docs.docker.com/) after recording your prediction.

### [Day 18 · Private discovery](https://parsa-emami.github.io/problem-solving-mastery/#devops/exercise/DEVOPS-18)

Containers resolve service names within shared networks. A published port adds a host entry point.

1. Keep API and database on a private network. Publish only the API to loopback. Compare resolution inside and outside.
2. Show the namespace diagram and absence of database port mappings.

Read [Docker](https://docs.docker.com/) after recording your prediction.

### [Day 19 · Compose readiness](https://parsa-emami.github.io/problem-solving-mastery/#devops/exercise/DEVOPS-19)

Process startup and readiness happen at different times. Slow dependencies need deadlines and health checks.

1. Compose Nginx, FastAPI, Postgres and Redis under a clean project name. Delay database readiness.
2. Record health transitions, first usable response and retry deadline.

Read [Compose startup order](https://docs.docker.com/compose/how-tos/startup-order/) after recording your prediction.

### [Day 20 · Runtime privileges](https://parsa-emami.github.io/problem-solving-mastery/#devops/exercise/DEVOPS-20)

Runtime configuration and build inputs have different lifetimes. Grant the process only required access.

1. Run as non-root with a read-only root, scratch mount and a dummy runtime file.
2. Verify UID, denied root write, scratch write and absence of dummy content in the image.

Read [Docker](https://docs.docker.com/) after recording your prediction.

### [Day 21 · Partial failure](https://parsa-emami.github.io/problem-solving-mastery/#devops/exercise/DEVOPS-21)

Dependency loss may produce degradation, clean refusal or misleading success. Define expected behavior first.

1. Pause each Compose dependency separately and recover it before the next. Use a fixture for low disk.
2. Write a runbook with first signal, decision, restoration and client verification per case.

Read [Compose startup order](https://docs.docker.com/compose/how-tos/startup-order/) after recording your prediction.

### Container reference setup

Use the sample as a starting point. Resolve the base image to a recorded digest for the reproducible build, lock dependencies and compare with a multi-stage image. Give the runtime UID read access to code and write access only to necessary scratch paths.

```dockerfile
FROM python:3.14-slim AS runtime

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY src/ .

USER 10001

HEALTHCHECK --interval=30s --timeout=3s \
  CMD python -c "import urllib.request; urllib.request.urlopen('http://127.0.0.1:8000/healthz')"

CMD ["uvicorn", "app:app", "--host", "0.0.0.0", "--port", "8000"]
```

For Compose, put the API, PostgreSQL and Redis on a private network. Publish only the proxy to 127.0.0.1. Choose a volume target that matches the selected database version. Use a lab-only configuration file for generated dummy values. Compare initial startup to restart with an existing volume. Test readiness separately from start order.

```bash
curl -fsS http://localhost:8080/healthz
curl -fsS http://localhost:8080/readyz
docker compose ps
```

**Phase gate** — Rebuild from a clean clone, verify a non-root process and prove data survives replacement.

[Docker](https://docs.docker.com/) · [Compose startup order](https://docs.docker.com/compose/how-tos/startup-order/)

## Phase 4 · CI and infrastructure as code

Make the tested revision and the desired state reproducible.

### [Day 22 · Build a CI graph](https://parsa-emami.github.io/problem-solving-mastery/#devops/exercise/DEVOPS-22)

A job consumes a revision. A cache accelerates work while an artifact is a result another job can identify.

1. Design a read-only PR workflow with test, package and smoke jobs. Rehearse its dependency graph locally.
2. Deliver workflow and tested revision. Prove a missing cache changes no results.

Read [GitHub Actions](https://docs.github.com/en/actions) after recording your prediction.

### [Day 23 · Reject a broken change](https://parsa-emami.github.io/problem-solving-mastery/#devops/exercise/DEVOPS-23)

Useful checks must fail on a meaningful regression. Smoke tests should use the packaged output.

1. Change expected health status on a temporary branch. Run test, build and smoke before and after correction.
2. Show the failed stage, blocked downstream work and successful rerun. Label local replay.

Read [GitHub Actions](https://docs.github.com/en/actions) after recording your prediction.

### [Day 24 · Immutable promotion](https://parsa-emami.github.io/problem-solving-mastery/#devops/exercise/DEVOPS-24)

A tag can move. A digest identifies the exact content tested.

1. Label two builds by revision and version. Move a scratch tag and compare its digest with a release record.
2. Demonstrate promotion and rollback by digest with provenance.

Read [GitHub Actions](https://docs.github.com/en/actions) after recording your prediction.

### [Day 25 · Local CI parity](https://parsa-emami.github.io/problem-solving-mastery/#devops/exercise/DEVOPS-25)

A shared script reduces runner drift. Defaults still vary by environment.

1. Extract checks into scripts/ci.sh. Run in a clean checkout and another timezone with an empty cache.
2. Compare tool versions, output and status. Explain platform differences.

Read [GitHub Actions](https://docs.github.com/en/actions) after recording your prediction.

### [Day 26 · OpenTofu lifecycle](https://parsa-emami.github.io/problem-solving-mastery/#devops/exercise/DEVOPS-26)

Configuration describes intent. State maps resources to managed objects. Plans depend on both.

1. Use local scratch resources in an isolated workspace. Inspect plan, apply, plan again and recreate the fixture after verifying scope.
2. Capture a no-change plan and a drift diff. Exclude raw state from Git.

Read [OpenTofu](https://opentofu.org/docs/) after recording your prediction.

### [Day 27 · Ansible configuration](https://parsa-emami.github.io/problem-solving-mastery/#devops/exercise/DEVOPS-27)

Inventory selects hosts. Modules converge state and handlers respond to changes.

1. Configure two lab VMs with a templated service file and a handler. Preview target list first.
2. Show per-host outcomes and which change triggered restart. Include rollback.

Read [Ansible](https://docs.ansible.com/ansible/latest/) after recording your prediction.

### [Day 28 · Idempotent roles](https://parsa-emami.github.io/problem-solving-mastery/#devops/exercise/DEVOPS-28)

A convergent role leaves correct systems unchanged and repairs only drift it owns.

1. Factor the template into a role. Run twice and alter one managed lab file before a third run.
2. Prove no unnecessary changes on run two and targeted repair on run three.

Read [Ansible](https://docs.ansible.com/ansible/latest/) after recording your prediction.

### Local parity and configuration

Keep read-only checks separate from release permissions. For offline work, use a local build and disposable registry. Do not substitute a simulated pass for a hosted CI result. Record the image digest that passed the smoke test. Review the local plan before applying and keep state outside version control.

```bash
tofu fmt
tofu validate
tofu plan -out=plan.tfplan
tofu apply plan.tfplan
tofu plan -destroy # review the lab workspace before applying
```

Use a dedicated inventory containing only your test VMs. Configure one host, verify it and then run across the pair. Explain any change on a second run.

```yaml
- hosts: app
  become: true
  roles:
    - common
    - nginx
    - api
```



```bash
ansible -i lab.ini app -m ping
ansible-playbook -i lab.ini site.yml
ansible-playbook -i lab.ini site.yml
```

**Phase gate** — Reject a broken change, repeat checks locally and show a second playbook run without drift.

[GitHub Actions](https://docs.github.com/en/actions) · [OpenTofu](https://opentofu.org/docs/) · [Ansible](https://docs.ansible.com/ansible/latest/)

## Phase 5 · Kubernetes

Operate a small workload under changing health and resource conditions.

### [Day 29 · Kubernetes control loops](https://parsa-emami.github.io/problem-solving-mastery/#devops/exercise/DEVOPS-29)

Controllers reconcile intent. Scheduling selects a node and the kubelet supervises workloads.

1. Create an isolated kind cluster. Verify context and trace a Deployment to a ready Pod.
2. Map controller, scheduler, runtime and network duties to timestamps and events.

Read [kind](https://kind.sigs.k8s.io/docs/user/quick-start/) after recording your prediction.

### [Day 30 · Labels and replicas](https://parsa-emami.github.io/problem-solving-mastery/#devops/exercise/DEVOPS-30)

A Deployment manages ReplicaSets. Selectors identify Pods independently of names.

1. Deploy two API replicas. Replace one lab Pod and change replica count declaratively.
2. Compare names, owner references and desired versus ready counts until convergence.

Read [Kubernetes](https://kubernetes.io/docs/) after recording your prediction.

### [Day 31 · Service routing](https://parsa-emami.github.io/problem-solving-mastery/#devops/exercise/DEVOPS-31)

A Service can resolve without usable endpoints. Selection, readiness and targetPort constrain delivery.

1. Connect a ClusterIP Service. Compare matching and mismatched lab selectors and restore the original.
2. Show EndpointSlices, client results and a diagram adding a Gateway.

Read [Service diagnosis](https://kubernetes.io/docs/tasks/debug/debug-application/debug-service/) after recording your prediction.

### [Day 32 · Configuration lifecycle](https://parsa-emami.github.io/problem-solving-mastery/#devops/exercise/DEVOPS-32)

Mounted values and environment variables refresh differently. Encoding does not guarantee confidentiality.

1. Use a dummy ConfigMap and Secret. Compare a mounted setting to an environment setting across restart.
2. Record propagation timing and reader roles without logging values.

Read [Kubernetes](https://kubernetes.io/docs/) after recording your prediction.

### [Day 33 · Probes and bounds](https://parsa-emami.github.io/problem-solving-mastery/#devops/exercise/DEVOPS-33)

Readiness controls traffic eligibility. Liveness can restart a process. Startup probes protect initialization.

1. Test delayed startup and dependency loss separately with explicit CPU and memory requests and limits.
2. Show readiness, restarts and latency. Explain how dependency-based liveness can amplify failure.

Read [Probe semantics](https://kubernetes.io/docs/concepts/configuration/liveness-readiness-startup-probes/) after recording your prediction.

### [Day 34 · Rollout and rollback](https://parsa-emami.github.io/problem-solving-mastery/#devops/exercise/DEVOPS-34)

Rolling deployments mix versions. Workload rollback cannot undo external data changes.

1. Deploy a compatible revision followed by a lab version that never becomes ready. Restore from history.
2. Report unavailable replicas, client success and compatibility of stored records.

Read [Kubernetes](https://kubernetes.io/docs/) after recording your prediction.

### [Day 35 · Stateful storage](https://parsa-emami.github.io/problem-solving-mastery/#devops/exercise/DEVOPS-35)

A claim requests storage independently of a single Pod. Reclaim behavior varies by policy.

1. Attach a disposable volume to a toy database. Replace the Pod and verify data. Inspect reclaim policy.
2. Show persistence and a backup recovery plan for storage loss.

Read [Kubernetes](https://kubernetes.io/docs/) after recording your prediction.

### Trace a Kubernetes incident

Verify that the current context belongs to your local kind cluster. Limit the following observations to your lab namespace. Work from a request, through the Service and EndpointSlices, to events and Pod status. Keep a record of the known-good revision before rehearsing rollback.

```sh
kubectl config current-context
kubectl get pods,svc -n devops60-lab
kubectl get endpointslice -n devops60-lab
kubectl get events -n devops60-lab --sort-by=.lastTimestamp
```

**Phase gate** — Demonstrate a rollout, rollback and client-side availability check.

[Kubernetes](https://kubernetes.io/docs/) · [kind](https://kind.sigs.k8s.io/docs/user/quick-start/) · [Service diagnosis](https://kubernetes.io/docs/tasks/debug/debug-application/debug-service/) · [Probe semantics](https://kubernetes.io/docs/concepts/configuration/liveness-readiness-startup-probes/)

## Phase 6 · Helm and GitOps

Constrain deployment authority and verify release artifacts.

### [Day 36 · Helm packaging](https://parsa-emami.github.io/problem-solving-mastery/#devops/exercise/DEVOPS-36)

Templates transform values into manifests. Valid syntax can still express an undesirable deployment.

1. Chart the API with configurable replicas, image digest and ports. Render and lint before a kind release.
2. Compare output with live objects and justify one default.

Read [Helm](https://helm.sh/docs/) after recording your prediction.

### [Day 37 · Environment overlays](https://parsa-emami.github.io/problem-solving-mastery/#devops/exercise/DEVOPS-37)

Rendered diffs reveal changes hidden by nested defaults.

1. Render development and production-like values locally. Compare replicas, resource bounds and image identity.
2. Allowlist expected differences and reject an unintended public listener.

Read [Helm](https://helm.sh/docs/) after recording your prediction.

### [Day 38 · Service account permissions](https://parsa-emami.github.io/problem-solving-mastery/#devops/exercise/DEVOPS-38)

Roles define verbs and bindings assign them to identities within a scope.

1. Give a toy job namespace-only read access. Check one allowed and two denied actions locally.
2. Record a verb matrix including another namespace and an unneeded write.

Read [Kubernetes](https://kubernetes.io/docs/) after recording your prediction.

### [Day 39 · Workload isolation](https://parsa-emami.github.io/problem-solving-mastery/#devops/exercise/DEVOPS-39)

Process privilege differs from network access. NetworkPolicy needs an enforcing plugin.

1. Use a non-root context, explicit limits and narrow connectivity. Check plugin support before testing two toy flows.
2. Show allowed and denied results or mark unsupported tests unverified.

Read [Kubernetes](https://kubernetes.io/docs/) after recording your prediction.

### [Day 40 · Argo CD reconciliation](https://parsa-emami.github.io/problem-solving-mastery/#devops/exercise/DEVOPS-40)

GitOps compares a declared revision with observed state. Controllers need bounded deployment authority.

1. Use an isolated kind cluster and local read-only Git source. Define one application with manual sync.
2. Capture revision, destination and diff before and after sync. Keep the UI private.

Read [Argo CD](https://argo-cd.readthedocs.io/en/stable/) after recording your prediction.

### [Day 41 · Drift and repair](https://parsa-emami.github.io/problem-solving-mastery/#devops/exercise/DEVOPS-41)

Reconciliation can reverse manual changes. Durable corrections belong in declared state.

1. Change replica count in Git and sync. Introduce harmless drift in the lab. Compare correction with self-healing.
2. Document event order and revert through Git. Verify the final client result.

Read [Argo CD](https://argo-cd.readthedocs.io/en/stable/) after recording your prediction.

### [Day 42 · Artifact verification](https://parsa-emami.github.io/problem-solving-mastery/#devops/exercise/DEVOPS-42)

A digest identifies content. A signature can bind that digest to a signer under a trust policy.

1. Sign a dummy artifact with a disposable local key. Verify the original and changed copy with Cosign.
2. Record both outcomes and the trust assumption. Distinguish identity from quality.

Read [Cosign](https://docs.sigstore.dev/cosign/) after recording your prediction.

### Release review

Render the chart twice from the same values. Compare the intended digest, namespace, replica count, probes and permissions. Explain any unexpected difference. A successful signature check establishes a particular signer and artifact relationship. Verify the workload uses that digest separately. For a policy test record the actual network plugin and one authorized and one denied toy flow. An unsupported policy stays unverified.

**Phase gate** — Repair drift through Git and verify a signed artifact against the intended identity.

[Helm](https://helm.sh/docs/) · [Argo CD](https://argo-cd.readthedocs.io/en/stable/) · [Cosign](https://docs.sigstore.dev/cosign/) · [Kubernetes](https://kubernetes.io/docs/)

## Phase 7 · Observability and reliability

Connect metrics, logs and traces to user impact.

### [Day 43 · Metric design](https://parsa-emami.github.io/problem-solving-mastery/#devops/exercise/DEVOPS-43)

Counters accumulate events. Gauges describe state and histograms record distributions. Label combinations multiply series.

1. Instrument count, active requests and duration. Compare four routes × three statuses with and without 1000 user labels on paper.
2. Estimate series counts and justify histogram boundaries against an objective.

Read [Prometheus](https://prometheus.io/docs/) after recording your prediction.

### [Day 44 · Prometheus queries](https://parsa-emami.github.io/problem-solving-mastery/#devops/exercise/DEVOPS-44)

A counter reset differs from a scrape gap. Rate before aggregation preserves per-instance reset information.

1. Scrape the toy API locally and graph request rate and error fraction. Stop and restore one instance.
2. Show samples, window choice and effect of missing targets on the denominator.

Read [Prometheus](https://prometheus.io/docs/) after recording your prediction.

### [Day 45 · Operational dashboards](https://parsa-emami.github.io/problem-solving-mastery/#devops/exercise/DEVOPS-45)

A dashboard should answer a decision question. Aggregates can hide one slow route.

1. Build Grafana panels for traffic, errors, latency and saturation. Compare healthy and delayed requests.
2. Annotate the incident and attach a next check to each panel.

Read [Grafana](https://grafana.com/docs/grafana/latest/) after recording your prediction.

### [Day 46 · Alert quality](https://parsa-emami.github.io/problem-solving-mastery/#devops/exercise/DEVOPS-46)

A duration filter trades noise for delay. Every page needs an owner and a feasible action.

1. Test rules against a short spike, sustained errors and missing data using fixtures.
2. Report firing and recovery times, a false alarm and a missing-series policy.

Read [Prometheus](https://prometheus.io/docs/) after recording your prediction.

### [Day 47 · Structured events](https://parsa-emami.github.io/problem-solving-mastery/#devops/exercise/DEVOPS-47)

Correlation IDs can connect events without personal data. Clock skew can reorder nearby records.

1. Interleave JSON logs for three synthetic requests. Skew one clock and reconstruct order.
2. Provide a minimal schema, redaction tests and one ambiguous event pair.

Read [OpenTelemetry](https://opentelemetry.io/docs/) after recording your prediction.

### [Day 48 · Critical paths](https://parsa-emami.github.io/problem-solving-mastery/#devops/exercise/DEVOPS-48)

Overlapping spans cannot simply be added. Sampling can hide rare failures.

1. Instrument a toy API with OpenTelemetry. Compare parallel and sequential child spans of two durations.
2. Reconcile wall time with the critical path. Document sampling limitations.

Read [OpenTelemetry](https://opentelemetry.io/docs/) after recording your prediction.

### [Day 49 · Service objectives](https://parsa-emami.github.io/problem-solving-mastery/#devops/exercise/DEVOPS-49)

An event SLI divides good events by eligible events. A 99.9% target permits ten failures in 10000.

1. Define eligibility and window. Simulate thirteen bad requests in 10000 and rehearse escalation.
2. Calculate budget overrun and defend a recovery decision with a retest owner.

Read [Google SRE](https://sre.google/workbook/implementing-slos/) after recording your prediction.

### Write an objective before alerting

Use both window and event count. At 99% over 10,000 eligible requests, 100 failures spend the window budget. Explain whether retries count and how missing observations enter the denominator.

```text
Availability SLI
= successful requests / valid requests

Target:
99.0% over 30 days

Latency SLI:
requests below 300 ms / valid requests

Target:
95% below 300 ms
```

**Phase gate** — Localize a failure, defend the error budget calculation and observe recovery.

[Prometheus](https://prometheus.io/docs/) · [Grafana](https://grafana.com/docs/grafana/latest/) · [OpenTelemetry](https://opentelemetry.io/docs/) · [Google SRE](https://sre.google/workbook/implementing-slos/) · [Google SRE · Incident management and monitoring](https://sre.google/sre-book/table-of-contents/)

## Phase 8 · Cloud and resilience

Compare local results with a cloud model and state its limits.

### [Day 50 · Cloud responsibility](https://parsa-emami.github.io/problem-solving-mastery/#devops/exercise/DEVOPS-50)

Regions, zones and managed services distribute different risks and responsibilities.

1. Map the local API on paper to two fictional AWS zones, load balancing, storage and database.
2. Assign owners for backup, patching, access and availability.

Read [AWS Well-Architected](https://docs.aws.amazon.com/wellarchitected/latest/framework/welcome.html) after recording your prediction.

### [Day 51 · Identity lifecycle](https://parsa-emami.github.io/problem-solving-mastery/#devops/exercise/DEVOPS-51)

Temporary sessions bound credential lifetime. Permissions still need purpose and resource constraints.

1. Build a fictional matrix for build, deploy and audit roles including expiry and review owner.
2. Justify one allow and two denials per role. Identify a revocation path.

Read [AWS Shared Responsibility](https://aws.amazon.com/compliance/shared-responsibility-model/) after recording your prediction.

### [Day 52 · VPC boundaries](https://parsa-emami.github.io/problem-solving-mastery/#devops/exercise/DEVOPS-52)

Route tables determine paths. Stateful security groups and stateless network ACLs handle replies differently.

1. Sketch public and private subnets with a load balancer and private database. Trace both directions.
2. Document route, filter and translation per hop. Show why routing alone is insufficient.

Read [VPC route tables](https://docs.aws.amazon.com/vpc/latest/userguide/VPC_Route_Tables.html) after recording your prediction.

### [Day 53 · Managed services](https://parsa-emami.github.io/problem-solving-mastery/#devops/exercise/DEVOPS-53)

Cost includes recovery, maintenance and staff time alongside compute.

1. Compare EKS and ECS under identical demand. Model database, cache and load balancer costs as variables.
2. Deliver an ADR with break-even assumptions, responsibilities and reversal trigger.

Read [AWS Well-Architected](https://docs.aws.amazon.com/wellarchitected/latest/framework/welcome.html) after recording your prediction.

### [Day 54 · Emulation limits](https://parsa-emami.github.io/problem-solving-mastery/#devops/exercise/DEVOPS-54)

An emulator can validate API shape while differing in policy, latency and durability.

1. Use an isolated local emulator with OpenTofu or a saved plan fixture. Model a bucket and versioned synthetic object.
2. Record endpoint, observations and three untested cloud properties. Label paper work.

Read [LocalStack](https://docs.localstack.cloud/aws/) after recording your prediction.

### [Day 55 · Recovery objectives](https://parsa-emami.github.io/problem-solving-mastery/#devops/exercise/DEVOPS-55)

RTO limits time to restore. RPO bounds tolerable data loss in time. A recent backup may restore too slowly.

1. Simulate zone loss on paper. Time a local restore and compare newest recovered and last acknowledged events.
2. Compare both measurements with targets and propose degraded operation.

Read [AWS Well-Architected](https://docs.aws.amazon.com/wellarchitected/latest/framework/welcome.html) after recording your prediction.

### [Day 56 · Release review](https://parsa-emami.github.io/problem-solving-mastery/#devops/exercise/DEVOPS-56)

Cross-functional findings compete for a release decision. Distinguish blockers from accepted risks.

1. Review architecture, security and performance. Repeat the slowest scenario and assign evidence, deadline and owner to gaps.
2. Prepare a candidate record with a veto criterion and reproducible check.

Read [AWS Well-Architected](https://docs.aws.amazon.com/wellarchitected/latest/framework/welcome.html) after recording your prediction.

### Cloud comparison

Model two zones, a private database and two application replicas behind a load balancer. Compare a single-zone failure, stale backups and a partial cache outage. Record data loss and restoration time separately. For example, a 12-minute restore can meet a 15-minute RTO while a ten-minute-old snapshot misses a five-minute RPO. Name the assumption a managed environment would need to validate.

**Phase gate** — Submit an architecture decision record and measured recovery objectives with untested assumptions.

[AWS Well-Architected](https://docs.aws.amazon.com/wellarchitected/latest/framework/welcome.html) · [AWS Shared Responsibility](https://aws.amazon.com/compliance/shared-responsibility-model/) · [LocalStack](https://docs.localstack.cloud/aws/) · [OpenTofu](https://opentofu.org/docs/) · [VPC route tables](https://docs.aws.amazon.com/vpc/latest/userguide/VPC_Route_Tables.html)

## Phase 9 · Portfolio capstone

Rebuild, diagnose and defend a platform from evidence.

### [Day 57 · Clean-room rebuild](https://parsa-emami.github.io/problem-solving-mastery/#devops/exercise/DEVOPS-57)

Hidden state creates undocumented dependencies. A new checkout tests the actual instructions.

1. Use only your README on a fresh VM with pinned dependencies. Time the first successful smoke test.
2. Correct missing assumptions and repeat without shell history.

Read [Git](https://git-scm.com/docs) after recording your prediction.

### [Day 58 · Five failure drills](https://parsa-emami.github.io/problem-solving-mastery/#devops/exercise/DEVOPS-58)

Effective diagnosis separates explanations before changing state.

1. Shuffle isolated cases involving DNS, readiness, storage, cache and rollout. Predict the layer before checking.
2. Record first signal, rejected alternative, reversible repair, client verification and prevention for each.

Read [Google SRE · Incident management and monitoring](https://sre.google/sre-book/table-of-contents/) after recording your prediction.

### [Day 59 · Operating decisions](https://parsa-emami.github.io/problem-solving-mastery/#devops/exercise/DEVOPS-59)

A reviewer needs to hear uncertainty, test cost and when to escalate.

1. Explain unfamiliar DNS, Kubernetes, CI and SRE incidents aloud. Change one assumption midway.
2. Report decision times, requested evidence and revised hypotheses. Label solo work.

Read [Google SRE · Incident management and monitoring](https://sre.google/sre-book/table-of-contents/) after recording your prediction.

### [Day 60 · Portfolio defense](https://parsa-emami.github.io/problem-solving-mastery/#devops/exercise/DEVOPS-60)

Every claim should link to a repeatable observation and a visible limitation.

1. Assemble architecture, decisions, restore evidence, four runbooks and two postmortems. Retest one drill after seven days.
2. Index reproduction steps, independent feedback where available and prioritized gaps.

Read [Google SRE · Incident management and monitoring](https://sre.google/sre-book/table-of-contents/) after recording your prediction.

### Blind drills

Pick five cases. Before changing anything, ask what a counterexample would look like. If a reviewer is present, have them hold the expected outcome until you commit to a diagnosis. For solo practice, shuffle saved observations and do a fresh case after a week.

```text
wrong DB password
broken DNS/service name
image tag nonexistent
readiness probe wrong port
Nginx upstream wrong
PVC deleted
API CPU throttled
NetworkPolicy blocks DB
expired/bad TLS cert
disk nearly full
```

Capture time to detection, first useful discriminator, mitigation and verified recovery. Update the runbook for the error that cost you most time.

**Phase gate** — Demonstrate a clean rebuild, a restore, four runbooks and two postmortems.

[Google SRE](https://sre.google/workbook/implementing-slos/) · [Git](https://git-scm.com/docs) · [Google SRE · Incident management and monitoring](https://sre.google/sre-book/table-of-contents/)

## Field templates

Use this as a runbook outline. Replace every generic check with a precise expected signal, owner and escalation time.

```markdown
# API Down Runbook

## Symptoms
- HTTP 5xx
- readiness failing

## Impact
- User API unavailable

## Initial checks
1. curl ingress
2. kubectl get pods
3. kubectl describe pod
4. kubectl logs
5. kubectl get endpoints

## Mitigation
...

## Recovery verification
...

## Escalation
...

## Prevention
...
```

Use this fictional incident to critique the difference between initial mitigation and verified recovery. Identify a second contributing condition and propose a test that would catch it.

```text
Incident:
API returned 503 for 11 minutes

Timeline:
14:02 alert fired
14:04 DB connection errors confirmed
14:07 wrong secret discovered
14:09 secret corrected
14:11 rollout complete
14:13 service stable

Root cause:
GitOps commit referenced wrong DB credential

Contributing factors:
No pre-deployment DB connectivity test

Corrective actions:
- add smoke test
- secret validation
- update runbook
```

## Portfolio acceptance

Leave unsupported claims open. Ask a reviewer to reproduce one build and one recovery from your README. Document any disagreements and suggested changes.

```text
[ ] App can run directly on Linux
[ ] Managed by systemd
[ ] Nginx reverse proxy works
[ ] PostgreSQL backup + tested restore
[ ] Docker image runs as non-root
[ ] Compose deploy works from fresh clone
[ ] CI test/build/smoke works
[ ] Local CI equivalent exists
[ ] Ansible configures fresh hosts
[ ] OpenTofu plan/apply/destroy demonstrated
[ ] kind cluster reproducible
[ ] Kubernetes Deployment/Service/Config/Secret/PVC
[ ] probes and resources configured
[ ] Helm chart passes lint
[ ] Argo CD GitOps deployment works
[ ] RBAC demonstrated
[ ] NetworkPolicy demonstrated
[ ] signed image can be verified
[ ] Prometheus metrics available
[ ] Grafana dashboard provisioned from Git
[ ] Alert rules tested
[ ] trace visible
[ ] SLI/SLO documented
[ ] at least 4 runbooks written
[ ] at least 2 incident postmortems
[ ] disaster recovery test performed
[ ] architecture diagram exists
[ ] README permits fresh deployment
```

Give each important decision a separate record with alternatives, consequences and a rollback trigger.

```text
ADR-001 Why PostgreSQL
ADR-002 Why Docker Compose
ADR-003 Why kind
ADR-004 Why OpenTofu
ADR-005 Why Argo CD
ADR-006 Why Prometheus/Grafana
```

## After day 60

Repeat the pressure test after seven and thirty days with a different workload. Start with one constraint that reverses a previous decision. Compare the local model with managed cloud documentation, then choose one advanced area such as PostgreSQL availability, telemetry sampling or capacity forecasting. Define an observable success condition before collecting another tool. An independently reproducible lab is a portfolio artifact. Report production responsibilities only when you actually held them.
