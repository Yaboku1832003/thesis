<?php

namespace App\Http\Controllers;
use App\Models\Bookmark;
use Illuminate\Http\Request;

class BookmarkController extends Controller
{
    //
    public function toggleBookmark(Request $request, $id)
    {
        $userId = $request->user()->id;
        $bookmark = \App\Models\Bookmark::where('user_id', $userId)->where('post_id', $id)->first();

        if ($bookmark) {
            $bookmark->delete();
            return response()->json(['message' => 'Unbookmarked', 'is_bookmarked' => false]);
        } else {
            \App\Models\Bookmark::create(['user_id' => $userId, 'post_id' => $id]);
            return response()->json(['message' => 'Bookmarked', 'is_bookmarked' => true]);
        }
    }

    public function bookmarkedPosts(Request $request)
    {
        $userId = $request->user()->id;

        // Fetch posts that THIS user has bookmarked safely
        $posts = \App\Models\Post::with(['user'])
            ->whereHas('bookmarks', function ($query) use ($userId) {
                $query->where('user_id', $userId);
            })
            ->withCount([
                'reactions as likes_count' => function ($q) { $q->where('type', 'like'); },
                'reactions as dislikes_count' => function ($q) { $q->where('type', 'dislike'); }
            ])
            ->latest()
            ->get();

        return response()->json(['data' => $posts], 200);
    }
}
