import { redirect } from "next/navigation";
import CleanupButton from "@/components/admin/CleanupButton";
import { db } from "@/lib/db";
import { requirePageUser } from "@/lib/guards";
import { can } from "@/lib/permissions";
import { MAX_FILES, MAX_IMAGE_BYTES, MAX_VIDEO_BYTES } from "@/lib/post-meta";

const mb = (b: number) => `${Math.round(b / 1024 / 1024)} MB`;

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 py-2.5 text-sm">
      <dt className="text-slate-500">{label}</dt>
      <dd className="text-right font-medium text-slate-800">{value}</dd>
    </div>
  );
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-emerald-900/10">
      <h2 className="mb-1 text-sm font-semibold text-emerald-950">{title}</h2>
      {children}
    </section>
  );
}

export default async function SettingsPage() {
  const user = await requirePageUser();
  if (!can(user, "system:manage")) redirect("/home");

  const now = new Date();
  const [users, posts, comments, events, logs, liveSessions, expiredSessions, departments] = await Promise.all([
    db.user.count(),
    db.post.count(),
    db.comment.count(),
    db.event.count(),
    db.activityLog.count(),
    db.session.count({ where: { expiresAt: { gt: now } } }),
    db.session.count({ where: { expiresAt: { lte: now } } }),
    db.department.findMany({ orderBy: { name: "asc" }, include: { _count: { select: { users: true } } } }),
  ]);

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <div>
        <h1 className="text-2xl font-semibold text-emerald-950">System settings</h1>
        <p className="text-sm text-slate-500">Current configuration and housekeeping. Security limits are set in code and shown here for reference.</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card title="Security">
          <dl className="divide-y divide-emerald-900/10">
            <Row label="Session length" value="7 days" />
            <Row label="Account lock" value="After 5 failed sign-ins, for 15 minutes" />
            <Row label="Password rule" value="10+ characters, letters and numbers" />
            <Row label="Password storage" value="Argon2id hash" />
          </dl>
        </Card>

        <Card title="Uploads">
          <dl className="divide-y divide-emerald-900/10">
            <Row label="Files per post" value={MAX_FILES} />
            <Row label="Photo limit" value={`${mb(MAX_IMAGE_BYTES)} (JPG, PNG, GIF, WebP)`} />
            <Row label="Video limit" value={`${mb(MAX_VIDEO_BYTES)} (MP4, WebM)`} />
          </dl>
        </Card>

        <Card title="Data">
          <dl className="divide-y divide-emerald-900/10">
            <Row label="Accounts" value={users.toLocaleString()} />
            <Row label="Posts (including deleted)" value={posts.toLocaleString()} />
            <Row label="Comments (including deleted)" value={comments.toLocaleString()} />
            <Row label="Events" value={events.toLocaleString()} />
            <Row label="Activity log entries" value={logs.toLocaleString()} />
          </dl>
        </Card>

        <Card title="Sessions">
          <dl className="divide-y divide-emerald-900/10">
            <Row label="Live sessions" value={liveSessions} />
            <Row label="Expired, not yet removed" value={expiredSessions} />
          </dl>
          <div className="mt-3"><CleanupButton /></div>
        </Card>
      </div>

      <Card title="Departments">
        <ul className="divide-y divide-emerald-900/10">
          {departments.map((d) => (
            <li key={d.id} className="flex items-center justify-between py-2.5 text-sm">
              <span className="text-slate-800">{d.name}</span>
              <span className="text-xs text-slate-500">{d._count.users} {d._count.users === 1 ? "person" : "people"}</span>
            </li>
          ))}
        </ul>
        <p className="mt-2 text-xs text-slate-500">To add a department, add it to the list in prisma/seed.ts and run npm run db:seed.</p>
      </Card>
    </div>
  );
}
