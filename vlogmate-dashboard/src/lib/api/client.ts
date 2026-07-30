// src/lib/api/client.ts

// 1. Point to your local Nginx Docker port
const BASE = import.meta.env.VITE_API_BASE_URL ?? "http://localhost/api";

// 2. Token Helpers
export function getToken(): string | null {
  return localStorage.getItem("token");
}

export function setToken(token: string): void {
  localStorage.setItem("token", token);
}

export function clearToken(): void {
  localStorage.removeItem("token"); // 👈 Fixed from vlog_token to token!
}

// 3. The Master Fetch Wrapper
export async function apiFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();

  // Detect if we are sending files (FormData)
  const isFormData = options.body instanceof FormData;

  // Build headers dynamically
  const headers: Record<string, string> = {
    Accept: "application/json", // Crucial for Laravel Sanctum
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };

  //ONLY force JSON if it's a normal text request.
  // If it's a file, the browser sets the correct multipart boundaries automatically!
  if (!isFormData) {
    headers["Content-Type"] = "application/json";
  }

  // Allow passing custom headers
  Object.assign(headers, options.headers || {});

  const res = await fetch(`${BASE}${path}`, {
    ...options,
    headers,
  });

  // Handle expired/invalid tokens by kicking the user to login
  if (res.status === 401) {
    clearToken();
    window.location.href = "/login";
  }

  // 4. Global Error Handling
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({ message: "Unknown error" }));
    // If it's a 422, Laravel sends { errors: { email: [...] } }
    throw new Error(errorData.errors ? JSON.stringify(errorData.errors) : errorData.message);
  }

  // 5. Handle empty responses cleanly
  if (res.status === 204) return undefined as T;

  return res.json() as Promise<T>;
}
