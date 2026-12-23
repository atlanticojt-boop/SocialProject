import { requirePageUser } from "@/lib/guards";
import { audience } from "@/lib/post-access";
import Link from "next/link";
import { db } from "@/lib/db";
import { CATEGORY_LABEL, formatWhen } from "@/lib/post-meta";

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-emerald-900/10">
      <h2 className="mb-3 text-sm font-bold uppercase tracking-wide text-slate-700">{title}</h2>
      {children}
    </section>
  );
}

const SeeMore = ({ href }: { href: string }) => (
  <Link href={href} className="mt-3 block border-t border-slate-100 pt-3 text-center text-sm font-semibold text-emerald-700 hover:underline">
    See more →
  </Link>
);

const Empty = ({ text }: { text: string }) => <p className="text-sm text-slate-400">{text}</p>;

export default async function RightColumn() {
  const user = await requirePageUser();
  const now = new Date();
  const [pinned, events, updates] = await Promise.all([
    db.post.findMany({
      where: { deletedAt: null, AND: [audience(user)], status: "APPROVED", type: "ANNOUNCEMENT", pinnedAt: { not: null } },
      orderBy: { pinnedAt: "desc" },
      take: 5,
      select: { id: true, title: true, body: true, category: true },
    }),
    db.event.findMany({
      // An event that has started but not ended yet still counts as upcoming (same rule as /events).
      where: { OR: [{ startsAt: { gte: now } }, { endsAt: { gte: now } }] },
      orderBy: { startsAt: "asc" },
      take: 5,
      select: { id: true, title: true, startsAt: true, location: true },
    }),
    db.post.findMany({
      where: { deletedAt: null, AND: [audience(user)], status: "APPROVED", type: "UPDATE" },
      orderBy: { publishedAt: "desc" },
      take: 5,
      select: { id: true, title: true, publishedAt: true },
    }),
  ]);

  return (
    <div className="space-y-4">
      <Card title="Pinned announcements">
        {pinned.length === 0 ? (
          <Empty text="No pinned announcements." />
        ) : (
          <ul className="space-y-3">
            {pinned.map((p) => (
              <li key={p.id} className="text-sm">
                <Link href={`/posts/${p.id}`} className="font-medium text-emerald-950 hover:underline">📌 {p.title ?? p.body.slice(0, 60)}</Link>
                {p.category && <p className="text-xs text-slate-500">{CATEGORY_LABEL[p.category]}</p>}
              </li>
            ))}
          </ul>
        )}
        <SeeMore href="/home?type=ANNOUNCEMENT" />
      </Card>
      <Card title="Upcoming events">
        {events.length === 0 ? (
          <Empty text="No upcoming events." />
        ) : (
          <ul className="space-y-3">
            {events.map((e) => (
              <li key={e.id} className="text-sm">
                <Link href={`/events#event-${e.id}`} className="font-medium text-emerald-950 hover:underline">{e.title}</Link>
                <p className="text-xs text-slate-500" suppressHydrationWarning>
                  {formatWhen(e.startsAt.toISOString())}
                  {e.location ? ` · ${e.location}` : ""}
                </p>
              </li>
            ))}
          </ul>
        )}
        <SeeMore href="/events" />
      </Card>
      <Card title="Recent updates">
        {updates.length === 0 ? (
          <Empty text="No updates yet." />
        ) : (
          <ul className="space-y-3">
            {updates.map((u) => (
              <li key={u.id} className="text-sm">
                <Link href={`/posts/${u.id}`} className="font-medium text-emerald-950 hover:underline">{u.title}</Link>
                <p className="text-xs text-slate-500" suppressHydrationWarning>{formatWhen(u.publishedAt.toISOString())}</p>
              </li>
            ))}
          </ul>
        )}
        <SeeMore href="/home?type=UPDATE" />
      </Card>
    </div>
  );
}
