<?php
declare(strict_types=1);

namespace App\Jobs;

use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Support\Facades\DB;

final class RecordReceipt implements ShouldQueue
{
    public function __construct(public string $operation, public int $units) {}

    public function handle(): void
    {
        // A duplicate success must preserve the original business result.
        DB::table('lab_receipts')->upsert(
            [['operation' => $this->operation, 'units' => $this->units]],
            ['operation'], ['operation']
        );
        $stored = DB::table('lab_receipts')->where('operation', $this->operation)->value('units');
        if ((int) $stored !== $this->units) {
            throw new \LogicException('Conflicting payload for the same operation');
        }
    }
}
