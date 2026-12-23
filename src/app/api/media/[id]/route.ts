import { createReadStream, promises as fs } from "fs";
import { Readable } from "stream";
import { ApiError, withApi } from "@/lib/api";
import { db } from "@/lib/db";
import { requirePermission } from "@/lib/guards";
import { mediaPath } from "@/lib/media";
import { visiblePost } from "@/lib/post-access";

export const runtime = "nodejs";

type Ctx = { params: Promise<{ id: string }> };

// Uploads are never public: every file request needs a valid session and a post that still exists.
// Supports Range requests so videos can be scrubbed and played on phones.
export const GET = withApi<Ctx>(async (req, ctx) => {
  const user = await requirePermission("post:view");
  const { id } = await ctx.params;
  const media = await db.postMedia.findFirst({ where: { id, post: { deletedAt: null, ...visiblePost(user) } } });
  if (!media) throw new ApiError(404, "File not found.");

  const file = mediaPath(media.storageKey);
  let size: number;
  try {
    size = (await fs.stat(file)).size;
  } catch {
    throw new ApiError(404, "File not found.");
  }

  let start = 0;
  let end = size - 1;
  let status = 200;
  const range = req.headers.get("range");
  if (range) {
    const m = /^bytes=(\d*)-(\d*)$/.exec(range);
    if (!m || (m[1] === "" && m[2] === "")) return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${size}` } });
    if (m[1] === "") {
      start = Math.max(size - Number(m[2]), 0);
    } else {
      start = Number(m[1]);
      if (m[2] !== "") end = Math.min(Number(m[2]), size - 1);
    }
    if (start > end || start >= size) return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${size}` } });
    status = 206;
  }

  const stream = Readable.toWeb(createReadStream(file, { start, end })) as unknown as ReadableStream;
  const headers: Record<string, string> = {
    "Content-Type": media.mimeType,
    "Content-Length": String(end - start + 1),
    "Accept-Ranges": "bytes",
    "Cache-Control": "private, max-age=300",
    "X-Content-Type-Options": "nosniff",
    "Content-Disposition": "inline",
  };
  if (status === 206) headers["Content-Range"] = `bytes ${start}-${end}/${size}`;
  return new Response(stream, { status, headers });
});
