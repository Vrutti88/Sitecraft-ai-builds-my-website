<?php

use App\Http\Controllers\Api\ProjectController;
use App\Http\Controllers\Api\VerificationController;
use App\Http\Controllers\Api\WebsiteController;
use Illuminate\Support\Facades\Route;

Route::get('/health', fn () => response()->json(['ok' => true]));

Route::get('/projects', [ProjectController::class, 'index']);
Route::post('/projects', [ProjectController::class, 'store']);
Route::get('/projects/{project}', [ProjectController::class, 'show']);
Route::post('/projects/{project}/assets', [ProjectController::class, 'addAssets']);
Route::patch('/projects/{project}/assets/{asset}', [ProjectController::class, 'updateAsset']);
Route::delete('/projects/{project}/assets/{asset}', [ProjectController::class, 'deleteAsset']);
Route::delete('/projects/{project}', [ProjectController::class, 'destroy']);

Route::post('/projects/{project}/clarifications/resolve', [VerificationController::class, 'resolve']);
Route::post('/projects/{project}/facts', [VerificationController::class, 'storeFact']);
Route::patch('/projects/{project}/facts/{fact}', [VerificationController::class, 'updateFact']);
Route::delete('/projects/{project}/facts/{fact}', [VerificationController::class, 'destroyFact']);
Route::post('/projects/{project}/generate', [VerificationController::class, 'generate']);

Route::patch('/projects/{project}/sections/{section}', [WebsiteController::class, 'updateSection']);
Route::post('/projects/{project}/sections/{section}/regenerate', [WebsiteController::class, 'regenerateSection']);
Route::patch('/projects/{project}/settings', [WebsiteController::class, 'updateSettings']);
Route::post('/projects/{project}/publish', [WebsiteController::class, 'publish']);
