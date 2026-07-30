import { RefreshCw, Home } from "lucide-react";
import { Link } from "@tanstack/react-router";

interface ErrorMessageProps {
  code?: number | string;
  title?: string;
  message?: string;
  showRetry?: boolean;
}

export function ErrorMessage({ code, title, message, showRetry = true }: ErrorMessageProps) {
  // Set smart defaults based on the code!
  // If it's a 404, it uses the exact text from your image.
  const displayTitle = title || "Oops!";
  const displayMessage =
    message ||
    (code == 404
      ? "Something went wrong. Looks like this page doesn't exist anymore."
      : "Sorry, we're having some technical issues (as you can see). Try to refresh the page, sometimes it works :)");

  return (
    <div className="min-h-[70vh] flex flex-col items-center justify-center p-6 text-center animate-in fade-in zoom-in-95 duration-500">
      {/* 1. Custom CSS for gentle cloud drifting */}
      <style>
        {`
          @keyframes float-cloud-1 {
            0%, 100% { transform: translateX(-4px); }
            50% { transform: translateX(6px); }
          }
          @keyframes float-cloud-2 {
            0%, 100% { transform: translateX(4px); }
            50% { transform: translateX(-4px); }
          }
          .animate-cloud-1 { animation: float-cloud-1 8s ease-in-out infinite; }
          .animate-cloud-2 { animation: float-cloud-2 12s ease-in-out infinite; }
        `}
      </style>

      {/* 2. The Pure Code SVG Illustration */}
      <div className="mb-8 w-64 h-64 flex items-center justify-center">
        <svg viewBox="0 0 240 240" className="w-full h-full" xmlns="http://www.w3.org/2000/svg">
          {/* Background Clouds */}
          <g fill="#F1F5F9">
            <rect x="70" y="70" width="70" height="8" rx="4" className="animate-cloud-1" />
            <rect x="150" y="85" width="40" height="8" rx="4" className="animate-cloud-2" />
            <rect x="50" y="100" width="100" height="8" rx="4" className="animate-cloud-2" />
            <rect x="60" y="115" width="30" height="8" rx="4" className="animate-cloud-1" />
          </g>

          {/* Grass / Mountains */}
          <g opacity="0.6">
            <polygon points="100,180 112,130 124,180" fill="#E2E8F0" />
            <polygon points="115,180 125,145 135,180" fill="#DCFCE7" />
            <polygon points="85,180 95,150 105,180" fill="#E2E8F0" />
            <polygon points="95,180 102,140 110,180" fill="#DCFCE7" />
          </g>
          {/* Sign Pole */}
          <rect
            x="116"
            y="45"
            width="8"
            height="135"
            fill="#E2E8F0"
            stroke="#64748B"
            strokeWidth="2.5"
          />
          {/* Ground Line */}
          <line
            x1="85"
            y1="180"
            x2="155"
            y2="180"
            stroke="#64748B"
            strokeWidth="3"
            strokeLinecap="round"
          />
          {/* Triangle Sign Background */}
          <polygon
            points="120,40 50,150 190,150"
            fill="#FBBF24"
            stroke="#64748B"
            strokeWidth="3.5"
            strokeLinejoin="round"
          />
          {/* Subtle Inner Sign Outline */}
          <polygon
            points="120,49 59,144 181,144"
            fill="none"
            stroke="#FDE68A"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          {/* Decorative Sign Lines */}
          <line
            x1="102"
            y1="130"
            x2="138"
            y2="130"
            stroke="#F59E0B"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <line
            x1="110"
            y1="138"
            x2="130"
            y2="138"
            stroke="#F59E0B"
            strokeWidth="2.5"
            strokeLinecap="round"
          />

          {/* Dynamic Error Code Text inside the Sign */}
          <text
            x="120"
            y="115"
            fontSize="32"
            fontWeight="900"
            fill="white"
            textAnchor="middle"
            fontFamily="ui-sans-serif, system-ui, sans-serif"
            letterSpacing="1"
          >
            {code || "!"}
          </text>
        </svg>
      </div>

      {/* 3. The Dynamic Title */}
      <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-600 mb-4">
        {displayTitle}
      </h1>

      {/* 4. The Dynamic Message */}
      <p className="text-lg text-slate-500 max-w-md mx-auto mb-10 leading-relaxed font-medium">
        {displayMessage}
      </p>

      {/* 5. The Action Buttons */}
      <div className="flex flex-col sm:flex-row items-center gap-4">
        {showRetry && (
          <button
            onClick={() => window.location.reload()}
            className="flex items-center justify-center gap-2 bg-primary text-primary-foreground hover:bg-primary/90 px-8 py-3 rounded-full font-bold transition-all hover:-translate-y-1 shadow-md w-full sm:w-auto"
          >
            <RefreshCw size={18} /> Refresh Page
          </button>
        )}
        <Link
          to="/"
          className="flex items-center justify-center gap-2 bg-secondary text-secondary-foreground hover:bg-secondary/80 px-8 py-3 rounded-full font-bold transition-all hover:-translate-y-1 shadow-sm w-full sm:w-auto"
        >
          <Home size={18} /> Go Home
        </Link>
      </div>
    </div>
  );
}
