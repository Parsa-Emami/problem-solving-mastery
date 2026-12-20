export const devopsPhases = [
  {
    "id": "phase-1",
    "title": "Linux and Git",
    "outcome": "Manage a local service, permissions and history.",
    "gate": "Prove automatic startup after a VM reboot and isolate a regression with Git bisection.",
    "docs": [
      {
        "title": "Linux / systemd",
        "url": "https://www.freedesktop.org/software/systemd/man/latest/systemctl.html"
      },
      {
        "title": "Bash",
        "url": "https://www.gnu.org/software/bash/manual/"
      },
      {
        "title": "Python",
        "url": "https://docs.python.org/3/library/argparse.html"
      },
      {
        "title": "Git",
        "url": "https://git-scm.com/docs"
      },
      {
        "title": "MIT · The Missing Semester",
        "url": "https://missing.csail.mit.edu/"
      },
      {
        "title": "OSTEP · Processes and files",
        "url": "https://pages.cs.wisc.edu/~remzi/OSTEP/"
      },
      {
        "title": "Git · Bisect",
        "url": "https://git-scm.com/docs/git-bisect"
      }
    ],
    "first": 1,
    "last": 7
  },
  {
    "id": "phase-2",
    "title": "Networking and data",
    "outcome": "Trace a request from name resolution to persistent rows.",
    "gate": "Explain DNS, TCP and TLS with evidence. Restore and compare data in a separate database.",
    "docs": [
      {
        "title": "HTTP",
        "url": "https://www.rfc-editor.org/rfc/rfc9110"
      },
      {
        "title": "Nginx",
        "url": "https://nginx.org/en/docs/"
      },
      {
        "title": "PostgreSQL",
        "url": "https://www.postgresql.org/docs/current/backup.html"
      },
      {
        "title": "Redis",
        "url": "https://redis.io/docs/latest/operate/oss_and_stack/management/persistence/"
      },
      {
        "title": "RFC 9293 · TCP",
        "url": "https://www.rfc-editor.org/rfc/rfc9293"
      },
      {
        "title": "RFC 1034 · DNS",
        "url": "https://www.rfc-editor.org/rfc/rfc1034"
      },
      {
        "title": "RFC 8446 · TLS",
        "url": "https://www.rfc-editor.org/rfc/rfc8446"
      }
    ],
    "first": 8,
    "last": 14
  },
  {
    "id": "phase-3",
    "title": "Docker and Compose",
    "outcome": "Build an isolated stack with explicit persistence and failure behavior.",
    "gate": "Rebuild from a clean clone, verify a non-root process and prove data survives replacement.",
    "docs": [
      {
        "title": "Docker",
        "url": "https://docs.docker.com/"
      },
      {
        "title": "Compose startup order",
        "url": "https://docs.docker.com/compose/how-tos/startup-order/"
      }
    ],
    "first": 15,
    "last": 21
  },
  {
    "id": "phase-4",
    "title": "CI and infrastructure as code",
    "outcome": "Make the tested revision and the desired state reproducible.",
    "gate": "Reject a broken change, repeat checks locally and show a second playbook run without drift.",
    "docs": [
      {
        "title": "GitHub Actions",
        "url": "https://docs.github.com/en/actions"
      },
      {
        "title": "OpenTofu",
        "url": "https://opentofu.org/docs/"
      },
      {
        "title": "Ansible",
        "url": "https://docs.ansible.com/ansible/latest/"
      }
    ],
    "first": 22,
    "last": 28
  },
  {
    "id": "phase-5",
    "title": "Kubernetes",
    "outcome": "Operate a small workload under changing health and resource conditions.",
    "gate": "Demonstrate a rollout, rollback and client-side availability check.",
    "docs": [
      {
        "title": "Kubernetes",
        "url": "https://kubernetes.io/docs/"
      },
      {
        "title": "kind",
        "url": "https://kind.sigs.k8s.io/docs/user/quick-start/"
      },
      {
        "title": "Service diagnosis",
        "url": "https://kubernetes.io/docs/tasks/debug/debug-application/debug-service/"
      },
      {
        "title": "Probe semantics",
        "url": "https://kubernetes.io/docs/concepts/configuration/liveness-readiness-startup-probes/"
      }
    ],
    "first": 29,
    "last": 35
  },
  {
    "id": "phase-6",
    "title": "Helm and GitOps",
    "outcome": "Constrain deployment authority and verify release artifacts.",
    "gate": "Repair drift through Git and verify a signed artifact against the intended identity.",
    "docs": [
      {
        "title": "Helm",
        "url": "https://helm.sh/docs/"
      },
      {
        "title": "Argo CD",
        "url": "https://argo-cd.readthedocs.io/en/stable/"
      },
      {
        "title": "Cosign",
        "url": "https://docs.sigstore.dev/cosign/"
      },
      {
        "title": "Kubernetes",
        "url": "https://kubernetes.io/docs/"
      }
    ],
    "first": 36,
    "last": 42
  },
  {
    "id": "phase-7",
    "title": "Observability and reliability",
    "outcome": "Connect metrics, logs and traces to user impact.",
    "gate": "Localize a failure, defend the error budget calculation and observe recovery.",
    "docs": [
      {
        "title": "Prometheus",
        "url": "https://prometheus.io/docs/"
      },
      {
        "title": "Grafana",
        "url": "https://grafana.com/docs/grafana/latest/"
      },
      {
        "title": "OpenTelemetry",
        "url": "https://opentelemetry.io/docs/"
      },
      {
        "title": "Google SRE",
        "url": "https://sre.google/workbook/implementing-slos/"
      },
      {
        "title": "Google SRE · Incident management and monitoring",
        "url": "https://sre.google/sre-book/table-of-contents/"
      }
    ],
    "first": 43,
    "last": 49
  },
  {
    "id": "phase-8",
    "title": "Cloud and resilience",
    "outcome": "Compare local results with a cloud model and state its limits.",
    "gate": "Submit an architecture decision record and measured recovery objectives with untested assumptions.",
    "docs": [
      {
        "title": "AWS Well-Architected",
        "url": "https://docs.aws.amazon.com/wellarchitected/latest/framework/welcome.html"
      },
      {
        "title": "AWS Shared Responsibility",
        "url": "https://aws.amazon.com/compliance/shared-responsibility-model/"
      },
      {
        "title": "LocalStack",
        "url": "https://docs.localstack.cloud/aws/"
      },
      {
        "title": "OpenTofu",
        "url": "https://opentofu.org/docs/"
      }
    ],
    "first": 50,
    "last": 56
  },
  {
    "id": "phase-9",
    "title": "Portfolio capstone",
    "outcome": "Rebuild, diagnose and defend a platform from evidence.",
    "gate": "Demonstrate a clean rebuild, a restore, four runbooks and two postmortems.",
    "docs": [
      {
        "title": "Google SRE",
        "url": "https://sre.google/workbook/implementing-slos/"
      },
      {
        "title": "Git",
        "url": "https://git-scm.com/docs"
      },
      {
        "title": "Google SRE · Incident management and monitoring",
        "url": "https://sre.google/sre-book/table-of-contents/"
      }
    ],
    "first": 57,
    "last": 60
  }
];

