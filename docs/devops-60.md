# رودمپ فشرده و عملیاتی DevOps از مبتدی تا سطح نزدیک به Mid-Level در ۶۰ روز

**مسیر عمیق‌تر شبکه:** [Networking Lab در سایت](https://parsa-emami.github.io/problem-solving-mastery/#devops/network) · [درس‌نامه و سناریوهای عملی](devops-networking.md) · [آزمایشگاه محلی قابل‌اجرا](../labs/devops-network/).

> **مرز آزمایشگاه:** فقط روی محیط شخصی و قابل حذف، با داده و اعتبارنامه ساختگی تمرین کن. پیش از تغییر یا پاک‌سازی، context، نام cluster و workspace را کنترل کن و از دادهٔ موردنیاز backup بگیر. هنگام تمرین از حساب ابری واقعی یا منابع سازمانی استفاده نکن. این برنامه جای سابقهٔ production نیست.

## هدف، فرض‌ها و تعریف واقعی «Mid-Level در دو ماه»

اگر از نظر DevOps تقریباً از صفر شروع کنی اما از قبل Software Engineer باشی، در ۶۰ روز می‌شود به سطحی رسید که بتوانی یک سیستم نسبتاً production-like را از Linux و networking تا containerization، CI/CD، IaC، Kubernetes، GitOps، observability و incident response بسازی، خراب کنی، troubleshoot کنی و مستند کنی. چیزی که در دو ماه نمی‌توان واقعاً جایگزین کرد، تجربه چند ماه یا چند سال production، فشار on-call، incident واقعی، تغییرات زیر بار واقعی، محدودیت‌های امنیتی سازمان، coordination با تیم‌ها و cost/availability trade-offهای واقعی است. بنابراین هدف این برنامه **«دانش و توانایی عملی نزدیک به یک DevOps Engineer mid-level»** است، نه ادعای داشتن تجربه واقعی mid-level.

فرض اصلی این roadmap روزی **۴ تا ۶ ساعت، ۶۰ روز** است. تقسیم زمان پیشنهادی هر روز این است: حدود ۶۰–۹۰ دقیقه مطالعه رسمی، ۲٫۵–۴ ساعت lab و پروژه، و ۳۰–۴۵ دقیقه مرور، یادداشت و نوشتن runbook. اگر فقط روزی **۲ تا ۳ ساعت** وقت داری، بخش‌های Essential را انجام بده، مطالعه را به حدود ۳۰–۴۵ دقیقه و lab را به ۷۵–۱۲۰ دقیقه کاهش بده و Stretch Tasks را حذف کن؛ در این حالت بهتر است Kubernetes security، tracing، GitOps و cloud را کمی سطحی‌تر انجام بدهی و بعد از روز ۶۰ ادامه‌شان بدهی.

مسیر اصلی عمداً روی یک stack مشخص قفل شده است تا به دام «یاد گرفتن ۳۰ ابزار بدون تسلط روی هیچ‌کدام» نیفتی:

| حوزه | ابزار اصلی این مسیر |
|---|---|
| OS | Ubuntu Linux |
| Shell | Bash + کمی Python |
| VCS | Git |
| Networking | Linux networking tools + DNS/HTTP/TLS/SSH |
| Web edge | Nginx |
| App | Python FastAPI، PostgreSQL، Redis |
| Containers | Docker + Docker Compose |
| CI/CD | GitHub Actions + local `ci.sh` |
| IaC | OpenTofu |
| Configuration Management | Ansible |
| Kubernetes | kind |
| Packaging | Helm |
| GitOps | Argo CD |
| Metrics | Prometheus |
| Dashboard | Grafana |
| Tracing | OpenTelemetry |
| SRE | SLI/SLO/Error Budget/Incident Response |
| Supply-chain | Cosign |
| Cloud model | AWS fundamentals + LocalStack فقط برای simulation |

Docker Engine رسماً روی Linux از جمله Ubuntu/Debian و معماری‌های `amd64` و `arm64` پشتیبانی دارد؛ Docker Desktop نیز Windows/macOS/Linux را پوشش می‌دهد. در Windows، WSL2 مسیر منطقی برای این دوره است و systemd نیز در WSL پشتیبانی می‌شود. Docker برای Windows حداقل 8 GB RAM را در requirements فعلی ذکر می‌کند؛ برای kind نیز workloadهای multi-node و addonها RAM بیشتری می‌خواهند، و مستندات kind برای buildهای سنگین‌تر روی Docker Desktop حدود 6 GB حداقل و 8 GB توصیه می‌کنند.

برای این roadmap:

- **حداقل قابل‌تحمل:** 8 GB RAM، 4 CPU، حدود 40 GB فضای خالی؛ observability و Kubernetes را یکی‌یکی بالا بیاور.
- **مناسب:** 16 GB RAM، 6–8 CPU، SSD.
- **راحت:** 24–32 GB RAM برای Kubernetes + Argo CD + Prometheus/Grafana + DB هم‌زمان.

روی Apple Silicon یا ARM، همیشه قبل از استفاده از image آماده، پشتیبانی `linux/arm64` را بررسی کن؛ Docker multi-platform imageها می‌توانند variantهای `linux/amd64` و `linux/arm64` داشته باشند، اما اجرای image یک معماری روی معماری دیگر معمولاً به emulation احتیاج دارد و emulation می‌تواند به‌خصوص هنگام compilation کندتر باشد.

**سطوح اولویت این roadmap:**

| سطح | معنی |
|---|---|
| Essential | باید تا روز ۶۰ بتوانی بدون tutorial انجام دهی |
| Important | باید مفهوم را بفهمی و حداقل یک‌بار اجرا کرده باشی |
| Post-60 | فعلاً فقط بشناس؛ بعداً عمیق شو |

در ۶۰ روز اول، Jenkins، GitLab administration، Vault production deployment، service mesh مثل Istio، eBPF/Cilium internals، Crossplane، Pulumi، multi-cluster Kubernetes، operators، advanced Kafka، advanced database HA و full cloud architecture را **Post-60** محسوب کن. این ابزارها ارزشمندند، اما اضافه کردنشان در ابتدای مسیر عمق یادگیری core fundamentals را کاهش می‌دهد.

## پروژه محوری که طی کل دوره تکامل می‌دهی

تمام roadmap حول یک repository به نام فرضی `devops-lab-platform` می‌چرخد. یک پروژه واحد را از اجرای مستقیم روی Linux تا Kubernetes و GitOps جلو می‌بری؛ این مهم‌تر از ساختن ده پروژه جدا و سطحی است.

معماری نهایی:

```text
                         GitHub
                           |
                      GitHub Actions
                           |
                   build / test / sign
                           |
                     Local Registry
                           |
                           v
                   +----------------+
                   |    Argo CD     |
                   +-------+--------+
                           |
                           v
                  Kubernetes / kind
                           |
                +----------+----------+
                |                     |
            Ingress/Nginx          Prometheus
                |                     |
        +-------+-------+             v
        |               |          Grafana
      API-1           API-2
        |               |
        +-------+-------+
                |
          +-----+-----+
          |           |
      PostgreSQL    Redis
                |
          OpenTelemetry
                |
              traces
```

API پروژه حداقل این endpointها را داشته باشد:

```text
GET  /healthz
GET  /readyz
GET  /items
POST /items
GET  /metrics
GET  /slow?ms=500
GET  /fail
```

`/healthz` فقط زنده بودن process را نشان می‌دهد، `/readyz` اتصال DB را نیز بررسی می‌کند، `/metrics` metrics برای Prometheus تولید می‌کند، `/slow` برای latency testing و `/fail` برای failure injection است.

در Kubernetes باید تفاوت liveness/readiness را عملاً ببینی؛ Kubernetes workloadها با objectهایی مانند Deployment، Service، ConfigMap و PersistentVolumeClaim مدیریت می‌شوند و معماری cluster نیز شامل control plane و worker nodeهاست. kind رسماً Kubernetes nodeها را داخل container اجرا می‌کند و برای محیط learning مناسب است.

ساختار repository نهایی:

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

در مرحله bare Linux باید API را با systemd اجرا کنی. `systemctl` وضعیت و lifecycle unitها را مدیریت می‌کند و `journalctl` logهای systemd journal را query می‌کند؛ این دو ابزار جزو مهارت‌های پایه troubleshooting روی Linux هستند.

نمونه unit:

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

نمونه workflow عیب‌یابی Linux که باید تبدیل به reflex شود:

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

`ip` برای interface، route، address و network namespace و `ss` برای socketها و TCP/UDP connectionها استفاده می‌شود.

Nginx سپس جلوی API قرار می‌گیرد:

```nginx
upstream api_backend {
    server 127.0.0.1:8001;
    server 127.0.0.1:8002;
}

server {
    listen 8080;

    location / {
        proxy_pass http://api_backend;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    }
}
```

Nginx از HTTP load balancing پشتیبانی می‌کند و round-robin حالت پیش‌فرض upstream است؛ `least_conn` و `ip_hash` نیز از روش‌های رسمی آن هستند.

در مرحله DB، خودت backup و restore را انجام بده:

```bash
pg_dump -Fc -d devopsdb -f backup.dump
createdb devopsdb_restored
pg_restore -d devopsdb_restored backup.dump
```

`pg_dump` consistent export ایجاد می‌کند و custom-format با `pg_restore` قابلیت restore انتخابی و انعطاف‌پذیر می‌دهد؛ با این حال مستندات PostgreSQL تأکید می‌کنند که `pg_dump` برای همه سناریوهای backup production کافی نیست، بنابراین مفاهیم WAL/PITR را نیز باید بعداً بشناسی.

برای Redis صرفاً cache استفاده کن و داده حیاتی را به آن نسپار. Redis از RDB snapshot و AOF پشتیبانی می‌کند و durability این دو متفاوت است.

Docker مرحله بعدی است:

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

Dockerfile رسمی instructionهایی مثل `FROM`, `RUN`, `COPY`, `USER`, `HEALTHCHECK` و `ENTRYPOINT/CMD` را تعریف می‌کند؛ multi-stage builds نیز برای جدا کردن build artifacts از runtime image و کاهش محتویات image نهایی استفاده می‌شوند.

Compose:

```yaml
services:
  api:
    build: ../app
    environment:
      DATABASE_URL: postgresql://app:app@db/app
      REDIS_URL: redis://redis:6379
    depends_on:
      - db
      - redis

  db:
    image: postgres
    environment:
      POSTGRES_DB: app
      POSTGRES_USER: app
      POSTGRES_PASSWORD: app
    volumes:
      - pgdata:/var/lib/postgresql/data

  redis:
    image: redis

  nginx:
    image: nginx
    ports:
      - "8080:80"

volumes:
  pgdata:
```

Docker Compose در Docker Desktop موجود است و روی Linux نیز به‌صورت Compose plugin نصب می‌شود؛ standalone Compose legacy محسوب می‌شود.

CI pipeline باید در نهایت این مسیر را داشته باشد:

```text
commit
  ↓
unit test
  ↓
lint
  ↓
Docker build
  ↓
smoke test
  ↓
security checks
  ↓
push image
  ↓
update GitOps manifest
  ↓
Argo CD sync
```

اگر GitHub نمی‌خواهی، `scripts/ci.sh` باید دقیقاً مراحل test/build/smoke را local اجرا کند. اگر self-hosted runner راه می‌اندازی، فقط روی repository خصوصی و محیط disposable تمرین کن؛ GitHub هشدار می‌دهد که self-hosted runnerها محیط clean/ephemeral تضمین‌شده ندارند و اجرای کد untrusted می‌تواند runner، secrets و tokenها را compromise کند.

IaC اصلی این مسیر OpenTofu است. workflow آن به‌صورت Write → Plan → Apply است و برای نگاشت configuration به resourceهای واقعی state نگه می‌دارد؛ state را نباید دستی edit کنی و در محیط تیمی باید از storage مناسب و محافظت‌شده استفاده شود.

```bash
tofu fmt
tofu validate
tofu plan -out=plan.tfplan
tofu apply plan.tfplan
tofu plan -destroy # review the lab workspace before applying
```

Ansible را برای configuration دو Linux VM تمرین کن. inventory مجموعه hostها را مشخص می‌کند و playbookها configuration مطلوب را روی آن‌ها اعمال می‌کنند؛ host آزمایشی می‌تواند VM یا container باشد.

```yaml
- hosts: app
  become: true
  roles:
    - common
    - nginx
    - api
```

هدف نهایی Ansible این است که اگر VM خالی به تو دادند، با یک command قابل‌تکرار آن را به application server تبدیل کنی.

## برنامه روزبه‌روز ۶۰ روزه

هر روز سه خروجی داشته باشد: **artifact در Git، چیزی که عمداً خراب کرده‌ای و درست کرده‌ای، و یادداشت کوتاه از چیزی که یاد گرفته‌ای.** اگر یک روز فقط video ببینی و چیزی commit نکنی، آن روز برای این roadmap کامل نشده است.

### هفته اول — Linux، Shell، Git و troubleshooting پایه

Bash یک shell و command interpreter است؛ Python virtual environment نیز dependencyهای پروژه‌ها را از هم جدا می‌کند. Git علاوه بر workflow معمول branch/merge، ابزارهایی مثل `rebase`, `reset/revert/restore` و `bisect` برای debugging history دارد.

| روز | کار اصلی | خروجی و معیار قبولی |
|---|---|---|
| ۱ | نصب Ubuntu/WSL2، Git، Python، Docker؛ شناخت filesystem: `/etc`, `/var`, `/proc`, `/sys`, `/tmp`, `/home` | بتوانی تفاوت absolute/relative path، symlink و hard link را توضیح دهی؛ `uname`, `lsblk`, `mount`, `df`, `du` را اجرا کنی |
| ۲ | user/group، UID/GID، `chmod`, `chown`, `umask`, sudo، permissions | یک user سرویس بساز؛ فایل private با mode درست ایجاد کن؛ توضیح `rwx` برای owner/group/other |
| ۳ | process: PID، signal، `ps`, `top`, `kill`, foreground/background، exit code | process خراب ایجاد و با SIGTERM/SIGKILL مدیریت کن؛ parent/child را پیدا کن |
| ۴ | systemd: unit، dependency، restart policy، `systemctl`, `journalctl` | یک Python HTTP service را به systemd تبدیل کن؛ reboot و auto-start را تست کن |
| ۵ | Bash scripting: variable، quoting، pipe، redirect، `grep`, `awk`, `sed`, `xargs`, functions، `set -euo pipefail` | `healthcheck.sh` و `backup.sh` بساز؛ exit code معتبر داشته باشند |
| ۶ | Python automation: `venv`, filesystem، subprocess، argparse، JSON | CLI بنویس که disk/memory/process status را JSON کند |
| ۷ | Git: branch، merge conflict، rebase، tag، revert/reset، stash، bisect | عمداً bug در یکی از ۸ commit ایجاد کن و با `git bisect` پیدا کن |

**Checkpoint هفته اول:** یک Ubuntu تمیز باید بتواند app تو را با systemd اجرا کند؛ اگر service بالا نمی‌آید باید با `status → journalctl → process → port → config` عیب‌یابی کنی، نه با reinstall کردن تصادفی.

### هفته دوم — Networking، HTTP/TLS/SSH، Nginx و Database

TCP استاندارد transport connection-oriented است؛ DNS naming و resolution را فراهم می‌کند؛ HTTP یک application-level request/response protocol است و TLS کانال امن بین peerها فراهم می‌کند. RFCهای فعلی TCP، HTTP semantics و TLS منابع اصلی برای فهم پروتکل‌ها هستند.

| روز | کار اصلی | خروجی و معیار قبولی |
|---|---|---|
| ۸ | IPv4، subnet، CIDR، default gateway، ARP/neighbor، route | برای `/24`, `/26`, `/28` network/broadcast/host range را محاسبه کن؛ `ip route` را بخوان |
| ۹ | TCP/UDP، ports، SYN/SYN-ACK/ACK، socket states، NAT | با `ss` connectionها را مشاهده و LISTEN/ESTABLISHED/TIME_WAIT را توضیح بده |
| ۱۰ | DNS: A/AAAA/CNAME/NS، resolver، TTL، `/etc/resolv.conf`, `/etc/hosts` | یک DNS failure ایجاد و root cause را با `dig`/`getent` پیدا کن |
| ۱۱ | HTTP: methods، status codes، headers، cookies، keep-alive، reverse proxy | با `curl -v` request و response را تحلیل کن |
| ۱۲ | TLS/PKI: certificate، CA، SAN، handshake؛ SSH key auth | self-signed cert بساز، HTTPS راه‌اندازی کن، SSH key-based login ایجاد کن |
| ۱۳ | Nginx reverse proxy + دو instance API + load balancing | با ۲۰ request نشان بده هر دو backend traffic می‌گیرند |
| ۱۴ | PostgreSQL users/schema/index basics، backup/restore؛ Redis cache | از دادهٔ ساختگی backup بگیر، در DB جدید آزمایشگاهی restore کن و برابری داده را بسنج |

**Checkpoint هفته دوم:** از روی symptom «browser timeout»، باید بتوانی لایه‌ها را به ترتیب DNS → route → port → firewall → TLS → Nginx → application → DB بررسی کنی.

### هفته سوم — Docker، Compose، image lifecycle و container security

Docker build cache بر اساس layerها کار می‌کند؛ تغییر یک layer باعث rebuild شدن آن layer و downstream layerها می‌شود، بنابراین ترتیب Dockerfile روی build efficiency اثر دارد.

| روز | کار اصلی | خروجی و معیار قبولی |
|---|---|---|
| ۱۵ | image/container/layer، namespaces/cgroups در حد conceptual، volumes/network | app را containerize کن |
| ۱۶ | Dockerfile، build context، `.dockerignore`, cache، multi-stage | image قبل/بعد را مقایسه کن؛ runtime بدون compiler اجرا شود |
| ۱۷ | volumes، bind mounts، named volumes، persistence | DB container را destroy/recreate کن ولی data باقی بماند |
| ۱۸ | Docker networking، service DNS، port publish | API از host قابل‌دسترسی باشد ولی PostgreSQL publicly publish نشود |
| ۱۹ | Compose: API + Postgres + Redis + Nginx | `docker compose up -d` کل stack را بالا بیاورد |
| ۲۰ | security: non-root USER، read-only thinking، secrets via env/file، capabilities مفهوم | app داخل container root نباشد؛ secret داخل image نباشد |
| ۲۱ | failure lab: kill API/DB/Redis، disk growth، broken env | runbook `compose-troubleshooting.md` بساز |

**Checkpoint هفته سوم:** روی یک ماشین جدید فقط با clone + یک command باید stack را اجرا کنی:

```bash
make up
make test
make down
```

Acceptance:

```bash
curl -fsS http://localhost:8080/healthz
curl -fsS http://localhost:8080/readyz
docker compose ps
```

هر سه باید موفق باشند.

### هفته چهارم — CI/CD، IaC و Ansible

GitHub Actions را برای CI انتخاب کن، ولی pipeline logic را در scriptهای repository نگه دار تا وابستگی‌ات به runner کم شود. برای self-hosted runner، محیط را disposable و repository را private نگه دار؛ ریسک runnerهای persist‌شونده در مستندات امنیتی GitHub تصریح شده است.

| روز | کار اصلی | خروجی و معیار قبولی |
|---|---|---|
| ۲۲ | CI concepts: trigger/job/step/artifact/cache، build vs deploy | `.github/workflows/ci.yml` |
| ۲۳ | test → build → smoke-test pipeline | PR خراب باید pipeline را fail کند |
| ۲۴ | image tag strategy: commit SHA، version tag، digest | deploy نباید فقط روی mutable `latest` وابسته باشد |
| ۲۵ | local CI parity | `./scripts/ci.sh` همان checks اصلی CI را local اجرا کند |
| ۲۶ | OpenTofu syntax، variables، output، provider، state، plan/apply/destroy | یک lab local IaC بساز و destroy/recreate کن |
| ۲۷ | Ansible inventory، module، playbook، handler، template، variable | دو host را ping و configure کن |
| ۲۸ | Ansible roles + idempotency | اجرای دوم playbook باید تغییر غیرضروری نداشته باشد |

OpenTofu state برای mapping objectهای واقعی به resource configuration ضروری است و `plan` قبل از apply تغییرات پیشنهادی را نشان می‌دهد.

**Mini-project:** دو Linux VM با نام‌های `app1` و `app2`.

```text
Laptop
  |
Ansible
  |
  +---- app1 : Nginx + API
  |
  +---- app2 : Nginx + API
```

Acceptance:

```bash
ansible all -m ping
ansible-playbook site.yml
ansible-playbook site.yml
```

در اجرای دوم انتظار داری تعداد `changed`ها نزدیک صفر باشد.

### هفته پنجم — Kubernetes از پایه تا deployment production-like

Kubernetes از control plane و nodeها تشکیل می‌شود؛ `kube-apiserver`, scheduler, controller manager و backing store از اجزای control plane هستند و kubelet روی node workloadها را مدیریت می‌کند. Service networking و DNS نیز جزء اجزای کلیدی cluster هستند.

kind clusterهای Kubernetes را با container به‌عنوان node می‌سازد و برای learning و testing مناسب است.

| روز | کار اصلی | خروجی و معیار قبولی |
|---|---|---|
| ۲۹ | architecture: API server، etcd، scheduler، controllers، kubelet، CRI، CNI | diagram دستی از request flow |
| ۳۰ | Pod، Deployment، ReplicaSet، labels/selectors، declarative YAML | API با ۲ replica |
| ۳۱ | Service: ClusterIP، DNS، port/targetPort؛ Ingress/Gateway conceptual | app از بیرون cluster قابل دسترسی |
| ۳۲ | ConfigMap، Secret، env، volume، namespace | config و secret از image جدا شوند |
| ۳۳ | readiness/liveness/startup probes، requests/limits | broken readiness را عمداً تست کن |
| ۳۴ | rollout، rolling update، rollback، history | v1→v2 و rollback بدون rebuild دستی |
| ۳۵ | Stateful workload/storage concepts، PVC؛ DB داخل cluster صرفاً آموزشی | data بعد از Pod recreation باقی بماند |

برای Kubernetes Secret دچار سوءبرداشت نشو: Secret data معمولاً base64 encoded است، اما base64 encryption نیست؛ Kubernetes نیز Secrets را به‌صورت پیش‌فرض در backing store بدون encryption at rest ذخیره می‌کند مگر آن را configure کنی. RBAC least privilege و encryption at rest از کنترل‌های توصیه‌شده‌اند.

### هفته ششم — Helm، security، GitOps و supply chain

Helm packageهای Kubernetes را به‌صورت Chart مدیریت می‌کند و به یک Kubernetes cluster و kubectl پیکربندی‌شده نیاز دارد.

Argo CD repository را به application مقصد Kubernetes متصل می‌کند و sync state را از Git دنبال می‌کند؛ این دقیقاً همان مدل GitOps است که در پروژه استفاده خواهی کرد.

| روز | کار اصلی | خروجی و معیار قبولی |
|---|---|---|
| ۳۶ | Helm chart structure، `values.yaml`, templates، release | `helm install` و `helm upgrade` app |
| ۳۷ | dev/prod-like values، lint/template/debug | `helm lint` و render صحیح |
| ۳۸ | RBAC: Role/ClusterRole/Binding/ServiceAccount | app ServiceAccount فقط permission لازم داشته باشد |
| ۳۹ | SecurityContext، non-root، capabilities، resource limits؛ NetworkPolicy | deny-by-default lab |
| ۴۰ | install Argo CD روی kind | Argo CD app را از Git deploy کند |
| ۴۱ | GitOps: change image tag در Git، sync، drift detection | `kubectl edit` دستی توسط Argo به desired state برگردد |
| ۴۲ | image digest، signing/verification با Cosign، supply-chain concepts | یک image را sign و verify کن |

RBAC در Kubernetes چهار object اصلی `Role`, `ClusterRole`, `RoleBinding`, `ClusterRoleBinding` دارد. NetworkPolicy نیز traffic را در سطح L3/L4 محدود می‌کند، اما فقط وقتی network plugin مورد استفاده enforcement آن را پشتیبانی کند؛ صرف ایجاد NetworkPolicy بدون controller مناسب اثر ندارد.

Cosign می‌تواند signature container image را verify کند و verification digest image را نیز بررسی می‌کند.

**نکته امنیتی مهم:** secret واقعی، token، SSH private key یا cloud credential را هرگز داخل Git commit نکن. فایل‌هایی مثل `.env.example` باید placeholder داشته باشند.

### هفته هفتم — Observability، SRE و incident response

Prometheus endpointهای metrics را scrape می‌کند و ruleهای recording/alerting را می‌توان در فایل‌های YAML تعریف و با `promtool` validate کرد. Grafana نیز data source و dashboard را از فایل provision می‌کند، بنابراین dashboardها را می‌توان version-control کرد.

OpenTelemetry frameworkی vendor-neutral برای telemetry شامل traces، metrics و logs است و Collector telemetry را دریافت، process و به backend منتقل می‌کند.

| روز | کار اصلی | خروجی و معیار قبولی |
|---|---|---|
| ۴۳ | metrics fundamentals: counter/gauge/histogram، cardinality | API request/error/latency metrics |
| ۴۴ | Prometheus، scrape target، PromQL basics | rate، error ratio، p95 latency query |
| ۴۵ | Grafana dashboard | RPS، error rate، latency، CPU/memory panels |
| ۴۶ | alert rules | HighErrorRate و APIUnavailable alert |
| ۴۷ | logs: structured JSON، correlation ID، aggregation concepts | هر request `request_id` داشته باشد |
| ۴۸ | tracing: trace/span/context؛ OpenTelemetry | API→DB operation در trace دیده شود |
| ۴۹ | SLI/SLO/error budget + incident drill | `docs/slo.md` + incident report |

SLI باید رفتار سرویس را از منظر user اندازه بگیرد و SLO target مطلوب را تعریف کند. Google SRE توصیه می‌کند SLO را با چیزی که کاربران اهمیت می‌دهند شروع کنی، نه صرفاً چیزی که اندازه‌گیری‌اش آسان است؛ error budget نیز عملاً فاصله مجاز با ۱۰۰٪ reliability است.

برای پروژه:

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

برای lab ۳۰ روز منتظر نمی‌مانی؛ یک window کوتاه مثل ۳۰ دقیقه استفاده کن تا مفهوم را ببینی، ولی در documentation بنویس که این فقط simulation آموزشی است.

### هفته هشتم — Cloud fundamentals، architecture و troubleshooting پیشرفته

AWS model مسئولیت مشترک دارد: provider مسئول «security of the cloud» است و customer بسته به سرویس مسئول configuration، identity، data، guest OS و application می‌شود. در EC2 مسئولیت guest OS و security configuration عمدتاً با customer است؛ در سرویس‌های abstracted مانند S3 بخش بیشتری از infrastructure توسط AWS مدیریت می‌شود.

| روز | کار اصلی | خروجی و معیار قبولی |
|---|---|---|
| ۵۰ | AWS mental model: Region/AZ، IAM، VPC/subnet/route/SG، EC2، S3، RDS، LB | architecture mapping local→AWS |
| ۵۱ | IAM: user/role/policy، least privilege، temporary credential concepts | policy-reading exercise |
| ۵۲ | VPC، public/private subnet، route table، NAT، SG vs network ACL conceptual | شبکه را روی کاغذ طراحی کن |
| ۵۳ | map Kubernetes/local stack به managed cloud: EKS/ECS, RDS, ElastiCache, ALB | ADR برای انتخاب‌ها |
| ۵۴ | LocalStack lab + OpenTofu | چند resource emulated ایجاد/destroy کن |
| ۵۵ | reliability: AZ failure، backups، RTO/RPO، graceful degradation | disaster recovery plan |
| ۵۶ | architecture review + security review + performance review | نسخه release candidate portfolio |

LocalStack فقط بخشی از رفتار AWS را emulate می‌کند؛ خود documentation آن تصریح می‌کند که وجود یک service در coverage table نشان‌دهنده کامل بودن API coverage نیست و support آن نیز AWS production را پوشش نمی‌دهد. بنابراین LocalStack جای AWS واقعی را برای IAM edge cases، real networking، managed control planes، quotas، actual availability zones، billing، service limits، latency و provider failure modes نمی‌گیرد.

AWS Well-Architected نیز workloadها را از منظر operational excellence، security، reliability، performance efficiency، cost optimization و sustainability بررسی می‌کند؛ برای architecture review نهایی همین frame را استفاده کن.

### چهار روز پایانی — آزمون Mid-Level

| روز | آزمون |
|---|---|
| ۵۷ | rebuild from scratch |
| ۵۸ | chaos/failure day |
| ۵۹ | mock interview + troubleshooting |
| ۶۰ | portfolio release + self-assessment |

روز ۵۷ repository را clone کن و فرض کن laptop جدید داری. بدون مراجعه به history commandهای shell، از README خودت محیط را بالا بیاور. اگر README ناقص است، شکست خورده‌ای.

هدف:

```bash
git clone ...
make bootstrap
make cluster
make deploy
make test
make observability
```

روز ۵۸ از یکی بخواه بدون اطلاع تو ۵ خرابی ایجاد کند، یا خودت randomly انتخاب کن:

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

برای هر failure باید مراحل زیر را ثبت کنی:

```text
Detection
→ Scope
→ Hypothesis
→ Evidence
→ Mitigation
→ Root cause
→ Permanent fix
→ Prevention
```

روز ۵۹ باید بدون Google حداقل این سناریوها را verbal حل کنی:

```text
Pod is Pending
Pod is CrashLoopBackOff
Pod is Running but Service unreachable
502 from Nginx
DB connection pool exhausted
High latency but low CPU
DNS intermittently fails
Deployment rollout stuck
PVC not binding
CI passes but deployment fails
Argo CD OutOfSync
Prometheus target down
```

روز ۶۰ فقط در ریپوی شخصی تمرین خودت و پس از بررسی خروجی، یک release tag بزن:

```bash
git tag v1.0.0
git push origin v1.0.0 # only your own training repository
```

و README نهایی باید یک recruiter یا engineer دیگر را بدون توضیح شفاهی قادر کند پروژه را بفهمد.

## آزمایش‌های خرابی، Runbook و Acceptance Criteria پروژه

Mid-level DevOps بودن بیشتر از «بلدم ابزار نصب کنم» یعنی وقتی سیستم خراب است بدانـی از کجا شروع کنی.

این failure matrix را حتماً انجام بده:

| خرابی | نشانه | ابزار تشخیص | recovery |
|---|---|---|---|
| API process dead | 502/connection refused | `systemctl`, `journalctl`, `ss` | restart + root cause |
| Nginx config invalid | proxy unavailable | `nginx -t` | rollback config |
| DB down | readiness fail | app logs, `pg_isready` | restart/restore |
| DB data deleted | missing rows | SQL + backup logs | `pg_restore` |
| wrong secret | auth/db failure | env/config inspection | rotate/fix secret |
| container OOM | restart | `docker inspect`, K8s events | memory limit/tune |
| bad image | ImagePullBackOff | `kubectl describe pod` | correct tag/digest |
| readiness broken | no Service endpoint | probes/events | fix probe |
| DNS failure | name resolution | `getent`, `dig`, CoreDNS logs | fix DNS/service |
| NetworkPolicy | timeout | policy/endpoint inspection | least-privilege allow |
| high latency | SLO burn | Prometheus/traces | isolate downstream |
| GitOps drift | Argo OutOfSync | Argo diff | reconcile Git |
| corrupt deployment | elevated errors | metrics + rollout | `kubectl rollout undo` |

برای هر runbook این template را استفاده کن:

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

Acceptance criteria نهایی پروژه:

```text
[ ] App can run directly on Linux
[ ] Managed by systemd
[ ] Nginx reverse proxy works
[ ] PostgreSQL backup + tested restore
[ ] Docker image built as non-root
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

Cleanup را هم بخشی از lab بدان:

```bash
docker compose down # volumes are preserved
docker system df
kind delete cluster --name devops60-lab
tofu plan -destroy # review the lab workspace before applying
```

`kind delete cluster` lifecycle رسمی kind است و حذف cluster غیرموجود نیز idempotent طراحی شده است.

برای PostgreSQL backup **فقط وجود backup file را موفقیت تلقی نکن**؛ backupی که restore آن را تست نکرده‌ای از نظر عملی اثبات نشده است. حداقل هفته‌ای یک‌بار restore test اجرا کن.

## سطح مهارت مورد انتظار، چک‌لیست مصاحبه و Portfolio

این جدول rubric پیشنهادی این roadmap است، نه استاندارد رسمی صنعت:

| مهارت | Junior قابل‌قبول | هدف تو در پایان ۶۰ روز |
|---|---|---|
| Linux | commandهای معمول | service/process/disk/network troubleshooting |
| Bash | script ساده | safe automation + error handling |
| Python | script ساده | CLI automation |
| Git | commit/branch | rebase/revert/bisect/conflict |
| Networking | IP/port | DNS/TCP/TLS/routing/debugging |
| HTTP | request/response | proxy/load-balancer/debug |
| Nginx | basic proxy | multi-backend + TLS/debug |
| PostgreSQL | run DB | backup/restore/connection troubleshooting |
| Docker | run image | Dockerfile optimization/network/volume/security |
| CI/CD | concept | working pipeline + rollback reasoning |
| OpenTofu | basic resource | state/plan/module/lifecycle reasoning |
| Ansible | basic playbook | roles/templates/idempotency |
| Kubernetes | deploy Pod | Deployment/Service/probes/storage/security/troubleshooting |
| Helm | install chart | own chart + values/lint/upgrade |
| GitOps | concept | Argo CD drift/reconciliation |
| Security | secrets basics | RBAC/non-root/policies/signed artifacts |
| Observability | logs | metrics/logs/traces correlation |
| SRE | uptime concept | SLI/SLO/error budget/incident |
| Cloud | service names | networking/IAM/responsibility architecture |
| Troubleshooting | restart things | evidence-driven root cause workflow |

برای Kubernetes باید بتوانی این commandها را بدون cheat sheet زیاد استفاده کنی:

```bash
kubectl get pods -A
kubectl get deploy
kubectl get svc
kubectl get endpoints
kubectl describe pod <pod>
kubectl logs <pod>
kubectl logs <pod> --previous
kubectl exec -it <pod> -- sh
kubectl get events --sort-by=.lastTimestamp
kubectl rollout status deploy/api
kubectl rollout history deploy/api
kubectl rollout undo deploy/api
kubectl top pods
kubectl auth can-i get secrets
```

برای Docker:

```bash
docker ps
docker inspect
docker logs
docker exec
docker stats
docker network inspect
docker volume inspect
docker buildx build
docker compose ps
docker compose logs
```

برای Linux:

```bash
systemctl
journalctl
ps
top
free
vmstat
df
du
lsblk
mount
ip
ss
curl
dig
openssl
lsof
```

باید بتوانی پاسخ مفهومی به این پرسش‌های مصاحبه بدهی:

```text
Container با VM چه فرقی دارد؟
ENTRYPOINT و CMD چه فرقی دارند؟
bind mount و volume چه فرقی دارند؟
چرا container root خطرناک‌تر است؟
چرا latest tag بد است؟
readiness و liveness چه فرقی دارند؟
Deployment و StatefulSet چه تفاوتی دارند؟
Service چگونه Podها را پیدا می‌کند؟
ClusterIP چه می‌کند؟
ConfigMap و Secret چه تفاوتی دارند؟
چرا base64 امنیت نیست؟
RBAC Role با ClusterRole چه فرقی دارد؟
NetworkPolicy چه محدودیتی دارد؟
Terraform/OpenTofu state چیست؟
چرا state حساس است؟
Ansible idempotency یعنی چه؟
GitOps چه مشکلی را حل می‌کند؟
Prometheus pull model چگونه کار می‌کند؟
Counter و Gauge چه فرقی دارند؟
p95 چیست؟
SLI/SLO/SLA چه تفاوتی دارند؟
error budget چه کاربردی دارد؟
RTO و RPO چیست؟
reverse proxy چیست؟
DNS lookup چگونه انجام می‌شود؟
TLS certificate چه چیزی را اثبات می‌کند؟
502 با 504 چه تفاوت عملی در debugging دارد؟
```

Portfolio نهایی بهتر است ۵ artifact واضح داشته باشد:

```text
1. devops-lab-platform
   پروژه کامل end-to-end

2. ansible-linux-bootstrap
   configuration management مستقل

3. tofu-local-cloud-lab
   IaC + LocalStack

4. kubernetes-failure-labs
   مجموعه 10 failure scenario

5. devops-runbooks
   incident/runbook/postmortem samples
```

برای repository اصلی، README این بخش‌ها را داشته باشد:

```text
Problem
Architecture
Prerequisites
Quick Start
Bare Linux Deployment
Docker Deployment
Kubernetes Deployment
CI/CD
GitOps
Observability
Security Decisions
Backup/Restore
Failure Tests
SLO
Runbooks
Cleanup
Known Limitations
```

Architecture Decision Record نیز بساز:

```text
ADR-001 Why PostgreSQL
ADR-002 Why Docker Compose
ADR-003 Why kind
ADR-004 Why OpenTofu
ADR-005 Why Argo CD
ADR-006 Why Prometheus/Grafana
```

یک نمونه postmortem:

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

Google SRE روی تمرین outageهای فرضی، incident handling documentation، troubleshooting، emergency response و postmortem culture تأکید دارد؛ تمرین failure به همین دلیل جزو هسته این roadmap است، نه فعالیت جانبی.

## منابع اصلی، ترتیب مطالعه و مسیر بعد از روز ۶۰

برای اینکه در tutorial hell نمانی، منابع اصلی را تقریباً فقط از documentation رسمی دنبال کن. ترتیب پیشنهادی مطالعه:

| موضوع | منبع اصلی |
|---|---|
| Bash | GNU Bash Reference Manual |
| Python environment/CLI | Python `venv`, `argparse`, `pathlib` docs |
| Git | Git official docs، مخصوصاً reset/rebase/bisect |
| Linux service/logs | systemd `systemctl` و `journalctl` docs |
| Linux networking | `ip` و `ss` man pages |
| TCP | RFC 9293 |
| DNS | RFC 1034 و references جدیدتر آن |
| HTTP | RFC 9110 |
| TLS | مشخصات TLS 1.3 را از RFC Editor و فهرست به‌روزرسانی‌های آن بررسی کن |
| Nginx | Official load balancing docs |
| PostgreSQL | `pg_dump` / `pg_restore` official docs |
| Redis | Official persistence docs |
| Docker | Engine install، Compose، Dockerfile، cache، multi-stage |
| GitHub Actions | Self-hosted runner + security docs |
| OpenTofu | Intro، state و current docs |
| Ansible | Official getting started/inventory docs |
| Kubernetes | Concepts، architecture، learning environment |
| kind | Official Quick Start |
| Helm | Official Quickstart |
| Argo CD | Official Getting Started |
| Kubernetes security | RBAC، NetworkPolicy، Secrets |
| Supply chain | Sigstore/Cosign verification docs |
| Prometheus | Getting Started + Rules |
| Grafana | Provisioning docs |
| OpenTelemetry | Concepts + Collector docs |
| SRE | Google SRE SLO/Error Budget/Production Practices |
| AWS | Shared Responsibility + Well-Architected |
| Local AWS simulation | LocalStack official docs |

بعد از روز ۶۰، ترتیب ادامه یادگیری بهتر است این باشد:

```text
ماه سوم
├── AWS واقعی
│   ├── IAM
│   ├── VPC
│   ├── EC2
│   ├── ALB
│   ├── RDS
│   ├── S3
│   └── CloudWatch
│
├── Kubernetes عمیق‌تر
│   ├── scheduling
│   ├── affinity
│   ├── PDB
│   ├── HPA
│   ├── autoscaling
│   ├── storage classes
│   ├── CNI
│   └── cluster upgrades
│
└── Production security
    ├── external secrets
    ├── policy engines
    ├── vulnerability scanning
    └── image provenance
```

بعد از آن:

```text
ماه چهارم
├── HA PostgreSQL concepts
├── advanced Prometheus
├── Alertmanager
├── Loki
├── advanced OpenTelemetry
├── Terraform/OpenTofu modules at scale
├── remote state/locking
├── advanced Ansible
└── real incident simulations
```

و سپس:

```text
بعدتر
├── Jenkins / GitLab CI administration
├── Vault
├── Kafka
├── Cilium/eBPF
├── Service Mesh
├── Kubernetes Operators
├── Crossplane
├── multi-cluster
├── platform engineering
└── advanced cost/reliability engineering
```

معیار نهایی آمادگی این نیست که نام ۵۰ ابزار را بدانی. معیار مناسب‌تر این است که یک سیستم ناشناخته را ببینی، architecture آن را بفهمی، service را deploy کنی، config را automation کنی، pipeline بسازی، metrics و logs را بخوانی، خرابی را با evidence محدود کنی، rollback یا recovery انجام دهی، و بعد root cause و preventive action را مستند کنی. اگر تا روز ۶۰ بتوانی پروژه این roadmap را از یک Linux خالی تا GitOps Kubernetes deployment بازسازی کنی و حداقل ده failure بالا را بدون tutorial مرحله‌به‌مرحله عیب‌یابی کنی، از نظر دانش عملی به محدوده‌ای رسیده‌ای که برای بسیاری از مصاحبه‌های Junior قوی تا Mid-Level ابتدایی جدی و قابل دفاع است؛ چیزی که بعد از آن بیشترین ارزش را ایجاد می‌کند، **کار با production واقعی و on-call واقعی** است، نه اضافه کردن ابزارهای بیشتر.


### لینک منابع رسمی

- [Linux / systemd](https://www.freedesktop.org/software/systemd/man/latest/systemctl.html)
- [Bash](https://www.gnu.org/software/bash/manual/)
- [Python](https://docs.python.org/3/library/argparse.html)
- [Git](https://git-scm.com/docs)
- [HTTP](https://www.rfc-editor.org/rfc/rfc9110)
- [Nginx](https://nginx.org/en/docs/)
- [PostgreSQL](https://www.postgresql.org/docs/current/backup.html)
- [Redis](https://redis.io/docs/latest/operate/oss_and_stack/management/persistence/)
- [Docker](https://docs.docker.com/)
- [GitHub Actions](https://docs.github.com/en/actions)
- [OpenTofu](https://opentofu.org/docs/)
- [Ansible](https://docs.ansible.com/ansible/latest/)
- [Kubernetes](https://kubernetes.io/docs/)
- [kind](https://kind.sigs.k8s.io/docs/user/quick-start/)
- [Helm](https://helm.sh/docs/)
- [Argo CD](https://argo-cd.readthedocs.io/en/stable/)
- [Cosign](https://docs.sigstore.dev/cosign/)
- [Prometheus](https://prometheus.io/docs/)
- [Grafana](https://grafana.com/docs/grafana/latest/)
- [OpenTelemetry](https://opentelemetry.io/docs/)
- [Google SRE](https://sre.google/workbook/implementing-slos/)
- [AWS Well-Architected](https://docs.aws.amazon.com/wellarchitected/latest/framework/welcome.html)
- [AWS Shared Responsibility](https://aws.amazon.com/compliance/shared-responsibility-model/)
- [LocalStack](https://docs.localstack.cloud/aws/)
