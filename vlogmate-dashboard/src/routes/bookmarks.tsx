// Bring in the routing tool so the app knows this file is a page.
import { createFileRoute } from "@tanstack/react-router";
// Bring in React tools to give this page memory (useState) and the ability to run code on load (useEffect).
import { useEffect, useState } from "react";
// Bring in your custom API function and the blueprint for what a Post looks like.
import { getBookmarkedPosts, Post } from "@/lib/api/posts";
// Bring in your shared visual card component.
import { PostCard } from "@/components/PostCard";
// Bring in the bookmark icon graphic.
import { Bookmark } from "lucide-react";
//loading effect
import { PostCardSkeleton } from "@/components/ui/skeleton";

// Tell the router that when the user goes to "/bookmarks", it should load this specific page.
export const Route = createFileRoute("/bookmarks")({
  component: BookmarksPage,
});

function BookmarksPage() {
  // Create an empty list in memory to hold the posts once they arrive from the database.
  const [posts, setPosts] = useState<Post[]>([]);
  // Create a switch to remember if the page is currently waiting for data. It starts as true.
  const [loading, setLoading] = useState(true);
  // Create a place to store an error message if something breaks.
  const [error, setError] = useState<string | null>(null);

  // Run this block of code exactly once when the page first loads.
  useEffect(() => {
    // Create a background task to go get the data.
    const fetchBookmarks = async () => {
      try {
        // Pause here and wait for Laravel to send the saved posts.
        const fetchedData = await getBookmarkedPosts();

        // BUG FIX: Look at every post Laravel sent and force the is_bookmarked setting to true.
        // We do this because we know everything on this specific page is a saved bookmark.
        const fixedData = fetchedData.map((post) => ({ ...post, is_bookmarked: true }));

        // Save the fixed data into the page's memory so it can be drawn on the screen.
        setPosts(fixedData);
      } catch (err: unknown) {
        // If the network fails or Laravel crashes, catch the problem and save the error message.
        if (err instanceof Error) {
          setError(err.message);
        } else {
          setError("Failed to load bookmarks");
        }
      } finally {
        // Whether the data loaded successfully or failed, turn off the loading switch.
        setLoading(false);
      }
    };

    // Actually trigger the background task we just created.
    fetchBookmarks();
  }, []);

  // Walkie-Talkie 1: If a user clicks like or dislike inside the PostCard,
  // update the numbers in the master list here without asking the database again.
  const handlePostUpdate = (postId: number, newLikes: number, newDislikes: number) => {
    setPosts((currentPosts) =>
      currentPosts.map((post) => {
        if (post.id === postId) {
          return { ...post, likes_count: newLikes, dislikes_count: newDislikes };
        }
        return post;
      }),
    );
  };

  // Walkie-Talkie 2: If the user clicks the bookmark button to unsave a post,
  // find that specific post in the master list and immediately delete it from the screen.
  const handleRemoveBookmark = (postId: number) => {
    setPosts((currentPosts) => currentPosts.filter((p) => p.id !== postId));
  };

// If the loading switch is still true, draw the skeleton UI
  if (loading) {
    return (
      <div className="p-4 sm:p-8 bg-background min-h-screen">
        <div className="max-w-2xl mx-auto">
          <h1 className="text-3xl font-bold mb-2 text-center text-foreground">Your Bookmarks</h1>
          <p className="text-center text-muted-foreground mb-8">Posts you've saved for later.</p>
          {/* Draw 3 skeletons to simulate a loading list */}
          <div className="space-y-8">
            {[1, 2, 3].map((n) => (
              <PostCardSkeleton key={n} />
            ))}
          </div>
        </div>
      </div>
    );
  }
  // If an error was caught earlier, stop drawing the page and show the red error text.
  if (error)
    return <div className="text-center p-8 text-destructive font-bold">Error: {error}</div>;

  // This is the HTML-like code that draws the actual interface if loading is done and there are no errors.
  return (
    // Set up the background color and spacing for the whole page.
    <div className="p-4 sm:p-8 bg-background min-h-screen">
      <div className="max-w-2xl mx-auto">
        <h1 className="text-3xl font-bold mb-2 text-center text-foreground">Your Bookmarks</h1>
        <p className="text-center text-muted-foreground mb-8">Posts you've saved for later.</p>

        {/* Check if the posts list is completely empty. */}
        {posts.length === 0 ? (
          // IF EMPTY: Draw a large gray box with a bookmark icon and text.
          <div className="text-center p-12 bg-card rounded-2xl border border-border shadow-sm animate-in fade-in zoom-in-95">
            <Bookmark size={48} className="mx-auto text-muted-foreground/30 mb-4" />
            <p className="text-muted-foreground font-medium">
              You haven't bookmarked any posts yet.
            </p>
          </div>
        ) : (
          // IF NOT EMPTY: Draw a container and loop through the list of posts.
          <div className="space-y-8">
            {posts.map((post) => (
              // For every single post, wrap it in an animation so it slides up smoothly.
              <div key={post.id} className="animate-in fade-in slide-in-from-bottom-4">
                {/* Draw the shared PostCard and hand it the data and the two walkie-talkie functions. */}
                <PostCard
                  post={post}
                  onUpdate={handlePostUpdate}
                  onUnbookmark={handleRemoveBookmark}
                />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
