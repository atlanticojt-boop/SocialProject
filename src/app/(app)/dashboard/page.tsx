import { audience, visiblePost } from "@/lib/post-access";
import Link from "next/link";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requirePageUser } from "@/lib/guards";
import { can } from "@/lib/permissions";
import { initials, TYPE_LABEL, type PostTypeName } from "@/lib/post-meta";
import { actionLabel } from "@/lib/user-meta";

const TZ = "Asia/Manila";
const dayKey = (d: Date) => d.toLocaleDateString("en-CA", { timeZone: TZ });
const dayLabel = (d: Date) => d.toLocaleDateString("en-US", { timeZone: TZ, weekday: "short" });
const DAY = 24 * 60 * 60 * 1000;

function Stat({ label, value, hint, href }: { label: string; value: number; hint?: string; href?: string }) {
  const body = (
    <div className="h-full rounded-2xl bg-white p-5 shadow-sm ring-1 ring-emerald-900/10 transition hover:ring-emerald-400">
      <p className="text-sm text-slate-500">{label}</p>
      <p className="mt-1 text-3xl font-semibold tabular-nums text-emerald-950">{value.toLocaleString()}</p>
      {hint && <p className="mt-1 text-xs text-emerald-700">{hint}</p>}
    </div>
  );
  return href ? <Link href={href}>{body}</Link> : body;
}

