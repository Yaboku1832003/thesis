<?php

namespace App\Http\Controllers;

use App\Models\Post;
use App\Models\Reaction;
use Illuminate\Http\Request;

class ReactionController extends Controller
{
    //
    public function toggle(Request $request, $postId)
    {
        $userId = $request->user()->id;
        // 1. Validate the request! We ONLY accept 'like' or 'dislike
        $request->validate([
            'type' => 'required|in:like,dislike'
        ]);
        $requestedType = $request->type; // This will be either 'like' or 'dislike
        // 2. Look to see if this user already reacted to this specific post
        $existingReaction = Reaction::where('user_id', $userId)
                                    ->where('post_id', $postId)
                                    ->first();

        if ($existingReaction) {
            if ($existingReaction->type === $requestedType) {
                // SCENARIO A: They clicked the EXACT SAME button.
                // So we remove the reaction completely (Unlike / Undislike)
                $existingReaction->delete();
                return response()->json(['message' => 'Reaction removed']);
            } else {
                // SCENARIO B: They clicked the OPPOSITE button.
                // We update the existing record to the new type.
                $existingReaction->update(['type' => $requestedType]);
                return response()->json(['message' => 'Reaction changed to ' . $requestedType]);
            }
        }

        // 3. If it does NOT exist, they are "liking" it. We create a new record.
        // Even if they try to spam this, our database unique constraint will protect us!
        Reaction::create([
            'user_id' => $userId,
            'post_id' => $postId,
            'type' => $requestedType,
        ]);

        return response()->json(['message' => 'Post liked successfully']);
    }
}
