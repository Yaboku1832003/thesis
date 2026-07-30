import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { Lock } from "lucide-react";
import { useAuth } from "@/lib/auth-context";

export function Protected({
  children,
  adminOnly = false,
}: {
  children: ReactNode;
  adminOnly?: boolean;
}) {
  const { user } = useAuth();
  if (!user) {
    return (
      <div className="mx-auto max-w-md rounded-2xl border border-border bg-card p-8 text-center">
        <div className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-muted">
          <Lock className="h-5 w-5" />
        </div>
        <h2 className="mt-4 text-xl font-bold">Sign in required</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          You need an account to access this page.
        </p>
        <div className="mt-5 flex justify-center gap-2">
          <Link
            to="/login"
            className="rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground"
          >
            Login
          </Link>
          <Link
            to="/register"
            className="rounded-md border border-input px-4 py-2 text-sm font-semibold"
          >
            Register
          </Link>
        </div>
      </div>
    );
  }
  if (adminOnly && !["admin", "super_admin"].includes(user.role)) {
    return (
      <div className="mx-auto max-w-md rounded-2xl border border-border bg-card p-8 text-center">
        <h2 className="text-xl font-bold">Admins only</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Your account doesn't have access to this section.
        </p>
      </div>
    );
  }
  return <>{children}</>;
}