const labs = [
  [
    "Linux paths and storage",
    "A hard link names an inode while a symlink stores a path. A deleted but open file can still occupy space.",
    "Inventory Git, Python and Docker in an Ubuntu VM. Map /etc, /var, /proc, /sys, /tmp and home. Rename a file with both link types.",
    "Explain which link survives with inode numbers and reconcile df with du.",
  ],
  [
    "Service identities and modes",
    "Access depends on effective identity and directory traversal. A creation mask removes permissions from requested mode.",
    "Create a lab service user. Compare 0666 with masks 0022 and 0077 and test access as two VM users.",
    "Show both modes, a denied read and the minimum permission needed for traversal.",
  ],
  [
    "Process lifetime",
    "A graceful signal allows cleanup. Forced termination cannot run a handler. A parent can observe termination status.",
    "Run a sleep child in a disposable shell. Record process group, parent and status before and after stopping only that child.",
    "Distinguish signal from normal exit and design a bounded shutdown policy.",
  ],
  [
    "Supervise a local API",
    "Started and ready are different states. Ordering controls startup sequence while restart policy governs failure.",
    "Create a systemd unit for a loopback Python service. Test startup, controlled failure and VM reboot. Inspect the journal.",
    "Show the boot log and the first successful request with timestamps. Bound the restart rate.",
  ],
  [
    "Shell contracts",
    "Word splitting changes argument boundaries. A pipeline can obscure earlier errors unless status propagates.",
    "Write healthcheck.sh and backup.sh. Test spaces in paths, missing input and a failed pipeline with pipefail.",
    "Capture stderr and status. Prove a failed copy cannot replace a valid backup.",
  ],
  [
    "Python operations CLI",
    "Reliable automation has a stable schema, meaningful status and bounded waits.",
    "Use argparse, JSON and subprocess with a deadline in a venv. Summarize local disk, memory and process fixtures.",
    "Test a missing field, a timeout and valid input. Keep diagnostics out of JSON.",
  ],
  [
    "Git archaeology",
    "Bisection needs a repeatable predicate between known good and bad endpoints. Revert preserves shared history.",
    "Create eight toy commits with one regression. Use a deterministic test with git bisect, then revert on a branch.",
    "Submit the first failing revision, test log and a case where intermittent failure misleads bisection.",
  ],
  [
    "Address planning",
    "A /26 leaves six host bits and contains 64 addresses. Forwarding uses the longest matching prefix within a table.",
    "Partition 10.42.8.0/24 into three ranges including a /26 and a /28. Run the routes fixture.",
    "Record network, host range, broadcast and return path for three flows.",
  ],
  [
    "Sockets and transport",
    "An established TCP connection can still time out waiting for data. UDP lacks a comparable handshake.",
    "Run transport, refused and timeout. Compare client stages and local ss output with a UDP diagram.",
    "Explain LISTEN, ESTABLISHED and TIME_WAIT and how to verify application health.",
  ],
  [
    "Name resolution",
    "A resolver may consult local files and caches before DNS. A and AAAA entries can expire independently.",
    "Compare getent on localhost with the synthetic dns case. Sketch CNAME, authority and TTL handling.",
    "Explain a disagreement with a DNS-only lookup and a limit of the fixture.",
  ],
  [
    "HTTP semantics",
    "Method, headers and status describe an outcome. A working connection can carry an unsuccessful application response.",
    "Run ready, unhealthy and upstream. Compare GET and HEAD on your loopback service with curl.",
    "Submit traces for 200, 502 and 503 and state one remaining uncertainty for each.",
  ],
  [
    "TLS identity and SSH trust",
    "A trusted chain and matching service name are separate requirements. SSH host identity and user access are also distinct.",
    "Create a short-lived lab certificate for localhost. Compare correct and incorrect names with an isolated trust file. Map SSH checks on a VM.",
    "Record verification outcomes without retaining key material.",
  ],
  [
    "Nginx upstreams",
    "A reverse proxy makes a separate upstream choice. Connection reuse can distort a small distribution sample.",
    "Route loopback Nginx to local API instances A and B. Count labels over 20 requests. Pause and restore B.",
    "Give counts, failure behavior and client recovery time. Explain what equal counts cannot prove.",
  ],
  [
    "Restore a dataset",
    "A database backup protects authoritative rows. A cache can be rebuilt. A successful export alone cannot certify recovery.",
    "Load synthetic orders into PostgreSQL. Add an index and cache a summary in Redis. Restore to a fresh database and rebuild the cache.",
    "Compare sorted row digests, constraints, ownership, cache totals and elapsed time.",
  ],
  [
    "Image versus container",
    "An image supplies reusable layers. A container adds process isolation and a writable layer with a separate lifetime.",
    "Package the API with pinned inputs. Run two instances and change a scratch file in one. Recreate it.",
    "Explain shared and private state with image identity and observed outputs.",
  ],
  [
    "Build context and cache",
    "A layer depends on its inputs. Separate dependencies from frequently changed source to enable reuse.",
    "Compare single-stage and multi-stage Dockerfiles with a narrow .dockerignore. Change one line and rebuild.",
    "Report cold and warm time, sizes and a runtime check for an absent build toolchain.",
  ],
  [
    "Volume ownership",
    "Named volumes can outlive containers. Bind mounts couple a process to host paths and permissions.",
    "Insert two synthetic rows and replace only the database container. Compare reusing its volume to using a new empty one.",
    "Show row counts, volume identities and a recovery plan for volume loss.",
  ],
  [
    "Private discovery",
    "Containers resolve service names within shared networks. A published port adds a host entry point.",
    "Keep API and database on a private network. Publish only the API to loopback. Compare resolution inside and outside.",
    "Show the namespace diagram and absence of database port mappings.",
  ],
  [
    "Compose readiness",
    "Process startup and readiness happen at different times. Slow dependencies need deadlines and health checks.",
    "Compose Nginx, FastAPI, Postgres and Redis under a clean project name. Delay database readiness.",
    "Record health transitions, first usable response and retry deadline.",
  ],
  [
    "Runtime privileges",
    "Runtime configuration and build inputs have different lifetimes. Grant the process only required access.",
    "Run as non-root with a read-only root, scratch mount and a dummy runtime file.",
    "Verify UID, denied root write, scratch write and absence of dummy content in the image.",
  ],
  [
    "Partial failure",
    "Dependency loss may produce degradation, clean refusal or misleading success. Define expected behavior first.",
    "Pause each Compose dependency separately and recover it before the next. Use a fixture for low disk.",
    "Write a runbook with first signal, decision, restoration and client verification per case.",
  ],
  [
    "Build a CI graph",
    "A job consumes a revision. A cache accelerates work while an artifact is a result another job can identify.",
    "Design a read-only PR workflow with test, package and smoke jobs. Rehearse its dependency graph locally.",
    "Deliver workflow and tested revision. Prove a missing cache changes no results.",
  ],
  [
    "Reject a broken change",
    "Useful checks must fail on a meaningful regression. Smoke tests should use the packaged output.",
    "Change expected health status on a temporary branch. Run test, build and smoke before and after correction.",
    "Show the failed stage, blocked downstream work and successful rerun. Label local replay.",
  ],
  [
    "Immutable promotion",
    "A tag can move. A digest identifies the exact content tested.",
    "Label two builds by revision and version. Move a scratch tag and compare its digest with a release record.",
    "Demonstrate promotion and rollback by digest with provenance.",
  ],
  [
    "Local CI parity",
    "A shared script reduces runner drift. Defaults still vary by environment.",
    "Extract checks into scripts/ci.sh. Run in a clean checkout and another timezone with an empty cache.",
    "Compare tool versions, output and status. Explain platform differences.",
  ],
  [
    "OpenTofu lifecycle",
    "Configuration describes intent. State maps resources to managed objects. Plans depend on both.",
    "Use local scratch resources in an isolated workspace. Inspect plan, apply, plan again and recreate the fixture after verifying scope.",
    "Capture a no-change plan and a drift diff. Exclude raw state from Git.",
  ],
  [
    "Ansible configuration",
    "Inventory selects hosts. Modules converge state and handlers respond to changes.",
    "Configure two lab VMs with a templated service file and a handler. Preview target list first.",
    "Show per-host outcomes and which change triggered restart. Include rollback.",
  ],
  [
    "Idempotent roles",
    "A convergent role leaves correct systems unchanged and repairs only drift it owns.",
    "Factor the template into a role. Run twice and alter one managed lab file before a third run.",
    "Prove no unnecessary changes on run two and targeted repair on run three.",
  ],
  [
    "Kubernetes control loops",
    "Controllers reconcile intent. Scheduling selects a node and the kubelet supervises workloads.",
    "Create an isolated kind cluster. Verify context and trace a Deployment to a ready Pod.",
    "Map controller, scheduler, runtime and network duties to timestamps and events.",
  ],
  [
    "Labels and replicas",
    "A Deployment manages ReplicaSets. Selectors identify Pods independently of names.",
    "Deploy two API replicas. Replace one lab Pod and change replica count declaratively.",
    "Compare names, owner references and desired versus ready counts until convergence.",
  ],
  [
    "Service routing",
    "A Service can resolve without usable endpoints. Selection, readiness and targetPort constrain delivery.",
    "Connect a ClusterIP Service. Compare matching and mismatched lab selectors and restore the original.",
    "Show EndpointSlices, client results and a diagram adding a Gateway.",
  ],
  [
    "Configuration lifecycle",
    "Mounted values and environment variables refresh differently. Encoding does not guarantee confidentiality.",
    "Use a dummy ConfigMap and Secret. Compare a mounted setting to an environment setting across restart.",
    "Record propagation timing and reader roles without logging values.",
  ],
  [
    "Probes and bounds",
    "Readiness controls traffic eligibility. Liveness can restart a process. Startup probes protect initialization.",
    "Test delayed startup and dependency loss separately with explicit CPU and memory requests and limits.",
    "Show readiness, restarts and latency. Explain how dependency-based liveness can amplify failure.",
  ],
  [
    "Rollout and rollback",
    "Rolling deployments mix versions. Workload rollback cannot undo external data changes.",
    "Deploy a compatible revision followed by a lab version that never becomes ready. Restore from history.",
    "Report unavailable replicas, client success and compatibility of stored records.",
  ],
  [
    "Stateful storage",
    "A claim requests storage independently of a single Pod. Reclaim behavior varies by policy.",
    "Attach a disposable volume to a toy database. Replace the Pod and verify data. Inspect reclaim policy.",
    "Show persistence and a backup recovery plan for storage loss.",
  ],
  [
    "Helm packaging",
    "Templates transform values into manifests. Valid syntax can still express an undesirable deployment.",
    "Chart the API with configurable replicas, image digest and ports. Render and lint before a kind release.",
    "Compare output with live objects and justify one default.",
  ],
  [
    "Environment overlays",
    "Rendered diffs reveal changes hidden by nested defaults.",
    "Render development and production-like values locally. Compare replicas, resource bounds and image identity.",
    "Allowlist expected differences and reject an unintended public listener.",
  ],
  [
    "Service account permissions",
    "Roles define verbs and bindings assign them to identities within a scope.",
    "Give a toy job namespace-only read access. Check one allowed and two denied actions locally.",
    "Record a verb matrix including another namespace and an unneeded write.",
  ],
  [
    "Workload isolation",
    "Process privilege differs from network access. NetworkPolicy needs an enforcing plugin.",
    "Use a non-root context, explicit limits and narrow connectivity. Check plugin support before testing two toy flows.",
    "Show allowed and denied results or mark unsupported tests unverified.",
  ],
  [
    "Argo CD reconciliation",
    "GitOps compares a declared revision with observed state. Controllers need bounded deployment authority.",
    "Use an isolated kind cluster and local read-only Git source. Define one application with manual sync.",
    "Capture revision, destination and diff before and after sync. Keep the UI private.",
  ],
  [
    "Drift and repair",
    "Reconciliation can reverse manual changes. Durable corrections belong in declared state.",
    "Change replica count in Git and sync. Introduce harmless drift in the lab. Compare correction with self-healing.",
    "Document event order and revert through Git. Verify the final client result.",
  ],
  [
    "Artifact verification",
    "A digest identifies content. A signature can bind that digest to a signer under a trust policy.",
    "Sign a dummy artifact with a disposable local key. Verify the original and changed copy with Cosign.",
    "Record both outcomes and the trust assumption. Distinguish identity from quality.",
  ],
  [
    "Metric design",
    "Counters accumulate events. Gauges describe state and histograms record distributions. Label combinations multiply series.",
    "Instrument count, active requests and duration. Compare four routes × three statuses with and without 1000 user labels on paper.",
    "Estimate series counts and justify histogram boundaries against an objective.",
  ],
  [
    "Prometheus queries",
    "A counter reset differs from a scrape gap. Rate before aggregation preserves per-instance reset information.",
    "Scrape the toy API locally and graph request rate and error fraction. Stop and restore one instance.",
    "Show samples, window choice and effect of missing targets on the denominator.",
  ],
  [
    "Operational dashboards",
    "A dashboard should answer a decision question. Aggregates can hide one slow route.",
    "Build Grafana panels for traffic, errors, latency and saturation. Compare healthy and delayed requests.",
    "Annotate the incident and attach a next check to each panel.",
  ],
  [
    "Alert quality",
    "A duration filter trades noise for delay. Every page needs an owner and a feasible action.",
    "Test rules against a short spike, sustained errors and missing data using fixtures.",
    "Report firing and recovery times, a false alarm and a missing-series policy.",
  ],
  [
    "Structured events",
    "Correlation IDs can connect events without personal data. Clock skew can reorder nearby records.",
    "Interleave JSON logs for three synthetic requests. Skew one clock and reconstruct order.",
    "Provide a minimal schema, redaction tests and one ambiguous event pair.",
  ],
  [
    "Critical paths",
    "Overlapping spans cannot simply be added. Sampling can hide rare failures.",
    "Instrument a toy API with OpenTelemetry. Compare parallel and sequential child spans of two durations.",
    "Reconcile wall time with the critical path. Document sampling limitations.",
  ],
  [
    "Service objectives",
    "An event SLI divides good events by eligible events. A 99.9% target permits ten failures in 10000.",
    "Define eligibility and window. Simulate thirteen bad requests in 10000 and rehearse escalation.",
    "Calculate budget overrun and defend a recovery decision with a retest owner.",
  ],
  [
    "Cloud responsibility",
    "Regions, zones and managed services distribute different risks and responsibilities.",
    "Map the local API on paper to two fictional AWS zones, load balancing, storage and database.",
    "Assign owners for backup, patching, access and availability.",
  ],
  [
    "Identity lifecycle",
    "Temporary sessions bound credential lifetime. Permissions still need purpose and resource constraints.",
    "Build a fictional matrix for build, deploy and audit roles including expiry and review owner.",
    "Justify one allow and two denials per role. Identify a revocation path.",
  ],
  [
    "VPC boundaries",
    "Route tables determine paths. Stateful security groups and stateless network ACLs handle replies differently.",
    "Sketch public and private subnets with a load balancer and private database. Trace both directions.",
    "Document route, filter and translation per hop. Show why routing alone is insufficient.",
  ],
  [
    "Managed services",
    "Cost includes recovery, maintenance and staff time alongside compute.",
    "Compare EKS and ECS under identical demand. Model database, cache and load balancer costs as variables.",
    "Deliver an ADR with break-even assumptions, responsibilities and reversal trigger.",
  ],
  [
    "Emulation limits",
    "An emulator can validate API shape while differing in policy, latency and durability.",
    "Use an isolated local emulator with OpenTofu or a saved plan fixture. Model a bucket and versioned synthetic object.",
    "Record endpoint, observations and three untested cloud properties. Label paper work.",
  ],
  [
    "Recovery objectives",
    "RTO limits time to restore. RPO bounds tolerable data loss in time. A recent backup may restore too slowly.",
    "Simulate zone loss on paper. Time a local restore and compare newest recovered and last acknowledged events.",
    "Compare both measurements with targets and propose degraded operation.",
  ],
  [
    "Release review",
    "Cross-functional findings compete for a release decision. Distinguish blockers from accepted risks.",
    "Review architecture, security and performance. Repeat the slowest scenario and assign evidence, deadline and owner to gaps.",
    "Prepare a candidate record with a veto criterion and reproducible check.",
  ],
  [
    "Clean-room rebuild",
    "Hidden state creates undocumented dependencies. A new checkout tests the actual instructions.",
    "Use only your README on a fresh VM with pinned dependencies. Time the first successful smoke test.",
    "Correct missing assumptions and repeat without shell history.",
  ],
  [
    "Five failure drills",
    "Effective diagnosis separates explanations before changing state.",
    "Shuffle isolated cases involving DNS, readiness, storage, cache and rollout. Predict the layer before checking.",
    "Record first signal, rejected alternative, reversible repair, client verification and prevention for each.",
  ],
  [
    "Operating decisions",
    "A reviewer needs to hear uncertainty, test cost and when to escalate.",
    "Explain unfamiliar DNS, Kubernetes, CI and SRE incidents aloud. Change one assumption midway.",
    "Report decision times, requested evidence and revised hypotheses. Label solo work.",
  ],
  [
    "Portfolio defense",
    "Every claim should link to a repeatable observation and a visible limitation.",
    "Assemble architecture, decisions, restore evidence, four runbooks and two postmortems. Retest one drill after seven days.",
    "Index reproduction steps, independent feedback where available and prioritized gaps.",
  ],
];

