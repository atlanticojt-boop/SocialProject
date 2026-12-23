"use client";

import { useState } from "react";
import type { PostDTO } from "@/lib/post-meta";
import PostCard from "./PostCard";

type Props = {
  initialPosts: PostDTO[];
  initialCursor: string | null;
  type?: string;
  category?: string;
  excludePinned: boolean;
  scope?: string;
};

export default function FeedList({ initialPosts, initialCursor, type, category, excludePinned, scope }: Props) {
  const [posts, setPosts] = useState(initialPosts);
  const [cursor, setCursor] = useState(initialCursor);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function loadMore() {
    if (!cursor) return;
    setLoading(true);
    setError(null);
    try {
      const q = new URLSearchParams({ cursor });
      if (type) q.set("type", type);
      if (category) q.set("category", category);
      if (scope) q.set("scope", scope);
      if (excludePinned) q.set("excludePinned", "1");
      const res = await fetch(`/api/posts?${q}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setPosts((p) => [...p, ...(data.posts as PostDTO[])]);
      setCursor(data.nextCursor);
    } catch {
      setError("Could not load more posts.");
    } finally {
      setLoading(false);
    }
  }

  if (posts.length === 0) {
    return (
      <div className="rounded-2xl bg-white p-10 text-center text-sm text-slate-500 shadow-sm ring-1 ring-emerald-900/10">
        Nothing here yet.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {posts.map((p) => (
        <PostCard key={p.id} post={p} />
      ))}
      {error && <p className="text-center text-sm text-red-600">{error}</p>}
      {cursor && (
        <div className="text-center">
          <button onClick={loadMore} disabled={loading} className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60">
            {loading ? "Loading…" : "Load more"}
          </button>
        </div>
      )}
    </div>
  );
}
