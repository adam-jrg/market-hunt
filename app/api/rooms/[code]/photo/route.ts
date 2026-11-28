import { checkClaim, claimItem, findPlayerByToken, viewFor } from "@/lib/hunt/engine";
import { err, handleError, normCode, ok } from "@/lib/server/api";
import { MAX_PHOTO_BYTES, deletePhotos, savePhoto } from "@/lib/server/photos";
import { RoomNotFound, getStore, mutateRoom } from "@/lib/server/store";

const TYPES = ["image/jpeg", "image/png", "image/webp"];

/** A player sends a photo of an item. The first team to send one wins it. */
export async function POST(req: Request, ctx: { params: Promise<{ code: string }> }) {
  let saved: { url: string; key: string } | null = null;
  let claimed = false;
  try {
    const code = normCode((await ctx.params).code);
    let form: FormData;
    try {
      form = await req.formData();
    } catch {
      return err(400, "That photo didn't come through, try again");
    }
    const token = String(form.get("token") ?? "");
    const itemId = String(form.get("itemId") ?? "");
    const image = form.get("image");
    if (!(image instanceof Blob) || image.size === 0) return err(400, "No photo attached");
    if (image.size > MAX_PHOTO_BYTES) return err(413, "That photo is too big");
    if (!TYPES.includes(image.type)) return err(415, "That doesn't look like a photo");

    // Cheap check first, so a late photo isn't even uploaded.
    const room = await getStore().load(code);
    if (!room) throw new RoomNotFound();
    const player = findPlayerByToken(room, token);
    if (!player) return err(403, "You're no longer in this hunt");
    checkClaim(room, player.id, itemId, Date.now());

    saved = await savePhoto(code, itemId, new Uint8Array(await image.arrayBuffer()), image.type);
    const photo = saved;
    const { state } = await mutateRoom(code, (s) => ({
      state: claimItem(s, player.id, itemId, photo, Date.now()),
      result: null,
    }));
    claimed = true;
    return ok({ view: viewFor(state, player.id) });
  } catch (e) {
    return handleError(e);
  } finally {
    // Someone else got there first (or something failed): don't keep an orphaned photo.
    if (saved && !claimed) await deletePhotos([saved.key]);
  }
}
