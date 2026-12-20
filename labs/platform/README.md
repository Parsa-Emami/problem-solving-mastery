# DevOps 60 · First working service

Use this small rehearsal before building the full [inventory platform](../../docs/devops-60.md). The starter binds a temporary loopback HTTP server, drives it with a separate client and deletes its temporary SQLite databases when done. It uses Python 3.11+ with the standard library. No container, administrator access, credentials or cloud account is required. The simulated dependency outage is an in-process switch. The HTTP exchanges, writes, retries, snapshot and restore are real local operations. Only the bundled client should use this short-lived test service.

## Local

From the repository root or the extracted lab kit, predict the three status codes during an outage and the row count after a retry. Then run the commands in order.

~~~sh
python3 labs/platform/rehearse.py probes
python3 labs/platform/rehearse.py retry
python3 labs/platform/rehearse.py restore
python3 labs/platform/rehearse.py budget --total 10000 --bad 13 --target-per-thousand 999
python3 -m unittest discover -s tests -p 'test_platform.py'
~~~

| Case | Observe | Change one condition |
| --- | --- | --- |
| Probes | Live stays 200. Ready and reads return 503 during the outage and recover to 200. | In a scratch copy make readiness always succeed. Identify which assertion catches it. |
| Retry | Creation returns 201, exact replay 200 and conflicting replay 409. One item remains. | Change the replay key and predict the failure. Restore the fixture and rerun. |
| Restore | The recovered database has the original item. A later write exists only in the source. | Move the second write before the snapshot and adapt the expected business keys. Compare sorted contents, not only counts. |
| Budget | At 99.9% the window permits ten failures. Thirteen uses three more than allowed. | Try 10, 11 and a window of 999 events. Explain integer rounding. |

Keep the copy-to-verified-read time separate from total recovery time. Provisioning, detection, operator time and traffic restoration are outside the measured interval. Measure those again when you replace SQLite with PostgreSQL.

## Online

1. Use the [published workspace](https://parsa-emami.github.io/problem-solving-mastery/#devops/workspace). Each day has an interactive case that runs on the device, including a phone. Save the first prediction before reading the explanation. Keep a draft if a terminal exercise remains.
2. For terminal work, use a private development workspace you control, such as [GitHub Codespaces](https://docs.github.com/en/codespaces/quickstart), with Python 3.11+ and optionally Node 24. Check billing and quotas first. Open a personal copy or upload the extracted kit. Run the same commands from its root. No port forwarding is necessary. Keep ports private and use only synthetic inputs.
3. Compare tool versions, status codes, row counts and timing variation with a local run. Record the differences. Stop the workspace after use and remove disposable resources when finished. A hosted terminal may lack systemd, virtualization, Docker or cluster networking. Use an isolated VM for unsupported tasks and record the boundary.
4. Offline on a phone, use **Weekly planner → Save for offline use** while connected. Wait for confirmation. External references and tool installation require connectivity. Back up notes with **Progress → Export progress** before switching devices or clearing browser storage.

## Change the inputs

The browser and CLI share 19 small models. Use Node 24 to list their IDs, run the defaults or pass whole numbers in the displayed order. No packages are needed. The models are teaching examples and do not evaluate real systems.

~~~sh
node labs/platform/simulate.mjs
node labs/platform/simulate.mjs DEVOPS-49 10000 11 999
node labs/platform/simulate.mjs agents/7 3 12 6
~~~

## From rehearsal to a platform

| Days | Prepare before disconnecting | Evidence to keep |
| --- | --- | --- |
| 1–7 | Linux VM, Git, Bash, Python, user systemd and a separate scratch repo | File modes, process tree, controlled restart and a bisected regression |
| 8–14 | [Network fixtures](../devops-network/README.md), local Nginx, OpenSSL, PostgreSQL and Redis | Trace one request, restore authoritative rows and rebuild derived state |
| 15–21 | Docker and Compose, local base images and locked dependencies | Rebuild a non-root stack, isolate dependencies and rehearse a bounded failure |
| 22–28 | Local scripts, OpenTofu providers, Ansible and lab inventory | Repeat the CI graph, inspect a local-only plan and demonstrate convergence |
| 29–35 | kind, container runtime, kubectl and a downloaded node image | Prove selector, readiness, rolling change and recovery in context kind-mastery |
| 36–42 | Helm, isolated Git and Argo CD, Cosign test materials, policy-capable networking | Review manifests, demonstrate drift repair and verify a test artifact |
| 43–49 | Prometheus, promtool, Grafana and OpenTelemetry | Compare traces, counters and a user-facing objective |
| 50–56 | Fictional cloud graph, saved synthetic plan and restore fixture | Cost crossover, service owners, recovery time and lost-data window |
| 57–60 | Clean VM and a pinned copy of the learner project | Independent rebuild, five failure drills, two postmortems and a delayed retest |

Build the full FastAPI stack yourself using the daily guide. The zip contains teaching files, not third-party binaries, container images or a hosted cluster. Treat every snippet as scoped to the named exercise. Confirm the disposable environment before making changes. Never store secrets, infrastructure state or customer data in evidence.
