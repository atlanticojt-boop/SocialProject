import { redirect } from "next/navigation";
import UserManager from "@/components/admin/UserManager";
import { db } from "@/lib/db";
import { requirePageUser } from "@/lib/guards";
import { can } from "@/lib/permissions";
import type { UserDTO } from "@/lib/user-meta";

export default async function UsersPage() {
  const user = await requirePageUser();
  if (!can(user, "user:manage")) redirect("/home");

  const [rows, departments] = await Promise.all([
    db.user.findMany({ include: { role: true, department: true }, orderBy: [{ isActive: "desc" }, { fullName: "asc" }], take: 1000 }),
    db.department.findMany({ orderBy: { name: "asc" } }),
  ]);

  const users: UserDTO[] = rows.map((u) => ({
    id: u.id,
    employeeId: u.employeeId,
    email: u.email,
    fullName: u.fullName,
    position: u.position,
    departmentId: u.departmentId,
    departmentName: u.department?.name ?? null,
    role: u.role.name,
    isActive: u.isActive,
    lockedUntil: u.lockedUntil?.toISOString() ?? null,
    lastLoginAt: u.lastLoginAt?.toISOString() ?? null,
  }));

  return (
    <div className="mx-auto max-w-5xl space-y-4">
      <div>
        <h1 className="text-2xl font-semibold text-emerald-950">User management</h1>
        <p className="text-sm text-slate-500">Create accounts, change roles, reset passwords and deactivate people who have left.</p>
      </div>
      <UserManager users={users} departments={departments.map((d) => ({ id: d.id, name: d.name }))} currentUserId={user.id} />
    </div>
  );
}
