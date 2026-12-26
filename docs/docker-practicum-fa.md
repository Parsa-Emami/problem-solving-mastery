# از اولین کانتینر تا بازیابی داده در سه روز

برای این کارگاه از [دفتر رزرو](../labs/europe/lab.py) و [سرویس گزارش شهرها](../labs/europe/serve.py) استفاده کن. در پایان باید بتوانی روی یک ماشین تمیز سرویس را بسازی، خرابی را با دو شاهد مستقل توضیح بدهی، یک رزرو از دست‌رفته را در بازیابی پیدا کنی و بگویی دقیقاً کدام معماری را اجرا کرده‌ای.

اگر با ترمینال راحتی، هر روز دو ساعت برای مسیر اصلی کنار بگذار. اگر تازه شروع کرده‌ای، همین تمرین‌ها را مطابق برنامهٔ هشت‌هفته‌ای آخر صفحه پخش کن. زمان‌ها پیشنهادی‌اند. زمان دریافت ایمیج‌ها جداست.

## قرارداد اجرا

روی یک ماشین آزمایشی لینوکسی متعلق به خودت با Bash، Python 3.11 یا جدیدتر، Docker Engine، افزونه‌های Compose و Buildx و دسترسی دریافت ایمیج کار کن. در WSL2 این فرمان‌ها را داخل توزیع لینوکسی متصل به Docker اجرا کن. از مخزن و بیلدری استفاده کن که به آن اعتماد داری. درایور `docker-container` یک سرویس BuildKit روی موتور می‌سازد که می‌تواند دسترسی بالایی داشته باشد. برای تمرین سراغ ماشین مشترک، سرور شرکت یا دادهٔ واقعی نرو.

بلوک‌های Bash را به ترتیب در یک اسکریپت شخصی خارج از مخزن بگذار. از ریشهٔ مخزن با `bash` اجرا کن. روز اول تا پایان بخش اول، روز دوم از ابتدا تا پایان بخش دوم و روز سوم کل اسکریپت را اجرا کن. بلوک آماده‌سازی هر بار مسیر و نام‌های تازه می‌سازد. برای کار تعاملی یک Bash جدا باز کن و پس از پایان همان جلسه از آن خارج شو تا پاک‌سازی انجام شود. خطاهای غیرمنتظره اجرای اسکریپت را متوقف می‌کنند.

پیش از شروع، مشخص کن Docker فرمان‌ها را به کدام موتور می‌فرستد. واژهٔ context دو کاربرد دارد. **Docker context** مقصد فرمان‌ها را تعیین می‌کند. **build context** مجموعهٔ فایل‌هایی است که در اختیار سازندهٔ ایمیج قرار می‌گیرد. اشتباه اول ممکن است روی موتور دیگری تغییر ایجاد کند. اشتباه دوم ممکن است فایل محرمانه را وارد ساخت کند.

## روز اول · ساخت، کش و اجرای محدود

### ۱. کنترل قبل از تغییر، ۲۰ دقیقه

ابتدا مسیرها و contextهای موجود را بخوان. اسکریپت فقط سوکت یونیکس را می‌پذیرد. محلی بودن سوکت به‌تنهایی مالکیت موتور را ثابت نمی‌کند. در صورت وجود تونل یا دسترسی واسطه‌ای، ابتدا مقصد را بررسی کن.

```bash
set -euo pipefail
umask 077
test -f labs/europe/compose.yaml
python3 labs/europe/lab.py --reference
docker context ls
ctx="$(docker context show)"
if [[ -n "${DOCKER_HOST:-}" || -n "${BUILDKIT_HOST:-}" ]]; then
  echo "Check the endpoint override in an isolated shell" >&2
  exit 1
fi
endpoint="$(docker context inspect "$ctx" --format '{{.Endpoints.docker.Host}}')"
[[ "$endpoint" == unix://* ]] || { echo "Local socket required" >&2; exit 1; }
lab_docker() { docker --context "$ctx" "$@"; }
lab_docker version
lab_docker compose version
lab_docker buildx version
lab_docker info --format 'engine={{.Name}} OS={{.OSType}} arch={{.Architecture}}'
test "$(lab_docker info --format '{{.OSType}}')" = linux
```

