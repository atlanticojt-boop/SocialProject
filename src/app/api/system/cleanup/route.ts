import { NextResponse } from "next/server";
import { withApi } from "@/lib/api";
import { logActivity } from "@/lib/audit";
import { db } from "@/lib/db";
import { requirePermission } from "@/lib/guards";
import { assertSameOrigin, clientIp } from "@/lib/security";

export const POST = withApi(async (req) => {
  assertSameOrigin(req);
  const actor = await requirePermission("system:manage");
  const { count } = await db.session.deleteMany({ where: { expiresAt: { lt: new Date() } } });
  await logActivity({ actorId: actor.id, action: "system.cleanup_sessions", metadata: { removed: count }, ipAddress: clientIp(req) });
  return NextResponse.json({ removed: count });
});
