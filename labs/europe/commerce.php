<?php
declare(strict_types=1);

// Loaded in the disposable delivery rehearsal, using its existing test connections.
function checkCommerce(PDO $db, string $driver): void {
    $source = trim(file_get_contents(__DIR__.'/commerce.sql'));
    [$setup,$seed,$audit,$balances] = array_map('trim', explode(';', rtrim($source, ';')));
    $db->exec($setup);
    $db->exec($seed);
    $rows = static fn(string $sql) => array_map(
        static fn(array $r) => implode(',', $r), $db->query($sql)->fetchAll(PDO::FETCH_NUM)
    );
    $expected = ['1,EUR,10,-100','1,EUR,11,-80','1,SEK,12,-30','2,EUR,10,90',
        '2,EUR,11,70','2,SEK,12,30','3,EUR,10,10'];
    if ($rows($audit) !== [] || $rows($balances) !== $expected) {
        throw new RuntimeException('Unexpected currency partition or window order');
    }
    $db->beginTransaction();
    try {
        $db->exec("UPDATE shop_posting SET currency_code='SEK' WHERE operation_id=10 AND line_no=3");
        if ($rows($audit) !== ['10,EUR,-10','10,SEK,10']) {
            throw new RuntimeException('A global sum masked cross-currency drift');
        }
    } finally {
        $db->rollBack();
    }
    if ($rows($audit) !== [] || $rows($balances) !== $expected) {
        throw new RuntimeException('Rollback did not recover the original ledger');
    }
    echo "$driver commerce verified, two currency errors detected and rolled back\n";
}