قبل از ساخت، خروجی `ledger verified` را پیدا کن. در [کد آزمایشگاه](../labs/europe/lab.py) ببین چرا یک درخواست تکراری ظرفیت را دوباره کم نمی‌کند. اگر این کنترل از ابتدا شکست خورد، ابتدا علت را در کد یا محیط Python پیدا کن.

### ۲. ساخت تکرارپذیر، ۴۰ دقیقه

در [Dockerfile](../labs/europe/Dockerfile) مرحلهٔ اول آزمون دفتر را اجرا می‌کند. در مرحلهٔ دوم فقط دو فایل Python کپی می‌شوند. [فهرست استثناها](../labs/europe/.dockerignore) باید جلوی ورود بقیهٔ فایل‌ها را بگیرد. برای فهم کش، قبل از هر ساخت پیش‌بینی کن کدام مرحله باید دوباره اجرا شود.

```bash
work="$(mktemp -d)"
app="$work/app"
mkdir "$app"
cp labs/europe/{lab.py,serve.py,.dockerignore,Dockerfile,compose.yaml} "$app/"
project="desk$(python3 -c 'import secrets; print(secrets.token_hex(6))')"
builder="$project-builder"
image="$project-desk:lab"
printf 'Evidence: %s\nProject: %s\n' "$work" "$project"
lab_compose() {
  lab_docker compose -p "$project" -f "$app/compose.yaml" -f "$work/limits.yaml" "$@"
}
owned_volumes=()
builder_created=0
lab_cleanup() {
  if [[ -f "$work/limits.yaml" ]]; then lab_compose down || echo "Check $project"; fi
  for vol in "${owned_volumes[@]}"; do lab_docker volume rm "$vol" || echo "Check $vol"; done
  if lab_docker image inspect "$image" >/dev/null 2>&1; then lab_docker image rm "$image" || echo "Check $image"; fi
  if [[ "$builder_created" == 1 ]]; then lab_docker buildx rm "$builder" || echo "Check $builder"; fi
  printf 'Private evidence directory: %s\n' "$work"
}
trap lab_cleanup EXIT
lab_docker buildx create --name "$builder" --driver docker-container "$ctx"
builder_created=1
lab_docker buildx inspect "$builder" --bootstrap
lab_build() {
  lab_docker buildx build --builder "$builder" --progress=plain \
    --load --tag "$image" "$app" 2>&1 | tee "$work/$1.log"
}
lab_build cold
printf 'harmless marker\n' > "$app/ignored.txt"
lab_build ignored
printf '\n# cache experiment\n' >> "$app/serve.py"
lab_build changed
cp labs/europe/serve.py "$app/serve.py"
lab_build restored
```

در گزارش‌های `ignored.log` و `changed.log` دنبال سطرهای `COPY` و `RUN` و وضعیت `CACHED` بگرد. تغییر فایل خارج از محدودهٔ کپی نباید آزمون دفتر را تکرار کند. تغییر محتوای `serve.py` ورودی همان لایهٔ کپی را عوض می‌کند. چون دستور COPY خودش هم نام فایل‌ها را صریحاً فهرست کرده است، نبودن نشانگر در ایمیج نهایی به‌تنهایی ثابت نمی‌کند که فایل به بیلدر نرسیده است. تغییر صرف زمان فایل با `touch` آزمون مناسبی برای این تفاوت نیست. اگر نتیجه متفاوت بود، digest ایمیج پایه و فعال بودن همان بیلدر را بررسی کن. برچسب `python:3.13-slim` می‌تواند تغییر کند. برای تکرار دقیق، digest بررسی‌شده را در هر دو مرحلهٔ کپی شخصی Dockerfile ثابت کن.

### ۳. بررسی سرویس از دید مصرف‌کننده، ۶۰ دقیقه

