import { getLocalPhoto } from "@/lib/server/photos";

/** Local dev only: serves photos kept in memory when there's no Blob store. */
export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const p = getLocalPhoto((await ctx.params).id);
  if (!p) return new Response("Not found", { status: 404 });
  return new Response(Buffer.from(p.bytes), {
    headers: { "Content-Type": p.type, "Cache-Control": "private, max-age=3600" },
  });
}
