import { Post } from "@/lib/api/posts";
import { Trash2, Edit2, RefreshCw } from "lucide-react";

interface ManagePostCardProps {
  post: Post;
  onEdit: (post: Post) => void;
  onChangeStatus: (post: Post) => void;
  onDelete: (postId: number) => void;
}

export function ManagePostCard({ post, onEdit, onChangeStatus, onDelete }: ManagePostCardProps) {
  return (
    // 1. The main card wrapper. 'relative' is crucial here so we can pin the delete button to the corner.
    <div className="relative flex flex-col sm:flex-row gap-5 p-4 rounded-2xl border border-border bg-card shadow-sm hover:shadow-md transition-shadow">
      {/* 2. Top Right Delete Button (Absolute Positioning) */}
      <button
        onClick={() => onDelete(post.id)}
        className="group absolute top-4 right-4 p-2 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-full transition-all duration-300"
        title="Delete Post"
      >
        <Trash2
          size={18}
          className="transition-all duration-300 group-hover:-translate-y-0.5 group-hover:rotate-12"
        />
      </button>
      {/* 3. The Left Image (Square, fixed size) */}
      <div className="w-full sm:w-36 sm:h-36 shrink-0 rounded-xl overflow-hidden bg-muted border border-border/50">
        {post.thumbnail_path ? (
          <img
            src={`http://localhost/storage/${post.thumbnail_path}`}
            alt={post.title}
            loading="lazy"
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-xs text-muted-foreground font-medium">
            No Image
          </div>
        )}
      </div>
      {/* 4. The Right Content Area */}
      <div className="flex flex-col flex-1 min-w-0 py-1">
        {/* Title & Status Badge */}
        <div className="pr-10">
          {/* pr-10 prevents title from sliding under the absolute delete button */}
          <h3 className="font-bold text-lg text-foreground truncate">{post.title}</h3>
          <span
            className={`inline-block px-2.5 py-0.5 mt-1 text-xs font-semibold rounded-full uppercase tracking-wider
            ${post.status === "published" ? "bg-green-500/10 text-green-500" : "bg-orange-500/10 text-orange-500"}
          `}
          >
            {post.status || "Draft"}
          </span>
        </div>

        {/* Short Description Lines */}
        {post.body && (
          <p className="text-sm text-muted-foreground mt-2 line-clamp-2 pr-4">{post.body}</p>
        )}

        {/* 5. The Bottom Right Actions */}
        <div className="mt-auto pt-4 flex items-center justify-end gap-3">
          <button
            onClick={() => onChangeStatus(post)}
            className="flex items-center gap-1.5 px-4 py-2 rounded-full border border-border bg-background hover:bg-muted text-foreground text-sm font-semibold transition-colors"
          >
            <RefreshCw size={14} />
            Change Status
          </button>
          <button
            onClick={() => onEdit(post)}
            className="flex items-center gap-1.5 px-5 py-2 rounded-full bg-primary text-primary-foreground hover:bg-primary/90 shadow-sm shadow-primary/20 text-sm font-semibold transition-colors"
          >
            <Edit2 size={14} />
            Edit
          </button>
        </div>
      </div>
    </div>
  );
}
