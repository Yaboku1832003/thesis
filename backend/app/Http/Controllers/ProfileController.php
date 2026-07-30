<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Models\Post;
use Illuminate\Support\Facades\Hash; // Required for password updates!
use Illuminate\Support\Facades\Storage;

class ProfileController extends Controller
{
    // 1. GET USER INFO
    public function getProfile(Request $request)
    {
        // Return the user with their total comments and reactions
        $user = $request->user()->loadCount(['comments', 'reactions']);
        return response()->json($user, 200);
    }

    // 2. UPDATE USER INFO
    public function updateProfile(Request $request)
    {
        $user = $request->user();

        // Validate the incoming data
        $validated = $request->validate([
            'name' => 'sometimes|required|string|max:255',
            'email' => 'sometimes|required|email|unique:users,email,' . $user->id,
            'bio' => 'nullable|string|max:1000',
            'current_password' => 'sometimes|required_with:new_password|current_password',
            'new_password' => 'sometimes|required|min:8',
        ]);

        // Update the fields if they were sent in the request
        if ($request->has('name')) $user->name = $validated['name'];
        if ($request->has('email')) $user->email = $validated['email'];
        if ($request->has('bio')) $user->bio = $validated['bio'];

        // Securely hash and save the new password if provided
        if ($request->has('new_password') && $request->filled('new_password')) {
            $user->password = Hash::make($validated['new_password']);
        }

        $user->save();

        return response()->json([
            'message' => 'Profile updated successfully',
            'user' => $user->loadCount(['comments', 'reactions'])
        ], 200);
    }

    // 3. YOUR EXISTING ACTIVITY FEED
    public function getActivityFeed(Request $request)
    {
        $userId = $request->user()->id;

        $posts = Post::with(['user'])
            ->whereHas('reactions', function ($query) use ($userId) {
                $query->where('user_id', $userId)->where('type', 'like');
            })
            ->withCount([
                'reactions as likes_count' => function ($q) { $q->where('type', 'like'); },
                'reactions as dislikes_count' => function ($q) { $q->where('type', 'dislike'); }
            ])
            ->withExists(['bookmarks as is_bookmarked' => function ($query) use ($userId) {
                $query->where('user_id', $userId);
            }])
            ->withExists(['reactions as is_liked' => function ($query) use ($userId) {
                $query->where('user_id', $userId)->where('type', 'like');
            }])
            ->withExists(['reactions as is_disliked' => function ($query) use ($userId) {
                $query->where('user_id', $userId)->where('type', 'dislike');
            }])
            ->latest()
            ->get();

        return response()->json(['data' => $posts], 200);
    }

public function updateImage(Request $request)
{
    $request->validate(['profile_photo' => 'required|image|max:5120']);
    $user = $request->user();

    if ($request->hasFile('profile_photo')) {
        // Delete old
        if ($user->profile_photo_path) {
            Storage::disk('public')->delete($user->profile_photo_path);
        }
        // Save new
        $path = $request->file('profile_photo')->store('profiles', 'public');
        $user->profile_photo_path = $path;
        $user->save();
        return response()->json(['path' => $path], 200);
    }
}
    public function getAvatar($filename)
    {
        // This points exactly to storage/app/public/profiles/
        $path = storage_path('app/public/profiles/' . $filename);

        if (!file_exists($path)) {
            abort(404, 'Image not found.');
        }

        return response()->file($path);
    }
}
