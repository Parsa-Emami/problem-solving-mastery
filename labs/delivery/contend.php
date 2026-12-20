<?php
declare(strict_types=1);
use Illuminate\Support\Facades\DB;
use Illuminate\Contracts\Console\Kernel;
use App\Actions\ReserveSeats;

// Invoked only in the freshly generated testing app. Never accepts a database URL.
require getcwd().'/vendor/autoload.php';
$app = require getcwd().'/bootstrap/app.php';
$app->make(Kernel::class)->bootstrap();
if (!$app->environment('testing') || DB::connection()->getDatabaseName() !== 'mastery_lab') {
    throw new RuntimeException('Expected disposable lab database');
}
[, $work, $task] = $argv;
$scope = ['tenant'=>'race'];
if ($task === 'setup') {
    DB::table('seat_pools')->insert($scope + ['remaining'=>1]);
    exit(0);
}
if ($task === 'verify') {
    $states = [file_get_contents("$work/a.result"), file_get_contents("$work/b.result")];
    sort($states);
    if ($states !== ['capacity','created']
        || (int) DB::table('seat_pools')->where($scope)->value('remaining') !== 0
        || DB::table('reservations')->where($scope)->count() !== 1
        || DB::table('reservation_outbox')->where($scope)->count() !== 1) {
        throw new RuntimeException('Last-seat invariant failed');
    }
    echo 'PASS · '.DB::connection()->getDriverName()." · two contenders, one seat, one reservation, one event\n";
    exit(0);
}
if (!in_array($task, ['a','b'], true)) throw new InvalidArgumentException('Unknown contender');
$peer = $task === 'a' ? 'b' : 'a';
touch("$work/$task.ready");
$deadline = microtime(true) + 12;
while (!is_file("$work/$peer.ready")) {
    if (microtime(true) >= $deadline) throw new RuntimeException('Peer unavailable');
    usleep(10000);
}
$result = (new ReserveSeats())->handle($scope + ['owner'=>$task], 'd7e3150a-5797-426d-8b27-972f4707a56'.$task, 1);
file_put_contents("$work/$task.result", $result['state']);
