import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { mockPosts, mockUsers, type Post, type Comment, type User } from "./mock-data";

type Reaction = "love" | "like" | "dislike";

type PostsContextValue = {
  posts: Post[];
  users: User[];
  bookmarks: string[];
  addPost: (
    p: Omit<Post, "id" | "createdAt" | "reactions" | "comments" | "author" | "thumbnail"> & {
      author?: string;
      thumbnail?: string;
    },
  ) => void;
  updatePost: (id: string, patch: Partial<Post>) => void;
  deletePost: (id: string) => void;
  react: (id: string, r: Reaction) => void;
  addComment: (id: string, author: string, text: string) => void;
  toggleBookmark: (id: string) => void;
  removeUser: (id: string) => void;
};

const Ctx = createContext<PostsContextValue | null>(null);
const POSTS_KEY = "vlog_posts";
const USERS_KEY = "vlog_users";
const BOOKMARKS_KEY = "vlog_bookmarks";

function load<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  const raw = localStorage.getItem(key);
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function PostsProvider({ children }: { children: ReactNode }) {
  const [posts, setPosts] = useState<Post[]>(mockPosts);
  const [users, setUsers] = useState<User[]>(mockUsers);
  const [bookmarks, setBookmarks] = useState<string[]>([]);

  useEffect(() => {
    setPosts(load(POSTS_KEY, mockPosts));
    setUsers(load(USERS_KEY, mockUsers));
    setBookmarks(load(BOOKMARKS_KEY, []));
  }, []);

  useEffect(() => {
    if (typeof window !== "undefined") localStorage.setItem(POSTS_KEY, JSON.stringify(posts));
  }, [posts]);
  useEffect(() => {
    if (typeof window !== "undefined") localStorage.setItem(USERS_KEY, JSON.stringify(users));
  }, [users]);
  useEffect(() => {
    if (typeof window !== "undefined")
      localStorage.setItem(BOOKMARKS_KEY, JSON.stringify(bookmarks));
  }, [bookmarks]);

  const value: PostsContextValue = {
    posts,
    users,
    bookmarks,
    addPost: (p) =>
      setPosts((prev) => [
        {
          id: crypto.randomUUID(),
          createdAt: new Date().toISOString().slice(0, 10),
          reactions: { love: 0, like: 0, dislike: 0 },
          comments: [],
          author: p.author ?? "You",
          thumbnail:
            p.thumbnail ?? "https://images.unsplash.com/photo-1485846234645-a62644f84728?w=800",
          title: p.title,
          videoUrl: p.videoUrl,
          description: p.description,
          category: p.category,
        },
        ...prev,
      ]),
    updatePost: (id, patch) =>
      setPosts((prev) => prev.map((p) => (p.id === id ? { ...p, ...patch } : p))),
    deletePost: (id) => setPosts((prev) => prev.filter((p) => p.id !== id)),
    react: (id, r) =>
      setPosts((prev) =>
        prev.map((p) =>
          p.id === id ? { ...p, reactions: { ...p.reactions, [r]: p.reactions[r] + 1 } } : p,
        ),
      ),
    addComment: (id, author, text) =>
      setPosts((prev) =>
        prev.map((p) =>
          p.id === id
            ? {
                ...p,
                comments: [
                  ...p.comments,
                  {
                    id: crypto.randomUUID(),
                    author,
                    text,
                    createdAt: new Date().toISOString().slice(0, 10),
                  } as Comment,
                ],
              }
            : p,
        ),
      ),
    toggleBookmark: (id) =>
      setBookmarks((prev) => (prev.includes(id) ? prev.filter((b) => b !== id) : [...prev, id])),
    removeUser: (id) => setUsers((prev) => prev.filter((u) => u.id !== id)),
  };

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function usePosts() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("usePosts must be used within PostsProvider");
  return ctx;
}
