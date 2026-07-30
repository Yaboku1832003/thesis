import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useAuth } from "@/lib/auth-context";

export const Route = createFileRoute("/login")({
  head: () => ({
    meta: [
      { title: "Login — Vlogish" },
      { name: "description", content: "Login to your Vlogish account." },
    ],
  }),
  component: LoginPage,
});

function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();

  // State Vaults
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<{ [key: string]: string }>({});
  const [isLoading, setIsLoading] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({}); // Clear any old errors before trying again
    setIsLoading(true); // Turn on the loading state

    // Tell Javascript to pause here until Laravel responds
    const res = await login(email, password);
    setIsLoading(false); // Turn off the loading state once we get a reply

    if (!res.ok) {
      try {
        const errorObj = JSON.parse(res.error || "{}"); // Attempt to parse the error message if it's a JSON string
        const formattedErrors: { [key: string]: string } = {};
        for (const key in errorObj) {
          formattedErrors[key] = errorObj[key][0]; // Grab just the first message
        }
        setErrors(formattedErrors);
      } catch {
        setErrors({ submit: res.error ?? "Registration failed" });
      }
      return;
    }
    // If we make it here, login was successful! Teleport to the feed.
    navigate({ to: "/feed" });
  };

  const inputCls =
    "w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary";

  return (
    <div className="mx-auto max-w-md">
      <div className="rounded-2xl border border-border bg-card p-6 sm:p-8">
        <h1 className="text-2xl font-bold">Welcome back</h1>
        <p className="mt-1 text-sm text-muted-foreground">Sign in to your account.</p>

        <form noValidate onSubmit={onSubmit} className="mt-6 space-y-4">
          <label className="block">
            <span className="mb-1 block text-sm font-medium">Email</span>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={inputCls}
              required
              disabled={isLoading}
            />
            {errors.email && <p className="text-sm text-destructive font-medium">{errors.email}</p>}
          </label>

          <label className="block">
            <span className="mb-1 block text-sm font-medium">Password</span>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={inputCls}
              required
              disabled={isLoading}
            />
            {errors.password && (
              <p className="text-sm text-destructive font-medium">{errors.password}</p>
            )}
          </label>
          {/* Dynamic Error Displays */}
          {errors.submit && (
            <p className="text-sm text-destructive font-medium"> {errors.submit} </p>
          )}
          <button
            type="submit"
            disabled={isLoading}
            className="w-full rounded-md bg-primary py-2.5 text-sm font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
          >
            {isLoading ? "Checking credentials..." : "Login"}
          </button>
        </form>

        <p className="mt-4 text-center text-sm text-muted-foreground">
          No account?
          <Link to="/register" className="font-semibold text-primary">
            Register
          </Link>
        </p>
      </div>
    </div>
  );
}
