<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class UserController extends Controller
{
    //
    public function index()
    {
        $users = User::select('id', 'name', 'email', 'bio', 'role', 'profile_photo_path', 'suspended_until', 'created_at')
            // Assuming you have a 'likes' and 'comments' relationship setup on your User model:
            ->withCount(['reactions', 'comments'])
            ->latest()
            ->get();

        // Use each() to safely modify the user objects in the collection
        $users->each(function ($user) {

            // 1. Bulletproof Suspension Check
            $isSuspended = false;
            if ($user->suspended_until) {
                $suspendDate = \Carbon\Carbon::parse($user->suspended_until);
                if (now()->lessThan($suspendDate)) {
                    $isSuspended = true;
                }
            }
            $user->status = $isSuspended ? 'suspended' : 'active';

            // 2. Ultra-Safe Date Format (Prevents "format on string" crashes)
            if ($user->created_at) {
                $user->joined = \Carbon\Carbon::parse($user->created_at)->format('M d, Y');
            } else {
                $user->joined = 'Unknown';
            }
        });

        return response()->json($users, 200);
    }

    public function suspend(Request $request, User $user)
    {
        $request->validate([
            'days' => 'required|integer|min:1'
        ]);

        // Force cast to int to prevent the Carbon string error you saw earlier!
        $days = (int) $request->days;

        //Prevent modifying Super Admins
        if ($user->role === 'super_admin') {
            return response()->json(['message' => 'Action denied. Super Admin accounts cannot be suspended.'], 403);
        }
        $user->update([
            'suspended_until' => now()->addDays($days)
        ]);

        // Instantly log them out by deleting their active Sanctum tokens
        $user->tokens()->delete();

        return response()->json([
            'message' => "User suspended for {$days} days."
        ], 200);
    }

    public function unsuspend(User $user)
    {
        $user->update(['suspended_until' => null]);
        return response()->json(['message' => 'User suspension lifted.'], 200);
    }

    public function destroy(User $user, Request $request)
    {
        //Don't let someone delete a Super Admin
        if ($user->role === 'super_admin') {
            return response()->json(['message' => 'Action denied. Super Admin accounts cannot be deleted.'], 403);
        }
        //Prevent the admin from accidentally deleting their own account
        if ($user->id === $request->user()->id) {
            return response()->json(['message' => 'You cannot delete yourself.'], 403);
        }

        // 2. Clean up the server: Delete their profile picture if they have one
        if ($user->profile_photo_path) {
            Storage::disk('public')->delete($user->profile_photo_path);
        }

        // 3. Delete the user from the database
        $user->delete();

        return response()->json(['message' => 'User permanently deleted.'], 200);
    }

    public function updateRole(Request $request, User $user)
    {
        $request->validate([
            'role' => 'required|string|in:admin,user'
        ]);

        // THE SHIELD: Don't let someone demote a Super Admin
        if ($user->role === 'super_admin') {
            return response()->json(['message' => 'Action denied. Super Admin roles cannot be changed.'], 403);
        }
        // Prevent the admin from accidentally demoting themselves!
        if ($user->id === $request->user()->id && $request->role !== 'admin') {
            return response()->json(['message' => 'You cannot remove your own admin privileges.'], 403);
        }

        $user->update(['role' => $request->role]);

        return response()->json([
            'message' => "User role updated to {$request->role} successfully."
        ], 200);
    }

}