[Compose](../labs/europe/compose.yaml) یک شبکهٔ داخلی و دو سرویس دارد. `desk` روی پورت ۸۰۸۰ داخل شبکه گوش می‌کند. `verify` آن را با نام سرویس می‌یابد. داخل کانتینر دوم، `127.0.0.1` به همان کانتینر دوم برمی‌گردد. وجود `EXPOSE` پورتی روی میزبان منتشر نمی‌کند.

```bash
cat > "$work/limits.yaml" <<YAML
services:
  desk:
    image: $image
    pull_policy: never
    cpus: "0.50"
    mem_limit: 128m
    pids_limit: 64
    security_opt: ["no-new-privileges:true"]
YAML
lab_compose config --quiet
lab_docker pull python:3.13-slim
lab_compose up -d --no-build --wait --wait-timeout 90 desk
lab_compose run --rm --no-deps -T verify
desk_id="$(lab_compose ps -q desk)"
lab_docker inspect --format '{{.Config.User}} {{.HostConfig.ReadonlyRootfs}} {{.HostConfig.CapDrop}} {{.HostConfig.Memory}} {{.HostConfig.NanoCpus}} {{.HostConfig.PidsLimit}}' "$desk_id"
lab_docker stats --no-stream "$desk_id"
lab_compose exec -T desk python -B - <<'PY'
import errno, os, pathlib
assert (os.getuid(), os.getgid()) == (10001, 10001)
assert not pathlib.Path("/course/ignored.txt").exists()
try:
    pathlib.Path("/tmp/test-write").write_text("test")
except OSError as exc:
    assert exc.errno == errno.EROFS, exc
else:
    raise AssertionError("filesystem writable")
print("non-root, read-only")
PY
```

باید `office summary verified` ببینی. خروجی inspect را با کاربر `10001:10001`، ریشهٔ فقط‌خواندنی، حذف همهٔ قابلیت‌ها، حافظهٔ ۱۳۴۲۱۷۷۲۸ بایت، ۵۰۰۰۰۰۰۰۰ واحد NanoCPU و سقف ۶۴ پردازه مقایسه کن. سهم نیم CPU تضمین رزرو پردازنده نیست. خروجی یک‌بارهٔ stats فقط یک نمونه است. اگر میزبان از یک محدودیت پشتیبانی نمی‌کند، اخطار را ثبت کن. مقادیر پیکربندی به‌تنهایی اجرای محدودیت زیر بار را اثبات نمی‌کنند.

**تحویل روز اول** دو گزارش کش با یک توضیح علّی، نتیجهٔ مشتری، مشخصات محدودیت‌ها و توضیح اینکه چرا Oslo با وجود نداشتن نوبت، یک سطر با دو مقدار صفر در گزارش دارد.

## روز دوم · خرابی را از نشانه جدا کن

### ۱. یک مشتری اشتباه، ۳۰ دقیقه

بدون تغییر سرویس، با یک مشتری عمداً اشتباه برای Lund چهار جای خالی بخواه. شکست مورد انتظار باید ناشی از تفاوت عدد باشد. قطع شبکه، خروج ناموفق Docker یا خطای Python هیچ‌کدام شاهد این فرضیه نیستند.

```bash
status=0
lab_compose run --rm --no-deps -T verify python -B - <<'PY' || status=$?
import json, urllib.request
with urllib.request.urlopen("http://desk:8080/offices", timeout=3) as response:
    rows = json.load(response)
lund = next(row for row in rows if row[0] == "Lund")
print("Lund", lund)
raise SystemExit(42 if lund == ["Lund", 2, 3] and lund[2] != 4 else 1)
PY
test "$status" = 42
lab_compose run --rm --no-deps -T verify
```

از خودت بپرس چرا هر دو مشتری HTTP موفق دیده‌اند ولی فقط یکی قرارداد درست را می‌سنجد. کد ۴۲ را در این تمرین خودمان تعریف کرده‌ایم.

