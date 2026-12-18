import { NextResponse } from "next/server";
import { ApiError, withApi } from "@/lib/api";
import { logActivity } from "@/lib/audit";
import { db } from "@/lib/db";
import { requirePermission } from "@/lib/guards";
import { hashPassword } from "@/lib/password";
import { assertSameOrigin, clientIp } from "@/lib/security";
import { generateTempPassword } from "@/lib/users";

type Ctx = { params: Promise<{ id: string }> };

// Gives the person a new one-time password, forces a change at next sign-in and ends their sessions.
export const POST = withApi<Ctx>(async (req, ctx) => {
  assertSameOrigin(req);
  const { id } = await ctx.params;
  const actor = await requirePermission("user:manage");
  if (id === actor.id) throw new ApiError(400, "Use Change password for your own account.");

  const target = await db.user.findUnique({ where: { id }, select: { id: true } });
  if (!target) throw new ApiError(404, "Account not found.");

  const tempPassword = generateTempPassword();
  await db.user.update({
    where: { id },
    data: { passwordHash: await hashPassword(tempPassword), mustChangePassword: true, failedLoginCount: 0, lockedUntil: null },
  });
  await db.session.deleteMany({ where: { userId: id } });
  await logActivity({ actorId: actor.id, action: "user.reset_password", entityType: "user", entityId: id, ipAddress: clientIp(req) });
  return NextResponse.json({ tempPassword });
});
