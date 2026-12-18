import Composer from "@/components/feed/Composer";
import FeedList from "@/components/feed/FeedList";
import PostCard from "@/components/feed/PostCard";
import RightColumn from "@/components/feed/RightColumn";
import Sidebar from "@/components/feed/Sidebar";
import { requirePageUser } from "@/lib/guards";
import { can } from "@/lib/permissions";
import { CATEGORIES, CATEGORY_LABEL, feedHref, TYPE_LABEL } from "@/lib/post-meta";
import { listPosts, parseCategory, parseType } from "@/lib/posts";
import Link from "next/link";

export default async function FeedPage({
  searchParams,
}: {
  searchParams: Promise<{ type?: string; category?: string }>;
}) {
  const user = await requirePageUser();
  const sp = await searchParams;
  const type = parseType(sp.type);
  const category = parseCategory(sp.category);
  const filtered = !!(type || category);

  // Pinned posts get their own section on the unfiltered feed and are left out of the main list there.
  const pinnedResult = filtered ? null : await listPosts({ user, pinned: "only", take: 20 });
  const feed = await listPosts({ user, type, category, pinned: filtered ? "any" : "exclude" });

  const canCompose = can({ id: user.id, role: user.role }, "post:create");
  const heading = filtered
    ? [type ? TYPE_LABEL[type] + "s" : null, category ? CATEGORY_LABEL[category] : null].filter(Boolean).join(" · ")
    : "News Feed";

  return (
    <div className="grid gap-6 lg:grid-cols-[210px_minmax(0,1fr)_300px]">
      <aside className="hidden lg:block">
        <div className="sticky top-24">
          <Sidebar type={type} category={category} />
        </div>
      </aside>

      {/* Small screens: filters as a scrollable row of chips instead of the sidebar. */}
      <div className="-mt-2 flex gap-2 overflow-x-auto pb-1 lg:hidden">
        {[{ label: "All", href: "/home", active: !filtered }, ...CATEGORIES.map((c) => ({ label: CATEGORY_LABEL[c], href: feedHref({ type, category: c }), active: category === c }))].map((c) => (
          <Link key={c.label} href={c.href} className={`shrink-0 rounded-full px-3 py-1 text-sm ${c.active ? "bg-navy-800 text-white" : "bg-white text-slate-700 ring-1 ring-slate-200"}`}>
            {c.label}
          </Link>
        ))}
      </div>

      <section className="min-w-0 space-y-4">
        <h1 className="text-xl font-semibold text-navy-900">{heading}</h1>
        {canCompose && <Composer authorName={user.fullName} />}

        {pinnedResult && pinnedResult.posts.length > 0 && (
          <div className="space-y-4">
            <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500">Pinned</h2>
            {pinnedResult.posts.map((p) => (
              <PostCard key={p.id} post={p} />
            ))}
          </div>
        )}

        <FeedList
          key={feed.posts.map((p) => p.id + p.updatedAt).join("|")}
          initialPosts={feed.posts}
          initialCursor={feed.nextCursor}
          type={type}
          category={category}
          excludePinned={!filtered}
        />
      </section>

      <aside className="min-w-0 lg:block">
        <div className="lg:sticky lg:top-24">
          <RightColumn />
        </div>
      </aside>
    </div>
  );
}
