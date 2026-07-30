import { createFileRoute, Link, useNavigate, useParams } from "@tanstack/react-router";
import { useEffect, useState, useRef } from "react";
import { getPost, Post } from "@/lib/api/posts";
import { ErrorMessage } from "@/components/ui/errorMessage";
import {
  ArrowLeft,
  Save,
  X,
  Loader2,
  Image as ImageIcon,
  UploadCloud,
  FileVideo,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";

export const Route = createFileRoute("/admin/posts/$postId/edit")({
  head: () => ({ meta: [{ title: "Edit Post — Vlogish Admin" }] }),
  component: EditPostPage,
});

// --- NATIVE IMAGE COMPRESSION UTILITY ---
// Shrinks massive files directly in the browser before sending to Laravel
const compressImage = (file: File, maxWidth = 1200): Promise<File> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (event) => {
      const img = new Image();
      img.src = event.target?.result as string;
      img.onload = () => {
        const canvas = document.createElement("canvas");
        const scaleSize = maxWidth / img.width;
        // Only scale down if the image is wider than maxWidth
        if (scaleSize < 1) {
          canvas.width = maxWidth;
          canvas.height = img.height * scaleSize;
        } else {
          canvas.width = img.width;
          canvas.height = img.height;
        }

        const ctx = canvas.getContext("2d");
        ctx?.drawImage(img, 0, 0, canvas.width, canvas.height);

        canvas.toBlob(
          (blob) => {
            if (blob) {
              const newFile = new File([blob], file.name, {
                type: "image/jpeg",
                lastModified: Date.now(),
              });
              resolve(newFile);
            } else {
              reject(new Error("Canvas to Blob failed"));
            }
          },
          "image/jpeg",
          0.8, // 80% compression quality
        );
      };
    };
    reader.onerror = (error) => reject(error);
  });
};

function LocalEditSkeleton() {
  return (
    <div className="max-w-6xl mx-auto space-y-8 p-4 sm:p-8 animate-in fade-in duration-500">
      <div className="w-32 h-6 bg-muted rounded-md animate-pulse" />
      <div className="bg-card border border-border/50 rounded-[2rem] p-6 sm:p-10 shadow-sm">
        <div className="grid grid-cols-1 md:grid-cols-5 gap-6 md:auto-rows-min">
          <div className="md:col-span-2 h-20 bg-muted rounded-xl animate-pulse" />
          <div className="md:col-span-3 md:row-span-3 md:col-start-3 md:row-start-1 h-[400px] bg-muted rounded-xl animate-pulse" />
          <div className="md:col-span-2 md:row-span-2 md:col-start-1 md:row-start-2 h-64 bg-muted rounded-xl animate-pulse" />
          <div className="md:col-span-5 h-24 bg-muted rounded-xl animate-pulse mt-4" />
        </div>
      </div>
    </div>
  );
}

