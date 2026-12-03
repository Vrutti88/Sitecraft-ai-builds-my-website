<?php

use App\Http\Controllers\PublicSiteController;
use Illuminate\Support\Facades\Route;

Route::get('/', function () {
    return response()->json([
        'app' => config('app.name'),
        'api' => url('/api/health'),
    ]);
});

Route::get('/site/{slug}', [PublicSiteController::class, 'show'])->name('public.site');
