<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
// Admin users management
Route::prefix('admin')->middleware(['auth:sanctum'])->group(function () {
    Route::get('/users', [\App\Http\Controllers\Api\Admin\UserController::class, 'index']);
    Route::patch('/users/{id}', [\App\Http\Controllers\Api\Admin\UserController::class, 'softDelete']);
    Route::delete('/users/{id}', [\App\Http\Controllers\Api\Admin\UserController::class, 'softDelete']);
    Route::patch('/users/{id}/restore', [\App\Http\Controllers\Api\Admin\UserController::class, 'restore']);
    Route::get('/users/roles', [\App\Http\Controllers\Api\Admin\UserController::class, 'roles']);
});
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\PhotoboothController;
use App\Http\Controllers\Api\ProductController;
use App\Http\Controllers\Api\TransactionController;
use App\Http\Controllers\Api\ExpenseController;
use App\Http\Controllers\Api\FileController;
use App\Http\Controllers\Api\ReportController;
use App\Http\Controllers\Api\UserController;
use App\Http\Controllers\Api\TemplateController;
use App\Http\Controllers\Api\EventController;

/*
|--------------------------------------------------------------------------
| API Routes
|--------------------------------------------------------------------------
|
| Here is where you can register API routes for your application. These
| routes are loaded by the RouteServiceProvider and all of them will
| be assigned to the "api" middleware group. Make something great!
|
*/

// Authentication routes (public)
Route::post('register', [AuthController::class, 'register']);
Route::post('login', [AuthController::class, 'login']);
Route::post('logout', [AuthController::class, 'logout'])->middleware('auth:sanctum');
Route::get('user', [AuthController::class, 'me'])->middleware('auth:sanctum');

// Authentication routes (public) - with auth prefix for backward compatibility
Route::prefix('auth')->group(function () {
    Route::post('register', [AuthController::class, 'register']);
    Route::post('login', [AuthController::class, 'login']);
    Route::post('logout', [AuthController::class, 'logout'])->middleware('auth:sanctum');
    Route::get('me', [AuthController::class, 'me'])->middleware('auth:sanctum');
});

// Public file routes (must be before protected routes to avoid parameter conflicts)
Route::get('files/public', [FileController::class, 'publicFiles']);
// Public events endpoint for kiosk/photobooth listing
Route::get('events/public', [EventController::class, 'publicIndex']);
// Public templates list for a given event (no auth required)
Route::get('events/{event}/templates/public', [TemplateController::class, 'publicIndex']);
// Public asset proxy for template files (serves with CORS headers so kiosks can draw into canvas)
Route::get('events/{event}/templates/{template}/asset/{path}', [TemplateController::class, 'asset'])->where('path', '.*');

// Protected routes
Route::middleware('auth:sanctum')->group(function () {
    
    // Routes available to all authenticated users
    Route::get('users/count', [UserController::class, 'count']);
    
    // Admin only routes - Full access
    Route::middleware('role:admin')->group(function () {
        Route::apiResource('users', UserController::class);
        Route::get('reports/system', [ReportController::class, 'systemReport']);
        Route::get('reports/activity-logs', [ReportController::class, 'activityLogs']);
    });

    // Treasurer routes - Sales, Expenses, Reports (Admin + Treasurer)
    Route::middleware('role:admin,treasurer')->group(function () {
        Route::apiResource('products', ProductController::class);
        Route::apiResource('transactions', TransactionController::class);
        Route::get('expenses/categories', [ExpenseController::class, 'categories']);
        Route::apiResource('expenses', ExpenseController::class);
        Route::get('reports/financial', [ReportController::class, 'financial']);
        Route::get('reports/dashboard', [ReportController::class, 'dashboard']);
        Route::get('reports/sales', [ReportController::class, 'salesReport']);
        Route::get('reports/inventory', [ReportController::class, 'inventoryReport']);
        
        // Individual dashboard endpoints
        Route::get('dashboard/revenue', [ReportController::class, 'revenue']);
        Route::get('dashboard/expenses', [ReportController::class, 'expenses']);
        Route::get('dashboard/photos-count', [ReportController::class, 'photosCount']);
    });

    // Secretary routes - Files, Photobooth (Admin + Secretary)
    Route::middleware('role:admin,secretary')->group(function () {
        Route::apiResource('files', FileController::class);
        // Events resource for admin/secretary to create and list events used by frontend
        Route::apiResource('events', EventController::class);
        // Template management for events
        Route::get('events/{event}/templates', [TemplateController::class, 'index']);
        // Throttle template uploads to reduce abuse (6 requests per minute)
        Route::post('events/{event}/templates', [TemplateController::class, 'store'])->middleware('throttle:6,1');
        Route::get('templates/{id}/status', [TemplateController::class, 'status']);
        
        // Photobooth session management
        Route::prefix('photobooth')->group(function () {
            Route::get('sessions', [PhotoboothController::class, 'index']);
            Route::post('sessions', [PhotoboothController::class, 'store']);
            Route::get('sessions/{session}', [PhotoboothController::class, 'show']);
            Route::post('sessions/{session}/complete', [PhotoboothController::class, 'complete']);
            Route::delete('sessions/{session}', [PhotoboothController::class, 'destroy']);
        });
        
        // Alias route for frontend compatibility
        Route::get('photobooth-sessions', [PhotoboothController::class, 'index']);
    });

    // Photobooth upload and photo routes - available to all authenticated users
    Route::group([], function () {
        Route::post('photobooth/sessions/{session}/photos', [PhotoboothController::class, 'uploadPhoto']);
        Route::get('photobooth/sessions/{session}/photos', [PhotoboothController::class, 'getPhotos']);
        Route::delete('photobooth/photos/{photo}', [PhotoboothController::class, 'deletePhoto']);
        Route::post('photobooth/photos/{photo}/favorite', [PhotoboothController::class, 'toggleFavorite']);
        
        // File download (protected)
        Route::get('files/{file}/download', [FileController::class, 'download']);
    });

    // File upload routes with rate limiting
    Route::middleware(['throttle:10,1'])->group(function () {
        Route::post('files', [FileController::class, 'store'])->middleware('role:admin,secretary');
        Route::post('photobooth/sessions/{session}/photos', [PhotoboothController::class, 'uploadPhoto']);
    });
});

// Transactions routes
Route::prefix('transactions')->group(function () {
    Route::get('/', [TransactionController::class, 'index']);
    Route::post('/', [TransactionController::class, 'store']);
});

// Products/Inventory routes
Route::prefix('products')->group(function () {
    Route::get('/', [ProductController::class, 'index']);
    Route::post('/', [ProductController::class, 'store']);
    Route::get('/{id}', [ProductController::class, 'show']);
    Route::put('/{id}', [ProductController::class, 'update']);
    Route::delete('/{id}', [ProductController::class, 'destroy']);
    Route::post('/restock', [ProductController::class, 'restock']);
});

// Inventory routes (alias for products)
Route::prefix('inventory')->group(function () {
    Route::get('/', [ProductController::class, 'index']);
    Route::post('/add', [ProductController::class, 'store']);
    Route::post('/restock', [ProductController::class, 'restock']);
});

// Public routes (no authentication required)
Route::get('health', function () {
    return response()->json(['status' => 'OK', 'timestamp' => now()]);
});
// Public debug routes removed.
