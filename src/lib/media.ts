import { randomBytes } from "crypto";
import { promises as fs } from "fs";
import path from "path";
import { ApiError } from "./api";
import { MAX_FILES, MAX_IMAGE_BYTES, MAX_VIDEO_BYTES } from "./post-meta";

type Sniffed = { kind: "IMAGE" | "VIDEO"; mime: string; ext: string };

// Decide the real file type from its first bytes. The browser-supplied type and filename are never trusted.
export function sniff(buf: Buffer): Sniffed | null {
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return { kind: "IMAGE", mime: "image/jpeg", ext: "jpg" };
  }
  if (buf.length >= 8 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) {
    return { kind: "IMAGE", mime: "image/png", ext: "png" };
  }
  if (buf.length >= 6 && (buf.toString("ascii", 0, 6) === "GIF87a" || buf.toString("ascii", 0, 6) === "GIF89a")) {
    return { kind: "IMAGE", mime: "image/gif", ext: "gif" };
  }
  if (buf.length >= 12 && buf.toString("ascii", 0, 4) === "RIFF" && buf.toString("ascii", 8, 12) === "WEBP") {
    return { kind: "IMAGE", mime: "image/webp", ext: "webp" };
  }
  if (buf.length >= 12 && buf.toString("ascii", 4, 8) === "ftyp") {
    return { kind: "VIDEO", mime: "video/mp4", ext: "mp4" };
  }
  if (buf.length >= 4 && buf[0] === 0x1a && buf[1] === 0x45 && buf[2] === 0xdf && buf[3] === 0xa3) {
    return { kind: "VIDEO", mime: "video/webm", ext: "webm" };
  }
  return null;
}

export const MIME_BY_EXT: Record<string, string> = {
  jpg: "image/jpeg",
  png: "image/png",
  gif: "image/gif",
  webp: "image/webp",
  mp4: "video/mp4",
  webm: "video/webm",
};

// Files live outside /public and are only served through the authenticated /api/media route.
export function uploadDir() {
  return path.resolve(process.cwd(), process.env.UPLOAD_DIR ?? "./storage/uploads");
}

const KEY_RE = /^[a-f0-9]{32}\.(jpg|png|gif|webp|mp4|webm)$/;

export function mediaPath(storageKey: string) {
  if (!KEY_RE.test(storageKey)) throw new ApiError(404, "File not found.");
  return path.join(uploadDir(), storageKey);
}

export type SavedUpload = {
  storageKey: string;
  kind: "IMAGE" | "VIDEO";
  mimeType: string;
  sizeBytes: number;
  position: number;
};

// Validates every file first, and only then writes them, so a bad file never leaves others behind.
export async function saveUploads(files: File[]): Promise<SavedUpload[]> {
  if (files.length === 0) return [];
  if (files.length > MAX_FILES) throw new ApiError(400, `You can attach up to ${MAX_FILES} files per post.`);

  const checked: { buf: Buffer; info: Sniffed }[] = [];
  for (const file of files) {
    const buf = Buffer.from(await file.arrayBuffer());
    const info = sniff(buf);
    if (!info) {
      throw new ApiError(400, `"${file.name.slice(0, 60)}" is not a supported file. Use JPG, PNG, GIF, WebP, MP4 or WebM.`);
    }
    const limit = info.kind === "IMAGE" ? MAX_IMAGE_BYTES : MAX_VIDEO_BYTES;
    if (buf.length > limit) {
      throw new ApiError(
        400,
        `"${file.name.slice(0, 60)}" is too large. ${info.kind === "IMAGE" ? "Images" : "Videos"} can be up to ${limit / 1024 / 1024} MB.`,
      );
    }
    checked.push({ buf, info });
  }

  await fs.mkdir(uploadDir(), { recursive: true });
  const saved: SavedUpload[] = [];
  try {
    for (const [i, { buf, info }] of checked.entries()) {
      const storageKey = `${randomBytes(16).toString("hex")}.${info.ext}`;
      await fs.writeFile(path.join(uploadDir(), storageKey), buf, { flag: "wx" });
      saved.push({ storageKey, kind: info.kind, mimeType: info.mime, sizeBytes: buf.length, position: i });
    }
  } catch (e) {
    await removeUploads(saved.map((s) => s.storageKey));
    throw e;
  }
  return saved;
}

export async function removeUploads(keys: string[]) {
  await Promise.all(keys.map((k) => fs.unlink(path.join(uploadDir(), k)).catch(() => {})));
}
