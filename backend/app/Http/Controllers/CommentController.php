<?php

namespace App\Http\Controllers;

use App\Models\Comment;
use Illuminate\Http\Request;

class CommentController extends Controller
{
    //
    public function store(Request $request, $postId)
    {
        $userId = $request->user()->id;

        // 1. Enforce the Business Rule: Check if they already commented
        $hasCommented = Comment::where('user_id', $userId)
                               ->where('post_id', $postId)
                               ->exists();

        if ($hasCommented) {
            // Kick them back with a 400 Bad Request error
            return response()->json([
                'message' => 'You have already commented on this post.'
            ], 400);
        }

        // 2. Validate the incoming text to make sure it's not empty
        $request->validate([
            'body' => 'required|string|max:1000'
        ]);

        // 3. Save the comment
        $comment = Comment::create([
            'user_id' => $userId,
            'post_id' => $postId,
            'body' => $request->body
        ]);

        // 👇 ADD THIS MAGIC LINE 👇
        // Tell Laravel to fetch the User's name before sending the package back!
        $comment->load('user');
        $comment->upvotes = 0;
        $comment->downvotes = 0;

        return response()->json([
            'message' => 'Comment posted successfully!',
            'comment' => $comment
        ], 201);// 201 Created status code
    }

  // Make sure to add (Request $request) here so we know who is asking!
    public function index(Request $request, $postId)
    {
        $userId = $request->user()->id;

        $comments = Comment::with('user')
            ->withCount([
                'votes as upvotes' => function ($query) { $query->where('type', 'up'); },
                'votes as downvotes' => function ($query) { $query->where('type', 'down'); }
            ])
            ->where('post_id', $postId)
            ->latest()
            ->get();

        // THE FIX: Check what the current user voted and attach it to the JSON
        $comments->each(function($comment) use ($userId) {
            $userVote = \App\Models\CommentVote::where('comment_id', $comment->id)
                                               ->where('user_id', $userId)
                                               ->first();

            $comment->user_vote = $userVote ? $userVote->type : null;
        });

        return response()->json(['data' => $comments], 200);
    }

    public function vote(Request $request, $commentId)
    {
        $request->validate(['type' => 'required|in:up,down']);
        $userId = $request->user()->id;

        // 1. Check if they already voted on this comment
        $existingVote = \App\Models\CommentVote::where('user_id', $userId)
                                               ->where('comment_id', $commentId)
                                               ->first();

        // 2. THE FIX: If they click the exact same button, UNDO the vote!
        if ($existingVote && $existingVote->type === $request->type) {
            $existingVote->delete();
            return response()->json(['message' => 'Vote removed successfully!'], 200);
        }

        // 3. Otherwise, create the new vote (or update 'up' to 'down')
        \App\Models\CommentVote::updateOrCreate(
            ['user_id' => $userId, 'comment_id' => $commentId],
            ['type' => $request->type]
        );

        return response()->json(['message' => 'Vote cast successfully!'], 200);
    }

public function update(Request $request, $id)
    {
        $comment = \App\Models\Comment::findOrFail($id);

        // 👇 THE FIX: Add (int) to force both to be numbers! 👇
        if ((int) $comment->user_id !== (int) $request->user()->id) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        $request->validate(['body' => 'required|string|max:1000']);
        $comment->update(['body' => $request->body]);

        return response()->json($comment, 200);
    }

    public function destroy(Request $request, $id)
    {
        $comment = \App\Models\Comment::findOrFail($id);

        // 👇 THE FIX: Add (int) here too! 👇
        if ((int) $comment->user_id !== (int) $request->user()->id) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        \App\Models\CommentVote::where('comment_id', $id)->delete();
        $comment->delete();

        return response()->json(['message' => 'Comment deleted successfully'], 200);
    }
}
