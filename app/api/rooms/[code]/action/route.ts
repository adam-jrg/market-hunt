import { applyAction, droppedPhotos, findPlayerByToken, viewFor } from "@/lib/hunt/engine";
import type { Action, HuntRoom } from "@/lib/hunt/types";
import { err, handleError, normCode, ok, readJson, secureRng } from "@/lib/server/api";
import { deletePhotos } from "@/lib/server/photos";
import { mutateRoom } from "@/lib/server/store";

class Forbidden extends Error {}

export async function POST(req: Request, ctx: { params: Promise<{ code: string }> }) {
  try {
    const code = normCode((await ctx.params).code);
    const body = await readJson(req);
    const token = typeof body.token === "string" ? body.token : "";
    const action = body.action as Action | undefined;
    if (!action || typeof action.type !== "string") return err(400, "Missing action");

    let playerId = "";
    let before: HuntRoom | null = null;
    const { state } = await mutateRoom(code, (s) => {
      const p = findPlayerByToken(s, token);
      if (!p) throw new Forbidden();
      playerId = p.id;
      before = s;
      return { state: applyAction(s, p.id, action, secureRng, Date.now()), result: null };
    });
    // Undo and "play again" drop claims: delete their photos now that the change is saved.
    if (before) await deletePhotos(droppedPhotos(before, state));
    if (!state.players.some((p) => p.id === playerId)) return ok({ left: true });
    return ok({ view: viewFor(state, playerId) });
  } catch (e) {
    if (e instanceof Forbidden) return err(403, "You're no longer in this hunt");
    return handleError(e);
  }
}
