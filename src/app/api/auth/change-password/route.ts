import { NextResponse } from "next/server";
import { ApiError, readJson, withApi } from "@/lib/api";
import { logActivity } from "@/lib/audit";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/guards";
import { hashPassword, verifyPassword } from "@/lib/password";
import { assertSameOrigin, clientIp } from "@/lib/security";
import { changePasswordSchema } from "@/lib/validation";

export const POST = withApi(async (req) => {
  assertSameOrigin(req);
  const user = await requireUser({ allowPasswordChange: true });
  const data = changePasswordSchema.parse(await readJson(req));

  const row = await db.user.findUniqueOrThrow({ where: { id: user.id } });
  if (!(await verifyPassword(row.passwordHash, data.currentPassword))) {
    throw new ApiError(400, "Current password is incorrect.", {
      currentPassword: ["Current password is incorrect."],
    });
  }

  const passwordHash = await hashPassword(data.newPassword);
  await db.$transaction([
    db.user.update({ where: { id: user.id }, data: { passwordHash, mustChangePassword: false } }),
    // Sign out every other device after a password change.
    db.session.deleteMany({ where: { userId: user.id, NOT: { id: user.sessionId } } }),
  ]);
  await logActivity({ actorId: user.id, action: "auth.password_changed", ipAddress: clientIp(req) });

  return NextResponse.json({ ok: true });
});
