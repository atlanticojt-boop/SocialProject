import Link from "next/link";
import { redirect } from "next/navigation";
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { requirePageUser } from "@/lib/guards";
import { can } from "@/lib/permissions";
import { actionLabel } from "@/lib/user-meta";

const PAGE_SIZE = 30;
const GROUPS = ["auth", "post", "comment", "event", "user", "profile", "system"] as const;
const GROUP_LABEL: Record<(typeof GROUPS)[number], string> = {
  auth: "Sign-in and security", post: "Posts", comment: "Comments", event: "Events", user: "Accounts", profile: "Profiles", system: "System",
};
const TZ = "Asia/Manila";

export default async function LogsPage({ searchParams }: { searchParams: Promise<{ group?: string; q?: string; page?: string }> }) {
  const user = await requirePageUser();
  if (!can(user, "system:manage")) redirect("/home");

  const sp = await searchParams;
  const group = GROUPS.find((g) => g === sp.group);
  const q = (sp.q ?? "").trim().slice(0, 60);
  const page = Math.max(1, Math.min(10000, Number.parseInt(sp.page ?? "1", 10) || 1));

  const where: Prisma.ActivityLogWhereInput = {
    ...(group ? { action: { startsWith: `${group}.` } } : {}),
    ...(q ? { actor: { fullName: { contains: q, mode: "insensitive" } } } : {}),
  };

  const [rows, total] = await Promise.all([
    db.activityLog.findMany({ where, include: { actor: { select: { fullName: true, email: true } } }, orderBy: { createdAt: "desc" }, skip: (page - 1) * PAGE_SIZE, take: PAGE_SIZE }),
    db.activityLog.count({ where }),
  ]);
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const href = (over: { group?: string; q?: string; page?: number }) => {
    const p = new URLSearchParams();
    const g = "group" in over ? over.group : group;
    const s = "q" in over ? over.q : q;
    if (g) p.set("group", g);
    if (s) p.set("q", s);
    if (over.page && over.page > 1) p.set("page", String(over.page));
    const qs = p.toString();
    return qs ? `/logs?${qs}` : "/logs";
  };

  const chip = (active: boolean) => `rounded-full px-3 py-1 text-xs font-medium transition ${active ? "bg-emerald-700 text-white" : "bg-white text-slate-600 ring-1 ring-emerald-900/10 hover:bg-emerald-50"}`;

  return (
    <div className="mx-auto max-w-5xl space-y-4">
      <div>
        <h1 className="text-2xl font-semibold text-emerald-950">Activity logs</h1>
        <p className="text-sm text-slate-500">Who did what and when. Passwords are never recorded here.</p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Link href={href({ group: undefined })} className={chip(!group)}>All</Link>
        {GROUPS.map((g) => <Link key={g} href={href({ group: g })} className={chip(group === g)}>{GROUP_LABEL[g]}</Link>)}
      </div>

      <form action="/logs" className="flex gap-2">
        {group && <input type="hidden" name="group" value={group} />}
        <input name="q" defaultValue={q} placeholder="Search by person" className="min-w-0 flex-1 rounded-lg border border-emerald-900/15 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 sm:max-w-xs" />
        <button className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-800">Search</button>
      </form>

      <div className="overflow-x-auto rounded-2xl bg-white shadow-sm ring-1 ring-emerald-900/10">
        {rows.length === 0 ? (
          <p className="p-10 text-center text-sm text-slate-500">No activity matches these filters.</p>
        ) : (
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="bg-emerald-50 text-xs text-emerald-900">
              <tr>
                <th className="px-4 py-2.5 font-semibold">When</th>
                <th className="px-4 py-2.5 font-semibold">Person</th>
                <th className="px-4 py-2.5 font-semibold">Action</th>
                <th className="px-4 py-2.5 font-semibold">IP address</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-emerald-900/10">
              {rows.map((l) => {
                const bad = l.action.includes("failed") || l.action.includes("locked") || l.action.includes("blocked") || l.action.includes("inactive");
                return (
                  <tr key={l.id} className={bad ? "bg-amber-50/60" : ""}>
                    <td className="whitespace-nowrap px-4 py-2.5 text-xs text-slate-500">{l.createdAt.toLocaleString("en-PH", { timeZone: TZ, dateStyle: "medium", timeStyle: "short" })}</td>
                    <td className="px-4 py-2.5"><p className="font-medium text-slate-800">{l.actor?.fullName ?? "Unknown"}</p>{l.actor && <p className="text-xs text-slate-400">{l.actor.email}</p>}</td>
                    <td className="px-4 py-2.5 text-slate-700">{actionLabel(l.action)}{l.entityType && <span className="ml-1.5 text-xs text-slate-400">{l.entityType}</span>}</td>
                    <td className="px-4 py-2.5 font-mono text-xs text-slate-500">{l.ipAddress ?? "—"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      <div className="flex items-center justify-between text-sm text-slate-600">
        <span>{total.toLocaleString()} entries · page {page} of {pages}</span>
        <div className="flex gap-2">
          {page > 1 && <Link href={href({ page: page - 1 })} className="rounded-lg bg-white px-3 py-1.5 ring-1 ring-emerald-900/10 hover:bg-emerald-50">Previous</Link>}
          {page < pages && <Link href={href({ page: page + 1 })} className="rounded-lg bg-white px-3 py-1.5 ring-1 ring-emerald-900/10 hover:bg-emerald-50">Next</Link>}
        </div>
      </div>
    </div>
  );
}