### ۲. سلامت‌سنج اشتباه، ۴۵ دقیقه

فقط نشانی سلامت‌سنج را عوض کن. `--wait` باید شکست بخورد. در زمان شکست از یک مشتری مستقل همان پاسخ درست را بگیر. در اجرای دستی مشتری، گزینهٔ `--no-deps` عمداً کنترل آغاز وابستگی را رد می‌کند تا سرویس در وضعیت ناسالم هم قابل آزمایش باشد.

```bash
cat > "$work/broken.yaml" <<'YAML'
services:
  desk:
    healthcheck:
      test: ["CMD", "python", "-Bc", "import urllib.request as u; u.urlopen('http://127.0.0.1:8080/missing',timeout=2)"]
      interval: 2s
      timeout: 3s
      retries: 3
YAML
if lab_compose -f "$work/broken.yaml" up -d --no-build --force-recreate --wait --wait-timeout 35 desk; then
  echo "Unexpectedly healthy" >&2
  exit 1
fi
broken_id="$(lab_compose ps -q desk)"
test "$(lab_docker inspect --format '{{.State.Health.Status}}' "$broken_id")" = unhealthy
lab_compose logs --tail 40 desk 2>&1 | tee "$work/health.log"
grep -F 'GET /missing HTTP/' "$work/health.log" | grep -F ' 404 '
lab_compose run --rm --no-deps -T verify
lab_compose up -d --no-build --force-recreate --wait --wait-timeout 90 desk
lab_compose run --rm --no-deps -T verify
```

اگر سرویس از اول اجرا نشده باشد، آزمون `unhealthy` یا جست‌وجوی ۴۰۴ شکست می‌خورد. اگر خود سرویس خراب باشد، احتمالاً مشتری مرجع هم شکست می‌خورد. فرق «فرایند زنده است»، «آمادهٔ پاسخ است» و «پاسخ درست داده» را با همین سه مشاهده توضیح بده.

### ۳. توقف و بازگشت، ۴۵ دقیقه

```bash
lab_compose stop desk
test -z "$(lab_compose ps --status running -q desk)"
python3 labs/devops-network/lab.py refused
python3 labs/devops-network/lab.py timeout
python3 labs/devops-network/lab.py unhealthy
start=$SECONDS
lab_compose up -d --no-build --wait --wait-timeout 90 desk
lab_compose run --rm --no-deps -T verify
printf 'Restart through successful client: %ss\n' "$((SECONDS-start))"
```

سه تمرین Python روی loopback به‌صورت مستقل اجرا می‌شوند. آن‌ها به‌ترتیب رد شدن اتصال، تأخیر پاسخ و پاسخ ساختگی ۵۰۳ را نشان می‌دهند. هیچ‌کدام درخواست به کانتینر متوقف‌شده نیست. برای هرکدام بنویس آیا اتصال TCP برقرار شد، آیا پاسخ HTTP رسید و برای آزمایش بعدی به سراغ کدام لایه می‌روی. [راهنمای شبکه](devops-networking.md) مسیر بررسی را ادامه می‌دهد.

**تحویل روز دوم** گزارشی چهارستونی از فرضیه، مشاهده، آزمایش ردکننده و نتیجهٔ پس از اصلاح. زمان ثبت‌شدهٔ فرمان آخر شامل راه‌اندازی مشتری هم هست.

## روز سوم · بازیابی مستقل و بررسی دو معماری

### ۱. ساخت نقطهٔ بازیابی، ۳۵ دقیقه

در `serve.py` هر درخواست از یک دیتابیس تازه در حافظه می‌خواند. اتصال یک volume به همان مسیر به‌تنهایی دادهٔ این برنامه را پایدار نمی‌کند. برای آزمایش ماندگاری، همان توابع دفتر را در دو volume تازه به کار می‌بریم. یکی برای مبدأ و دیگری برای بازیابی است. یک کانتینر کوتاه‌عمر با تنها قابلیت اضافی `CHOWN` مالک پوشهٔ volume تازه را تعیین می‌کند. تمام عملیات داده با کاربر عادی ایمیج انجام می‌شوند.

