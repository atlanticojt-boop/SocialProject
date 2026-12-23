import { cookies } from "next/headers";
import { cache } from "react";
import { createHash, randomBytes } from "crypto";
import type { RoleName } from "@prisma/client";
import { db } from "./db";

export const SESSION_COOKIE = "ac_session";
const SESSION_DAYS = 7;
const TOUCH_AFTER_MS = 5 * 60 * 1000;

export type SessionUser = {
  id: string;
  sessionId: string;
  email: string;
  fullName: string;
  employeeId: string;
  position: string | null;
  department: string | null;
  departmentId: number | null;
  role: RoleName;
  mustChangePassword: boolean;
};

// Only a SHA-256 hash of the random token is stored, so a database leak does not expose live sessions.
const sha256 = (value: string) => createHash("sha256").update(value).digest("hex");

export async function createSession(userId: string, meta: { userAgent?: string | null; ipAddress?: string | null }) {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);
  await db.session.create({
    data: {
      tokenHash: sha256(token),
      userId,
      expiresAt,
      userAgent: meta.userAgent?.slice(0, 255) ?? null,
      ipAddress: meta.ipAddress ?? null,
    },
  });
  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt,
  });
}

export const getCurrentUser = cache(async (): Promise<SessionUser | null> => {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const session = await db.session.findUnique({
    where: { tokenHash: sha256(token) },
    include: { user: { include: { role: true, department: true } } },
  });
  if (!session) return null;

  // Expired session or deactivated account: reject on every request, not only at login.
  if (session.expiresAt < new Date() || !session.user.isActive) {
    await db.session.delete({ where: { id: session.id } }).catch(() => {});
    return null;
  }

  if (Date.now() - session.lastUsedAt.getTime() > TOUCH_AFTER_MS) {
    db.session.update({ where: { id: session.id }, data: { lastUsedAt: new Date() } }).catch(() => {});
  }

  const u = session.user;
  return {
    id: u.id,
    sessionId: session.id,
    email: u.email,
    fullName: u.fullName,
    employeeId: u.employeeId,
    position: u.position,
    department: u.department?.name ?? null,
    departmentId: u.departmentId,
    role: u.role.name,
    mustChangePassword: u.mustChangePassword,
  };
});

export async function destroyCurrentSession() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) await db.session.deleteMany({ where: { tokenHash: sha256(token) } });
  jar.delete(SESSION_COOKIE);
}
