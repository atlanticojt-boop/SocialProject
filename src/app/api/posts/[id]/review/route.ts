import { NextResponse } from "next/server";
import { z } from "zod";
import { ApiError, readJson, withApi } from "@/lib/api";
import { logActivity } from "@/lib/audit";
import { db } from "@/lib/db";
import { requirePermission } from "@/lib/guards";
import { assertSameOrigin, clientIp } from "@/lib/security";

type Ctx = { params: Promise<{ id: string }> };
const schema = z.object({ approve: z.boolean(), reason: z.string().trim().max(200).optional(), updatedAt: z.string().datetime() });

export const POST = withApi<Ctx>(async (req, ctx) => {
  assertSameOrigin(req);
  const user = await requirePermission("post:approve");
  const { id } = await ctx.params;
  const { approve, reason, updatedAt } = schema.parse(await readJson(req));

  // Matching updatedAt stops approval of text that changed after the reviewer read it.
  const result = await db.post.updateMany({
    where: { id, deletedAt: null, status: "PENDING", updatedAt: new Date(updatedAt) },
    data: approve ? { status: "APPROVED", publishedAt: new Date(), rejectReason: null } : { status: "REJECTED", rejectReason: reason || null },
  });
  if (result.count === 0) throw new ApiError(409, "This post changed or was already reviewed. Refresh the page.");

  const post = await db.post.findUniqueOrThrow({ where: { id }, select: { authorId: true } });
  await db.notification.create({
    data: {
      userId: post.authorId,
      type: approve ? "POST_APPROVED" : "POST_REJECTED",
      title: approve ? "Your post was approved" : "Your post was not approved",
      body: approve ? null : reason || null,
      postId: id,
    },
  });
  await logActivity({ actorId: user.id, action: approve ? "post.approve" : "post.reject", entityType: "post", entityId: id, ipAddress: clientIp(req) });
  return NextResponse.json({ ok: true });
});
