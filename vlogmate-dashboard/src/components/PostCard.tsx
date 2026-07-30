import { Link } from "@tanstack/react-router";
import { useEffect, useState, memo } from "react";
import {
  Post,
  toggleLike,
  toggleDislike,
  addComment,
  getComments,
  PostComment,
  voteComment,
  deleteComment,
  updateComment,
  toggleBookmark,
} from "@/lib/api/posts";
import {
  Heart,
  ThumbsDown,
  MessageCircle,
  Bookmark,
  ArrowBigUp,
  ArrowBigDown,
  Edit2,
  Trash2,
} from "lucide-react";
import { useAuth } from "@/lib/auth-context";

// 👇 THE FIX: Wrap the entire component function in memo()
export const PostCard = memo(function PostCard({
  post,
  onUpdate,
  onUnbookmark,
}: {
  post: Post;
  onUpdate?: (postId: number, newLikes: number, newDislikes: number) => void;
  onUnbookmark?: (postId: number) => void;
}) {
  const [isLiked, setIsLiked] = useState(post.is_liked || false);
  const [isDisliked, setIsDisliked] = useState(post.is_disliked || false);
  const [likesCount, setLikesCount] = useState(post.likes_count || 0);
  const [dislikesCount, setDislikesCount] = useState(post.dislikes_count || 0);
  const [isBookmarked, setIsBookmarked] = useState(post.is_bookmarked || false);
  const [showComments, setShowComments] = useState(false);

  const handleBookmark = async () => {
    const previousState = isBookmarked;
    const newState = !isBookmarked;

    setIsBookmarked(newState);

    if (newState === false && onUnbookmark) {
      setTimeout(() => {
        onUnbookmark(post.id);
      }, 300);
    }
    try {
      await toggleBookmark(post.id);
    } catch (error) {
      setIsBookmarked(previousState);
      console.error("Failed to sync bookmark");
    }
  };

  const handleLike = async () => {
    const previousLike = isLiked;
    const previousDislike = isDisliked;
    const prevLikesCount = likesCount;
    const prevDislikesCount = dislikesCount;

    const newIsLiked = !isLiked;
    const newLikesCount = isLiked ? likesCount - 1 : likesCount + 1;
    let newIsDisliked = isDisliked;
    let newDislikesCount = dislikesCount;

    if (!isLiked && isDisliked) {
      newIsDisliked = false;
      newDislikesCount = dislikesCount - 1;
    }

    setIsLiked(newIsLiked);
    setLikesCount(newLikesCount);
    setIsDisliked(newIsDisliked);
    setDislikesCount(newDislikesCount);

    if (onUpdate) onUpdate(post.id, newLikesCount, newDislikesCount);

    try {
      await toggleLike(post.id);
    } catch (error) {
      setIsLiked(previousLike);
      setIsDisliked(previousDislike);
      setLikesCount(prevLikesCount);
      setDislikesCount(prevDislikesCount);
      if (onUpdate) onUpdate(post.id, prevLikesCount, prevDislikesCount);
    }
  };

  const handleDislike = async () => {
    const previousLike = isLiked;
    const previousDislike = isDisliked;
    const prevLikesCount = likesCount;
    const prevDislikesCount = dislikesCount;

    const newIsDisliked = !isDisliked;
    const newDislikesCount = isDisliked ? dislikesCount - 1 : dislikesCount + 1;
    let newIsLiked = isLiked;
    let newLikesCount = likesCount;

    if (!isDisliked && isLiked) {
      newIsLiked = false;
      newLikesCount = likesCount - 1;
    }

    setIsDisliked(newIsDisliked);
    setDislikesCount(newDislikesCount);
    setIsLiked(newIsLiked);
    setLikesCount(newLikesCount);

    if (onUpdate) onUpdate(post.id, newLikesCount, newDislikesCount);

    try {
      await toggleDislike(post.id);
    } catch (error) {
      setIsLiked(previousLike);
      setIsDisliked(previousDislike);
      setLikesCount(prevLikesCount);
      setDislikesCount(prevDislikesCount);
      if (onUpdate) onUpdate(post.id, prevLikesCount, prevDislikesCount);
    }
  };

  return (
    <div className="rounded-2xl border border-border bg-card overflow-hidden shadow-sm hover:shadow-md transition-shadow flex flex-col">
      <Link to="/post/$postId" params={{ postId: post.id.toString() }} className="block group">
        <div className="h-48 sm:h-52 w-full bg-muted overflow-hidden">
          {post.thumbnail_path ? (
            <img
              src={`http://localhost/storage/${post.thumbnail_path}`}
              alt={post.title}
              loading="lazy" // 👈 THE FIX: Lazy load images
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-muted-foreground bg-secondary/20">
              No Image Available
            </div>
          )}
        </div>
        <div className="p-6 pb-4">
          <h2 className="text-2xl font-bold mb-2 text-foreground">{post.title}</h2>
          {post.body && (
            <div>
              <p className="text-muted-foreground text-sm line-clamp-3">{post.body}</p>
              <span className="text-primary text-sm font-semibold mt-2 inline-block hover:underline">
                Read more...
              </span>
            </div>
          )}
        </div>
      </Link>

      <div className="px-6 py-4 border-t border-border mt-auto flex items-center justify-between text-muted-foreground bg-muted/5">
        <div className="flex gap-6">
          <button
            onClick={handleLike}
            className={`flex items-center gap-2 transition-colors ${isLiked ? "text-red-500" : "hover:text-red-500"}`}
          >
            <Heart size={20} fill={isLiked ? "currentColor" : "none"} />
            <span className="text-sm font-medium">Like {likesCount > 0 && `(${likesCount})`}</span>
          </button>

          <button
            onClick={handleDislike}
            className={`flex items-center gap-2 transition-colors ${isDisliked ? "text-blue-500" : "hover:text-blue-500"}`}
          >
            <ThumbsDown size={20} fill={isDisliked ? "currentColor" : "none"} />
            {dislikesCount > 0 && <span className="text-sm font-medium">{dislikesCount}</span>}
          </button>

          <button
            onClick={() => setShowComments(!showComments)}
            className={`flex items-center gap-2 transition-colors ${showComments ? "text-primary" : "hover:text-primary"}`}
          >
            <MessageCircle size={20} fill={showComments ? "currentColor" : "none"} />
            <span className="text-sm font-medium">Comment</span>
          </button>
        </div>

        <button
          onClick={handleBookmark}
          className={`flex items-center gap-2 transition-colors ${isBookmarked ? "text-primary" : "hover:text-primary"}`}
        >
          <Bookmark size={20} fill={isBookmarked ? "currentColor" : "none"} />
        </button>
      </div>

      {showComments && <CommentSection postId={post.id} />}
    </div>
  );
}); // 👈 Close the memo wrap here!

