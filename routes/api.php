<?php

use App\Http\Controllers\Api\AuthApiController;
use App\Http\Controllers\Api\HarvestApiController;
use Illuminate\Support\Facades\Route;

Route::post('/auth/register', [AuthApiController::class, 'register']);
Route::post('/auth/login', [AuthApiController::class, 'login']);

Route::get('/harvests', [HarvestApiController::class, 'index']);
Route::get('/harvests/{id}', [HarvestApiController::class, 'show']);
Route::get('/harvests/{id}/file', [HarvestApiController::class, 'file']);

Route::middleware('auth:sanctum')->group(function () {
    Route::get('/auth/me', [AuthApiController::class, 'me']);
    Route::post('/auth/logout', [AuthApiController::class, 'logout']);

    Route::post('/harvests', [HarvestApiController::class, 'store']);
    Route::match(['put', 'patch'], '/harvests/{id}', [HarvestApiController::class, 'update']);
    Route::delete('/harvests/{id}', [HarvestApiController::class, 'destroy']);
});
