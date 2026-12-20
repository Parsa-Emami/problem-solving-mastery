<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('seat_pools', function (Blueprint $table) {
            $table->string('tenant', 16)->primary();
            $table->unsignedInteger('remaining');
        });
        \Illuminate\Support\Facades\DB::table('seat_pools')->insert([
            ['tenant'=>'red','remaining'=>5], ['tenant'=>'blue','remaining'=>5],
        ]);
        Schema::create('reservations', function (Blueprint $table) {
            $table->id();
            $table->string('tenant', 16);
            $table->string('owner', 16);
            $table->uuid('operation');
            $table->unsignedInteger('units');
            $table->unique(['tenant', 'owner', 'operation']);
            $table->index(['tenant', 'owner', 'id']);
        });
        Schema::create('reservation_outbox', function (Blueprint $table) {
            $table->unsignedBigInteger('reservation_id')->primary();
            $table->string('tenant', 16);
            $table->string('owner', 16);
            $table->boolean('delivered')->default(false);
        });
        Schema::create('local_receipts', function (Blueprint $table) {
            $table->unsignedBigInteger('reservation_id')->primary();
            $table->string('tenant', 16);
            $table->unsignedInteger('units');
        });
    }
    public function down(): void
    {
        foreach (['local_receipts', 'reservation_outbox', 'reservations', 'seat_pools'] as $name) Schema::dropIfExists($name);
    }
};
