import { addPlayer, findPlayerByToken, viewFor } from "@/lib/hunt/engine";
import { AVATARS, COLORS } from "@/lib/hunt/cosmetics";
import { handleError, newId, newToken, normCode, ok, readJson } from "@/lib/server/api";
import { mutateRoom } from "@/lib/server/store";

export async function POST(req: Request, ctx: { params: Promise<{ code: string }> }) {
  try {
    const code = normCode((await ctx.params).code);
    const body = await readJson(req);
    const existingToken = typeof body.token === "string" ? body.token : "";
    const hostToken = typeof body.hostToken === "string" ? body.hostToken : "";
    const name = typeof body.name === "string" ? body.name : "";
    const avatar = AVATARS.includes(body.avatar as string) ? (body.avatar as string) : AVATARS[0];
    const color = COLORS.includes(body.color as string) ? (body.color as string) : COLORS[0];

    const { state, result } = await mutateRoom(code, (s) => {
      const existing = findPlayerByToken(s, existingToken);
      if (existing) return { state: s, result: existing };
      // Whoever created the hunt (and still has its host token) becomes the host player.
      // If the host already joined (say their phone lost its player token), hand that player back.
      const hostOk = !!hostToken && hostToken === s.hostToken;
      const hostPlayer = s.players.find((p) => p.id === s.hostPlayerId);
      if (hostOk && hostPlayer) return { state: s, result: hostPlayer };
      const player = { id: newId(), token: newToken(), name, avatar, color };
      const asHost = hostOk;
      const next = addPlayer(s, player, Date.now(), asHost);
      return { state: next, result: next.players.find((p) => p.id === player.id)! };
    });
    return ok({ token: result.token, view: viewFor(state, result.id) });
  } catch (e) {
    return handleError(e);
  }
}
