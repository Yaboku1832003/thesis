<?php

namespace App\Http\Controllers;

use App\Models\Post;
use Illuminate\Http\Request;
use Illuminate\Routing\Controllers\HasMiddleware;
use Illuminate\Routing\Controllers\Middleware;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Storage;

class PostController extends Controller implements HasMiddleware
{
    // This middleWare makes only authenticated users can make CRUD
    public static function middleware()
    {
        return [
            new Middleware('auth:sanctum', except: ['index', 'show'])
        ];
    }

    /**
     * Display a listing of the resource.
     */
    public function index(Request $request)
    {
        // If the user isn't logged in, $request->user() will be null.
        $userId = $request->user() ? $request->user()->id : null;

        $filter = $request->query('filter', 'published');
        // 1. Grab the sort parameter from the React frontend (defaults to 'recent')
        $sortBy = $request->query('sort', 'recent');

        // 2. Start building the query (Notice we assign it to $postsQuery instead of fetching immediately)
        $postsQuery = \App\Models\Post::with(['user'])
            ->withCount([
                'reactions as likes_count' => function ($q) {
                    $q->where('type', 'like');
                },
                'reactions as dislikes_count' => function ($q) {
                    $q->where('type', 'dislike');
                }
            ]);
        if ($filter !== 'all') {
            $postsQuery->where('status', 'published');
        }

        // 3. Only run these checks if the user is actually logged in
        if ($userId) {
            $postsQuery = $postsQuery
                ->withExists(['bookmarks as is_bookmarked' => function ($query) use ($userId) {
                    $query->where('user_id', $userId);
                }])
                ->withExists(['reactions as is_liked' => function ($query) use ($userId) {
                    $query->where('user_id', $userId)->where('type', 'like');
                }])
                ->withExists(['reactions as is_disliked' => function ($query) use ($userId) {
                    $query->where('user_id', $userId)->where('type', 'dislike');
                }]);
        }

        // 4. The Sorting Engine
        if ($sortBy === 'liked') {
            // Sort by the highest likes first
            $postsQuery->orderByDesc('likes_count');
        } else {
            // Default to most recent
            $postsQuery->latest();
        }

        // 5. The Magic Pagination: Fetch exactly 10 rows and automatically calculate the total pages!
        $paginatedPosts = $postsQuery->simplePaginate(2);

        // 6. Return the paginated object directly (Laravel automatically formats this with data, current_page, etc.)
        return response()->json($paginatedPosts, 200);
    }

    public function bookmarkedPosts(Request $request)
    {
        $userId = $request->user()->id;

        $posts = \App\Models\Post::with(['user'])
            ->where('status', 'published') // 👈 ONLY SHOW PUBLISHED POSTS
            ->whereHas('bookmarks', function ($query) use ($userId) {
                $query->where('user_id', $userId);
            })
            ->withCount([
                'reactions as likes_count' => function ($q) {
                    $q->where('type', 'like');
                },
                'reactions as dislikes_count' => function ($q) {
                    $q->where('type', 'dislike');
                }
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

    /**
     * Store a newly created resource in storage.
     */
    public function store(Request $request)
    {
        // 1. Validate the text AND the files
        $request->validate([
            "title" => "required|string|max:255",
            "body" => "nullable|string", // UI says description is optional
            "main_file" => "nullable|file|mimes:mp4,mov,avi,zip|max:1048576", // Max 50MB
            "thumbnail" => "nullable|image|mimes:jpeg,png,jpg,gif|max:5120",  // Max 5MB
        ]);

        // 2. Upload Main File if it exists
        $mainFilePath = null;
        if ($request->hasFile('main_file')) {
            $mainFilePath = $request->file('main_file')->store('posts/media', 'public');
        }

        // 3. Upload Thumbnail if it exists
        $thumbnailPath = null;
        if ($request->hasFile('thumbnail')) {
            $thumbnailPath = $request->file('thumbnail')->store('posts/thumbnails', 'public');
        }

        // 4. Create the post in the database
        $post = $request->user()->posts()->create([
            'title' => $request->title,
            'body' => $request->body,
            'status' => 'published', // Set to published so it shows up instantly
            'main_file_path' => $mainFilePath,
            'thumbnail_path' => $thumbnailPath,
        ]);

        return response()->json([
            "data" => $post,
            "message" => "Post created successfully."
        ], 201);
    }


    // Display the specified resource.

    public function show(Post $post)
    {
        return $post;
    }

    // Update the specified resource in storage.
    public function update(Request $request, Post $post)
    {
        try {
            Gate::authorize('modify', $post);

            $validated_data = $request->validate([
                "title" => 'sometimes|string|max:255',
                "body" => 'sometimes|string',
                "status" => 'sometimes|in:published,draft',
                "thumbnail" => 'nullable|image|mimes:jpeg,png,jpg,gif|max:5120',
                "main_file" => 'nullable|mimes:mp4,mov,zip,pdf|max:512000'
            ]);

            // Handle Thumbnail
            if ($request->hasFile('thumbnail')) {
                if ($post->thumbnail_path) {
                    Storage::disk('public')->delete($post->thumbnail_path);
                }
                $validated_data['thumbnail_path'] = $request->file('thumbnail')->store('posts/thumbnails', 'public');
            }

            // Handle Main File
            if ($request->hasFile('main_file')) {
                if ($post->main_file_path) {
                    Storage::disk('public')->delete($post->main_file_path);
                }
                $validated_data['main_file_path'] = $request->file('main_file')->store('posts/media', 'public');
            }

            $post->update($validated_data);

            return response()->json([
                "message" => "Post updated successfully",
                "data" => $post
            ], 200);

        } catch (\Illuminate\Validation\ValidationException $e) {
            // If it's a 422 validation error, let Laravel handle it normally so React gets the red borders
            throw $e;
        } catch (\Exception $e) {
            // CATCH 500 ERRORS: Send the exact PHP error directly to the React screen!
            return response()->json([
                "message" => "Server Error: " . $e->getMessage()
            ], 500);
        }
    }
    // Remove the specified resource from storage.
    public function destroy(Post $post)
    {
        Gate::authorize('modify', $post);

        // 1. Delete the Main File
        if ($post->main_file_path) {
            Storage::disk('public')->delete($post->main_file_path);
        }

        // 2. Delete the Thumbnail
        if ($post->thumbnail_path) {
            Storage::disk('public')->delete($post->thumbnail_path);
        }

        // 3. Finally, delete the row
        $post->delete();

        return response()->json(["Message" => "The post and its files were deleted."], 200);
    }
    public function download($id)
    {
        $post = Post::findOrFail($id);

        if (!$post->main_file_path || !Storage::disk('public')->exists($post->main_file_path)) {
            return response()->json(['message' => 'File not found.'], 404);
        }

        $extension = pathinfo($post->main_file_path, PATHINFO_EXTENSION);
        $cleanName = ($post->title ?: 'download') . '.' . $extension;

        return Storage::disk('public')->download($post->main_file_path, $cleanName);
    }
}
