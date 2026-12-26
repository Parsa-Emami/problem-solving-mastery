<?php
declare(strict_types=1);

use App\Jobs\RecordReceipt;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schema;
use Illuminate\Database\Schema\Blueprint;

Artisan::command('lab:prepare', function () {
    Schema::create('lab_receipts', function (Blueprint $table) {
        $table->string('operation', 64)->primary();
        $table->integer('units');
    });
});

Artisan::command('lab:enqueue', function () {
    dispatch(new RecordReceipt('demo-operation', 3));
});
