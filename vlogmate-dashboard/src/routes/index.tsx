import { createFileRoute } from "@tanstack/react-router";
import { Link } from "@tanstack/react-router";
import { Rss, Shield, Sparkles } from "lucide-react";
import { useAuth } from "@/lib/auth-context";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Vlogish — Share your story in motion" },
      {
        name: "description",
        content: "A modern vlog platform with reactions, comments, bookmarks and admin analytics.",
      },
      { property: "og:title", content: "Vlogish" },
      {
        property: "og:description",
        content: "Modern vlog platform with reactions, comments and analytics.",
      },
    ],
  }),
  component: Index,
});

function Index() {
  const { user } = useAuth();
  return (
    <div className="space-y-10">
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-primary via-primary to-accent p-8 text-primary-foreground sm:p-14">
        <div className="max-w-2xl">
          <p className="text-sm font-medium uppercase tracking-widest opacity-80">Vlogish</p>
          <h1 className="mt-2 text-4xl font-black leading-tight sm:text-6xl">
            Share your story, frame by frame.
          </h1>
          <p className="mt-4 text-base opacity-90 sm:text-lg">
            A modern vlog platform for creators and viewers — react, comment, bookmark, and (if
            you're admin) track performance with live metrics.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            {user ? (
              <Link
                to="/feed"
                className="rounded-full bg-card px-5 py-3 text-sm font-semibold text-foreground hover:bg-card/90"
              >
                Browse Feed
              </Link>
            ) : (
              <>
                <Link
                  to="/register"
                  className="rounded-full bg-card px-5 py-3 text-sm font-semibold text-foreground hover:bg-card/90"
                >
                  Get Started
                </Link>
                <Link
                  to="/login"
                  className="rounded-full border border-white/40 px-5 py-3 text-sm font-semibold hover:bg-white/10"
                >
                  Login
                </Link>
              </>
            )}
          </div>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-3">
        {[
          {
            icon: Rss,
            title: "Endless feed",
            body: "Curated vlogs with rich reactions and threaded comments.",
          },
          {
            icon: Sparkles,
            title: "Save anything",
            body: "Bookmark posts to revisit on your private list.",
          },
          {
            icon: Shield,
            title: "Admin tools",
            body: "Manage content and users, plus JMeter performance charts.",
          },
        ].map((f) => (
          <div key={f.title} className="rounded-2xl border border-border bg-card p-5">
            <div className="grid h-10 w-10 place-items-center rounded-xl bg-primary/10 text-primary">
              <f.icon className="h-5 w-5" />
            </div>
            <h3 className="mt-3 font-semibold">{f.title}</h3>
            <p className="mt-1 text-sm text-muted-foreground">{f.body}</p>
          </div>
        ))}
      </section>

      <p className="text-center text-xs text-muted-foreground">
        Tip: register with an email starting with{" "}
        <code className="rounded bg-muted px-1.5 py-0.5">admin</code> to unlock the admin dashboard.
      </p>
    </div>
  );
}
