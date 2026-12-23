"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import type { RoleName } from "@prisma/client";
import { can } from "@/lib/permissions";
import { CATEGORIES, CATEGORY_LABEL, feedHref } from "@/lib/post-meta";

const item = (active: boolean) =>
  `block rounded-lg border-l-4 px-3 py-2 text-sm transition ${
    active
      ? "border-lime-400 bg-emerald-700 font-semibold text-white shadow-sm"
      : "border-transparent text-slate-700 hover:bg-emerald-50 hover:text-emerald-900"
  }`;

const heading = "mb-2 px-3 text-xs font-semibold text-emerald-800/70";

export default function Sidebar({ userId, role }: { userId: string; role: RoleName }) {
  const pathname = usePathname();
  const sp = useSearchParams();
  const type = sp.get("type") ?? undefined;
  const category = sp.get("category") ?? undefined;
  const onFeed = pathname === "/home";
  const actor = { id: userId, role };
  const showManagement = can(actor, "dashboard:admin") || can(actor, "user:manage") || can(actor, "system:manage");

  return (
    <nav className="space-y-6 rounded-2xl bg-white/80 p-3 shadow-sm ring-1 ring-emerald-900/10 backdrop-blur" aria-label="Sidebar">
      <div className="space-y-1">
        <Link href="/home" className={item(onFeed && !type && !category)}>News Feed</Link>
        <Link href={feedHref({ type: "ANNOUNCEMENT" })} className={item(onFeed && type === "ANNOUNCEMENT" && !category)}>Announcements</Link>
        <Link href={feedHref({ type: "UPDATE" })} className={item(onFeed && type === "UPDATE" && !category)}>Updates</Link>
        <Link href="/events" className={item(pathname.startsWith("/events"))}>Events</Link>
        <Link href="/people" className={item(pathname === "/people" || (pathname.startsWith("/people/") && pathname !== `/people/${userId}`))}>People</Link>
        <Link href={`/people/${userId}`} className={item(pathname === `/people/${userId}`)}>My profile</Link>
        <Link href="/access" className={item(pathname === "/access")}>My access</Link>
      </div>

      {showManagement && (
        <div>
          <h2 className={heading}>Management</h2>
          <div className="space-y-1">
            {can(actor, "post:approve") && <Link href="/approvals" className={item(pathname === "/approvals")}>Approvals</Link>}
            {can(actor, "dashboard:admin") && <Link href="/dashboard" className={item(pathname === "/dashboard")}>Dashboard</Link>}
            {can(actor, "user:manage") && <Link href="/users" className={item(pathname === "/users")}>Users</Link>}
            {can(actor, "system:manage") && <Link href="/logs" className={item(pathname === "/logs")}>Activity logs</Link>}
            {can(actor, "system:manage") && <Link href="/settings" className={item(pathname === "/settings")}>Settings</Link>}
          </div>
        </div>
      )}

      <div>
        <h2 className={heading}>Category</h2>
        <div className="space-y-1">
          {CATEGORIES.map((c) => (
            <Link key={c} href={feedHref({ type, category: c })} className={item(onFeed && category === c)}>
              {CATEGORY_LABEL[c]}
            </Link>
          ))}
        </div>
      </div>
    </nav>
  );
}
