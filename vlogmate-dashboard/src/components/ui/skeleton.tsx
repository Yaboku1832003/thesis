// src/components/ui/skeletons.tsx

// 1. The Base Skeleton Block
export function Skeleton({ className }: { className?: string }) {
  return <div className={`animate-pulse bg-muted/80 rounded-md ${className}`} />;
}

// 2. The Admin Manage Post Skeleton (Matches your ManagePostCard)
export function ManagePostSkeleton() {
  return (
    <div className="relative flex flex-col sm:flex-row gap-5 p-4 rounded-2xl border border-border bg-card shadow-sm">
      {/* Top right delete button */}
      <Skeleton className="absolute top-4 right-4 w-9 h-9 rounded-full" />

      {/* Image Block */}
      <Skeleton className="w-full sm:w-36 sm:h-36 rounded-xl shrink-0" />

      {/* Content Area */}
      <div className="flex flex-col flex-1 py-1 gap-3">
        {/* Title & Badge */}
        <div>
          <Skeleton className="w-3/4 h-7 rounded-lg mb-2" />
          <Skeleton className="w-20 h-5 rounded-full" />
        </div>

        {/* Description Lines */}
        <div className="space-y-2 mt-1">
          <Skeleton className="w-full h-4" />
          <Skeleton className="w-5/6 h-4" />
        </div>

        {/* Bottom Right Buttons */}
        <div className="mt-auto pt-4 flex items-center justify-end gap-3">
          <Skeleton className="w-32 h-10 rounded-full" />
          <Skeleton className="w-24 h-10 rounded-full" />
        </div>
      </div>
    </div>
  );
}

// 3. The Feed Post Skeleton (Matches your PostCard)
export function PostCardSkeleton() {
  return (
    <div className="rounded-2xl border border-border bg-card overflow-hidden shadow-sm flex flex-col h-full">
      {/* Image */}
      <Skeleton className="h-48 sm:h-52 w-full rounded-none" />

      {/* Content */}
      <div className="p-6 pb-4 flex-1">
        <Skeleton className="w-4/5 h-8 mb-4 rounded-lg" />
        <div className="space-y-2">
          <Skeleton className="w-full h-4" />
          <Skeleton className="w-full h-4" />
          <Skeleton className="w-2/3 h-4" />
        </div>
      </div>

      {/* Bottom Action Bar */}
      <div className="px-6 py-4 border-t border-border mt-auto flex justify-between bg-muted/5">
        <div className="flex gap-6">
          <Skeleton className="w-16 h-6" />
          <Skeleton className="w-16 h-6" />
          <Skeleton className="w-20 h-6" />
        </div>
        <Skeleton className="w-6 h-6 rounded-full" />
      </div>
    </div>
  );
}

// Add this to src/components/ui/skeleton.tsx
export function EditPostSkeleton() {
  return (
    <div className="max-w-4xl mx-auto space-y-8 p-4 sm:p-8 animate-in fade-in duration-500">
      <Skeleton className="w-32 h-6 rounded-md" /> {/* Back button */}
      <div className="space-y-6 bg-card border border-border/50 rounded-[2rem] p-6 sm:p-10 shadow-sm">
        <Skeleton className="w-1/3 h-10 rounded-lg" /> {/* Header */}
        <div className="space-y-4">
          <Skeleton className="w-24 h-5 rounded-md" />
          <Skeleton className="w-full h-14 rounded-xl" /> {/* Input */}
        </div>
        <div className="space-y-4">
          <Skeleton className="w-24 h-5 rounded-md" />
          <Skeleton className="w-full h-64 rounded-xl" /> {/* Textarea */}
        </div>
      </div>
    </div>
  );
}
