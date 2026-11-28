import { createHunt } from "@/lib/hunt/engine";
import { err, handleError, newCode, newToken, ok, secureRng } from "@/lib/server/api";
import { getStore } from "@/lib/server/store";

export async function POST() {
  try {
    const store = getStore();
    const hostToken = newToken();
    for (let i = 0; i < 20; i++) {
      const code = newCode();
      if (await store.create(createHunt(code, hostToken, Date.now(), secureRng))) return ok({ code, hostToken });
    }
    return err(503, "Couldn't find a free hunt code, try again");
  } catch (e) {
    return handleError(e);
  }
}