```bash
source_vol="$project-source"
restore_vol="$project-restore"
for vol in "$source_vol" "$restore_vol"; do
  if lab_docker volume inspect "$vol" >/dev/null 2>&1; then exit 1; fi
  lab_docker volume create --label "workshop=$project" "$vol"
  owned_volumes+=("$vol")
  lab_docker run --rm --network=none --read-only --user 0:0 \
    --cap-drop=ALL --cap-add=CHOWN --security-opt=no-new-privileges \
    --mount "type=volume,src=$vol,dst=/state" "$image" \
    python -Bc 'import os; os.chown("/state", 10001, 10001)'
done
lab_store() {
  local vol="$1"
  shift
  lab_docker run --rm -i --network=none --read-only --cap-drop=ALL \
    --security-opt=no-new-privileges --memory=128m --cpus=0.5 --pids-limit=64 \
    --mount "type=volume,src=$vol,dst=/state" "$image" python -B "$@"
}
lab_store "$source_vol" - <<'PY'
import sqlite3
from lab import database, claim
db = sqlite3.connect("/state/desk.db")
db.execute("PRAGMA foreign_keys=ON")
database().backup(db)
assert claim(db, "a", 11) == "booked"
assert claim(db, "d", 12) == "booked"
db.close()
PY
lab_store "$source_vol" -c '
import sqlite3, sys
db = sqlite3.connect("file:/state/desk.db?mode=ro", uri=True)
snap = sqlite3.connect(":memory:")
db.backup(snap)
sys.stdout.buffer.write(snap.serialize())
' > "$work/desk.sqlite"
test -s "$work/desk.sqlite"
(cd "$work" && sha256sum desk.sqlite > desk.sha256)
lab_store "$source_vol" - <<'PY'
import sqlite3
from lab import claim
db = sqlite3.connect("/state/desk.db")
assert claim(db, "e", 12) == "booked"
assert db.execute("SELECT count(*) FROM receipts").fetchone() == (3,)
db.close()
PY
```

چرا گرفتن یک کپی خام از فایل دیتابیس فعال خطر دارد؟ تغییرات ممکن است در فایل‌های جانبی باشند یا وسط کپی تراکنش دیگری ثبت شود. اینجا از رابط backup خود SQLite برای ساخت تصویر سازگار استفاده می‌کنیم. فایل باینری را در مسیری خصوصی بیرون از build context نگه دار.

### ۲. بازیابی و شمارش زیان، ۳۵ دقیقه

```bash
(cd "$work" && sha256sum -c desk.sha256)
start=$SECONDS
lab_store "$restore_vol" -c '
import sqlite3, sys
snap = sqlite3.connect(":memory:")
snap.deserialize(sys.stdin.buffer.read())
assert snap.execute("PRAGMA integrity_check").fetchall() == [("ok",)]
db = sqlite3.connect("/state/desk.db")
snap.backup(db)
db.close()
' < "$work/desk.sqlite"
lab_store "$restore_vol" - <<'PY'
import sqlite3
from lab import TOTALS, claim
db = sqlite3.connect("/state/desk.db")
db.execute("PRAGMA foreign_keys=ON")
assert db.execute("PRAGMA integrity_check").fetchall() == [("ok",)]
assert db.execute("PRAGMA foreign_key_check").fetchall() == []
assert db.execute("SELECT token,slot FROM receipts ORDER BY token").fetchall() == [("a",11),("d",12)]
assert claim(db, "d", 12) == "replay"
assert db.execute(TOTALS).fetchall() == [("Ghent",1,0),("Lund",2,1),("Oslo",0,0)]
print("restored 2 receipts, replay stable, one later booking missing")
db.close()
PY
printf 'Restore through verification: %ss\n' "$((SECONDS-start))"
```

