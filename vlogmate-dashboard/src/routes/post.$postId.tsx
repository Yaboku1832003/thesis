import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { getPost, Post, toggleBookmark } from "@/lib/api/posts";
import {
  ArrowLeft,
  Bookmark,
  FileText,
  Download,
  BookOpen,
  X,
  Film,
  FileArchive,
  Play,
  CheckCircle2,
} from "lucide-react";
import { LoadingBox } from "@/components/ui/loadingbox";

export const Route = createFileRoute("/post/$postId")({
  component: PostDetailPage,
});

function PostDetailPage() {
  const { postId } = Route.useParams();

  const [post, setPost] = useState<Post | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [isBookmarked, setIsBookmarked] = useState(false);
  const [showViewer, setShowViewer] = useState(false);
  const [downloadState, setDownloadState] = useState<"idle" | "preparing" | "success">("idle");

  useEffect(() => {
    const fetchSinglePost = async () => {
      try {
        const fetchedData = await getPost(postId);
        setPost(fetchedData);
        setIsBookmarked(fetchedData.is_bookmarked || false);
      } catch (err: unknown) {
        if (err instanceof Error) {
          setError(err.message);
        } else {
          setError("An unexpected error occurred");
        }
      } finally {
        setTimeout(() => setLoading(false), 300);
      }
    };

    fetchSinglePost();
  }, [postId]);

  const handleBookmark = async () => {
    const previousState = isBookmarked;
    setIsBookmarked(!isBookmarked);
    try {
      await toggleBookmark(Number(postId));
    } catch (error) {
      setIsBookmarked(previousState);
      console.error("Failed to sync bookmark");
    }
  };

  const handleSmartDownload = async (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    if (!post?.main_file_path) return;

    setDownloadState("preparing");

    const fileUrl = `http://localhost/api/posts/${post.id}/download`;
    const fileExtension = post.main_file_path.split(".").pop()?.toLowerCase() || "download";
    const cleanFileName = post.title ? `${post.title}.${fileExtension}` : `file.${fileExtension}`;

    try {
      const response = await fetch(fileUrl, {
        headers: {
          Accept: "application/json",
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
      });

      if (response.status === 401) {
        throw new Error("Unauthorized: You must be logged in to download.");
      }

      if (!response.ok) throw new Error("Network response was not ok");

      const blob = await response.blob();
      const blobUrl = window.URL.createObjectURL(blob);
      const tempLink = document.createElement("a");

      tempLink.href = blobUrl;
      tempLink.download = cleanFileName;

      document.body.appendChild(tempLink);
      tempLink.click();

      document.body.removeChild(tempLink);
      window.URL.revokeObjectURL(blobUrl);

      setDownloadState("success");
    } catch (error) {
      console.error("Download failed:", error);
      setDownloadState("idle");
      alert("Failed to download the file directly.");
    }

    setTimeout(() => {
      setDownloadState("idle");
    }, 3000);
  };

  if (loading) return <LoadingBox message="Fetching post details..." />;
  if (error)
    return <div className="p-8 text-center text-destructive font-bold">Error: {error}</div>;
  if (!post) return <div className="p-8 text-center">Post not found.</div>;

  const fileExt = post.main_file_path?.split(".").pop()?.toLowerCase() || "";
  const isVideo = ["mp4", "mov", "avi"].includes(fileExt);
  const isPdf = fileExt === "pdf";
  const isZip = fileExt === "zip";

  return (
    <div className="p-4 sm:p-8 max-w-4xl mx-auto space-y-10 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <style>
        {`
          @keyframes purple-stripes {
            from { background-position: 40px 0; }
            to { background-position: 0 0; }
          }
          .animate-purple-stripes {
            background-image: linear-gradient(45deg, rgba(255, 255, 255, 0.2) 25%, transparent 25%, transparent 50%, rgba(255, 255, 255, 0.2) 50%, rgba(255, 255, 255, 0.2) 75%, transparent 75%, transparent);
            background-size: 40px 40px;
            animation: purple-stripes 1s linear infinite;
          }
        `}
      </style>

      {/* 1. ELEGANT BACK BUTTON */}
      <Link
        to="/feed"
        className="group inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-secondary/40 hover:bg-secondary/80 text-secondary-foreground font-semibold transition-all duration-300 ease-out backdrop-blur-sm shadow-sm"
      >
        <ArrowLeft
          size={18}
          className="transition-transform duration-300 group-hover:-translate-x-1"
        />
        Back to Feed
      </Link>

      {/* HEADER SECTION */}
      <div className="space-y-6">
        {post.thumbnail_path && (
          <div className="w-full h-72 sm:h-[450px] rounded-[2rem] overflow-hidden bg-muted shadow-xl border border-border/30 relative">
            <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent z-10" />
            <img
              src={`http://localhost/storage/${post.thumbnail_path}`}
              alt={post.title}
              className="w-full h-full object-cover relative z-0"
            />
          </div>
        )}

        <div className="flex items-start justify-between gap-6 px-2">
          <h1 className="text-4xl sm:text-6xl font-extrabold text-foreground tracking-tight leading-[1.1]">
            {post.title}
          </h1>
          <button
            onClick={handleBookmark}
            className={`p-4 rounded-full transition-all duration-300 shadow-sm hover:shadow-md hover:-translate-y-0.5 ${isBookmarked ? "bg-primary text-primary-foreground shadow-primary/20" : "bg-card border border-border text-muted-foreground hover:text-foreground"}`}
          >
            <Bookmark
              size={26}
              fill={isBookmarked ? "currentColor" : "none"}
              strokeWidth={isBookmarked ? 2 : 1.5}
            />
          </button>
        </div>
      </div>

      {/* BODY TEXT */}
      {post.body && (
        <div className="prose prose-lg dark:prose-invert max-w-none px-2">
          <p className="text-muted-foreground text-xl leading-relaxed whitespace-pre-wrap font-medium">
            {post.body}
          </p>
        </div>
      )}

      {/* 2. ELEGANT ACTION BAR */}
      {post.main_file_path && (
        <div className="bg-card/60 backdrop-blur-xl border border-border/50 rounded-[2rem] p-6 sm:p-8 shadow-lg flex flex-col sm:flex-row items-center justify-between gap-8 mt-12 relative overflow-hidden">
          {/* Subtle background glow */}
          <div
            className={`absolute -right-20 -top-20 w-64 h-64 blur-3xl opacity-10 rounded-full pointer-events-none ${isVideo ? "bg-blue-500" : isZip ? "bg-orange-500" : "bg-primary"}`}
          />

          <div className="flex items-center gap-5 text-foreground w-full sm:w-auto relative z-10">
            <div
              className={`p-5 rounded-2xl shadow-sm ${isVideo ? "bg-blue-500/10 text-blue-500" : isZip ? "bg-orange-500/10 text-orange-500" : "bg-primary/10 text-primary"}`}
            >
              {isVideo ? (
                <Film size={32} strokeWidth={1.5} />
              ) : isZip ? (
                <FileArchive size={32} strokeWidth={1.5} />
              ) : (
                <FileText size={32} strokeWidth={1.5} />
              )}
            </div>
            <div>
              <h3 className="font-bold text-2xl tracking-tight">
                {isVideo ? "Cinematic Video" : isZip ? "Project Archive" : "Detailed Document"}
              </h3>
              <p className="text-sm text-muted-foreground font-semibold uppercase tracking-[0.2em] mt-1.5 opacity-80">
                {fileExt} Format
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row w-full sm:w-auto gap-4 relative z-10">
            {/* DOWNLOAD BUTTON */}
            <button
              onClick={handleSmartDownload}
              disabled={downloadState !== "idle"}
              className={`relative overflow-hidden flex-1 sm:flex-none flex items-center justify-center gap-3 px-8 py-4 rounded-2xl font-bold text-base transition-all duration-300 shadow-md hover:shadow-lg hover:-translate-y-0.5
                ${downloadState === "idle" ? "bg-foreground text-background hover:bg-foreground/90" : ""}
                ${downloadState === "preparing" ? "bg-primary text-primary-foreground animate-purple-stripes cursor-wait ring-4 ring-primary/20" : ""}
                ${downloadState === "success" ? "bg-emerald-500 text-white ring-4 ring-emerald-500/20" : ""}
              `}
            >
              {downloadState === "idle" && (
                <>
                  <Download size={20} /> Download
                </>
              )}
              {downloadState === "preparing" && (
                <span className="drop-shadow-md">Preparing...</span>
              )}
              {downloadState === "success" && (
                <>
                  <CheckCircle2 size={20} /> Success!
                </>
              )}
            </button>

            {/* VIEWER BUTTON */}
            {(isVideo || isPdf) && (
              <button
                onClick={() => setShowViewer(!showViewer)}
                className={`flex-1 sm:flex-none flex items-center justify-center gap-3 px-8 py-4 rounded-2xl font-bold text-base transition-all duration-300 shadow-sm border border-border/50
                  ${showViewer ? "bg-destructive/10 text-destructive hover:bg-destructive/20 border-destructive/20" : "bg-primary/10 text-primary hover:bg-primary/20 hover:border-primary/30"}
                `}
              >
                {showViewer ? (
                  <X size={20} />
                ) : isVideo ? (
                  <Play size={20} fill="currentColor" />
                ) : (
                  <BookOpen size={20} />
                )}
                {showViewer ? "Close Player" : isVideo ? "Watch Now" : "Read Online"}
              </button>
            )}
          </div>
        </div>
      )}

      {/* 3. CINEMATIC MEDIA VIEWER */}
      {showViewer && post.main_file_path && (
        <div className="w-full rounded-[2rem] border border-border/40 overflow-hidden bg-black shadow-2xl shadow-black/50 mt-8 relative animate-in fade-in zoom-in-[0.98] duration-500 ring-1 ring-white/10">
          {/* Faux Window Control Header (Mac-style) */}
          <div className="absolute top-0 left-0 right-0 h-12 bg-gradient-to-b from-black/80 to-transparent z-20 flex items-center px-6 gap-2 pointer-events-none transition-opacity">
            <div className="w-3 h-3 rounded-full bg-red-500/80 shadow-[0_0_10px_rgba(239,68,68,0.5)]" />
            <div className="w-3 h-3 rounded-full bg-yellow-500/80 shadow-[0_0_10px_rgba(234,179,8,0.5)]" />
            <div className="w-3 h-3 rounded-full bg-green-500/80 shadow-[0_0_10px_rgba(34,197,94,0.5)]" />
          </div>

          {isVideo ? (
            <video
              src={`http://localhost/storage/${post.main_file_path}`}
              controls
              autoPlay
              className="w-full max-h-[800px] object-contain bg-black rounded-b-[2rem]"
            />
          ) : isPdf ? (
            <div className="pt-12 bg-muted/20">
              <iframe
                src={`http://localhost/storage/${post.main_file_path}`}
                className="w-full h-[850px] bg-white rounded-b-[2rem]"
                title={post.title}
              />
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}
