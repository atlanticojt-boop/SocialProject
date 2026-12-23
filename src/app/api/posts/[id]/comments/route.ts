import { visiblePost } from "@/lib/post-access";
import type { SessionUser } from "@/lib/session";
import { NextResponse } from "next/server";
import { ApiError, readJson, withApi } from "@/lib/api";
import { logActivity } from "@/lib/audit";
import { db } from "@/lib/db";
import { requirePermission } from "@/lib/guards";
import { commentInclude, commentSchema, toCommentDTO } from "@/lib/posts";
import { assertSameOrigin, clientIp } from "@/lib/security";

type Ctx = { params: Promise<{ id: string }> };

async function assertPostExists(id: string, user: SessionUser) {
  const post = await db.post.findFirst({ where: { id, deletedAt: null, status: "APPROVED", ...visiblePost(user) }, select: { id: true } });
  if (!post) throw new ApiError(404, "Post not found.");
}

// Everyone signed in can read comments.
export const GET = withApi<Ctx>(async (_req, ctx) => {
  const user = await requirePermission("comment:view");
  const { id } = await ctx.params;
  await assertPostExists(id, user);
  const rows = await db.comment.findMany({
    where: { postId: id, deletedAt: null },
    include: commentInclude,
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    take: 200,
  });
  return NextResponse.json({ comments: rows.map((r) => toCommentDTO(r, user)) });
});

// Only Developer and Admin can comment (decided by can() in requirePermission).
export const POST = withApi<Ctx>(async (req, ctx) => {
  assertSameOrigin(req);
  const user = await requirePermission("comment:create");
  const { id } = await ctx.params;
  await assertPostExists(id, user);
  const input = commentSchema.parse(await readJson(req));
  const row = await db.comment.create({
    data: { postId: id, authorId: user.id, body: input.body },
    include: commentInclude,
  });
  await logActivity({ actorId: user.id, action: "comment.create", entityType: "comment", entityId: row.id, metadata: { postId: id }, ipAddress: clientIp(req) });
  return NextResponse.json({ comment: toCommentDTO(row, user) }, { status: 201 });
});
