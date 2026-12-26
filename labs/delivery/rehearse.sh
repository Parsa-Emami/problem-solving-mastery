#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
lab="$PWD"
ui="$lab/../engineering"
work="$(mktemp -d)"
export LAB_PASSWORD="$(openssl rand -hex 20)"
export COMPOSE_PROJECT_NAME="masterylab${RANDOM}${RANDOM}"
cleanup() {
  if [[ -n "${pid:-}" ]]; then kill "$pid" 2>/dev/null || true; fi
  docker compose -f "$lab/compose.yml" down -v || true
  rm -rf "$work"
}
trap cleanup EXIT
docker compose up -d --wait --wait-timeout 160
php lost-update.php
(
  cd "$ui"
  npm ci --ignore-scripts
  npm run check
  npm run build
  if [[ -z "${MASTERY_TEST_CHROMIUM:-}" ]]; then npx playwright install chromium; fi
)
# Install an unmodified framework shell in a disposable directory.
composer create-project --no-interaction --prefer-dist --no-scripts laravel/laravel "$work/app" '^13.0'
cd "$work/app"
cp .env.example .env
cp "$lab/migration.php" database/migrations/2026_01_01_000100_create_reservations.php
cp "$lab/ReservationTest.php" tests/Feature/
mkdir -p app/Actions
cp "$lab/ReserveSeats.php" "$lab/DeliverReservation.php" app/Actions/
cp "$lab/web.php" routes/web.php
cp "$lab/reserve.blade.php" resources/views/
cp "$ui/build/app.js" public/
export APP_ENV=testing APP_DEBUG=false SESSION_DRIVER=file CACHE_STORE=array LOG_CHANNEL=single
export APP_KEY="base64:$(openssl rand -base64 32)"
export DB_HOST=127.0.0.1 DB_USERNAME=learner DB_PASSWORD="$LAB_PASSWORD" DB_DATABASE=mastery_lab
unset DB_URL
php artisan package:discover
for driver in mysql pgsql; do
  export DB_CONNECTION="$driver"
  if [[ "$driver" == mysql ]]; then export DB_PORT=33941; else export DB_PORT=54941; fi
  php artisan migrate --force
  vendor/bin/phpunit --no-configuration --bootstrap vendor/autoload.php tests/Feature/ReservationTest.php
  mkdir "$work/$driver"
  php "$lab/contend.php" "$work/$driver" setup
  php "$lab/contend.php" "$work/$driver" a &
  a=$!
  php "$lab/contend.php" "$work/$driver" b &
  b=$!
  wait "$a"
  wait "$b"
  php "$lab/contend.php" "$work/$driver" verify
done
export APP_ENV=local
php -S 127.0.0.1:8196 -t public > "$work/server.log" 2>&1 &
pid=$!
curl --retry 8 --retry-connrefused --retry-delay 1 -fsS http://127.0.0.1:8196/ >/dev/null
kill -0 "$pid"
node "$ui/smoke.mjs" "$PWD"
if [[ "${GITHUB_ACTIONS:-}" == true || "${MASTERY_LARAVEL_STACK:-}" == 1 ]]; then
  bash "$lab/../europe/laravel/run.sh"
fi
if [[ "${1:-}" == --serve ]]; then
  echo 'Open http://127.0.0.1:8196/ · Ctrl-C to remove this lab'
  wait "$pid"
fi
