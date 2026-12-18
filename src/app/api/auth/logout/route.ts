import { NextResponse } from "next/server";
import { withApi } from "@/lib/api";
import { logActivity } from "@/lib/audit";
import { assertSameOrigin, clientIp } from "@/lib/security";
import { destroyCurrentSession, getCurrentUser } from "@/lib/session";

export const POST = withApi(async (req) => {
  assertSameOrigin(req);
  const user = await getCurrentUser();
  await destroyCurrentSession();
  if (user) await logActivity({ actorId: user.id, action: "auth.logout", ipAddress: clientIp(req) });
  return NextResponse.json({ ok: true });
});
