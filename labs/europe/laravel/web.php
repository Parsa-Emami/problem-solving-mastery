<?php
declare(strict_types=1);

use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Route;

Route::get('/status', function () {
    $receipts = DB::table('lab_receipts');
    return response($receipts->count().'/'.(int) $receipts->sum('units'))
        ->header('Content-Type', 'text/plain');
});
