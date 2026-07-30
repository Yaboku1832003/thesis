import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState, useRef } from "react";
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
  LucideStickyNote,
} from "lucide-react";

export const Route = createFileRoute("/admin/posts/new")({
  head: () => ({ meta: [{ title: "Create Post — Vlogish Admin" }] }),
  component: CreatePostPage,
});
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
          0.8,
        );
      };
    };
    reader.onerror = (error) => reject(error);
  });
};

function CreatePostPage() {
  const navigate = useNavigate();

  // Form State
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  // File Upload State & Refs
  const [newThumbnail, setNewThumbnail] = useState<File | null>(null);
  const [thumbnailPreview, setThumbnailPreview] = useState<string | null>(null);
  const [newMainFile, setNewMainFile] = useState<File | null>(null);

  const thumbnailInputRef = useRef<HTMLInputElement>(null);
  const mainFileInputRef = useRef<HTMLInputElement>(null);

  // Status & Error State
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  // Handlers
  const handleThumbnailChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setThumbnailPreview(URL.createObjectURL(file));
      setFieldErrors((prev) => ({ ...prev, thumbnail: [] }));

      try {
        const compressed = await compressImage(file);
        setNewThumbnail(compressed);
      } catch (err) {
        console.error("Compression failed, using original file.");
        setNewThumbnail(file);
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Basic frontend validation
    if (!title.trim() || !body.trim() || !newThumbnail || !newMainFile) {
      setSubmitError("Please provide both a title and a main file.");
      if (!title.trim()) setFieldErrors((prev) => ({ ...prev, title: ["Title is empty."] }));
      if (!body.trim())
        setFieldErrors((prev) => ({ ...prev, body: ["Description field is empty."] }));
      if (!newThumbnail)
        setFieldErrors((prev) => ({ ...prev, thumbnail: ["Image field is empty."] }));
      if (!newMainFile)
        setFieldErrors((prev) => ({ ...prev, main_file: ["Main file is required."] }));
      return;
    }

    setIsSubmitting(true);
    setSubmitError(null);
    setFieldErrors({});

    try {
      const token = localStorage.getItem("token");
      const formData = new FormData();
      formData.append("title", title);
      formData.append("main_file", newMainFile);
      if (body) formData.append("body", body);
      if (newThumbnail) formData.append("thumbnail", newThumbnail);

      // Using raw fetch here so we can catch Laravel's specific 422 errors and show red text!
      const response = await fetch("http://localhost/api/posts", {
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

        throw new Error(errorData.message || "Failed to create post.");
      }

      // Success! Drive them back to the admin feed
      navigate({ to: "/admin/posts" });
    } catch (err: any) {
      setSubmitError(err.message || "An unexpected error occurred during upload.");
      setIsSubmitting(false);
    }
  };
  return (
    <div className="p-4 sm:p-8 max-w-6xl mx-auto space-y-8 animate-in fade-in duration-700 pb-20">
      {/* --- HEADER --- */}
      <div className="flex flex-col gap-1 mb-2">
        <h1 className="text-3xl font-extrabold tracking-tight text-foreground">Create Post</h1>
      </div>

      <div className="bg-card border border-border/50 rounded-[2rem] p-6 sm:p-10 shadow-sm relative overflow-hidden">
        {/* Subtle Background Glow */}
        <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-primary/5 rounded-full blur-3xl pointer-events-none -translate-y-1/2 translate-x-1/3" />
        <div className="relative z-10">
          {submitError && Object.keys(fieldErrors).length === 0 && (
            <div className="mb-6">
              <ErrorMessage message={submitError} />
            </div>
          )}
          {/* --- CSS GRID LAYOUT --- */}
          <form
            onSubmit={handleSubmit}
            className="grid grid-cols-1 md:grid-cols-4 md:grid-rows-8 gap-6 md:gap-4 md:auto-rows-[70px]"
          >
            {/* DIV 1: TITLE */}
            <div className="md:col-span-2 md:col-start-1 md:row-start-1 flex flex-col justify-end space-y-2">
              <label
                htmlFor="title"
                className="text-sm font-bold text-foreground tracking-wide flex items-center gap-2"
              >
                <div className="w-2 h-2 rounded-full bg-primary/80" /> Title *
              </label>
              <input
                id="title"
                type="text"
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  setFieldErrors((prev) => ({ ...prev, title: [] }));
                }}
                className={`w-full h-12 bg-muted/20 border rounded-2xl px-5 text-foreground text-lg focus:outline-none focus:ring-2 transition-all shadow-inner ${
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

            {/* DIV 2: DESCRIPTION */}
            <div className="md:col-span-2 md:row-span-3 md:col-start-1 md:row-start-2 flex flex-col space-y-2">
              <label
                htmlFor="body"
                className="text-sm font-bold text-foreground tracking-wide flex items-center gap-2 pt-2"
              >
                <div className="w-2 h-2 rounded-full bg-primary/80" /> Description (Optional)
              </label>
              <textarea
                id="body"
                value={body}
                onChange={(e) => {
                  setBody(e.target.value);
                  setFieldErrors((prev) => ({ ...prev, body: [] }));
                }}
                className={`flex-1 w-full bg-muted/20 border rounded-2xl px-5 py-4 text-foreground text-base leading-relaxed focus:outline-none focus:ring-2 transition-all resize-none shadow-inner ${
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

            {/* DIV 3: THUMBNAIL */}
            <div className="md:col-span-2 md:row-span-4 md:col-start-3 md:row-start-1 space-y-2 flex flex-col">
              <label className="text-sm font-bold text-foreground tracking-wide flex items-center gap-2">
                <ImageIcon size={16} className="text-primary" /> Cover Media (Optional)
              </label>
              <input
                type="file"
                ref={thumbnailInputRef}
                onChange={handleThumbnailChange}
                accept="image/*"
                className="hidden"
              />
              <div
                className={`flex-1 w-full rounded-3xl overflow-hidden border bg-muted/30 relative group shadow-inner transition-colors min-h-[250px] md:min-h-0 ${
                  fieldErrors.thumbnail?.length ? "border-destructive/80" : "border-border/50"
                }`}
              >
                {thumbnailPreview ? (
                  <>
                    <img
                      src={thumbnailPreview}
                      alt="Cover Preview"
                      className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center backdrop-blur-sm">
                      <button
                        type="button"
                        onClick={() => thumbnailInputRef.current?.click()}
                        className="bg-white text-black px-6 py-2.5 rounded-full font-bold text-sm shadow-xl hover:scale-105 transition-transform"
                      >
                        Change Cover
                      </button>
                    </div>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => thumbnailInputRef.current?.click()}
                    className="absolute inset-0 w-full h-full flex flex-col items-center justify-center text-muted-foreground gap-3 hover:bg-muted/50 transition-colors"
                  >
                    <ImageIcon size={48} className="opacity-20" />
                    <span className="font-medium text-sm">Upload Cover Image</span>
                  </button>
                )}
              </div>
              {fieldErrors.thumbnail?.length > 0 && (
                <p className="text-sm font-semibold text-destructive flex items-center gap-1.5 mt-1">
                  <AlertCircle size={14} /> {fieldErrors.thumbnail[0]}
                </p>
              )}
            </div>

            {/* DIV 4: ATTACHED FILE UPLOAD */}
            <div className="md:col-span-4 md:row-span-2 md:row-start-5 space-y-2 mt-4 md:mt-0">
              <label className="text-sm font-bold text-foreground tracking-wide flex items-center gap-2">
                <FileVideo size={16} className="text-primary" /> Attached File *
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
                className={`w-full h-[120px] md:h-full border-2 border-dashed bg-muted/10 transition-colors rounded-3xl flex flex-col items-center justify-center text-center cursor-pointer group ${
                  fieldErrors.main_file?.length
                    ? "border-destructive/80 hover:bg-destructive/5"
                    : "border-border/60 hover:border-primary/50 hover:bg-primary/5"
                }`}
              >
                <div className="p-3 rounded-full bg-background border border-border/50 shadow-sm mb-2 group-hover:shadow-md transition-shadow">
                  <UploadCloud
                    size={24}
                    className={`transition-colors ${fieldErrors.main_file?.length ? "text-destructive" : "text-muted-foreground group-hover:text-primary"}`}
                  />
                </div>
                <p className="font-bold text-foreground text-sm">
                  Click to upload video or zip file
                </p>
                <p className="text-xs text-muted-foreground mt-0.5">MP4, ZIP, or PDF up to 500MB</p>
              </div>
              {fieldErrors.main_file?.length > 0 && (
                <p className="text-sm font-semibold text-destructive flex items-center justify-center gap-1.5 mt-2">
                  <AlertCircle size={14} /> {fieldErrors.main_file[0]}
                </p>
              )}
            </div>

            {/* DIV 5: SELECTED FILE DISPLAY */}
            <div className="md:col-span-4 md:row-start-7 flex items-center justify-center mt-2 md:mt-0">
              {newMainFile ? (
                <div className="w-full flex items-center gap-3 px-6 py-3.5 bg-emerald-500/10 border border-emerald-500/20 rounded-2xl">
                  <CheckCircle2 size={20} className="text-emerald-500 shrink-0" />
                  <span className="font-bold text-emerald-600 text-sm truncate">
                    Ready to upload: {newMainFile.name}
                  </span>
                </div>
              ) : (
                <div className="w-full flex items-center gap-3 px-6 py-3.5 bg-muted/30 border border-border/50 rounded-2xl">
                  <FileVideo size={20} className="text-muted-foreground/50 shrink-0" />
                  <span className="font-medium text-muted-foreground/70 text-sm">
                    No main file selected yet.
                  </span>
                </div>
              )}
            </div>

            {/* DIV 6: BACK BUTTON */}
            <div className="md:col-start-2 md:row-start-8 flex items-center justify-center md:px-2 mt-4 md:mt-0">
              <button
                type="button"
                onClick={() => navigate({ to: "/admin/posts" })}
                disabled={isSubmitting}
                className="w-full h-12 rounded-xl font-bold text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors flex items-center justify-center gap-2"
              >
                <X size={18} /> Cancel
              </button>
            </div>

            {/* DIV 7: CONFIRM BUTTON */}
            <div className="md:col-start-3 md:row-start-8 flex items-center justify-center md:px-2 mt-2 md:mt-0">
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full h-12 rounded-xl font-bold bg-primary text-primary-foreground hover:bg-primary/90 transition-all shadow-md shadow-primary/20 flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 size={18} className="animate-spin" /> Publishing...
                  </>
                ) : (
                  <>
                    <LucideStickyNote size={18} /> Publish Post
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