مبدأ سه رسید داشت و مقصد دو رسید دارد. رسید `e` بعد از snapshot ایجاد شد. برگشتن ظرفیت Lund به یک جای خالی باید همین اختلاف را تأیید کند. پیش از بازگشایی سرویس واقعی باید دربارهٔ تطبیق سفارش‌ها با منبع قابل اتکا تصمیم بگیری. برای این دادهٔ تمرینی، زیان مشاهده‌شده یک رزرو است. RPO و RTO هدف‌های ازپیش‌تعیین‌شده‌اند. برای تبدیل اختلاف رزرو به زمان باید زمان ثبت رزروها و لحظهٔ حادثه را جداگانه ثبت کنی. برای آزمون خرابی، عمداً فقط صد بایت از فایل را در مسیری جدا بگذار. کنترل باید نسخهٔ ناقص را رد کند و فایل اصلی همچنان سالم بماند. این مقایسه خرابی ناخواسته را آشکار می‌کند. برای اثبات اصالت، به یک مرجع مورد اعتماد جداگانه نیاز داری.

```bash
mkdir "$work/truncated"
head -c 100 "$work/desk.sqlite" > "$work/truncated/desk.sqlite"
if (cd "$work/truncated" && sha256sum -c ../desk.sha256); then
  echo "Truncated snapshot escaped detection" >&2
  exit 1
fi
(cd "$work" && sha256sum -c desk.sha256)
```

### ۳. ساخت برای دو معماری و خواندن manifest محلی، ۵۰ دقیقه

در مرحلهٔ اول Dockerfile دستور `RUN` داریم. فقط همان مرحله را در نسخهٔ آزمایشی روی `BUILDPLATFORM` نگه می‌داریم. خروجی آن دو فایل متنی Python است. مرحلهٔ نهایی، ایمیج Python را برای هر پلتفرم هدف جداگانه انتخاب می‌کند و دستور اجرایی در زمان ساخت ندارد. بنابراین به ثبت شبیه‌ساز روی میزبان نیازی نداریم. این روش را برای فایل باینری یا کتابخانهٔ بومی بدون ساخت مخصوص معماری مقصد به کار نبر.

```bash
sed '1s/^FROM /FROM --platform=$BUILDPLATFORM /' "$app/Dockerfile" > "$work/Dockerfile.multi"
lab_docker buildx build --builder "$builder" \
  --platform linux/amd64,linux/arm64 --provenance=false \
  -f "$work/Dockerfile.multi" --output "type=oci,tar=false,dest=$work/oci" "$app"
python3 - "$work/oci" <<'PY'
import hashlib, json, pathlib, re, sys
root = pathlib.Path(sys.argv[1])
seen = []
def load_blob(descriptor):
    digest = descriptor["digest"]
    assert re.fullmatch("sha256:[0-9a-f]{64}", digest)
    value = (root / "blobs" / "sha256" / digest.split(":")[1]).read_bytes()
    assert len(value) == descriptor["size"]
    assert "sha256:" + hashlib.sha256(value).hexdigest() == digest
    return json.loads(value)
def inspect_index(index):
    for descriptor in index["manifests"]:
        item = load_blob(descriptor)
        if "manifests" in item:
            inspect_index(item)
            continue
        config = load_blob(item["config"])
        platform = descriptor["platform"]
        pair = (config["os"], config["architecture"])
        assert pair == (platform["os"], platform["architecture"])
        assert config["config"]["User"] == "10001:10001"
        assert item["layers"]
        seen.append(pair)
        print("/".join(pair), descriptor["digest"])
inspect_index(json.loads((root / "index.json").read_text()))
assert sorted(seen) == [("linux","amd64"), ("linux","arm64")]
PY
```