// Select the closest chapter within each phase for every day.
const readings = [
  [5,5,5,0,1,2,6], [7,4,5,0,6,1,2], [0,0,0,0,1,0,1],
  [0,0,0,0,1,2,2], [1,0,2,0,3,0,0], [0,0,3,3,1,1,2],
  [0,0,1,0,2,2,3], [0,1,4,0,2,0,0], [1,2,2,2],
];
devopsPhases[1].docs.push({title:'Linux route selection',url:'https://man7.org/linux/man-pages/man8/ip-route.8.html'});
devopsPhases[7].docs.push({title:'VPC route tables',url:'https://docs.aws.amazon.com/vpc/latest/userguide/VPC_Route_Tables.html'});

const currentSources = new Map([
  [22,['GitHub Actions · Secure use','https://docs.github.com/en/actions/reference/security/secure-use']],
  [24,['SLSA 1.2 · Provenance','https://slsa.dev/spec/v1.2/provenance']],
  [31,['Kubernetes · Ingress NGINX retirement and migration','https://kubernetes.io/blog/2025/11/11/ingress-nginx-retirement/']],
  [38,['Kubernetes · RBAC practices','https://kubernetes.io/docs/concepts/security/rbac-good-practices/']],
  [39,['Kubernetes · Network policies','https://kubernetes.io/docs/concepts/services-networking/network-policies/']],
  [42,['Sigstore · Verification','https://docs.sigstore.dev/cosign/verifying/verify/']],
  [44,['Prometheus · Query functions','https://prometheus.io/docs/prometheus/latest/querying/functions/']],
  [46,['Google SRE · Alerting on SLOs','https://sre.google/workbook/alerting-on-slos/']],
  [47,['OpenTelemetry · Handling sensitive data','https://opentelemetry.io/docs/security/handling-sensitive-data/']],
  [56,['DORA · AI-assisted development','https://dora.dev/research/2025/dora-report/']],
]);
for (const [day,[title,url]] of currentSources) {
  devopsPhases.find(p => p.first <= day && day <= p.last).docs.push({title,url});
}

export const devopsDays = labs.map(([title,model,lab,evidence],index) => {
  const day = index+1;
  const phase = devopsPhases.find(p => p.first <= day && day <= p.last);
  const reading = currentSources.has(day) ? {title:currentSources.get(day)[0],url:currentSources.get(day)[1]} : phase.docs[readings[devopsPhases.indexOf(phase)][day-phase.first]];
  return {reading,id:'DEVOPS-'+String(day).padStart(2,'0'),day,phase:phase.id,title,model,lab,evidence};
});
export const devopsById = new Map(devopsDays.map(day => [day.id,day]));
