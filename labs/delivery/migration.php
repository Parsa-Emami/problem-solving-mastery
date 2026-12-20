<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('reservations', function (Blueprint $table) {
            $table->id();
            $table->string('tenant', 16);
            $table->string('owner', 16);
            $table->uuid('operation');
            $table->unsignedInteger('units');
            $table->unique(['tenant', 'owner', 'operation']);
            $table->index(['tenant', 'owner', 'id']);
        });
    }
    public function down(): void { Schema::dropIfExists('reservations'); }
};
