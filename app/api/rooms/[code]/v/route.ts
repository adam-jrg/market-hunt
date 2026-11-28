import { err, handleError, normCode, ok } from "@/lib/server/api";
import { getStore } from "@/lib/server/store";

/**
 * Tiny version endpoint that every screen polls about once a second.
 * Vercel's CDN caches it for 1s, so a room full of phones costs ~1 Redis read per second.
 */
export async function GET(_req: Request, ctx: { params: Promise<{ code: string }> }) {
  try {
    const code = normCode((await ctx.params).code);
    const v = await getStore().getVersion(code);
    if (v == null) return err(404, "Hunt not found");
    return ok(
      { v },
      { "Cache-Control": "no-store", "CDN-Cache-Control": "public, max-age=1", "Vercel-CDN-Cache-Control": "public, max-age=1" },
    );
  } catch (e) {
    return handleError(e);
  }
}
