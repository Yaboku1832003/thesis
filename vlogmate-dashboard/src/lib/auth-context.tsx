import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { apiFetch, setToken, clearToken, getToken } from "./api/client";

// This tells TypeScript exactly what our Laravel database user looks like
type AuthUser = { id: string; name: string; email: string; role: "admin" | "user" };

type AuthContextValue = {
  user: AuthUser | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  register: (
    name: string,
    email: string,
    password: string,
    password_confirmation: string,
  ) => Promise<{ ok: boolean; error?: string }>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  // 1. ON PAGE LOAD: Check if we have a token. If yes, ask Laravel who is logged in!
  useEffect(() => {
    const token = getToken();
    if (!token) {
      setLoading(false);
      return;
    }

    // Hits the GET /api/user route in Laravel
    apiFetch<AuthUser>("/user")
      .then(setUser)
      .catch(() => clearToken())
      .finally(() => setLoading(false));
  }, []);

  // 2. THE LOGIN FUNCTION
  const login: AuthContextValue["login"] = async (email, password) => {
    try {
      const data = await apiFetch<{ token: string; user: AuthUser }>("/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      setToken(data.token);
      setUser(data.user);
      return { ok: true };
    } catch (e) {
      let errorMessage = "An unknown error occurred";
      if (e instanceof Error) {
        errorMessage = e.message;
      } else if (typeof e === "object" && e !== null) {
        // If apiFetch threw the raw JSON object, convert it to a string!
        errorMessage = JSON.stringify(e);
      } else if (typeof e === "string") {
        errorMessage = e;
      }
      return { ok: false, error: errorMessage };
    }
  };

  // 3. THE REGISTER FUNCTION
  const register: AuthContextValue["register"] = async (
    name,
    email,
    password,
    password_confirmation,
  ) => {
    try {
      const data = await apiFetch<{ token: string; user: AuthUser }>("/register", {
        method: "POST",
        body: JSON.stringify({ name, email, password, password_confirmation }),
      });
      setToken(data.token);
      setUser(data.user);
      return { ok: true };
    } catch (e) {
      let errorMessage = "An unknown error occurred";
      if (e instanceof Error) {
        errorMessage = e.message;
      } else if (typeof e === "object" && e !== null) {
        errorMessage = JSON.stringify(e);
      } else if (typeof e === "string") {
        errorMessage = e;
      }
      return { ok: false, error: errorMessage };
    }
  };

  // 4. THE LOGOUT FUNCTION
  const logout = async () => {
    try {
      await apiFetch("/logout", { method: "POST" });
    } catch (e) {
      console.error("Server-side Logout error", e);
    } finally {
      clearToken();
      setUser(null);
    }
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
