import { useState, type ReactNode } from "react";
import { Link, useRouterState, useNavigate } from "@tanstack/react-router";
import {
  Menu,
  X,
  Home,
  LogIn,
  UserPlus,
  LogOut,
  User as UserIcon,
  LayoutDashboard,
  FilePlus,
  ListChecks,
  Users,
  BarChart3,
  Rss,
  Bookmark,
} from "lucide-react";
import { useAuth } from "@/lib/auth-context";

function NavLinks({ onNav }: { onNav?: () => void }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const linkCls =
    "px-3 py-2 text-sm font-medium text-foreground/80 hover:text-foreground transition";
  return (
    <div className="flex items-center gap-1">
      <Link to="/" className={linkCls} onClick={onNav}>
        Home
      </Link>
      {user ? (
        <>
          <Link to="/profile" className={linkCls} onClick={onNav}>
            Profile
          </Link>
          <button
            onClick={() => {
              logout();
              onNav?.();
              navigate({ to: "/" });
            }}
            className="ml-1 inline-flex items-center gap-1.5 rounded-md bg-primary px-3 py-2 text-sm font-medium text-primary-foreground hover:opacity-90"
          >
            <LogOut className="h-4 w-4" /> Logout
          </button>
        </>
      ) : (
        <>
          <Link to="/login" className={linkCls} onClick={onNav}>
            Login
          </Link>
          <Link
            to="/register"
            onClick={onNav}
            className="ml-1 rounded-md bg-primary px-3 py-2 text-sm font-medium text-primary-foreground hover:opacity-90"
          >
            Register
          </Link>
        </>
      )}
    </div>
  );
}

function Sidebar({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { user } = useAuth();
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  const userItems = [
    { to: "/feed", label: "Post Feed", icon: Rss },
    { to: "/bookmarks", label: "Bookmarks", icon: Bookmark },
  ] as const;
  const adminItems = [
    { to: "/admin", label: "Dashboard", icon: LayoutDashboard },
    { to: "/admin/posts/new", label: "Create Post", icon: FilePlus },
    { to: "/admin/posts", label: "Manage Posts", icon: ListChecks },
    { to: "/admin/users", label: "Users", icon: Users },
    { to: "/admin/analytics", label: "JMeter Analytics", icon: BarChart3 },
  ] as const;

  const itemCls = (active: boolean) =>
    `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition ${
      active
        ? "bg-primary text-primary-foreground"
        : "text-foreground/75 hover:bg-muted hover:text-foreground"
    }`;

  return (
    <>
      {open && (
        <div className="fixed inset-0 z-30 bg-black/40 md:hidden" onClick={onClose} aria-hidden />
      )}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 transform border-r border-border bg-card transition-transform duration-200 md:sticky md:top-14 md:h-[calc(100vh-3.5rem)] md:translate-x-0 ${
          open ? "translate-x-0" : "-translate-x-full md:translate-x-0"
        }`}
      >
        <div className="flex items-center justify-between border-b border-border p-4 md:hidden">
          <span className="font-semibold">Menu</span>
          <button onClick={onClose} className="rounded p-1 hover:bg-muted" aria-label="Close menu">
            <X className="h-5 w-5" />
          </button>
        </div>
        <nav className="flex flex-col gap-1 p-3">
          {user ? (
            <>
              <div className="px-3 pb-1 pt-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Browse
              </div>
              {userItems.map((i) => (
                <Link key={i.to} to={i.to} onClick={onClose} className={itemCls(pathname === i.to)}>
                  <i.icon className="h-4 w-4" /> {i.label}
                </Link>
              ))}
              {['admin', 'super_admin'].includes(user?.role) && (
                <>
                  <div className="px-3 pb-1 pt-4 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Admin
                  </div>
                  {adminItems.map((i) => (
                    <Link
                      key={i.to}
                      to={i.to}
                      onClick={onClose}
                      className={itemCls(pathname === i.to)}
                    >
                      <i.icon className="h-4 w-4" /> {i.label}
                    </Link>
                  ))}
                </>
              )}
            </>
          ) : (
            <div className="space-y-1">
              <Link to="/" onClick={onClose} className={itemCls(pathname === "/")}>
                <Home className="h-4 w-4" /> Home
              </Link>
              <Link to="/login" onClick={onClose} className={itemCls(pathname === "/login")}>
                <LogIn className="h-4 w-4" /> Login
              </Link>
              <Link to="/register" onClick={onClose} className={itemCls(pathname === "/register")}>
                <UserPlus className="h-4 w-4" /> Register
              </Link>
              <p className="px-3 pt-4 text-xs text-muted-foreground">
                Sign in to access your feed, bookmarks, and admin tools.
              </p>
            </div>
          )}
        </nav>
      </aside>
    </>
  );
}

export function AppLayout({ children }: { children: ReactNode }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user } = useAuth();

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-30 h-14 border-b border-border bg-card/80 backdrop-blur">
        <div className="mx-auto flex h-full max-w-7xl items-center justify-between px-4">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setSidebarOpen(true)}
              className="rounded-md p-2 hover:bg-muted md:hidden"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <Link to="/" className="flex items-center gap-2">
              <div className="grid h-8 w-8 place-items-center rounded-lg bg-primary text-primary-foreground font-bold">
                V
              </div>
              <span className="text-lg font-bold tracking-tight">Vlogish</span>
            </Link>
          </div>
          <NavLinks />
        </div>
      </header>
      <div className="mx-auto flex max-w-7xl">
        <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
        <main className="min-w-0 flex-1 p-4 sm:p-6">{children}</main>
      </div>
      {user && (
        <div className="pointer-events-none fixed bottom-4 right-4 hidden items-center gap-2 rounded-full bg-card px-3 py-1.5 text-xs text-muted-foreground shadow md:flex">
          <UserIcon className="h-3.5 w-3.5" /> {user.email} · {user.role}
        </div>
      )}
    </div>
  );
}