این تمرین خروجی OCI را محلی می‌نویسد و چیزی به رجیستری نمی‌فرستد. دریافت ایمیج‌های پایه همچنان به شبکه نیاز دارد. برای ساده ماندن فهرست، فقط در این خروجی آموزشی تولید گواهی provenance را غیرفعال کرده‌ایم. کد بالا اندازه و digest مانیفست و پیکربندی را می‌سنجد و معماری و کاربر را با آن‌ها تطبیق می‌دهد. محتوای تمام لایه‌ها یا اجرای هر دو معماری بررسی نمی‌شود. برای ادعای اجرای هر معماری، آزمایش روز اول را روی میزبان همان معماری با نسخهٔ متناظر تکرار کن و شناسهٔ ایمیج اجراشده را ثبت کن.

**تحویل روز سوم** تعداد رسیدهای مبدأ و مقصد، نام رسید مفقود، زمان بازیابی تا تأیید، خروجی دو digest و معماری‌ای که واقعاً اجرا شد. بعد از خروج از اسکریپت، پاک‌سازی فقط منابع نام‌گذاری‌شدهٔ همین جلسه را هدف می‌گیرد. فایل‌های محلی، از جمله خروجی حجیم OCI، در پوشهٔ خصوصی چاپ‌شده می‌مانند. فقط شواهد لازم را نگه دار و پس از بازبینی مسیر، همان پوشهٔ موقت را حذف کن. از پاک‌سازی سراسری موتور خودداری کن.

## برنامهٔ هشت‌هفته‌ای برای شروع DevOps

برنامه را برای پنج روز تمرین در هفته بسته‌ایم. مسیر روزانهٔ دو ساعت در مجموع ۸۰ ساعت و مسیر چهار ساعت ۱۶۰ ساعت است. در هر جلسهٔ کوتاه، ۱۵ دقیقه از حافظه توضیح بده، ۲۵ دقیقه کد یا مستندات بخوان، ۶۰ دقیقه آزمایش کن و ۲۰ دقیقه برای گزارش و پاک‌سازی بگذار. در مسیر بلند ۷۵ دقیقه ساخت مستقل، ۳۰ دقیقه عیب‌یابی و ۱۵ دقیقه دفاع شفاهی اضافه کن. اگر به معیار خروج نرسیدی، همان تمرین را با یک ورودی تازه تکرار کن.

| هفته | هستهٔ روزانهٔ دو ساعت | دو ساعت اضافه در مسیر چهارساعته | معیار خروج پایان هفته |
| --- | --- | --- | --- |
| ۱ | ترمینال، مسیرها، مالک فایل، خروجی استاندارد و خطا، کد خروج، Git diff و اجرای دفتر | در یک کپی، شکست آزمون تکرار رزرو را بازتولید و تغییر را برگردان | از روی کد، نتیجهٔ `booked`، `replay` و `conflict` را درست پیش‌بینی کنی |
| ۲ | فرایند و پورت، DNS، اتصال TCP، HTTP و آزمایش‌های loopback روز دوم | سناریوهای [شبکه](devops-networking.md) را با تأخیر و مسیر جایگزین تکرار کن | سه خطای refused، timeout و 503 را با شواهد جدا کنی |
| ۳ | روز اول تا پایان کش، ساخت از روی Dockerfile و بازسازی از روی یادداشت | تغییر `lab.py`، تغییر فایل نادیده‌گرفته‌شده و تغییر ترتیب لایه‌ها را مستقل مقایسه کن | برای هر تغییر قبل از ساخت بگویی کدام مرحله تکرار می‌شود |
| ۴ | سرویس و مشتری روز اول، شبکهٔ داخلی، کاربر و محدودیت‌ها | نسخهٔ تازه‌ای از مشتری بنویس که هم نبود شهر و هم ظرفیت نادرست را تشخیص دهد | از یک مشتری جدا هر سه شهر را ببینی و شکست نوشتن در ریشه را ثبت کنی |
| ۵ | خرابی‌های روز دوم، ترتیب راه‌اندازی، خواندن لاگ و بازگشت | خرابی سلامت‌سنج و خطای پاسخ را جداگانه ایجاد کن و منشأ یک خطای ناشناخته را از روی شواهد پیدا کن | قبل از هر اصلاح یک فرضیهٔ قابل رد و بعد از آن یک اجرای سبز داشته باشی |
| ۶ | روز سوم تا پایان بازیابی، تفکیک volume، snapshot و پشتیبان | خرابی یک کپی، بازیابی دوباره، ثبت زمان و آزمایش replay را به اسکریپت مستقل تبدیل کن | نسخهٔ ناقص را رد کنی و دقیقاً یک رزرو جدیدتر را در نسخهٔ درست گمشده تشخیص دهی |
| ۷ | Buildx، تفاوت پلتفرم ساخت و مقصد، خواندن index محلی | در صورت دسترسی به میزبان دوم، همان آزمایش را آنجا تکرار کن. در غیر این صورت یک descriptor آزمایشی با digest اشتباه را رد کن | دو پلتفرم و دو digest معتبر گزارش کنی و محدودهٔ آزمون اجرا را دقیق بنویسی |
| ۸ | از ابتدای [پروژهٔ DevOps 60](devops-60.md) یک API موجودی بساز و مسیر آماده‌سازی تا بازیابی آن را مستند کن | در ماشین موقت، پایگاه داده را از دسترس API خارج کن، زمان تشخیص و بازیابی را اندازه بگیر و نسخهٔ قبلی را برگردان | هم‌تیمی بتواند با راهنمای تو پروژه را راه بیندازد، خطا را تشخیص بدهد و یک بار بازیابی کند |

