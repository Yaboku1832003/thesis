<?php

use App\Http\Controllers\UserController;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\BookmarkController;
use App\Http\Controllers\CommentController;
use App\Http\Controllers\PostController;
use App\Http\Controllers\ProfileController;
use App\Http\Controllers\ReactionController;
use App\Http\Controllers\ClusterController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
// ADDED: For reading global traffic

Route::get('/analyticTraffic', function () {
    usleep(100000);
    return response()->json(['message' => 'success']);
});

// NEW: Global Cluster Monitoring Endpoint
Route::get('/cluster-status', [ClusterController::class, 'getStatus']);
Route::delete('/cluster-status', [ClusterController::class, 'resetStats']);

Route::post('/register', [AuthController::class, 'register']);
Route::post('/login', [AuthController::class, 'login']);
Route::post('/verify-otp', [AuthController::class, 'verifyOtp']);

Route::get('/profile/avatar/{filename}', [ProfileController::class, 'getAvatar']);

// --- AUTHENTICATED ROUTES (Must be logged in) ---
Route::middleware('auth:sanctum')->group(function () {

    // 1. UNIVERSAL ROUTES (Even suspended users need to do these)
    Route::get('/user', function (Request $request) {
        return $request->user(); // Allows React to get the suspended_until date!
    });
    Route::post('/logout', [AuthController::class, 'logout']);

    // 2. ACTIVE USER ROUTES (Suspended users are blocked from these)
    Route::middleware('check.suspension')->group(function () {

        // Posts Section
        Route::apiResource('posts', PostController::class)->only(['index', 'show']);
        Route::get('/posts/{id}/download', [PostController::class, 'download']);
        Route::post('/posts/{post}/react', [ReactionController::class, 'toggle']);

        // Bookmark Section
        Route::post('/posts/{id}/bookmark', [BookmarkController::class, 'toggleBookmark']);
        Route::get('/bookmarks', [BookmarkController::class, 'bookmarkedPosts']);

        // Comment Section
        Route::post('/posts/{post}/comments', [CommentController::class, 'store']);
        Route::get('/posts/{post}/comments', [CommentController::class, 'index']);
        Route::put('/comments/{id}', [CommentController::class, 'update']);
        Route::delete('/comments/{id}', [CommentController::class, 'destroy']);
        Route::post('/comments/{comment}/vote', [CommentController::class, 'vote']);

        // User Profile
        Route::get('/profile', [ProfileController::class, 'getProfile']);
        Route::put('/profile', [ProfileController::class, 'updateProfile']);
        Route::get('/profile/feed', [ProfileController::class, 'getActivityFeed']);
        Route::post('/profile/image', [ProfileController::class, 'updateImage']);
    });

    // 3. ADMIN-ONLY ROUTES (Protected by your IsAdmin middleware)
    Route::middleware(\App\Http\Middleware\IsAdmin::class)->group(function () {

        // Admin Post Management
        Route::apiResource('posts', PostController::class)->only(['store', 'update', 'destroy']);

        // Admin User Management
        Route::get('/users', [UserController::class, 'index']);
        Route::delete('/users/{user}', [UserController::class, 'destroy']);
        Route::post('/users/{user}/suspend', [UserController::class, 'suspend']);
        Route::post('/users/{user}/unsuspend', [UserController::class, 'unsuspend']);
        Route::put('/users/{user}/role', [UserController::class, 'updateRole']);
    });
});
