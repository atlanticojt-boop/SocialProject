import { NextResponse } from "next/server";
import { z } from "zod";
import { readJson, withApi } from "@/lib/api";
import { db } from "@/lib/db";
import { requirePermission } from "@/lib/guards";
import { assertSameOrigin } from "@/lib/security";

const schema = z.object({ ids: z.array(z.string().max(40)).max(100).optional(), all: z.boolean().optional() });

export const POST = withApi(async (req) => {
  assertSameOrigin(req);
  const user = await requirePermission("notification:view");
  const { ids, all } = schema.parse(await readJson(req));
  // userId is always part of the filter, so nobody can mark someone else's notifications.
  await db.notification.updateMany({
    where: { userId: user.id, readAt: null, ...(all ? {} : { id: { in: ids ?? [] } }) },
    data: { readAt: new Date() },
  });
  return NextResponse.json({ ok: true });
});