### آزمون پایانی بدون نگاه به راهنما

برای یک سرویس جدید با دادهٔ ساختگی، پنج شاهد مستقل تحویل بده. هر ردیف یک امتیاز دارد. حد نصاب پیشنهادی این کارگاه پنج از پنج است. دستیابی به آن فقط مهارت‌های تمرین‌شده در این کارگاه را نشان می‌دهد.

| شاهد | شرط پذیرش |
| --- | --- |
| ساخت | مقصد موتور، ورودی‌های ساخت، نسخه و دلیل تغییر یک لایه معلوم باشد |
| اجرا | مشتری جدا، کاربر عادی و محدودیت‌های واقعی پیکربندی ثبت شده باشند |
| حادثه | شکست مورد انتظار با کد خروج یا لاگ مشخص، فرضیهٔ رقیب و اجرای موفق بعدی همراه باشد |
| بازیابی | مقصد مستقل، کنترل یکپارچگی، شمارش داده، آزمون تکرار و زمان سنجیده‌شده داشته باشی |
| انتشار آزمایشی | manifest محلی و فهرست دقیق معماری‌های اجراشده را بدون افشای اطلاعات محلی تحویل بدهی |

هفت روز بعد، بدون دستورهای آماده و با یک شهر یا ظرفیت متفاوت، دو ردیف دشوارتر را دوباره اجرا کن. در گزارش عمومی نشانی سوکت، اطلاعات دسترسی، خروجی کامل inspect و داده‌های شخصی را نگذار.

## مراجع برای بررسی رفتار نسخهٔ نصب‌شده

- [انتخاب مقصد Docker](https://docs.docker.com/reference/cli/docker/context/use/) و [ایجاد بیلدر](https://docs.docker.com/reference/cli/docker/buildx/create/)
- [قواعد کش ساخت](https://docs.docker.com/build/cache/invalidation/) و [درایور docker-container](https://docs.docker.com/build/builders/drivers/docker-container/)
- [پارامترهای سرویس Compose](https://docs.docker.com/reference/compose-file/services/)، [رفتار up و wait](https://docs.docker.com/reference/cli/docker/compose/up/) و [ترتیب آمادگی سرویس‌ها](https://docs.docker.com/compose/how-tos/startup-order/)
- [مدیریت volume](https://docs.docker.com/engine/storage/volumes/) و [پشتیبان‌گیری SQLite در Python](https://docs.python.org/3.13/library/sqlite3.html#sqlite3.Connection.backup)
- [ساخت چندمعماری](https://docs.docker.com/build/building/multi-platform/) و [پارامترهای خروجی OCI](https://docs.docker.com/build/exporters/oci-docker/)
