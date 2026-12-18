import { NextResponse } from "next/server";
import { ApiError, readJson, withApi } from "@/lib/api";
import { logActivity } from "@/lib/audit";
import { db } from "@/lib/db";
import { burnVerifyTime, verifyPassword } from "@/lib/password";
import { assertSameOrigin, clientIp } from "@/lib/security";
import { createSession } from "@/lib/session";
import { loginSchema } from "@/lib/validation";

const MAX_FAILED_ATTEMPTS = 5;
const LOCK_MINUTES = 15;

export const POST = withApi(async (req) => {
  assertSameOrigin(req);
  const { email, password } = loginSchema.parse(await readJson(req));
  const ip = clientIp(req);
  const now = new Date();

  const user = await db.user.findUnique({ where: { email } });

  if (user?.lockedUntil && user.lockedUntil > now) {
    await logActivity({ actorId: user.id, action: "auth.login_blocked", ipAddress: ip });
    throw new ApiError(429, "Too many failed attempts. Please try again in a few minutes.");
  }

  let valid = false;
  if (user) {
    valid = await verifyPassword(user.passwordHash, password);
  } else {
    await burnVerifyTime(password);
  }

  if (!user || !valid) {
    if (user) {
      const failures = user.failedLoginCount + 1;
      const lock = failures >= MAX_FAILED_ATTEMPTS;
      await db.user.update({
        where: { id: user.id },
        data: lock
          ? { failedLoginCount: 0, lockedUntil: new Date(Date.now() + LOCK_MINUTES * 60 * 1000) }
          : { failedLoginCount: failures },
      });
      await logActivity({ actorId: user.id, action: lock ? "auth.account_locked" : "auth.login_failed", ipAddress: ip });
    }
    throw new ApiError(401, "Invalid email or password.");
  }

  // Checked only after the password is correct, so this message can't be used to discover accounts.
  if (!user.isActive) {
    await logActivity({ actorId: user.id, action: "auth.login_inactive", ipAddress: ip });
    throw new ApiError(403, "This account is deactivated. Please contact an administrator.");
  }

  await db.user.update({
    where: { id: user.id },
    data: { failedLoginCount: 0, lockedUntil: null, lastLoginAt: now },
  });
  await createSession(user.id, { userAgent: req.headers.get("user-agent"), ipAddress: ip });
  db.session.deleteMany({ where: { expiresAt: { lt: now } } }).catch(() => {});
  await logActivity({ actorId: user.id, action: "auth.login", ipAddress: ip });

  return NextResponse.json({ ok: true, mustChangePassword: user.mustChangePassword });
});
