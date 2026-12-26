"""Make a deterministic lab archive. Only explicitly named teaching files are included."""
import subprocess
import sys
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

root = Path(__file__).resolve().parent.parent
paths = [
    "site/fieldwork-editor.html", "site/workshops/editor.mjs",
    "site/data/workshop/engine/registry.mjs", "site/data/workshop/engine/original.mjs",
    "site/data/workshop/engine/foundations.mjs", "site/data/workshop/engine/systems.mjs",
    "site/data/workshop/engine/controls.mjs", "site/data/workshop/engine/stretch.mjs",
    "labs/fieldwork/regressions.mjs", "labs/fieldwork/student.mjs", "labs/fieldwork/README.md",
    "labs/fieldwork/preview.rs", "tests/test_fieldwork_native.py",
    "tests/fieldwork-wire.test.mjs", "tests/fieldwork-controls.test.mjs", "tests/fieldwork-foundations.test.mjs", "tests/fieldwork-systems.test.mjs",
    "site/data/workshop/fieldwork.mjs", "labs/fieldwork/check.mjs",
    "docs/audit-principal-90.md", "docs/principal-90-verification.md",
    "docs/learning-evidence.md", "site/data/principal/catalog.mjs",
    "docs/principal-90.md", "docs/docker-practicum-fa.md", "docs/decision-studio-fa.md", "docs/relocation-workshop-fa.md",
    "labs/engine-matrix/README.md", "labs/engine-matrix/run.py", "labs/engine-matrix/test_runner.py",
    "labs/europe/laravel/README.md", "labs/europe/laravel/.dockerignore", "labs/europe/laravel/run.sh",
    "labs/europe/laravel/Dockerfile", "labs/europe/laravel/compose.yml", "labs/europe/laravel/nginx.conf",
    "labs/europe/laravel/queue.php", "labs/europe/laravel/web.php", "labs/europe/laravel/RecordReceipt.php",
    "labs/europe/commerce.sql", "labs/europe/commerce.php",
    "labs/europe/Booking.java", "labs/europe/metrics.ipynb", "labs/europe/metrics.py",
    "docs/europe.md", "labs/europe/README.md", "labs/europe/lab.py", "labs/europe/student.py",
    "labs/europe/serve.py", "labs/europe/Dockerfile", "labs/europe/.dockerignore",
    "labs/europe/compose.yaml", "labs/europe/windows.py", "tests/test_europe.py",
    "labs/reviews/practice.mjs", "labs/reviews/README.md", "labs/reviews/check.mjs", "labs/reviews/reference.mjs",
    "labs/reviews/student.mjs", "site/data/reviews/projects.mjs", "docs/professional-reviews.md",
    "labs/transfer/finals.mjs", "labs/transfer/practice.mjs", "site/data/drills/oracles.mjs", "site/data/drills/generate.mjs",
    "labs/transfer/README.md", "labs/transfer/check.mjs", "labs/transfer/reference.mjs",
    "labs/transfer/student.mjs", "site/data/transfer/cases.mjs",
    "labs/academy/README.md", "labs/academy/recover.mjs", "labs/academy/release.mjs", "labs/academy/student.mjs",
    "labs/academy/check.mjs", "site/data/academy/models.mjs", "docs/academy.md",
    "labs/quarter/README.md", "labs/quarter/check.mjs", "labs/quarter/student.mjs",
    "site/data/quarter/labs.mjs", "docs/catalog-audit.md",
    "labs/engineering/README.md", "labs/engineering/reference.mts", "labs/engineering/student.mts",
    "labs/engineering/run.mjs", "labs/engineering/client.tsx", "labs/engineering/smoke.mjs",
    "labs/engineering/tsconfig.json", "labs/engineering/evaluate.mts", "labs/engineering/package.json", "labs/engineering/package-lock.json",
    "labs/delivery/compose.yml", "labs/delivery/rehearse.sh", "labs/delivery/lost-update.php",
    "labs/delivery/ReservationTest.php", "labs/delivery/web.php", "labs/delivery/reserve.blade.php",
    "labs/delivery/migration.php", "labs/delivery/DeliverReservation.php", "labs/delivery/ReserveSeats.php", "labs/delivery/contend.php", "labs/delivery/practice.sql",
    "labs/appsec/README.md", "labs/appsec/check.mjs", "labs/appsec/student.mjs",
    "labs/appsec/orders.mjs", "labs/appsec/rehearse.mjs",
    "site/data/appsec/lessons.mjs", "site/data/appsec/suites.mjs",
    "site/data/appsec/policies.mjs", "site/data/appsec/settings.mjs",
    "tests/order-service.test.mjs",
    "labs/platform/README.md", "labs/platform/rehearse.py", "labs/platform/simulate.mjs",
    "site/data/field/models.mjs", "tests/test_platform.py", "docs/security-2027.md",
    "labs/devops-network/README.md", "labs/devops-network/lab.py",
    "labs/foundations/README.md", "labs/foundations/starter.py", "labs/foundations/reference.py",
    "labs/principal/README.md", "labs/principal/ScoreCounter.java", "labs/principal/idempotency.php",
    "labs/principal/query-plans.sql", "labs/principal/score.py", "labs/principal/score_test.go",
    "labs/specializations/measure.py", "labs/specializations/toy.c", "site/data/interview/orders.sql",
    "tests/test_devops_network.py", "tests/test_foundation_drills.py", "tests/test_interview_sql.py",
    "tests/test_principal_labs.py", "docs/devops-60.md", "docs/devops-networking.md",
    "docs/specializations-90.md", "docs/interview-mastery-90.md",
]
europe = subprocess.check_output(["node", "scripts/europe-audit.mjs", "--book"], cwd=root)
with ZipFile(sys.stdout.buffer, "w") as kit:
    kit.writestr(ZipInfo("EUROPE.md"), europe, compress_type=ZIP_DEFLATED)
    for name in paths:
        data = (root / name).read_bytes()
        if name == "docs/decision-studio-fa.md":
            # Link to readable lessons in the kit instead of shipping source-only modules.
            for module, section in [("practice", "#problem-solving"), ("principal/index", "#principal-90"),
                                    ("quarter/index", ""), ("quarter/architecture", "")]:
                data = data.replace(f"](../site/data/{module}.mjs)".encode(), f"](../LESSONS.md{section})".encode())
        kit.writestr(ZipInfo(name), data, compress_type=ZIP_DEFLATED)
    kit.writestr(ZipInfo("LESSONS.md"), sys.stdin.buffer.read(), compress_type=ZIP_DEFLATED)
