import "server-only";
import { randomBytes, randomInt } from "node:crypto";
import { AlreadyFound, GameError } from "@/lib/hunt/engine";
import { RoomNotFound } from "./store";

const CODE_LETTERS = "ABCDEFGHJKLMNPQRSTUVWXYZ"; // no I or O

export const newCode = () => Array.from({ length: 4 }, () => CODE_LETTERS[randomInt(CODE_LETTERS.length)]).join("");
export const newToken = () => randomBytes(18).toString("base64url");
export const newId = () => randomBytes(6).toString("base64url");
/** Cryptographically random rng in [0, 1) for picking items and teams. */
export const secureRng = () => randomInt(0, 2 ** 32) / 2 ** 32;

export const normCode = (raw: string) => raw.toUpperCase().replace(/[^A-Z]/g, "").slice(0, 4);

const NO_STORE = { "Cache-Control": "no-store" };

export function ok(data: unknown, headers: Record<string, string> = NO_STORE) {
  return Response.json(data, { headers });
}

export function err(status: number, message: string) {
  return Response.json({ error: message }, { status, headers: NO_STORE });
}

export function handleError(e: unknown) {
  if (e instanceof AlreadyFound) return err(409, e.message);
  if (e instanceof GameError) return err(400, e.message);
  if (e instanceof RoomNotFound) return err(404, "That hunt doesn't exist (or has expired)");
  console.error(e);
  return err(500, e instanceof Error ? e.message : "Something went wrong");
}

export async function readJson(req: Request): Promise<Record<string, unknown>> {
  try {
    const body = await req.json();
    return body && typeof body === "object" ? body : {};
  } catch {
    return {};
  }
}
