import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState, useCallback } from "react";
import { getPosts, Post } from "@/lib/api/posts";
import { PostCard } from "@/components/PostCard";
import { PostCardSkeleton } from "@/components/ui/skeleton";
import { ErrorMessage } from "@/components/ui/errorMessage";
import { ChevronLeft, ChevronRight } from "lucide-react"; // 👈 For pagination buttons

export const Route = createFileRoute("/feed")({
  component: FeedPage,
});

function FeedPage() {
  return (
    <div className="p-4 sm:p-8 bg-background min-h-screen">
      <h1 className="text-3xl font-bold mb-6 text-center">Your Feed</h1>
      <PostFeed />
    </div>
  );
}

function PostFeed() {
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // --- NEW: Pagination & Server-Side Sorting States ---
  const [sortBy, setSortBy] = useState<"recent" | "liked">("recent"); // Removed 'disliked'!
  const [page, setPage] = useState(1);
  const [hasNextPage, setHasNextPage] = useState(false);

  // Fetch data whenever the page or sort method changes!
  useEffect(() => {
    const fetchRealPosts = async () => {
      setLoading(true);
      try {
        // We pass the current page and sort type to our API
        const paginatedData = await getPosts(page, sortBy);
        setPosts(paginatedData.data);
        setHasNextPage(paginatedData.next_page_url !== null);
      } catch (err: unknown) {
        if (err instanceof Error) {
          setError(err.message);
        } else {
          setError("An unexpected error occurred");
        }
      } finally {
        setLoading(false);
      }
    };

    fetchRealPosts();
  }, [page, sortBy]); // 👈 Re-runs automatically when these change

  // If the user changes the sort method, immediately kick them back to page 1
  const handleSortChange = (newSort: "recent" | "liked") => {
    setSortBy(newSort);
    setPage(1);
  };

  const handlePostUpdate = useCallback((postId: number, newLikes: number, newDislikes: number) => {
    setPosts((currentPosts) =>
      currentPosts.map((post) => {
        if (post.id === postId) {
          return { ...post, likes_count: newLikes, dislikes_count: newDislikes };
        }
        return post;
      }),
    );
  }, []);

  if (error) {
    const is404 = error.includes("404");
    const statusCodeMatch = error.match(/\b([45]\d{2})\b/);
    const dynamicCode = statusCodeMatch ? parseInt(statusCodeMatch[0], 10) : 500;

    return (
      <ErrorMessage
        code={dynamicCode}
        title={is404 ? "Feed Not Found" : "Server Disconnected"}
        message={`We couldn't load your feed. The server said: "${error}". Let's try restarting it!`}
      />
    );
  }

  return (
    <div className="space-y-8 max-w-5xl mx-auto">
      {/* THE ACTION BAR */}
      <div className="flex items-center justify-between bg-card p-4 rounded-2xl border border-border shadow-sm">
        <span className="text-sm font-semibold text-muted-foreground flex items-center gap-2">
          Sort Feed By:
        </span>
        <select
          value={sortBy}
          onChange={(e) => handleSortChange(e.target.value as "recent" | "liked")}
          className="bg-muted text-foreground text-sm rounded-lg px-3 py-1.5 border-none focus:ring-2 focus:ring-primary outline-none cursor-pointer font-medium"
        >
          <option value="recent">Most Recent</option>
          <option value="liked">Top Liked</option>
        </select>
      </div>

      {/* THE POST GRID */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* 👇 SKELETONS WHILE LOADING */}
        {loading && posts.length === 0 ? (
          <>
            <PostCardSkeleton />
            <PostCardSkeleton />
            <PostCardSkeleton />
            <PostCardSkeleton />
          </>
        ) : posts.length === 0 ? (
          <div className="col-span-full text-center p-8 text-muted-foreground">No posts found.</div>
        ) : (
          posts.map((post) => <PostCard key={post.id} post={post} onUpdate={handlePostUpdate} />)
        )}
      </div>

      {/* PAGINATION CONTROLS */}
      <div className="flex items-center justify-center gap-4 mt-8 pb-8">
        <button
          onClick={() => setPage(page - 1)}
          disabled={page === 1 || loading}
          className="flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-secondary text-secondary-foreground hover:bg-secondary/80 disabled:opacity-50 disabled:cursor-not-allowed font-semibold transition-all"
        >
          <ChevronLeft size={18} /> Prev
        </button>

        <span className="text-sm font-medium text-muted-foreground"> Page {page} </span>
        <button
          onClick={() => setPage(page + 1)}
          disabled={!hasNextPage || loading}
          className="flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-secondary text-secondary-foreground hover:bg-secondary/80 disabled:opacity-50 disabled:cursor-not-allowed font-semibold transition-all"
        >
          {loading ? "Loading..." : "Next"} <ChevronRight size={18} />
        </button>
      </div>
    </div>
  );
}
