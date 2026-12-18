import { NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { ApiError, readJson, withApi } from "@/lib/api";
import { logActivity } from "@/lib/audit";
import { db } from "@/lib/db";
import { requirePermission } from "@/lib/guards";
import { can } from "@/lib/permissions";
import { assertSameOrigin, clientIp } from "@/lib/security";
import { updateUserSchema } from "@/lib/users";

type Ctx = { params: Promise<{ id: string }> };

// Edit name, position, department and role, deactivate or reactivate, or unlock a locked account.
export const PATCH = withApi<Ctx>(async (req, ctx) => {
  assertSameOrigin(req);
  const { id } = await ctx.params;
  const actor = await requirePermission("user:manage");
  const input = updateUserSchema.parse(await readJson(req));

  const target = await db.user.findUnique({ where: { id }, include: { role: true } });
  if (!target) throw new ApiError(404, "Account not found.");

  const roleChanging = input.role !== undefined && input.role !== target.role.name;
  const deactivating = input.isActive === false && target.isActive;
  const reactivating = input.isActive === true && !target.isActive;

  if (id === actor.id && (roleChanging || deactivating)) {
    throw new ApiError(400, "You cannot change your own role or deactivate your own account.");
  }
  if (input.role === "DEVELOPER" && roleChanging && !can(actor, "user:create_developer")) {
    throw new ApiError(403, "Only a Developer can make someone a Developer.");
  }

  // The system must always keep at least one active Developer.
  if (target.role.name === "DEVELOPER" && target.isActive && (roleChanging || deactivating)) {
    const others = await db.user.count({ where: { id: { not: id }, isActive: true, role: { name: "DEVELOPER" } } });
    if (others === 0) throw new ApiError(400, "At least one active Developer must remain.");
  }

  const data: Prisma.UserUpdateInput = {};
  if (input.fullName !== undefined) data.fullName = input.fullName;
  if (input.position !== undefined) data.position = input.position;
  if (input.departmentId !== undefined) {
    if (input.departmentId === null) {
      data.department = { disconnect: true };
    } else {
      const dept = await db.department.findUnique({ where: { id: input.departmentId }, select: { id: true } });
      if (!dept) throw new ApiError(400, "Unknown department.");
      data.department = { connect: { id: input.departmentId } };
    }
  }
  if (roleChanging) {
    const roleRow = await db.role.findUnique({ where: { name: input.role! } });
    if (!roleRow) throw new ApiError(400, "Unknown role.");
    data.role = { connect: { id: roleRow.id } };
  }
  if (input.isActive !== undefined) data.isActive = input.isActive;
  if (input.unlock) {
    data.lockedUntil = null;
    data.failedLoginCount = 0;
  }

  await db.user.update({ where: { id }, data });

  // A changed role or a deactivated account must take effect immediately, so end their sessions.
  if (roleChanging || deactivating) await db.session.deleteMany({ where: { userId: id } });

  const ip = clientIp(req);
  const action = deactivating ? "user.deactivate" : reactivating ? "user.reactivate" : input.unlock && Object.keys(input).length === 1 ? "user.unlock" : "user.update";
  await logActivity({
    actorId: actor.id,
    action,
    entityType: "user",
    entityId: id,
    metadata: { ...(roleChanging ? { from: target.role.name, to: input.role } : {}) },
    ipAddress: ip,
  });
  return NextResponse.json({ ok: true });
});