export default async function DashboardPage() {
  const user = await requirePageUser();
  if (!can(user, "dashboard:admin")) redirect("/home");
  const isDev = can(user, "system:manage");

  const now = new Date();
  const weekAgo = new Date(now.getTime() - 7 * DAY);
  const monthAgo = new Date(now.getTime() - 30 * DAY);
  const dayAgo = new Date(now.getTime() - DAY);

  const [activeUsers, newUsers, posts, announcements, upcomingEvents, comments, weekPosts, recentPosts, recentComments] = await Promise.all([
    db.user.count({ where: { isActive: true } }),
    db.user.count({ where: { createdAt: { gte: monthAgo } } }),
    db.post.count({ where: { status: "APPROVED", deletedAt: null } }),
    db.post.count({ where: { status: "APPROVED", deletedAt: null, type: "ANNOUNCEMENT" } }),
    db.event.count({ where: { OR: [{ startsAt: { gte: now } }, { endsAt: { gte: now } }] } }),
    db.comment.count({ where: { deletedAt: null } }),
    db.post.findMany({ where: { AND: [audience(user)], status: "APPROVED", deletedAt: null, publishedAt: { gte: weekAgo } }, select: { publishedAt: true } }),
    db.post.findMany({ where: { AND: [audience(user)], status: "APPROVED", deletedAt: null }, orderBy: { publishedAt: "desc" }, take: 5, include: { author: { select: { fullName: true } } } }),
    db.comment.findMany({ where: { deletedAt: null, post: visiblePost(user) }, orderBy: { createdAt: "desc" }, take: 5, include: { author: { select: { fullName: true } }, post: { select: { id: true, title: true, body: true } } } }),
  ]);

  // Posts per day for the last 7 days (today last).
  const days = Array.from({ length: 7 }, (_, i) => new Date(now.getTime() - (6 - i) * DAY));
  const counts = new Map<string, number>();
  for (const p of weekPosts) counts.set(dayKey(p.publishedAt), (counts.get(dayKey(p.publishedAt)) ?? 0) + 1);
  const series = days.map((d) => ({ label: dayLabel(d), n: counts.get(dayKey(d)) ?? 0 }));
  const peak = Math.max(1, ...series.map((s) => s.n));

  const dev = isDev
    ? await Promise.all([
        db.session.count({ where: { expiresAt: { gt: now } } }),
        db.user.count({ where: { lockedUntil: { gt: now } } }),
        db.activityLog.count({ where: { action: "auth.login", createdAt: { gte: dayAgo } } }),
        db.activityLog.count({ where: { action: { in: ["auth.login_failed", "auth.account_locked"] }, createdAt: { gte: dayAgo } } }),
        db.activityLog.findMany({ orderBy: { createdAt: "desc" }, take: 8, include: { actor: { select: { fullName: true } } } }),
      ])
    : null;

  const snippet = (p: { title: string | null; body: string }) => (p.title || p.body).slice(0, 90);

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-emerald-950">{isDev ? "Developer dashboard" : "Admin dashboard"}</h1>
        <p className="text-sm text-slate-500">How Atlantic Connect is being used.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Stat label="Active users" value={activeUsers} hint={`${newUsers} added in the last 30 days`} href={can(user, "user:manage") ? "/users" : undefined} />
        <Stat label="Posts" value={posts} hint={`${announcements} announcements`} href="/home" />
        <Stat label="Upcoming events" value={upcomingEvents} href="/events" />
        <Stat label="Comments" value={comments} />
        <Stat label="Posts this week" value={weekPosts.length} />
      </div>

      <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-emerald-900/10">
        <h2 className="text-sm font-semibold text-emerald-950">Posts in the last 7 days</h2>
        <div className="mt-4 flex h-40 items-end gap-3" role="img" aria-label={`Posts per day: ${series.map((s) => `${s.label} ${s.n}`).join(", ")}`}>
          {series.map((s, i) => (
            <div key={i} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
              <span className="text-xs tabular-nums text-slate-500">{s.n}</span>
              <div className={`w-full rounded-t-lg ${i === series.length - 1 ? "bg-lime-400" : "bg-emerald-600"}`} style={{ height: `${Math.max(4, (s.n / peak) * 100)}%`, opacity: s.n === 0 ? 0.25 : 1 }} />
              <span className="text-xs text-slate-500">{s.label}</span>
            </div>
          ))}
        </div>
      </section>

      {dev && (
        <section>
          <h2 className="mb-3 text-sm font-semibold text-emerald-950">System health (last 24 hours)</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Stat label="Live sessions" value={dev[0]} />
            <Stat label="Successful sign-ins" value={dev[2]} />
            <Stat label="Failed sign-ins" value={dev[3]} hint={dev[3] > 0 ? "Review in Activity logs" : undefined} href="/logs?group=auth" />
            <Stat label="Locked accounts" value={dev[1]} href="/users" />
          </div>
        </section>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-emerald-900/10">
          <h2 className="mb-3 text-sm font-semibold text-emerald-950">Latest posts</h2>
          {recentPosts.length === 0 ? <p className="text-sm text-slate-500">No posts yet.</p> : (
            <ul className="space-y-3">
              {recentPosts.map((p) => (
                <li key={p.id}>
                  <Link href={`/posts/${p.id}`} className="block rounded-lg p-2 hover:bg-emerald-50">
                    <p className="truncate text-sm font-medium text-slate-800">{snippet(p)}</p>
                    <p className="text-xs text-slate-500">{TYPE_LABEL[p.type as PostTypeName]} · {p.author.fullName} · {p.publishedAt.toLocaleDateString("en-PH", { timeZone: TZ, dateStyle: "medium" })}</p>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-emerald-900/10">
          <h2 className="mb-3 text-sm font-semibold text-emerald-950">Latest comments</h2>
          {recentComments.length === 0 ? <p className="text-sm text-slate-500">No comments yet.</p> : (
            <ul className="space-y-3">
              {recentComments.map((c) => (
                <li key={c.id}>
                  <Link href={`/posts/${c.post.id}`} className="block rounded-lg p-2 hover:bg-emerald-50">
                    <p className="truncate text-sm text-slate-800">{c.body}</p>
                    <p className="truncate text-xs text-slate-500">{c.author.fullName} on “{snippet(c.post)}”</p>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {dev && (
        <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-emerald-900/10">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-emerald-950">Recent activity</h2>
            <Link href="/logs" className="text-xs font-medium text-emerald-700 hover:underline">View all logs</Link>
          </div>
          <ul className="divide-y divide-emerald-900/10">
            {dev[4].map((l) => (
              <li key={l.id} className="flex items-center gap-3 py-2.5">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-xs font-semibold text-emerald-800">{l.actor ? initials(l.actor.fullName) : "?"}</div>
                <p className="min-w-0 flex-1 truncate text-sm text-slate-700"><span className="font-medium">{l.actor?.fullName ?? "Unknown"}</span> · {actionLabel(l.action)}</p>
                <time className="shrink-0 text-xs text-slate-400" dateTime={l.createdAt.toISOString()}>{l.createdAt.toLocaleString("en-PH", { timeZone: TZ, dateStyle: "medium", timeStyle: "short" })}</time>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
