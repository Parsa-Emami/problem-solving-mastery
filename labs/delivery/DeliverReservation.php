<?php
namespace App\Actions;

use Illuminate\Support\Facades\DB;

// A deterministic worker step. The only effect is a private local receipt.
final class DeliverReservation
{
    public function handle(int $id, string $tenant, callable $isMember): string
    {
        return DB::transaction(function () use ($id, $tenant, $isMember) {
            $query = DB::table('reservation_outbox')->where(['reservation_id'=>$id, 'tenant'=>$tenant]);
            $message = $query->lockForUpdate()->first();
            if (!$message || !$isMember($tenant, $message->owner)) return 'denied';
            if ($message->delivered) return 'replayed';
            $row = DB::table('reservations')->where([
                'tenant'=>$tenant, 'owner'=>$message->owner, 'id'=>$id,
            ])->first();
            if (!$row) return 'denied';
            DB::table('local_receipts')->insert(['reservation_id'=>$id, 'tenant'=>$tenant, 'units'=>$row->units]);
            $query->update(['delivered'=>true]);
            return 'delivered';
        }, 2);
    }
}
