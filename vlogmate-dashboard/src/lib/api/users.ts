// Define the shape of your User so TypeScript can help you catch errors
export interface User {
  id: number;
  name: string;
  email: string;
  role: string;
  profile_photo_path: string | null;
  suspended_until: string | null;
  status: "active" | "suspended";
  joined: string;
  created_at?: string;
  comments_count?: number;
  reactions_count?: number;
  bio?: string;
}

// Helper function to get the auth token and format headers
const getHeaders = () => {
  const token = localStorage.getItem("token");
  return {
    "Content-Type": "application/json",
    Accept: "application/json",
    Authorization: `Bearer ${token}`,
  };
};

// Assuming your Laravel backend is on localhost:8000.
// (If you use a .env file, change this to import.meta.env.VITE_API_URL)
const API_URL = "http://localhost/api";

/**
 * Fetch all users for the Admin Table
 */
export async function getUsers(): Promise<User[]> {
  const response = await fetch(`${API_URL}/users`, {
    method: "GET",
    headers: getHeaders(),
  });

  if (!response.ok) throw new Error("Failed to fetch users");
  return response.json();
}

/**
 * Suspend a user for a specific number of days
 */
export async function suspendUser(userId: number, days: number): Promise<void> {
  const response = await fetch(`${API_URL}/users/${userId}/suspend`, {
    method: "POST",
    headers: getHeaders(),
    body: JSON.stringify({ days }),
  });

  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData.message || "Failed to suspend user");
  }
}

/**
 * Instantly lift a suspension
 */
export async function unsuspendUser(userId: number): Promise<void> {
  const response = await fetch(`${API_URL}/users/${userId}/unsuspend`, {
    method: "POST",
    headers: getHeaders(),
  });

  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData.message || "Failed to lift suspension");
  }
}

/**
 * Permanently delete a user
 */
export async function deleteUser(userId: number): Promise<void> {
  const response = await fetch(`${API_URL}/users/${userId}`, {
    method: "DELETE",
    headers: getHeaders(),
  });

  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData.message || "Failed to delete user");
  }
}

/**
 * Update a user's role (admin or user)
 */
export async function updateUserRole(userId: number, role: "admin" | "user"): Promise<void> {
  const response = await fetch(`${API_URL}/users/${userId}/role`, {
    method: "PUT",
    headers: getHeaders(),
    body: JSON.stringify({ role }),
  });

  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData.message || "Failed to update role");
  }
}

/**
 * Fetch the currently logged-in user's profile data
 */
export async function getCurrentProfile(): Promise<User> {
  const response = await fetch(`${API_URL}/profile`, {
    // Changed from /user to /profile
    method: "GET",
    headers: getHeaders(),
  });

  if (!response.ok) {
    if (response.status === 401) {
      localStorage.removeItem("token");
      window.location.href = "/login";
    }
    throw new Error("Failed to load profile data");
  }

  return response.json();
}

/**
 * Update the currently logged-in user's profile
 */
export async function updateUserProfile(data: {
  name?: string;
  email?: string;
  bio?: string;
  current_password?: string;
  new_password?: string;
}) {
  const response = await fetch(`${API_URL}/profile`, {
    // Changed from /user/profile to /profile
    method: "PUT",
    headers: getHeaders(),
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData.message || "Failed to update profile");
  }
  return response.json();
}

/**
 * Upload a new profile image
 */
// 1. Image Upload API
export async function updateProfileImage(file: File) {
  const formData = new FormData();
  formData.append("profile_photo", file);

  const response = await fetch(`${API_URL}/profile/image`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${localStorage.getItem("token")}`,
      Accept: "application/json",
      // DO NOT put 'Content-Type' here. The browser handles it for FormData.
    },
    body: formData,
  });

  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData.message || "Failed to upload image");
  }
  return response.json();
}

// 2. Liked Posts API
export async function getLikedPosts() {
  const response = await fetch(`${API_URL}/profile/feed`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${localStorage.getItem("token")}`,
      Accept: "application/json",
    },
  });

  if (!response.ok) throw new Error("Failed to fetch liked posts");
  return response.json();
}
