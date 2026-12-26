# Three days with Laravel and Docker Compose

[Docker lessons](https://parsa-emami.github.io/problem-solving-mastery/#academy/europe/docker) · [Earlier Compose lab](../README.md)

Use the same small system for three sessions. You need Bash, OpenSSL, Composer 2, PHP compatible with Laravel 13, Docker Engine with the Compose v2 plugin, an internet connection for the first build and free local disk space. Use a local disposable daemon. A Windows learner can run the commands from an integrated WSL2 distribution. Confirm the active context points to your learning environment before starting.

## Day 1 · make the network predictable

Read compose.yml and nginx.conf. Draw two separate paths. A GET to /status reaches Nginx, then PHP-FPM at app on port 9000. Laravel reads a receipt count and sum from MySQL. A command also sends a message to Redis. The one-shot worker uses the same PHP image in another container, consumes the message and records its result in MySQL. No service requires a published host port. The probe runs inside the PHP container and calls Nginx through the service name web.

1. Run `docker context show`, `docker compose version`, `php -v` and `composer --version`.
2. Read the allowlist in .dockerignore. Identify the files PHP needs to bootstrap, and the writable paths needed by the non-root process. Explain the effect of deleting a file in a later image layer.
3. Predict why a request to localhost in the web container cannot normally reach FPM in a different container. Compare FastCGI and HTTP at this boundary.
4. Explain which services must be ready before preparing the schema. What happens if MySQL goes away after startup? A startup condition alone cannot reconnect the application.

## Day 2 · measure queue behavior

From the repository or extracted offline kit root run `bash labs/europe/laravel/run.sh`. The script prepares a fresh Laravel shell and Predis in a temporary directory. It builds only that shell, uses generated credentials and a unique Compose project, and cleans up its own containers, volumes, local application tag and temporary files on exit. It does not require a personal Laravel checkout or an existing database. Shared base images and ordinary build caches can remain. The offline package contains the exercise sources. Composer packages and Docker layers must be available when building.

| Check | Expected count / units | Why |
| --- | --- | --- |
| Empty schema | 0/0 | The table exists and has no receipts. |
| Job accepted while worker is absent | 0/0 | There has been no completed effect. |
| First worker exits | 1/3 | One application operation has committed. |
| Same business operation delivered again | 1/3 | The operation key preserves the first result. |

Read RecordReceipt.php. An upsert preserves the first amount for an existing key. An inconsistent amount is a conflict. Explain what would go wrong if each retry created a fresh operation key. Compare with a worker that sends email before recording the receipt. A database key alone cannot guarantee one external email.

## Day 3 · break, repair and hand off

In a disposable copy remove the first worker invocation and rerun. Predict the first failure. The web and app services can still respond, but the third probe should observe 0/0. Restore the command and verify all four checks. Repeat using an incorrect test expectation in a separate exercise. Identify which signals distinguish a bad assertion from an absent consumer.

Submit a versioned dependency list, two paths through the system, clean and failed logs without secrets, a release stop condition and a rollback drill. Keep job format compatible while older workers drain. Track age of the oldest queued work, failures, latency and any repeated business effects. Test worker restarts and a failed job store before adapting this design to a long-lived service.

This is an isolated learning exercise. It uses mutable teaching images and resolves a fresh framework shell. For a release, review and commit dependency locks, pin verified base digests, use managed secrets and durable backups, size workers and timeouts together and test rollback. The probe and generated credentials belong only in the isolated exercise.

Read [Laravel queues](https://laravel.com/docs/13.x/queues), [Redis clients](https://laravel.com/docs/13.x/redis), [deployment](https://laravel.com/docs/13.x/deployment), [Compose startup order](https://docs.docker.com/compose/how-tos/startup-order/), [PHP images](https://hub.docker.com/_/php) and [Nginx FastCGI](https://nginx.org/en/docs/http/ngx_http_fastcgi_module.html).
