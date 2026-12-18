import Link from "next/link";
import { CATEGORIES, CATEGORY_LABEL, feedHref } from "@/lib/post-meta";

type Props = { type?: string; category?: string };

const item = (active: boolean) =>
  `block rounded-lg px-3 py-2 text-sm transition ${active ? "bg-navy-800 font-semibold text-white" : "text-slate-700 hover:bg-slate-100"}`;

export default function Sidebar({ type, category }: Props) {
  const all = !type && !category;
  return (
    <nav className="space-y-6">
      <div className="space-y-1">
        <Link href="/home" className={item(all)}>News Feed</Link>
        <Link href={feedHref({ type: "ANNOUNCEMENT" })} className={item(type === "ANNOUNCEMENT" && !category)}>Announcements</Link>
        <Link href={feedHref({ type: "UPDATE" })} className={item(type === "UPDATE" && !category)}>Updates</Link>
        <span className="block cursor-not-allowed rounded-lg px-3 py-2 text-sm text-slate-400">Events <span className="text-xs">(soon)</span></span>
        <Link href="/access" className={item(false)}>My access</Link>
      </div>
      <div>
        <h2 className="mb-2 px-3 text-xs font-semibold uppercase tracking-wide text-slate-500">Category</h2>
        <div className="space-y-1">
          {CATEGORIES.map((c) => (
            <Link key={c} href={feedHref({ type, category: c })} className={item(category === c)}>
              {CATEGORY_LABEL[c]}
            </Link>
          ))}
        </div>
      </div>
    </nav>
  );
}
