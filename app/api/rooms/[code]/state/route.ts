import type { NextRequest } from "next/server";
import { findPlayerByToken, viewFor } from "@/lib/hunt/engine";
import { err, handleError, normCode, ok } from "@/lib/server/api";
import { getStore } from "@/lib/server/store";

export async function GET(req: NextRequest, ctx: { params: Promise<{ code: string }> }) {
  try {
    const code = normCode((await ctx.params).code);
    const token = req.nextUrl.searchParams.get("token") ?? "";
    const s = await getStore().load(code);
    if (!s) return err(404, "That hunt doesn't exist (or has expired)");
    const p = findPlayerByToken(s, token);
    if (!p) return err(403, "You're no longer in this hunt");
    return ok({ view: viewFor(s, p.id) });
  } catch (e) {
    return handleError(e);
  }
}
