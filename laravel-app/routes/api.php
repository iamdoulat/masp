<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\SessionController;

// API Root for connectivity check
Route::get('/', function () {
    return response()->json(['message' => 'MASP API is running']);
})->middleware('throttle:60,1');

// Public extension version check (throttled to 30 req/min)
Route::get('/extensions/latest', [SessionController::class, 'checkExtensionVersion'])
    ->middleware('throttle:30,1');

// Extension Login (throttled to 6 req/min)
Route::post('/auth/login', [AuthController::class, 'login'])
    ->middleware('throttle:6,1');

// Authenticated Extension Routes (Requires Sanctum Auth + Throttling 60 req/min)
Route::middleware(['auth:sanctum', 'throttle:60,1'])->group(function () {
    Route::post('/auth/logout', [AuthController::class, 'logout']);

    // Session Management for Extension
    Route::get('/services', [SessionController::class, 'getServices']);
    Route::post('/sessions/get-session', [SessionController::class, 'getSession']);
    Route::get('/sessions/active', [SessionController::class, 'getActive']);
    Route::post('/sessions/{id}/pulse', [SessionController::class, 'pulse']);
    Route::post('/sessions/{id}/release', [SessionController::class, 'release']);
});
