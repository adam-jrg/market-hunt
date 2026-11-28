import "server-only";
import { randomBytes } from "node:crypto";
import { del, put } from "@vercel/blob";

/**
 * Photo storage. On Vercel this is Vercel Blob (added from the project's Storage tab,
 * which injects BLOB_READ_WRITE_TOKEN). Locally, with no token, photos are kept in memory
 * and served by /api/photo/[id].
 */

export const MAX_PHOTO_BYTES = 4 * 1024 * 1024;

type Mem = Map<string, { bytes: Uint8Array; type: string; expires: number }>;
const g = globalThis as unknown as { __mhPhotos?: Mem };
const mem = (): Mem => (g.__mhPhotos ??= new Map());
const TTL_MS = 12 * 60 * 60 * 1000;

const useBlob = () => !!process.env.BLOB_READ_WRITE_TOKEN;

function requireConfigured() {
  if (!useBlob() && process.env.VERCEL) {
    throw new Error("No photo storage set up. In your Vercel project, open Storage → add a Blob store, then redeploy.");
  }
}

export async function savePhoto(
  code: string,
  itemId: string,
  bytes: Uint8Array,
  type: string,
): Promise<{ url: string; key: string }> {
  requireConfigured();
  const ext = type === "image/png" ? "png" : type === "image/webp" ? "webp" : "jpg";
  if (useBlob()) {
    const blob = await put(`hunt/${code}/${itemId}.${ext}`, Buffer.from(bytes), {
      access: "public",
      addRandomSuffix: true,
      contentType: type,
      cacheControlMaxAge: 60 * 60 * 24 * 30,
    });
    return { url: blob.url, key: blob.url };
  }
  const id = randomBytes(12).toString("base64url");
  const m = mem();
  const now = Date.now();
  for (const [k, v] of m) if (v.expires < now) m.delete(k);
  m.set(id, { bytes, type, expires: now + TTL_MS });
  return { url: `/api/photo/${id}`, key: `mem:${id}` };
}

export async function deletePhotos(keys: string[]) {
  if (keys.length === 0) return;
  const local = keys.filter((k) => k.startsWith("mem:"));
  const remote = keys.filter((k) => !k.startsWith("mem:"));
  for (const k of local) mem().delete(k.slice(4));
  if (remote.length && useBlob()) {
    try {
      await del(remote);
    } catch (e) {
      console.error("Couldn't delete photos", e);
    }
  }
}

export function getLocalPhoto(id: string) {
  const p = mem().get(id);
  return p && p.expires > Date.now() ? p : null;
}
