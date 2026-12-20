<?php
declare(strict_types=1);

// Reproduce BFA-002 with two sessions and explicit barriers. Each statement autocommits.
$password = getenv('LAB_PASSWORD') ?: throw new RuntimeException('Use the disposable Compose lab.');
foreach (['mysql' => 33941, 'pgsql' => 54941] as $driver => $port) {
    $dsn = "$driver:host=127.0.0.1;port=$port;dbname=mastery_lab";
    $open = fn() => new PDO($dsn, 'learner', $password, [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_EMULATE_PREPARES => false,
    ]);
    [$a, $b] = [$open(), $open()];
    $table = 'counter_'.bin2hex(random_bytes(6));
    $a->exec("CREATE TABLE $table (id INT PRIMARY KEY, units INT NOT NULL)");
    try {
        $a->exec("INSERT INTO $table VALUES (1,100)");
        $read = fn(PDO $db) => (int) $db->query("SELECT units FROM $table WHERE id=1")->fetchColumn();
        foreach ([false, true] as $relative) {
            $a->exec("UPDATE $table SET units=100 WHERE id=1");
            $left = $read($a);
            $right = $read($b);
            foreach ([[$a, $left, 7], [$b, $right, 11]] as [$db, $snapshot, $delta]) {
                $expression = $relative ? 'units + ?' : '?';
                $statement = $db->prepare("UPDATE $table SET units=$expression WHERE id=1");
                $statement->execute([$relative ? $delta : $snapshot + $delta]);
                if ($statement->rowCount() !== 1) throw new RuntimeException('Expected one matched change');
            }
            $actual = $read($a);
            $holds = $actual === 118;
            echo json_encode(['driver'=>$driver, 'relative'=>$relative, 'reads'=>[$left,$right],
                'actual'=>$actual, 'expected'=>118, 'holds'=>$holds], JSON_THROW_ON_ERROR)."\n";
            if ($left !== 100 || $right !== 100 || $holds !== $relative || (!$relative && $actual !== 111)) {
                throw new RuntimeException('Unexpected BFA-002 observation');
            }
        }
        echo json_encode($a->query("EXPLAIN SELECT units FROM $table WHERE id=1")->fetchAll(PDO::FETCH_ASSOC))."\n";
    } finally {
        $a->exec("DROP TABLE $table");
    }
}
