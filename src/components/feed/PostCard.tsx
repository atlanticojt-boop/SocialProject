"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import CommentSection from "./CommentSection";
import {
  CATEGORIES, CATEGORY_LABEL, CATEGORY_STYLE, TYPE_LABEL, formatWhen, initials, type CategoryName, type PostDTO,
} from "@/lib/post-meta";

export default function PostCard({ post: initial, defaultShowComments = false }: { post: PostDTO; defaultShowComments?: boolean }) {
  const router = useRouter();
  const [post, setPost] = useState(initial);
  const [gone, setGone] = useState(false);
  const [menu, setMenu] = useState(false);
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState(post.title ?? "");
  const [body, setBody] = useState(post.body);
  const [category, setCategory] = useState<CategoryName | "">(post.category ?? "");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [showComments, setShowComments] = useState(defaultShowComments);
  const [commentCount, setCommentCount] = useState(initial.commentCount);

  if (gone) return null;

  async function togglePin() {
    setMenu(false);
    const res = await fetch(`/api/posts/${post.id}/pin`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pinned: !post.pinnedAt }),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok) {
      setPost(data.post);
      router.refresh();
    } else {
      window.alert(data.error || "Could not update the pin.");
    }
  }

  async function save() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/posts/${post.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, body, category: category || null }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const fieldMsg = data.fieldErrors ? Object.values(data.fieldErrors).flat().filter(Boolean)[0] : null;
        setError((fieldMsg as string) || data.error || "Could not save.");
        return;
      }
      setPost(data.post);
      setEditing(false);
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!window.confirm("Delete this post? This cannot be undone.")) return;
    setMenu(false);
    const res = await fetch(`/api/posts/${post.id}`, { method: "DELETE" });
    if (res.ok) {
      setGone(true);
      router.refresh();
    } else {
      const data = await res.json().catch(() => ({}));
      window.alert(data.error || "Could not delete the post.");
    }
  }

  return (
    <article className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-emerald-900/10">
      <header className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-700 text-sm font-semibold text-white">
          {initials(post.author.fullName)}
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-emerald-950">{post.author.fullName}</p>
          <p className="truncate text-xs text-slate-500">
            {[post.author.position, post.author.department].filter(Boolean).join(" · ") || "Atlantic Grains"}
          </p>
          <p className="text-xs text-slate-400" suppressHydrationWarning>{formatWhen(post.publishedAt)}</p>
        </div>
        {(post.canEdit || post.canDelete || post.canPin) && (
          <div className="relative">
            <button onClick={() => setMenu(!menu)} aria-label="Post options" className="rounded-lg px-2 py-1 text-slate-400 hover:bg-slate-100">
              •••
            </button>
            {menu && (
              <div className="absolute right-0 z-10 mt-1 w-36 rounded-lg bg-white py-1 text-sm shadow-lg ring-1 ring-emerald-900/10">
                {post.canPin && (
                  <button onClick={togglePin} className="block w-full px-3 py-1.5 text-left hover:bg-slate-50">
                    {post.pinnedAt ? "Unpin" : "Pin to top"}
                  </button>
                )}
                {post.canEdit && (
                  <button onClick={() => { setEditing(true); setMenu(false); }} className="block w-full px-3 py-1.5 text-left hover:bg-slate-50">
                    Edit
                  </button>
                )}
                {post.canDelete && (
                  <button onClick={remove} className="block w-full px-3 py-1.5 text-left text-red-600 hover:bg-red-50">
                    Delete
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </header>

      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        {post.pinnedAt && <span className="rounded-full bg-lime-400/20 px-2 py-0.5 text-xs font-semibold text-lime-700">📌 Pinned</span>}
        {post.type !== "POST" && <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-800">{TYPE_LABEL[post.type]}</span>}
        {post.category && <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${CATEGORY_STYLE[post.category]}`}>{CATEGORY_LABEL[post.category]}</span>}
        {post.isImportant && <span className="rounded-full bg-red-100 px-2 py-0.5 text-xs font-semibold text-red-700">Important</span>}
      </div>

      {editing ? (
        <div className="mt-3 space-y-2">
          {post.type !== "POST" && (
            <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={150} className="w-full rounded-lg border border-emerald-900/15 px-3 py-2 text-sm font-medium" />
          )}
          <textarea value={body} onChange={(e) => setBody(e.target.value)} maxLength={5000} rows={4} className="w-full rounded-lg border border-emerald-900/15 px-3 py-2 text-sm" />
          <select value={category} onChange={(e) => setCategory(e.target.value as CategoryName | "")} className="rounded-lg border border-emerald-900/15 bg-white px-2 py-1.5 text-sm">
            <option value="">No category</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>{CATEGORY_LABEL[c]}</option>
            ))}
          </select>
          {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
          <div className="flex gap-2">
            <button onClick={save} disabled={busy || !body.trim()} className="rounded-lg bg-emerald-700 px-3 py-1.5 text-sm font-medium text-white disabled:opacity-50">
              {busy ? "Saving…" : "Save"}
            </button>
            <button onClick={() => { setEditing(false); setTitle(post.title ?? ""); setBody(post.body); setCategory(post.category ?? ""); setError(null); }} className="rounded-lg border border-emerald-900/15 px-3 py-1.5 text-sm">
              Cancel
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-2">
          {post.title && <h3 className="text-base font-semibold text-emerald-950">{post.title}</h3>}
          <p className="mt-1 whitespace-pre-wrap break-words text-sm text-slate-700">{post.body}</p>
        </div>
      )}

      {post.media.length > 0 && (
        <div className={`mt-3 grid gap-2 ${post.media.length > 1 ? "sm:grid-cols-2" : ""}`}>
          {post.media.map((m) =>
            m.kind === "IMAGE" ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={m.id} src={`/api/media/${m.id}`} alt="" loading="lazy" className="max-h-96 w-full rounded-xl bg-slate-100 object-cover" />
            ) : (
              <video key={m.id} src={`/api/media/${m.id}`} controls preload="metadata" className="max-h-96 w-full rounded-xl bg-black" />
            ),
          )}
        </div>
      )}

      <footer className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2">
        <button onClick={() => setShowComments(!showComments)} className="rounded-lg px-2 py-1 text-sm text-slate-600 hover:bg-slate-100">
          💬 {commentCount} {commentCount === 1 ? "comment" : "comments"}
        </button>
        {!defaultShowComments && (
          <Link href={`/posts/${post.id}`} className="rounded-lg px-2 py-1 text-sm font-medium text-emerald-700 hover:bg-slate-100">
            View Full Post
          </Link>
        )}
      </footer>
      {showComments && (
        <CommentSection postId={post.id} canComment={post.canComment} onCountChange={(d) => setCommentCount((c) => Math.max(0, c + d))} />
      )}
    </article>
  );
}
