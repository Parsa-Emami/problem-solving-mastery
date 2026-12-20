<?php
declare(strict_types=1);

namespace App\Actions;

use Illuminate\Support\Facades\DB;

// Only the trusted HTTP adapter supplies the scope. One pool per synthetic tenant.
final class ReserveSeats
{
    public function handle(array $scope, string $operation, int $units): array
    {
        if ($units < 1 || $units > 5) throw new \InvalidArgumentException('Invalid units');
        return DB::transaction(function () use ($scope, $operation, $units) {
            $pool = DB::table('seat_pools')->where('tenant', $scope['tenant']);
            $current = $pool->lockForUpdate()->first();
            if (!$current) throw new \RuntimeException('Unconfigured pool');

            // Serialize all writers for this pool. Resolve replays even when no seats remain.
            $key = ['tenant'=>$scope['tenant'], 'owner'=>$scope['owner'], 'operation'=>strtolower($operation)];
            $old = DB::table('reservations')->where($key)->lockForUpdate()->first(['id','units']);
            if ($old) {
                return (int) $old->units === $units
                    ? ['state'=>'replay', 'receipt'=>(array) $old]
                    : ['state'=>'conflict'];
            }
            if ($current->remaining < $units) return ['state'=>'capacity'];

            $pool->decrement('remaining', $units);
            $id = DB::table('reservations')->insertGetId($key + ['units'=>$units]);
            DB::table('reservation_outbox')->insert([
                'tenant'=>$key['tenant'], 'owner'=>$key['owner'], 'reservation_id'=>$id,
            ]);
            return ['state'=>'created', 'receipt'=>['id'=>$id, 'units'=>$units]];
        }, 2);
    }
}
