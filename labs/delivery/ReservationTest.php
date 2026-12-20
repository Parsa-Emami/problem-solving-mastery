<?php
namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ReservationTest extends TestCase
{
    use RefreshDatabase;

    public function test_member_scope_retry_and_conflict(): void
    {
        $body = ['units'=>2, 'operation'=>'b7405d3a-49cf-4c32-b356-b6bfc5568861'];
        $url = '/reservations';
        $this->postJson($url, $body)->assertForbidden();
        $this->withSession(['member'=>'a']);
        $id = $this->postJson($url, $body)->assertCreated()->json('id');
        $this->postJson($url, $body)->assertOk()->assertJsonPath('id',$id);
        $this->postJson($url, ['units'=>3] + $body)->assertConflict();
        $this->getJson("$url/$id")->assertExactJson(['id'=>$id,'units'=>2]);
        foreach (['b','c'] as $other) {
            $this->withSession(['member'=>$other])->getJson("$url/$id")->assertNotFound();
        }
        $this->assertDatabaseCount('reservations', 1);
        $this->withSession(['member'=>'b'])->postJson($url, $body)->assertCreated();
        $this->assertDatabaseCount('reservations', 2);
    }

    public function test_worker_rechecks_membership_and_survives_duplicate_delivery(): void
    {
        $body = ['units'=>2, 'operation'=>'b7405d3a-49cf-4c32-b356-b6bfc5568861'];
        $this->withSession(['member'=>'a']);
        $id = $this->postJson('/reservations', $body)->assertCreated()->json('id');
        $this->postJson('/reservations', $body)->assertOk();
        $this->assertDatabaseCount('reservation_outbox', 1);
        $worker = new \App\Actions\DeliverReservation();
        $allow = fn($tenant, $owner) => $tenant === 'red' && $owner === '7';
        $this->assertSame('denied', $worker->handle($id, 'blue', fn() => true));
        $this->assertSame('denied', $worker->handle($id, 'red', fn() => false));
        $this->assertDatabaseCount('local_receipts', 0);
        $this->assertSame('delivered', $worker->handle($id, 'red', $allow));
        $this->assertSame('replayed', $worker->handle($id, 'red', $allow));
        $this->assertDatabaseCount('local_receipts', 1);
    }

    public function test_last_seat_replay_order_and_isolated_capacity(): void
    {
        $body = ['operation'=>'b7405d3a-49cf-4c32-b356-b6bfc5568861','units'=>5];
        $url = '/reservations';
        $this->withSession(['member'=>'a']);
        $first = $this->postJson($url, $body)->assertCreated()->json();
        $this->postJson($url, $body)->assertOk()->assertExactJson($first);
        $this->postJson($url, ['units'=>4] + $body)->assertConflict()->assertJsonPath('code','CHANGED_INTENT');
        $this->withSession(['member'=>'c'])->postJson($url, $body)->assertConflict()->assertJsonPath('code','NO_CAPACITY');
        $this->assertDatabaseCount('reservations', 1);
        $this->assertDatabaseCount('reservation_outbox', 1);
        $this->assertDatabaseHas('seat_pools', ['tenant'=>'red', 'remaining'=>0]);
        $this->assertDatabaseHas('seat_pools', ['tenant'=>'blue', 'remaining'=>5]);
        $this->withSession(['member'=>'b'])->postJson($url, $body)->assertCreated();
    }

    public function test_input_fails_before_mutation(): void
    {
        $this->withSession(['member'=>'a']);
        $valid = ['operation'=>'b7405d3a-49cf-4c32-b356-b6bfc5568861','units'=>1];
        foreach ([['tenant'=>'red'],['units'=>0],['units'=>6],['units'=>'2'],['operation'=>'bad']] as $change) {
            $this->postJson('/reservations', $change + $valid)->assertStatus(422);
        }
        $this->assertDatabaseCount('reservations', 0);
    }
}
