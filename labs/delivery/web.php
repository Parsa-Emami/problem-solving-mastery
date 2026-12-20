<?php
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Route;
use App\Actions\ReserveSeats;

// Local fixture membership. No login provider or client-selected identity.
$labScope = static function (Request $request): array
{
    $members = ['a' => ['tenant'=>'red','owner'=>'7'], 'b' => ['tenant'=>'blue','owner'=>'7'],
        'c' => ['tenant'=>'red','owner'=>'8']];
    return $members[$request->session()->get('member', '')] ?? abort(403);
};

Route::get('/', function (Request $request) {
    $request->session()->put('member', 'a');
    return view('reserve');
});

Route::get('/reservations/{id}', function (Request $request, int $id) use ($labScope) {
    $row = DB::table('reservations')->where($labScope($request))->where('id', $id)->first(['id','units']);
    abort_unless($row, 404);
    return response()->json($row)->header('Cache-Control','no-store');
})->whereNumber('id');

Route::post('/reservations', function (Request $request) use ($labScope) {
    $scope = $labScope($request);
    abort_unless($request->isJson(), 415);
    $body = $request->json()->all();
    abort_if(array_diff(array_keys($body), ['units','operation']) || !is_int($body['units'] ?? null), 422);
    $input = $request->validate(['units'=>'required|integer|between:1,5','operation'=>'required|string|uuid']);
    if (is_file(storage_path('framework/lab-hold'))) {
        Log::warning('lab.reserve.hold', ['status'=>503]);
        return response()->json(['code'=>'HELD'],503);
    }
    $decision = (new ReserveSeats())->handle($scope, $input['operation'], $input['units']);
    return match ($decision['state']) {
        'created' => response()->json($decision['receipt'], 201),
        'replay' => response()->json($decision['receipt']),
        'capacity' => response()->json(['code'=>'NO_CAPACITY'], 409),
        'conflict' => response()->json(['code'=>'CHANGED_INTENT'], 409),
    };
});
