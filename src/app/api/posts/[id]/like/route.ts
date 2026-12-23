import { visiblePost } from "@/lib/post-access";
import { NextResponse } from "next/server";
import { z } from "zod";
import { ApiError, readJson, withApi } from "@/lib/api";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/guards";
import { assertSameOrigin } from "@/lib/security";

type Ctx = { params: Promise<{ id: string }> };

// Like or unlike a post. Any signed-in user can react, one like per person.
export const POST = withApi<Ctx>(async (req, ctx) => {
  assertSameOrigin(req);
  const user = await requireUser();
  const { id: postId } = await ctx.params;
  const { liked } = z.object({ liked: z.boolean() }).parse(await readJson(req));

  const post = await db.post.findFirst({ where: { id: postId, deletedAt: null, status: "APPROVED", ...visiblePost(user) }, select: { id: true } });
  if (!post) throw new ApiError(404, "Post not found.");

  if (liked) {
    await db.postLike.createMany({ data: [{ postId, userId: user.id }], skipDuplicates: true });
  } else {
    await db.postLike.deleteMany({ where: { postId, userId: user.id } });
  }
  return NextResponse.json({ ok: true });
});
