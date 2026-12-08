// Roadmap content; loaded only when the DevOps track is selected.
export const devopsPhases = [
  {
    "id": "phase-1",
    "title": "Linux و Git",
    "outcome": "راه‌اندازی سرویس، مجوزها، ابزار خط فرمان و مستندسازی خطا",
    "gate": "سرویس محلی پس از reboot بالا بیاید و تغییر خراب با bisect پیدا شود",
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
      }
    ],
    "first": 1,
    "last": 7
  },
  {
    "id": "phase-2",
    "title": "شبکه، Nginx و داده",
    "outcome": "مسیر درخواست تا API و DB؛ پشتیبان‌گیری و بازگردانی",
    "gate": "مسیر DNS/TCP/TLS را توضیح بده و داده را در DB تازه بازگردانی کن",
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
      }
    ],
    "first": 8,
    "last": 14
  },
  {
    "id": "phase-3",
    "title": "Docker و Compose",
    "outcome": "یک سرویس چندجزئی قابل بازسازی",
    "gate": "راه‌اندازی از clone تازه، اجرای non-root و بقای داده تأیید شود",
    "docs": [
      {
        "title": "Docker",
        "url": "https://docs.docker.com/"
      }
    ],
    "first": 15,
    "last": 21
  },
  {
    "id": "phase-4",
    "title": "CI/CD و زیرساخت به‌عنوان کد",
    "outcome": "یک pipeline با معادل محلی و تنظیمات تکرارپذیر",
    "gate": "PR خراب رد شود؛ playbook اجرای دوم بدون تغییر ناخواسته داشته باشد",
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
    "outcome": "سرویس، پیکربندی، probes، rollout و داده",
    "gate": "rollout و rollback را همراه با بررسی دسترسی سرویس ثبت کن",
    "docs": [
      {
        "title": "Kubernetes",
        "url": "https://kubernetes.io/docs/"
      },
      {
        "title": "kind",
        "url": "https://kind.sigs.k8s.io/docs/user/quick-start/"
      }
    ],
    "first": 29,
    "last": 35
  },
  {
    "id": "phase-6",
    "title": "Helm، GitOps و زنجیرهٔ تأمین",
    "outcome": "desired state، دسترسی کمینه و بررسی هویت image",
    "gate": "drift از Git اصلاح و امضای digest بررسی شود",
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
    "title": "مشاهده‌پذیری و SRE",
    "outcome": "metrics، logs، traces و پاسخ به رخداد",
    "gate": "با شواهد، خطا را به جزء مسئول محدود و بازیابی را ثبت کن",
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
      }
    ],
    "first": 43,
    "last": 49
  },
  {
    "id": "phase-8",
    "title": "مدل ابری و تاب‌آوری",
    "outcome": "مقایسهٔ آزمایش محلی با AWS و طراحی بازیابی",
    "gate": "ADR و RTO/RPO داشته باش؛ فرض‌های آزمایش را از سرویس واقعی جدا کن",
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
    "title": "پروژه نهایی",
    "outcome": "بازسازی، تمرین رخداد، مصاحبه و انتشار پورتفولیو",
    "gate": "README در clone تازه جواب بدهد و شواهد بازیابی، دو postmortem و چهار runbook داشته باشد",
    "docs": [
      {
        "title": "Google SRE",
        "url": "https://sre.google/workbook/implementing-slos/"
      },
      {
        "title": "Git",
        "url": "https://git-scm.com/docs"
      }
    ],
    "first": 57,
    "last": 60
  }
];

