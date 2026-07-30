// Import your custom fetch client that handles the tokens
import { apiFetch } from "./client";

// 1. The Blueprint: Make sure these match your Laravel database columns!
export interface Post {
  id: number;
  user_id: number;
  title: string;
  body: string | null;
  main_file_path: string;
  thumbnail_path: string;
  status: string;
  created_at: string;
  user?: {
    id: number;
    name: string;
  };
  // For Like/Dislike
  is_liked?: boolean;
  is_disliked?: boolean;
  likes_count?: number;
  dislikes_count?: number;
  is_bookmarked?: boolean;
}
export interface PostComment {
  id: number;
  post_id: number;
  user_id: number;
  body: string;
  upvotes: number;
  downvotes: number;
  user_vote?: "up" | "down" | null;
  user: {
    id: number;
    name: string;
  };
}
// to handle Laravel's pagination structure
export interface PaginatedPosts {
  data: Post[];
  current_page: number;
  last_page: number;
  next_page_url: string | null;
  prev_page_url: string | null;
}

// Update the function to accept page and sort parameters
export const getPosts = async (
  page: number = 1,
  sort: "recent" | "liked" = "recent",
  filter: "published" | "all" = "published",
): Promise<PaginatedPosts> => {
  const token = localStorage.getItem("token");
  const response = await fetch(
    `
    http://localhost/api/posts?page=${page}&sort=${sort}&filter=${filter}`,
    {
      headers: {
        Accept: "application/json",
        ...(token && { Authorization: `Bearer ${token}` }),
      },
    },
  );

  if (!response.ok) {
    throw new Error("Failed to fetch feed");
  }

  return response.json();
};

export const getPost = async (id: string): Promise<Post> => {
  try {
    // Note the /posts/${id} in the URL
    const responseData = (await apiFetch(`/posts/${id}`)) as { data: Post } | Post;

    if ("data" in responseData) {
      return responseData.data;
    }
    return responseData;
  } catch (err: unknown) {
    console.error("API Fetch Error:", err);
    throw new Error("Failed to fetch the post details");
  }
};
// The new Create function that handles file uploads
export const createPost = async (formData: FormData): Promise<Post> => {
  const responseData = (await apiFetch("/posts", {
    method: "POST",
    body: formData,
  })) as { data: Post } | Post;

  if ("data" in responseData) {
    return responseData.data;
  }
  return responseData;
};

export const toggleLike = async (postId: number): Promise<void> => {
  try {
    await apiFetch(`/posts/${postId}/react`, {
      method: "POST",
      body: JSON.stringify({ type: "like" }), // Tell Laravel we are Liking
    });
  } catch (err) {
    console.error("Failed to toggle like:", err);
    throw err;
  }
};

export const toggleDislike = async (postId: number): Promise<void> => {
  try {
    await apiFetch(`/posts/${postId}/react`, {
      method: "POST",
      body: JSON.stringify({ type: "dislike" }), // Tell Laravel we are Disliking
    });
  } catch (err) {
    console.error("Failed to toggle dislike:", err);
    throw err;
  }
};

export const getComments = async (postId: number): Promise<PostComment[]> => {
  try {
    const responseData = (await apiFetch(`/posts/${postId}/comments`)) as
      | { data: PostComment[] }
      | PostComment[];
    if ("data" in responseData) return responseData.data;
    return responseData;
  } catch (err) {
    console.error("Failed to fetch comments:", err);
    return [];
  }
};

// We change this from Promise<void> to Promise<PostComment> to bring the comment back!
export const addComment = async (postId: number, textString: string): Promise<PostComment> => {
  try {
    const responseData = (await apiFetch(`/posts/${postId}/comments`, {
      method: "POST",
      body: JSON.stringify({ body: textString }),
    })) as { comment: PostComment } | PostComment;

    if ("comment" in responseData) {
      return responseData.comment;
    }
    return responseData;
  } catch (err) {
    console.error("Failed to post comment:", err);
    throw err;
  }
};
export const voteComment = async (commentId: number, type: "up" | "down"): Promise<void> => {
  try {
    await apiFetch(`/comments/${commentId}/vote`, {
      method: "POST",
      body: JSON.stringify({ type }),
    });
  } catch (err) {
    console.error("Failed to vote on comment:", err);
    throw err;
  }
};
// Update an existing comment
export const updateComment = async (commentId: number, body: string): Promise<PostComment> => {
  try {
    return (await apiFetch(`/comments/${commentId}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json", // <-- THE FIX IS HERE!
      },
      body: JSON.stringify({ body }),
    })) as PostComment;
  } catch (err) {
    console.error("Update Comment Error:", err);
    throw new Error("Failed to update comment");
  }
};

// Delete a comment
export const deleteComment = async (commentId: number): Promise<void> => {
  try {
    await apiFetch(`/comments/${commentId}`, {
      method: "DELETE",
    });
  } catch (err) {
    console.error("Delete Comment Error:", err);
    throw new Error("Failed to delete comment");
  }
};

// Toggle a bookmark status
export const toggleBookmark = async (postId: number): Promise<{ is_bookmarked: boolean }> => {
  try {
    return await apiFetch(`/posts/${postId}/bookmark`, { method: "POST" });
  } catch (error) {
    console.error("Error toggling bookmark:", error);
    throw new Error("Failed to toggle bookmark");
  }
};

// Fetch user's bookmarked posts array
export const getBookmarkedPosts = async (): Promise<Post[]> => {
  try {
    // THE FIX: We add `as { data: Post[] }` so TypeScript knows exactly what is inside!
    const response = (await apiFetch("/bookmarks")) as { data: Post[] };
    return response.data;
  } catch (error) {
    console.error("Error fetching bookmarks:", error);
    throw new Error("Failed to fetch bookmarks");
  }
};

//Fetch user profile data
// Fetch the user's activity feed (Liked posts)
export const getProfileFeed = async (): Promise<Post[]> => {
  try {
    const response = (await apiFetch("/profile/feed")) as { data: Post[] };
    return response.data;
  } catch (error) {
    console.error("Error fetching profile feed:", error);
    throw new Error("Failed to fetch activity feed");
  }
};
