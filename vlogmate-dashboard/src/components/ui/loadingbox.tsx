export function LoadingBox({ message = "Loading..." }: { message?: string }) {
  return (
    <div className="flex items-center justify-center min-h-[60vh] w-full px-4">
      {/* The Pop-up Box */}
      <div className="bg-card border border-border p-10 rounded-3xl shadow-xl flex flex-col items-center gap-8 animate-in zoom-in-95 duration-300 min-w-[280px]">
        {/* The Solar System Animation */}
        <div className="relative w-20 h-20 flex items-center justify-center">
          {/* 1. The Expanding/Pulsing Aura */}
          <div
            className="absolute inset-2 bg-primary/30 rounded-full animate-ping"
            style={{ animationDuration: "1s" }}
          />
          {/* 2. The Solid Center Planet */}
          <div className="relative z-10 w-10 h-10 bg-primary rounded-full shadow-lg" />

          {/* 3. The Orbiting Satellite */}
          <div className="absolute inset-0 animate-[spin_2s_linear_infinite]">
            <div className="absolute -top-1 left-1/2 -translate-x-1/2 w-4 h-4 bg-primary rounded-full shadow-md" />
          </div>
        </div>

        {/* The Pulsing Text */}
        <div className="text-lg font-bold text-primary animate-pulse tracking-wide">{message}</div>
      </div>
    </div>
  );
}