export const devopsDays = [
  {
    "id": "DEVOPS-01",
    "day": 1,
    "phase": "phase-1",
    "title": "نصب Ubuntu/WSL2، Git، Python، Docker؛ شناخت filesystem: /etc, /var, /proc, /sys, /tmp, /home",
    "evidence": "بتوانی تفاوت absolute/relative path، symlink و hard link را توضیح دهی؛ uname, lsblk, mount, df, du را اجرا کنی"
  },
  {
    "id": "DEVOPS-02",
    "day": 2,
    "phase": "phase-1",
    "title": "user/group، UID/GID، chmod, chown, umask, sudo، permissions",
    "evidence": "یک user سرویس بساز؛ فایل private با mode درست ایجاد کن؛ توضیح rwx برای owner/group/other"
  },
  {
    "id": "DEVOPS-03",
    "day": 3,
    "phase": "phase-1",
    "title": "process: PID، signal، ps, top, kill, foreground/background، exit code",
    "evidence": "process خراب ایجاد و با SIGTERM/SIGKILL مدیریت کن؛ parent/child را پیدا کن"
  },
  {
    "id": "DEVOPS-04",
    "day": 4,
    "phase": "phase-1",
    "title": "systemd: unit، dependency، restart policy، systemctl, journalctl",
    "evidence": "یک Python HTTP service را به systemd تبدیل کن؛ reboot و auto-start را تست کن"
  },
  {
    "id": "DEVOPS-05",
    "day": 5,
    "phase": "phase-1",
    "title": "Bash scripting: variable، quoting، pipe، redirect، grep, awk, sed, xargs, functions، set -euo pipefail",
    "evidence": "healthcheck.sh و backup.sh بساز؛ exit code معتبر داشته باشند"
  },
  {
    "id": "DEVOPS-06",
    "day": 6,
    "phase": "phase-1",
    "title": "Python automation: venv, filesystem، subprocess، argparse، JSON",
    "evidence": "CLI بنویس که disk/memory/process status را JSON کند"
  },
  {
    "id": "DEVOPS-07",
    "day": 7,
    "phase": "phase-1",
    "title": "Git: branch، merge conflict، rebase، tag، revert/reset، stash، bisect",
    "evidence": "عمداً bug در یکی از ۸ commit ایجاد کن و با git bisect پیدا کن"
  },
  {
    "id": "DEVOPS-08",
    "day": 8,
    "phase": "phase-2",
    "title": "IPv4، subnet، CIDR، default gateway، ARP/neighbor، route",
    "evidence": "برای /24, /26, /28 network/broadcast/host range را محاسبه کن؛ ip route را بخوان"
  },
  {
    "id": "DEVOPS-09",
    "day": 9,
    "phase": "phase-2",
    "title": "TCP/UDP، ports، SYN/SYN-ACK/ACK، socket states، NAT",
    "evidence": "با ss connectionها را مشاهده و LISTEN/ESTABLISHED/TIME_WAIT را توضیح بده"
  },
  {
    "id": "DEVOPS-10",
    "day": 10,
    "phase": "phase-2",
    "title": "DNS: A/AAAA/CNAME/NS، resolver، TTL، /etc/resolv.conf, /etc/hosts",
    "evidence": "یک DNS failure ایجاد و root cause را با dig/getent پیدا کن"
  },
  {
    "id": "DEVOPS-11",
    "day": 11,
    "phase": "phase-2",
    "title": "HTTP: methods، status codes، headers، cookies، keep-alive، reverse proxy",
    "evidence": "با curl -v request و response را تحلیل کن"
  },
  {
    "id": "DEVOPS-12",
    "day": 12,
    "phase": "phase-2",
    "title": "TLS/PKI: certificate، CA، SAN، handshake؛ SSH key auth",
    "evidence": "self-signed cert بساز، HTTPS راه‌اندازی کن، SSH key-based login ایجاد کن"
  },
  {
    "id": "DEVOPS-13",
    "day": 13,
    "phase": "phase-2",
    "title": "Nginx reverse proxy + دو instance API + load balancing",
    "evidence": "با ۲۰ request نشان بده هر دو backend traffic می‌گیرند"
  },
  {
    "id": "DEVOPS-14",
    "day": 14,
    "phase": "phase-2",
    "title": "PostgreSQL users/schema/index basics، backup/restore؛ Redis cache",
    "evidence": "از دادهٔ ساختگی backup بگیر، در DB جدید آزمایشگاهی restore کن و برابری داده را بسنج"
  },
  {
    "id": "DEVOPS-15",
    "day": 15,
    "phase": "phase-3",
    "title": "image/container/layer، namespaces/cgroups در حد conceptual، volumes/network",
    "evidence": "app را containerize کن"
  },
  {
    "id": "DEVOPS-16",
    "day": 16,
    "phase": "phase-3",
    "title": "Dockerfile، build context، .dockerignore, cache، multi-stage",
    "evidence": "image قبل/بعد را مقایسه کن؛ runtime بدون compiler اجرا شود"
  },
  {
    "id": "DEVOPS-17",
    "day": 17,
    "phase": "phase-3",
    "title": "volumes، bind mounts، named volumes، persistence",
    "evidence": "DB container را destroy/recreate کن ولی data باقی بماند"
  },
  {
    "id": "DEVOPS-18",
    "day": 18,
    "phase": "phase-3",
    "title": "Docker networking، service DNS، port publish",
    "evidence": "API از host قابل‌دسترسی باشد ولی PostgreSQL publicly publish نشود"
  },
  {
    "id": "DEVOPS-19",
    "day": 19,
    "phase": "phase-3",
    "title": "Compose: API + Postgres + Redis + Nginx",
    "evidence": "docker compose up -d کل stack را بالا بیاورد"
  },
  {
    "id": "DEVOPS-20",
    "day": 20,
    "phase": "phase-3",
    "title": "security: non-root USER، read-only thinking، secrets via env/file، capabilities مفهوم",
    "evidence": "app داخل container root نباشد؛ secret داخل image نباشد"
  },
  {
    "id": "DEVOPS-21",
    "day": 21,
    "phase": "phase-3",
    "title": "failure lab: kill API/DB/Redis، disk growth، broken env",
    "evidence": "runbook compose-troubleshooting.md بساز"
  },
  {
    "id": "DEVOPS-22",
    "day": 22,
    "phase": "phase-4",
    "title": "CI concepts: trigger/job/step/artifact/cache، build vs deploy",
    "evidence": ".github/workflows/ci.yml"
  },
  {
    "id": "DEVOPS-23",
    "day": 23,
    "phase": "phase-4",
    "title": "test → build → smoke-test pipeline",
    "evidence": "PR خراب باید pipeline را fail کند"
  },
  {
    "id": "DEVOPS-24",
    "day": 24,
    "phase": "phase-4",
    "title": "image tag strategy: commit SHA، version tag، digest",
    "evidence": "deploy نباید فقط روی mutable latest وابسته باشد"
  },
  {
    "id": "DEVOPS-25",
    "day": 25,
    "phase": "phase-4",
    "title": "local CI parity",
    "evidence": "./scripts/ci.sh همان checks اصلی CI را local اجرا کند"
  },
  {
    "id": "DEVOPS-26",
    "day": 26,
    "phase": "phase-4",
    "title": "OpenTofu syntax، variables، output، provider، state، plan/apply/destroy",
    "evidence": "یک lab local IaC بساز و destroy/recreate کن"
  },
  {
    "id": "DEVOPS-27",
    "day": 27,
    "phase": "phase-4",
    "title": "Ansible inventory، module، playbook، handler، template، variable",
    "evidence": "دو host را ping و configure کن"
  },
  {
    "id": "DEVOPS-28",
    "day": 28,
    "phase": "phase-4",
    "title": "Ansible roles + idempotency",
    "evidence": "اجرای دوم playbook باید تغییر غیرضروری نداشته باشد"
  },
  {
    "id": "DEVOPS-29",
    "day": 29,
    "phase": "phase-5",
    "title": "architecture: API server، etcd، scheduler، controllers، kubelet، CRI، CNI",
    "evidence": "diagram دستی از request flow"
  },
  {
    "id": "DEVOPS-30",
    "day": 30,
    "phase": "phase-5",
    "title": "Pod، Deployment، ReplicaSet، labels/selectors، declarative YAML",
    "evidence": "API با ۲ replica"
  },
  {
    "id": "DEVOPS-31",
    "day": 31,
    "phase": "phase-5",
    "title": "Service: ClusterIP، DNS، port/targetPort؛ Ingress/Gateway conceptual",
    "evidence": "app از بیرون cluster قابل دسترسی"
  },
  {
    "id": "DEVOPS-32",
    "day": 32,
    "phase": "phase-5",
    "title": "ConfigMap، Secret، env، volume، namespace",
    "evidence": "config و secret از image جدا شوند"
  },
  {
    "id": "DEVOPS-33",
    "day": 33,
    "phase": "phase-5",
    "title": "readiness/liveness/startup probes، requests/limits",
    "evidence": "broken readiness را عمداً تست کن"
  },
  {
    "id": "DEVOPS-34",
    "day": 34,
    "phase": "phase-5",
    "title": "rollout، rolling update، rollback، history",
    "evidence": "v1→v2 و rollback بدون rebuild دستی"
  },
  {
    "id": "DEVOPS-35",
    "day": 35,
    "phase": "phase-5",
    "title": "Stateful workload/storage concepts، PVC؛ DB داخل cluster صرفاً آموزشی",
    "evidence": "data بعد از Pod recreation باقی بماند"
  },
  {
    "id": "DEVOPS-36",
    "day": 36,
    "phase": "phase-6",
    "title": "Helm chart structure، values.yaml, templates، release",
    "evidence": "helm install و helm upgrade app"
  },
  {
    "id": "DEVOPS-37",
    "day": 37,
    "phase": "phase-6",
    "title": "dev/prod-like values، lint/template/debug",
    "evidence": "helm lint و render صحیح"
  },
  {
    "id": "DEVOPS-38",
    "day": 38,
    "phase": "phase-6",
    "title": "RBAC: Role/ClusterRole/Binding/ServiceAccount",
    "evidence": "app ServiceAccount فقط permission لازم داشته باشد"
  },
  {
    "id": "DEVOPS-39",
    "day": 39,
    "phase": "phase-6",
    "title": "SecurityContext، non-root، capabilities، resource limits؛ NetworkPolicy",
    "evidence": "deny-by-default lab"
  },
  {
    "id": "DEVOPS-40",
    "day": 40,
    "phase": "phase-6",
    "title": "install Argo CD روی kind",
    "evidence": "Argo CD app را از Git deploy کند"
  },
  {
    "id": "DEVOPS-41",
    "day": 41,
    "phase": "phase-6",
    "title": "GitOps: change image tag در Git، sync، drift detection",
    "evidence": "kubectl edit دستی توسط Argo به desired state برگردد"
  },
  {
    "id": "DEVOPS-42",
    "day": 42,
    "phase": "phase-6",
    "title": "image digest، signing/verification با Cosign، supply-chain concepts",
    "evidence": "یک image را sign و verify کن"
  },
  {
    "id": "DEVOPS-43",
    "day": 43,
    "phase": "phase-7",
    "title": "metrics fundamentals: counter/gauge/histogram، cardinality",
    "evidence": "API request/error/latency metrics"
  },
  {
    "id": "DEVOPS-44",
    "day": 44,
    "phase": "phase-7",
    "title": "Prometheus، scrape target، PromQL basics",
    "evidence": "rate، error ratio، p95 latency query"
  },
  {
    "id": "DEVOPS-45",
    "day": 45,
    "phase": "phase-7",
    "title": "Grafana dashboard",
    "evidence": "RPS، error rate، latency، CPU/memory panels"
  },
  {
    "id": "DEVOPS-46",
    "day": 46,
    "phase": "phase-7",
    "title": "alert rules",
    "evidence": "HighErrorRate و APIUnavailable alert"
  },
  {
    "id": "DEVOPS-47",
    "day": 47,
    "phase": "phase-7",
    "title": "logs: structured JSON، correlation ID، aggregation concepts",
    "evidence": "هر request request_id داشته باشد"
  },
  {
    "id": "DEVOPS-48",
    "day": 48,
    "phase": "phase-7",
    "title": "tracing: trace/span/context؛ OpenTelemetry",
    "evidence": "API→DB operation در trace دیده شود"
  },
  {
    "id": "DEVOPS-49",
    "day": 49,
    "phase": "phase-7",
    "title": "SLI/SLO/error budget + incident drill",
    "evidence": "docs/slo.md + incident report"
  },
  {
    "id": "DEVOPS-50",
    "day": 50,
    "phase": "phase-8",
    "title": "AWS mental model: Region/AZ، IAM، VPC/subnet/route/SG، EC2، S3، RDS، LB",
    "evidence": "architecture mapping local→AWS"
  },
  {
    "id": "DEVOPS-51",
    "day": 51,
    "phase": "phase-8",
    "title": "IAM: user/role/policy، least privilege، temporary credential concepts",
    "evidence": "policy-reading exercise"
  },
  {
    "id": "DEVOPS-52",
    "day": 52,
    "phase": "phase-8",
    "title": "VPC، public/private subnet، route table، NAT، SG vs network ACL conceptual",
    "evidence": "شبکه را روی کاغذ طراحی کن"
  },
  {
    "id": "DEVOPS-53",
    "day": 53,
    "phase": "phase-8",
    "title": "map Kubernetes/local stack به managed cloud: EKS/ECS, RDS, ElastiCache, ALB",
    "evidence": "ADR برای انتخاب‌ها"
  },
  {
    "id": "DEVOPS-54",
    "day": 54,
    "phase": "phase-8",
    "title": "LocalStack lab + OpenTofu",
    "evidence": "چند resource emulated ایجاد/destroy کن"
  },
  {
    "id": "DEVOPS-55",
    "day": 55,
    "phase": "phase-8",
    "title": "reliability: AZ failure، backups، RTO/RPO، graceful degradation",
    "evidence": "disaster recovery plan"
  },
  {
    "id": "DEVOPS-56",
    "day": 56,
    "phase": "phase-8",
    "title": "architecture review + security review + performance review",
    "evidence": "نسخه release candidate portfolio"
  },
  {
    "id": "DEVOPS-57",
    "day": 57,
    "phase": "phase-9",
    "title": "rebuild from scratch",
    "evidence": "بدون history روی یک محیط تمیز پروژه را از README خودت تا smoke test بازسازی کن."
  },
  {
    "id": "DEVOPS-58",
    "day": 58,
    "phase": "phase-9",
    "title": "chaos/failure day",
    "evidence": "پنج خرابی آزمایشگاهی را تشخیص بده و برای هرکدام شواهد، بازیابی و پیشگیری را ثبت کن."
  },
  {
    "id": "DEVOPS-59",
    "day": 59,
    "phase": "phase-9",
    "title": "mock interview + troubleshooting",
    "evidence": "سناریوهای منتخب Kubernetes، DNS، CI/CD و SRE را بدون راهنمای مرحله‌ای شفاهی حل کن."
  },
  {
    "id": "DEVOPS-60",
    "day": 60,
    "phase": "phase-9",
    "title": "portfolio release + self-assessment",
    "evidence": "شواهد و محدودیت‌ها را در README گردآوری و نسخهٔ پروژهٔ تمرینی خودت را آماده کن."
  }
];

export const devopsById = new Map(devopsDays.map(day => [day.id,day]));
