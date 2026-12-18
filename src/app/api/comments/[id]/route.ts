import { NextResponse } from "next/server";
import { ApiError, withApi } from "@/lib/api";
import { logActivity } from "@/lib/audit";
import { db } from "@/lib/db";
import { requirePermission } from "@/lib/guards";
import { assertSameOrigin, clientIp } from "@/lib/security";

type Ctx = { params: Promise<{ id: string }> };

// Soft delete, so moderation keeps a trail.
export const DELETE = withApi<Ctx>(async (req, ctx) => {
  assertSameOrigin(req);
  const user = await requirePermission("comment:delete");
  const { id } = await ctx.params;
  const comment = await db.comment.findFirst({ where: { id, deletedAt: null } });
  if (!comment) throw new ApiError(404, "Comment not found.");
  await db.comment.update({ where: { id }, data: { deletedAt: new Date() } });
  await logActivity({
    actorId: user.id,
    action: "comment.delete",
    entityType: "comment",
    entityId: id,
    metadata: { postId: comment.postId, authorId: comment.authorId },
    ipAddress: clientIp(req),
  });
  return NextResponse.json({ ok: true });
});
