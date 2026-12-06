<?php
declare(strict_types=1);

// In-memory fixture for Laravel-compatible response semantics.
function submitScore(array &$events, string $key, int $points): array
{
    if (array_key_exists($key, $events)) {
        if ($events[$key] !== $points) {
            return [409, 'Original key fingerprint does not match'];
        }
        return [201, $events[$key]];
    }

    $events[$key] = $points;
    return [201, $points];
}

$events = [];
$cases = [
    ['round-7-ada', 17, [201, 17]],
    ['round-7-ada', 17, [201, 17]],
    ['round-7-ada', 18, [409, 'Original key fingerprint does not match']],
    ['round-7-pat', 22, [201, 22]],
];

foreach ($cases as [$key, $points, $expected]) {
    if (submitScore($events, $key, $points) !== $expected) {
        throw new RuntimeException("Unexpected replay result for $key");
    }
}

if (count($events) !== 2 || array_sum($events) !== 39) {
    throw new RuntimeException('A retry changed settlement.');
}

echo "Verified four synthetic requests and two committed scores.\n";
