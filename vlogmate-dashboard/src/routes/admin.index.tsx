import { createFileRoute, Link } from "@tanstack/react-router";
import { FilePlus, ListChecks, Users, BarChart3 } from "lucide-react";
import { Protected } from "@/components/Protected";
import { usePosts } from "@/lib/posts-store";

export const Route = createFileRoute("/admin/")({
  head: () => ({ meta: [{ title: "Admin Dashboard — Vlogish" }] }),
  component: () => (
    <Protected adminOnly>
      <AdminHome />
    </Protected>
  ),
});

function AdminHome() {
  const { posts, users } = usePosts();
  const totalReactions = posts.reduce(
    (a, p) => a + p.reactions.love + p.reactions.like + p.reactions.dislike,
    0,
  );
  const totalComments = posts.reduce((a, p) => a + p.comments.length, 0);
  const cards = [
    {
      to: "/admin/posts/new",
      label: "Create Post",
      icon: FilePlus,
      color: "from-violet-500 to-fuchsia-500",
    },
    {
      to: "/admin/posts",
      label: "Manage Posts",
      icon: ListChecks,
      color: "from-sky-500 to-cyan-500",
    },
    { to: "/admin/users", label: "Users", icon: Users, color: "from-emerald-500 to-teal-500" },
    {
      to: "/admin/analytics",
      label: "JMeter Analytics",
      icon: BarChart3,
      color: "from-amber-500 to-orange-500",
    },
  ] as const;
  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-3xl font-bold">Admin Dashboard</h1>
      </header>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Posts" value={posts.length} />
        <Stat label="Users" value={users.length} />
        <Stat label="Reactions" value={totalReactions} />
        <Stat label="Comments" value={totalComments} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((c) => (
          <Link
            key={c.to}
            to={c.to}
            className={`group relative overflow-hidden rounded-2xl bg-gradient-to-br ${c.color} p-5 text-white shadow-sm`}
          >
            <c.icon className="h-6 w-6 opacity-90" />
            <p className="mt-6 text-base font-semibold">{c.label}</p>
            <span className="absolute right-4 top-4 text-xs opacity-70 group-hover:opacity-100">
              Open →
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-2xl border border-border bg-card p-5">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="mt-1 text-3xl font-bold">{value}</p>
    </div>
  );
}
