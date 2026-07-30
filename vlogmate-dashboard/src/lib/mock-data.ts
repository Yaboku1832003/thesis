export type Post = {
  id: string;
  title: string;
  videoUrl: string;
  description: string;
  category: string;
  author: string;
  thumbnail: string;
  createdAt: string;
  reactions: { love: number; like: number; dislike: number };
  comments: Comment[];
};

export type Comment = {
  id: string;
  author: string;
  text: string;
  createdAt: string;
};

export type User = {
  id: string;
  name: string;
  email: string;
  role: "admin" | "user";
  joinedAt: string;
};

export const mockPosts: Post[] = [
  {
    id: "p1",
    title: "Sunrise over Kyoto",
    videoUrl: "https://www.youtube.com/embed/dQw4w9WgXcQ",
    description: "A peaceful morning drone shot above the temples of Kyoto.",
    category: "Travel",
    author: "Aiko",
    thumbnail: "https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?w=800",
    createdAt: "2025-05-12",
    reactions: { love: 124, like: 88, dislike: 3 },
    comments: [
      { id: "c1", author: "Marco", text: "Stunning visuals!", createdAt: "2025-05-13" },
      { id: "c2", author: "Lina", text: "Adding Kyoto to my list.", createdAt: "2025-05-14" },
    ],
  },
  {
    id: "p2",
    title: "Building a React Hook in 10 Minutes",
    videoUrl: "https://www.youtube.com/embed/dQw4w9WgXcQ",
    description: "Quick walkthrough on creating a reusable custom hook.",
    category: "Tech",
    author: "Devon",
    thumbnail: "https://images.unsplash.com/photo-1517694712202-14dd9538aa97?w=800",
    createdAt: "2025-06-01",
    reactions: { love: 56, like: 210, dislike: 12 },
    comments: [{ id: "c3", author: "Sara", text: "Super clear, thanks!", createdAt: "2025-06-02" }],
  },
  {
    id: "p3",
    title: "Street Food Tour: Bangkok",
    videoUrl: "https://www.youtube.com/embed/dQw4w9WgXcQ",
    description: "Five stalls, five flavors, one unforgettable night.",
    category: "Food",
    author: "Priya",
    thumbnail: "https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=800",
    createdAt: "2025-06-10",
    reactions: { love: 302, like: 145, dislike: 5 },
    comments: [],
  },
];

export const mockUsers: User[] = [
  { id: "u1", name: "Aiko Tanaka", email: "aiko@vlog.app", role: "user", joinedAt: "2025-01-12" },
  { id: "u2", name: "Devon Reed", email: "devon@vlog.app", role: "user", joinedAt: "2025-02-04" },
  { id: "u3", name: "Priya Shah", email: "priya@vlog.app", role: "user", joinedAt: "2025-03-19" },
  { id: "u4", name: "Admin", email: "admin@vlog.app", role: "admin", joinedAt: "2024-12-01" },
];

export const jmeterMetrics = [
  { time: "00:00", latency: 120, throughput: 340 },
  { time: "00:05", latency: 135, throughput: 360 },
  { time: "00:10", latency: 142, throughput: 355 },
  { time: "00:15", latency: 128, throughput: 380 },
  { time: "00:20", latency: 150, throughput: 372 },
  { time: "00:25", latency: 165, throughput: 390 },
  { time: "00:30", latency: 158, throughput: 410 },
  { time: "00:35", latency: 140, throughput: 425 },
  { time: "00:40", latency: 132, throughput: 438 },
];