function EditPostPage() {
  const { postId } = useParams({ strict: false }) as { postId: string };
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [status, setStatus] = useState<"published" | "draft">("draft");
  const [existingThumbnail, setExistingThumbnail] = useState<string | null>(null);

  const [newThumbnail, setNewThumbnail] = useState<File | null>(null);
  const [thumbnailPreview, setThumbnailPreview] = useState<string | null>(null);
  const [newMainFile, setNewMainFile] = useState<File | null>(null);

  const thumbnailInputRef = useRef<HTMLInputElement>(null);
  const mainFileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const fetchPostData = async () => {
      try {
        const data = await getPost(postId);
        setTitle(data.title || "");
        setBody(data.body || "");
        setStatus((data.status as "published" | "draft") || "draft");
        setExistingThumbnail(data.thumbnail_path || null);
      } catch (err) {
        setError("Could not load the post. It may have been deleted.");
      } finally {
        setLoading(false);
      }
    };
    fetchPostData();
  }, [postId]);

  // Handle Thumbnail Selection with Compression
  const handleThumbnailChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // 1. Instantly show the uncompressed preview so the UI feels lightning fast
      setThumbnailPreview(URL.createObjectURL(file));
      setFieldErrors((prev) => ({ ...prev, thumbnail: [] }));

      // 2. Compress the image in the background before saving to state
      try {
        const compressed = await compressImage(file);
        setNewThumbnail(compressed);
      } catch (err) {
        console.error("Compression failed, using original file.");
        setNewThumbnail(file); // Fallback to original if compression fails
      }
    }
  };

  const handleMainFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setNewMainFile(file);
      setFieldErrors((prev) => ({ ...prev, main_file: [] }));
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setFieldErrors({ title: ["Title is required."] });
      return;
    }

    setSaving(true);
    setSubmitError(null);
    setFieldErrors({});

    try {
      const token = localStorage.getItem("token");
      const formData = new FormData();
      formData.append("title", title);
      formData.append("body", body);
      formData.append("status", status);

      if (newThumbnail) formData.append("thumbnail", newThumbnail);
      if (newMainFile) formData.append("main_file", newMainFile);
      formData.append("_method", "PUT");

      const response = await fetch(`http://localhost/api/posts/${postId}`, {
        method: "POST",
        headers: {
          Accept: "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      });

      if (!response.ok) {
        let errorData;
        try {
          errorData = await response.json();
        } catch (parseError) {
          throw new Error(`Fatal Server Error (${response.status}). Check Laravel logs.`);
        }

        if (response.status === 422 && errorData.errors) {
          setFieldErrors(errorData.errors);
          throw new Error("Please fix the highlighted errors.");
        }

        throw new Error(errorData.message || "Failed to save changes.");
      }

      navigate({ to: "/admin/posts" });
    } catch (err: any) {
      setSubmitError(err.message || "An unexpected error occurred.");
      setSaving(false);
    }
  };

  if (loading) return <LocalEditSkeleton />;
  if (error)
    return (
      <div className="p-12 text-center text-destructive font-medium bg-destructive/5 rounded-3xl max-w-lg mx-auto mt-12">
        {error}
      </div>
    );

  const displayImage =
    thumbnailPreview ||
    (existingThumbnail ? `http://localhost/storage/${existingThumbnail}` : null);

  return (
    <div className="p-4 sm:p-8 max-w-6xl mx-auto space-y-8 animate-in fade-in duration-700 pb-20">
      <Link
        to="/admin/posts"
        className="group inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
      >
        <ArrowLeft
          size={16}
          className="transition-transform duration-300 group-hover:-translate-x-1"
        />
        Back to Manage Posts
      </Link>

      <div className="bg-card border border-border/50 rounded-[2rem] p-6 sm:p-10 shadow-sm relative overflow-hidden">
        <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-primary/5 rounded-full blur-3xl pointer-events-none -translate-y-1/2 translate-x-1/3" />
        <div className="relative z-10">
          <div className="mb-8 flex items-center justify-between gap-4 flex-wrap">
            <div>
              <h1 className="text-3xl font-extrabold tracking-tight text-foreground">Edit Post</h1>
              <p className="text-muted-foreground mt-1">Update the details for this entry.</p>
            </div>
            <button
              type="button"
              onClick={() => setStatus(status === "published" ? "draft" : "published")}
              className={`px-5 py-2.5 rounded-full text-xs font-bold uppercase tracking-widest transition-all duration-300 border shadow-sm ${status === "published" ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/20" : "bg-orange-500/10 text-orange-600 border-orange-500/20"}`}
            >
              Status: {status}
            </button>
          </div>

          {submitError && Object.keys(fieldErrors).length === 0 && (
            <div className="mb-6">
              <ErrorMessage message={submitError} />
            </div>
          )}

          <form
            onSubmit={handleSave}
            className="grid grid-cols-1 md:grid-cols-5 gap-6 md:auto-rows-min"
          >
            {/* --- TITLE --- */}
            <div className="md:col-span-2 space-y-2">
              <label
                htmlFor="title"
                className="text-sm font-bold text-foreground tracking-wide flex items-center gap-2"
              >
                <div className="w-2 h-2 rounded-full bg-primary/80" /> Title
              </label>
              <input
                id="title"
                type="text"
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  setFieldErrors((prev) => ({ ...prev, title: [] }));
                }}
                className={`w-full bg-muted/20 border rounded-2xl px-5 py-4 text-foreground text-lg focus:outline-none focus:ring-2 transition-all shadow-inner ${
                  fieldErrors.title?.length
                    ? "border-destructive focus:ring-destructive/30"
                    : "border-border/50 focus:ring-primary/30"
                }`}
              />
              {fieldErrors.title?.length > 0 && (
                <p className="text-sm font-semibold text-destructive flex items-center gap-1.5 mt-1">
                  <AlertCircle size={14} /> {fieldErrors.title[0]}
                </p>
              )}
            </div>

            {/* --- THUMBNAIL UPLOAD ZONE (STRICT HEIGHT APPLIED) --- */}
            <div className="md:col-span-3 md:row-span-3 md:col-start-3 md:row-start-1 space-y-2 flex flex-col">
              <label className="text-sm font-bold text-foreground tracking-wide flex items-center gap-2">
                <ImageIcon size={16} className="text-primary" /> Cover Media
              </label>
              <input
                type="file"
                ref={thumbnailInputRef}
                onChange={handleThumbnailChange}
                accept="image/*"
                className="hidden"
              />
              {/* STRICT HEIGHT RULES APPLIED HERE: h-[300px] md:h-full max-h-[400px] */}
              <div
                className={`w-full h-75 md:h-full max-h-75 rounded-3xl overflow-hidden border bg-muted/30 relative group shadow-inner transition-colors ${
                  fieldErrors.thumbnail?.length ? "border-destructive/80" : "border-border/50"
                }`}
              >
                {displayImage ? (
                  <>
                    <img
                      src={displayImage}
                      alt="Thumbnail"
                      className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center backdrop-blur-sm">
                      <button
                        type="button"
                        onClick={() => thumbnailInputRef.current?.click()}
                        className="bg-white text-black px-6 py-2.5 rounded-full font-bold text-sm shadow-xl hover:scale-105 transition-transform"
                      >
                        Replace Cover
                      </button>
                    </div>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => thumbnailInputRef.current?.click()}
                    className="w-full h-full flex flex-col items-center justify-center text-muted-foreground gap-3 hover:bg-muted/50 transition-colors"
                  >
                    <ImageIcon size={48} className="opacity-20" />
                    <span className="font-medium text-sm">Click to upload cover image</span>
                  </button>
                )}
              </div>
              {fieldErrors.thumbnail?.length > 0 && (
                <p className="text-sm font-semibold text-destructive flex items-center gap-1.5 mt-1">
                  <AlertCircle size={14} /> {fieldErrors.thumbnail[0]}
                </p>
              )}
            </div>

            {/* --- DESCRIPTION --- */}
            <div className="md:col-span-2 md:row-span-2 md:col-start-1 md:row-start-2 space-y-2 flex flex-col">
              <label
                htmlFor="body"
                className="text-sm font-bold text-foreground tracking-wide flex items-center gap-2"
              >
                <div className="w-2 h-2 rounded-full bg-primary/80" /> Description
              </label>
              <textarea
                id="body"
                value={body}
                onChange={(e) => {
                  setBody(e.target.value);
                  setFieldErrors((prev) => ({ ...prev, body: [] }));
                }}
                className={`flex-1 w-full bg-muted/20 border rounded-2xl px-5 py-4 text-foreground text-base leading-relaxed focus:outline-none focus:ring-2 transition-all resize-none shadow-inner min-h-62.5 ${
                  fieldErrors.body?.length
                    ? "border-destructive focus:ring-destructive/30"
                    : "border-border/50 focus:ring-primary/30"
                }`}
              />
              {fieldErrors.body?.length > 0 && (
                <p className="text-sm font-semibold text-destructive flex items-center gap-1.5 mt-1">
                  <AlertCircle size={14} /> {fieldErrors.body[0]}
                </p>
              )}
            </div>

            {/* --- MAIN FILE UPLOAD ZONE --- */}
            <div className="md:col-span-5 md:row-start-4 pt-6 space-y-2">
              <label className="text-sm font-bold text-foreground tracking-wide flex items-center gap-2">
                <FileVideo size={16} className="text-primary" /> Attached Files & Video
              </label>
              <input
                type="file"
                ref={mainFileInputRef}
                onChange={handleMainFileChange}
                accept=".mp4,.mov,.zip,.pdf"
                className="hidden"
              />
              <div
                onClick={() => mainFileInputRef.current?.click()}
                className={`w-full border-2 border-dashed bg-muted/10 transition-colors rounded-3xl p-8 flex flex-col items-center justify-center text-center gap-3 cursor-pointer group ${
                  fieldErrors.main_file?.length
                    ? "border-destructive/80 hover:bg-destructive/5"
                    : "border-border/60 hover:border-primary/50 hover:bg-primary/5"
                }`}
              >
                <div
                  className={`p-4 rounded-full shadow-sm group-hover:shadow-md transition-shadow border border-border/50 ${newMainFile ? "bg-emerald-500/10 text-emerald-500" : "bg-background"}`}
                >
                  {newMainFile ? (
                    <CheckCircle2 size={28} />
                  ) : (
                    <UploadCloud
                      size={28}
                      className={`transition-colors ${fieldErrors.main_file?.length ? "text-destructive" : "text-muted-foreground group-hover:text-primary"}`}
                    />
                  )}
                </div>
                <div>
                  <p
                    className={`font-bold ${newMainFile ? "text-emerald-600" : "text-foreground"}`}
                  >
                    {newMainFile
                      ? `Selected: ${newMainFile.name}`
                      : "Click to update video or zip file"}
                  </p>
                  <p className="text-sm text-muted-foreground mt-1">MP4, ZIP, or PDF up to 500MB</p>
                </div>
              </div>
              {fieldErrors.main_file?.length > 0 && (
                <p className="text-sm font-semibold text-destructive flex items-center justify-center gap-1.5 mt-2">
                  <AlertCircle size={14} /> {fieldErrors.main_file[0]}
                </p>
              )}
            </div>

            {/* --- ACTION FOOTER --- */}
            <div className="md:col-span-5 flex flex-col-reverse sm:flex-row items-center justify-end gap-4 mt-6 pt-6 border-t border-border/50">
              <button
                type="button"
                onClick={() => navigate({ to: "/admin/posts" })}
                disabled={saving}
                className="w-full sm:w-auto px-6 py-3.5 rounded-xl font-bold text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors flex items-center justify-center gap-2"
              >
                <X size={18} /> Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="w-full sm:w-auto px-8 py-3.5 rounded-xl font-bold bg-primary text-primary-foreground hover:bg-primary/90 transition-all shadow-md shadow-primary/20 flex items-center justify-center gap-2 disabled:opacity-70"
              >
                {saving ? (
                  <>
                    <Loader2 size={18} className="animate-spin" /> Saving...
                  </>
                ) : (
                  <>
                    <Save size={18} /> Save Changes
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
