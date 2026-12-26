#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
work="$(mktemp -d)"
export COMPOSE_PROJECT_NAME="course$(openssl rand -hex 7)"
export LAB_BUILD="$work/app"
export LAB_KEY="base64:$(openssl rand -base64 32)"
export LAB_SECRET="$(openssl rand -hex 24)"
dc() { docker compose --project-name "$COMPOSE_PROJECT_NAME" -f compose.yml "$@"; }
cleanup() {
    if [[ "${started:-}" == yes ]]; then
        dc --profile consume down --volumes --remove-orphans || true
        docker image rm "$COMPOSE_PROJECT_NAME-app:local" >/dev/null || true
    fi
    rm -rf -- "$work"
}
trap cleanup EXIT
# Generate only a fresh disposable shell. Never copy a real application or its environment.
composer create-project --no-interaction --prefer-dist --no-scripts --no-dev laravel/laravel "$LAB_BUILD" '^13.0'
composer --working-dir="$LAB_BUILD" require --no-interaction --prefer-dist --no-scripts --update-no-dev 'predis/predis:^3.0'
mkdir -p "$LAB_BUILD/app/Jobs"
cp RecordReceipt.php "$LAB_BUILD/app/Jobs/"
cp web.php "$LAB_BUILD/routes/web.php"
cp queue.php "$LAB_BUILD/routes/console.php"
cp .dockerignore Dockerfile "$LAB_BUILD/"
dc --profile consume config --quiet
started=yes
dc build app
dc up -d --no-build --wait --wait-timeout 175 mysql redis app web
dc exec -T app php artisan lab:prepare
probe() {
    dc exec -T app php -r 'echo file_get_contents("http://web:8080/status");'
}
assert_state() {
    local actual
    actual="$(probe)"
    if [[ "$actual" != "$1" ]]; then
        echo "Expected $1, observed $actual" >&2
        exit 1
    fi
    echo "status $actual"
}
# An empty queue and an unprocessed job are different even though both show zero receipts.
assert_state 0/0
dc exec -T app php artisan lab:enqueue
assert_state 0/0
dc run --rm --no-deps worker
assert_state 1/3
dc exec -T app php artisan lab:enqueue
dc run --rm --no-deps worker
assert_state 1/3
echo 'Laravel Compose verified: queued, drained, replayed with one receipt'
