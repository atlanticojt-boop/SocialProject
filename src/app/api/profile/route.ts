import { NextResponse } from "next/server";
import { z } from "zod";
import { readJson, withApi } from "@/lib/api";
import { logActivity } from "@/lib/audit";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/guards";
import { assertSameOrigin, clientIp } from "@/lib/security";

const schema = z.object({ hideContactInfo: z.boolean() });

// Users can change only their own privacy setting here. Names, positions and roles are managed by admins (step 5).
export const PATCH = withApi(async (req) => {
  assertSameOrigin(req);
  const user = await requireUser();
  const { hideContactInfo } = schema.parse(await readJson(req));
  await db.user.update({ where: { id: user.id }, data: { hideContactInfo } });
  await logActivity({ actorId: user.id, action: "profile.update", entityType: "user", entityId: user.id, metadata: { hideContactInfo }, ipAddress: clientIp(req) });
  return NextResponse.json({ ok: true, hideContactInfo });
});
