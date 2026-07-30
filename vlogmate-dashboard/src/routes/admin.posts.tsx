import { createFileRoute, Outlet, useLocation, useNavigate, Link } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { Protected } from "@/components/Protected";
import { ManagePostCard } from "@/components/managePostCard";
import { getPosts, Post } from "@/lib/api/posts";
import { ManagePostSkeleton } from "@/components/ui/skeleton";
import { ChevronLeft, ChevronRight, Plus, Loader2, Trash2, X, FileText } from "lucide-react";

export const Route = createFileRoute("/admin/posts")({
  head: () => ({ meta: [{ title: "Manage Posts — Vlogish Admin" }] }),
  component: PostsLayout,
});

function PostsLayout() {
  const pathname = useLocation({ select: (loc) => loc.pathname });
  const isChild = pathname.includes("/new") || pathname.includes("/edit");
  return <Protected adminOnly>{isChild ? <Outlet /> : <ManagePosts />}</Protected>;
}

function ManagePosts() {
  const navigate = useNavigate();
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [hasNextPage, setHasNextPage] = useState(false);

  // Modal State
  const [deleteTarget, setDeleteTarget] = useState<Post | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [confirmText, setConfirmText] = useState("");

  // Clear confirm text when modal opens
  useEffect(() => {
    if (deleteTarget) setConfirmText("");
  }, [deleteTarget]);

  useEffect(() => {
    const fetchAdminPosts = async () => {
      setLoading(true);
      try {
        const { data, next_page_url } = await getPosts(page, "recent", "all");
        setPosts(data);
        setHasNextPage(next_page_url !== null);
      } catch {
        setError("Failed to load posts from the database.");
      } finally {
        setLoading(false);
      }
    };
    fetchAdminPosts();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [page]);

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    const backup = [...posts];
    setPosts(posts.filter((p) => p.id !== deleteTarget.id));
    setDeleteTarget(null);

    try {
      const res = await fetch(`http://localhost/api/posts/${deleteTarget.id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
      });
      if (!res.ok) throw new Error("Server error");
    } catch {
      setPosts(backup);
      alert("Could not delete the post. Please check your connection.");
    } finally {
      setIsDeleting(false);
    }
  };

  const handleChangeStatus = async (post: Post) => {
    const newStatus = post.status === "published" ? "draft" : "published";
    setPosts(posts.map((p) => (p.id === post.id ? { ...p, status: newStatus } : p)));
    try {
      await fetch(`http://localhost/api/posts/${post.id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
        body: JSON.stringify({ title: post.title, body: post.body, status: newStatus }),
      });
    } catch {
      setPosts(posts.map((p) => (p.id === post.id ? { ...p, status: post.status } : p)));
      alert("Failed to update status.");
    }
  };

  if (error) return <div className="p-8 text-center text-destructive font-bold">{error}</div>;

  return (
    <div className="space-y-8 max-w-5xl mx-auto pb-12 p-4 animate-in fade-in duration-500">
      {/* --- MINIMALIST HEADER --- */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-2">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-foreground">Manage Posts</h1>
          <p className="text-muted-foreground text-sm mt-1">Organize and update your content</p>
        </div>
        <Link
          to="/admin/posts/new"
          className="flex items-center justify-center gap-2 px-6 py-2.5 rounded-full font-bold transition-all duration-300 bg-primary text-primary-foreground hover:bg-primary/90 hover:shadow-lg hover:shadow-primary/30 hover:-translate-y-0.5"
        >
          <Plus size={18} strokeWidth={2.5} />
          <span>Create Post</span>
        </Link>
      </div>

      {/* --- UNIFIED POSTS LIST --- */}
      <div className="flex flex-col gap-4">
        {loading ? (
          <>
            <ManagePostSkeleton />
            <ManagePostSkeleton />
            <ManagePostSkeleton />
          </>
        ) : posts.length === 0 ? (
          <div className="p-16 flex flex-col items-center justify-center text-center bg-card rounded-3xl border border-border border-dashed">
            <FileText size={48} className="text-muted-foreground/30 mb-4" />
            <p className="text-lg font-bold text-foreground">No posts found</p>
            <p className="text-sm text-muted-foreground mt-1">Start by creating your first post!</p>
          </div>
        ) : (
          posts.map((p) => (
            <ManagePostCard
              key={p.id}
              post={p}
              onEdit={() =>
                navigate({ to: "/admin/posts/$postId/edit", params: { postId: String(p.id) } })
              }
              onChangeStatus={handleChangeStatus}
              onDelete={() => setDeleteTarget(p)}
            />
          ))
        )}
      </div>

      {/* --- PAGINATION --- */}
      {posts.length > 0 && !loading && (
        <div className="flex items-center justify-center gap-4 mt-8">
          <button
            onClick={() => setPage(page - 1)}
            disabled={page === 1}
            className="flex items-center gap-2 px-6 py-3 rounded-full bg-secondary text-secondary-foreground hover:bg-secondary/80 disabled:opacity-50 disabled:cursor-not-allowed font-semibold transition-all hover:shadow-sm"
          >
            <ChevronLeft size={18} />
            Prev
          </button>
          <span className="text-sm font-medium text-muted-foreground px-2">Page {page}</span>
          <button
            onClick={() => setPage(page + 1)}
            disabled={!hasNextPage}
            className="flex items-center gap-2 px-6 py-3 rounded-full bg-secondary text-secondary-foreground hover:bg-secondary/80 disabled:opacity-50 disabled:cursor-not-allowed font-semibold transition-all hover:shadow-sm"
          >
            Next
            <ChevronRight size={18} />
          </button>
        </div>
      )}

      {/* --- PREMIUM DELETE MODAL --- */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm animate-in fade-in">
          <div className="bg-card rounded-[2rem] border border-border shadow-2xl w-full max-w-lg overflow-hidden animate-in zoom-in-[0.98] duration-300">
            <div className="p-6 sm:p-8 space-y-6">
              <div className="flex justify-between items-start">
                <div>
                  <h2 className="text-2xl font-bold tracking-tight text-foreground">Delete post</h2>
                  <p className="text-muted-foreground text-sm mt-1">
                    Are you sure you want to delete the following post?
                  </p>
                </div>
                <button
                  onClick={() => setDeleteTarget(null)}
                  className="p-2 text-muted-foreground hover:text-foreground hover:bg-muted rounded-full transition-colors"
                >
                  <X size={20} />
                </button>
              </div>
              <div className="bg-red-500/10 border-l-[3px] border-red-500 p-4 rounded-r-xl">
                <p className="text-sm text-red-800 dark:text-red-200/90 leading-relaxed">
                  <span className="font-semibold">Warning:</span> This action
                  <strong> cannot be undone</strong>. Deleting a post will remove all associated
                  data permanently.
                </p>
              </div>
              <div className="flex items-center gap-4 border border-border rounded-xl p-4 bg-background shadow-sm">
                <div className="p-2.5 bg-primary text-primary-foreground rounded-full shadow-sm">
                  <FileText size={20} />
                </div>
                <div>
                  <h3 className="font-bold text-foreground">{deleteTarget.title}</h3>
                  <p className="text-xs text-muted-foreground uppercase tracking-wider mt-0.5 font-semibold">
                    Status: {deleteTarget.status}
                  </p>
                </div>
              </div>
              <div className="space-y-3 pt-2">
                <label className="text-sm text-muted-foreground">
                  Type <strong className="text-foreground">{deleteTarget.title}</strong> to confirm
                </label>
                <div className="relative">
                  <Trash2
                    size={18}
                    className="absolute left-4 top-3.5 text-destructive pointer-events-none"
                  />
                  <input
                    type="text"
                    value={confirmText}
                    onChange={(e) => setConfirmText(e.target.value)}
                    placeholder={deleteTarget.title}
                    className="w-full pl-11 pr-4 py-3 bg-background border border-border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-destructive/30 transition-all placeholder:text-muted-foreground/50"
                  />
                </div>
              </div>
            </div>

            <div className="bg-muted/30 px-6 sm:px-8 py-5 border-t border-border flex items-center justify-end gap-3">
              <button
                onClick={() => setDeleteTarget(null)}
                className="px-5 py-2.5 rounded-xl text-sm font-bold text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleDelete}
                disabled={isDeleting || confirmText !== deleteTarget.title}
                className="px-6 py-2.5 rounded-xl text-sm font-bold bg-destructive text-white hover:bg-destructive/90 transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-md shadow-destructive/20 flex items-center gap-2"
              >
                {isDeleting ? (
                  <>
                    <Loader2 size={16} className="animate-spin" /> Deleting...
                  </>
                ) : (
                  "Yes, Delete Post"
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