// --- THE COMMENT SECTION COMPONENT ---
function CommentSection({ postId }: { postId: number }) {
  const { user } = useAuth();
  const [comments, setComments] = useState<PostComment[]>([]);
  const [loading, setLoading] = useState(true);
  const [commentText, setCommentText] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [editingCommentId, setEditingCommentId] = useState<number | null>(null);
  const [editBody, setEditBody] = useState("");
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    getComments(postId)
      .then(setComments)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [postId]);

  const hasCommented = comments?.some((c) => c.user_id === Number(user?.id));

  const sortedComments = [...(comments || [])].sort((a, b) => {
    if (a.user_id === Number(user?.id)) return -1;
    if (b.user_id === Number(user?.id)) return 1;

    const scoreA = a.upvotes - a.downvotes;
    const scoreB = b.upvotes - b.downvotes;
    return scoreB - scoreA;
  });

  const handleAddComment = async () => {
    if (!commentText.trim() || isSubmitting) return;
    setIsSubmitting(true);
    setActionError(null);
    try {
      const newComment = await addComment(postId, commentText);
      setComments([newComment, ...comments]);
      setCommentText("");
    } catch (error) {
      setActionError("Failed to post comment. You might have already commented!");
      setTimeout(() => setActionError(null), 3000);
    } finally {
      setIsSubmitting(false);
    }
  };

  const confirmDelete = async (commentId: number) => {
    setDeletingId(null);
    setActionError(null);
    const previousComments = [...comments];
    setComments(comments.filter((c) => c.id !== commentId));

    try {
      await deleteComment(commentId);
    } catch (error) {
      setComments(previousComments);
      setActionError("Failed to delete comment. Please try again.");
      setTimeout(() => setActionError(null), 3000);
    }
  };

  const startEditing = (comment: PostComment) => {
    setEditingCommentId(comment.id);
    setEditBody(comment.body);
    setDeletingId(null);
  };

  const handleSaveEdit = async (commentId: number) => {
    if (!editBody.trim()) return;
    setActionError(null);
    const previousComments = [...comments];

    setComments(comments.map((c) => (c.id === commentId ? { ...c, body: editBody } : c)));
    setEditingCommentId(null);

    try {
      await updateComment(commentId, editBody);
    } catch (error) {
      setComments(previousComments);
      setEditingCommentId(commentId);
      setActionError("Failed to update comment. Please try again.");
      setTimeout(() => setActionError(null), 3000);
    }
  };

  const handleVote = async (commentId: number, type: "up" | "down") => {
    setComments(
      comments.map((c) => {
        if (c.id !== commentId) return c;

        const isSameVote = c.user_vote === type;
        const newUpvotes = Number(c.upvotes);
        const newDownvotes = Number(c.downvotes);
        let newVoteType: "up" | "down" | null = type;
        let finalUp = newUpvotes;
        let finalDown = newDownvotes;

        if (isSameVote) {
          if (type === "up") finalUp--;
          if (type === "down") finalDown--;
          newVoteType = null;
        } else {
          if (type === "up") {
            finalUp++;
            if (c.user_vote === "down") finalDown--;
          }
          if (type === "down") {
            finalDown++;
            if (c.user_vote === "up") finalUp--;
          }
        }
        return { ...c, upvotes: finalUp, downvotes: finalDown, user_vote: newVoteType };
      }),
    );

    try {
      await voteComment(commentId, type);
    } catch (e) {
      console.error("Vote failed");
      const freshComments = await getComments(postId);
      setComments(freshComments);
    }
  };

  if (loading)
    return (
      <div className="p-4 text-center text-sm text-muted-foreground animate-pulse">
        Loading comments...
      </div>
    );

  return (
    <div className="bg-muted/10 border-t border-border animate-in slide-in-from-top-2">
      {actionError && (
        <div className="bg-destructive/10 text-destructive text-sm font-semibold p-3 text-center border-b border-destructive/20">
          {actionError}
        </div>
      )}
      <div className="max-h-64 overflow-y-auto px-6 py-4 space-y-3">
        {sortedComments.length === 0 ? (
          <p className="text-center text-sm text-muted-foreground">
            No comments yet. Be the first!
          </p>
        ) : (
          sortedComments.map((c) => (
            <div
              key={c.id}
              className={`flex flex-col gap-3 p-4 rounded-xl ${c.user_id === Number(user?.id) ? "bg-primary/5 border border-primary/20" : "bg-background border border-border"}`}
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-sm">{c.user.name}</span>
                    {c.user_id === Number(user?.id) && (
                      <span className="text-[10px] bg-primary/20 text-primary px-2 py-0.5 rounded-full font-bold uppercase tracking-wider">
                        You
                      </span>
                    )}
                  </div>

                  {c.user_id === Number(user?.id) && (
                    <div>
                      {deletingId === c.id ? (
                        <div className="flex items-center gap-2 animate-in fade-in slide-in-from-right-2">
                          <span className="text-xs text-destructive font-semibold">Delete?</span>
                          <button
                            onClick={() => confirmDelete(c.id)}
                            className="bg-destructive text-destructive-foreground px-2 py-1 rounded text-xs font-bold hover:bg-destructive/90 transition-colors"
                          >
                            Yes
                          </button>
                          <button
                            onClick={() => setDeletingId(null)}
                            className="bg-muted text-foreground px-2 py-1 rounded text-xs font-bold hover:bg-muted/80 transition-colors"
                          >
                            No
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-3 text-muted-foreground">
                          <button
                            onClick={() => startEditing(c)}
                            className="hover:text-primary transition-colors"
                          >
                            <Edit2 size={14} />
                          </button>
                          <button
                            onClick={() => setDeletingId(c.id)}
                            className="hover:text-destructive transition-colors"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {editingCommentId === c.id ? (
                  <div className="flex flex-col gap-2 mt-2 animate-in fade-in">
                    <textarea
                      value={editBody}
                      onChange={(e) => setEditBody(e.target.value)}
                      className="w-full text-sm bg-background border border-input rounded-md p-2 focus:ring-2 focus:ring-primary outline-none resize-none"
                      rows={2}
                    />
                    <div className="flex gap-2 justify-end">
                      <button
                        onClick={() => setEditingCommentId(null)}
                        className="text-xs text-muted-foreground hover:underline px-2 py-1"
                      >
                        Cancel
                      </button>
                      <button
                        onClick={() => handleSaveEdit(c.id)}
                        className="text-xs bg-primary text-primary-foreground px-4 py-1.5 rounded-md font-semibold hover:bg-primary/90 transition-colors"
                      >
                        Save
                      </button>
                    </div>
                  </div>
                ) : (
                  <p className="text-sm text-foreground break-words">{c.body}</p>
                )}
              </div>

              <div className="flex items-center justify-start mt-1">
                <div className="flex items-center bg-muted/40 rounded-full p-0.5 border border-border/50">
                  <button
                    onClick={() => handleVote(c.id, "up")}
                    className={`p-1.5 rounded-full transition-colors group ${c.user_vote === "up" ? "text-orange-500 bg-muted" : "hover:bg-muted hover:text-orange-500"}`}
                  >
                    <ArrowBigUp
                      size={18}
                      className={
                        c.user_vote === "up" ? "fill-orange-500" : "group-active:fill-orange-500"
                      }
                    />
                  </button>
                  <span className="text-xs font-bold px-1.5 select-none text-foreground">
                    {c.upvotes - c.downvotes > 999
                      ? ((c.upvotes - c.downvotes) / 1000).toFixed(1) + "k"
                      : c.upvotes - c.downvotes}
                  </span>
                  <button
                    onClick={() => handleVote(c.id, "down")}
                    className={`p-1.5 rounded-full transition-colors group ${c.user_vote === "down" ? "text-blue-500 bg-muted" : "hover:bg-muted hover:text-blue-500"}`}
                  >
                    <ArrowBigDown
                      size={18}
                      className={
                        c.user_vote === "down" ? "fill-blue-500" : "group-active:fill-blue-500"
                      }
                    />
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {!hasCommented && (
        <div className="px-6 py-4 bg-background border-t border-border flex gap-3">
          <input
            type="text"
            placeholder="Write a comment..."
            value={commentText}
            onChange={(e) => setCommentText(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleAddComment()}
            className="flex-1 rounded-full border border-input bg-muted/50 px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
            disabled={isSubmitting}
          />
          <button
            onClick={handleAddComment}
            disabled={!commentText.trim() || isSubmitting}
            className="px-4 py-2 bg-primary text-primary-foreground font-semibold text-sm rounded-full hover:bg-primary/90 transition-colors disabled:opacity-50"
          >
            {isSubmitting ? "..." : "Post"}
          </button>
        </div>
      )}
    </div>
  );
}
