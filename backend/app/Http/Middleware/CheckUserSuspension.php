<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;

class CheckUserSuspension
{
    public function handle(Request $request, Closure $next)
    {
        // Use $request->user() to avoid IDE errors!
        $user = $request->user();

        if ($user && $user->suspended_until) {
            // If the current time has passed the suspension date...
            if (now()->greaterThan($user->suspended_until)) {
                // Automatically lift the suspension!
                $user->update(['suspended_until' => null]);
            } else {
                // Still suspended? Block them with a 403 error.
                return response()->json([
                    'message' => 'Account suspended until ' . $user->suspended_until->format('M d, Y H:i')
                ], 403);
            }
        }

        return $next($request);
    }
}
