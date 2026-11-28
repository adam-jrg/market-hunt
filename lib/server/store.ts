import "server-only";
import { Redis } from "@upstash/redis";
import type { HuntRoom as RoomState } from "@/lib/hunt/types";

/**
 * Room storage. On Vercel this is Upstash Redis (added from the project's Storage tab,
 * which injects KV_REST_API_URL / KV_REST_API_TOKEN). Locally, with no env vars, it falls
 * back to an in-memory map so you can play straight away with `npm run dev`.
 */

const TTL_SECONDS = 60 * 60 * 12;
const stateKey = (code: string) => `mh:room:${code}`;
const versionKey = (code: string) => `mh:v:${code}`;

interface Store {
  getVersion(code: string): Promise<number | null>;
  load(code: string): Promise<RoomState | null>;
  /** Saves only if the stored version still equals `expected`. */
  save(state: RoomState, expected: number): Promise<boolean>;
  /** Creates the room only if the code is free. */
  create(state: RoomState): Promise<boolean>;
}

/* ---------- Redis ---------- */

const CAS_SCRIPT = `
local cur = redis.call('GET', KEYS[2])
if (cur or '0') ~= ARGV[1] then return 0 end
redis.call('SET', KEYS[1], ARGV[2], 'EX', ARGV[4])
redis.call('SET', KEYS[2], ARGV[3], 'EX', ARGV[4])
return 1
`;

function redisStore(url: string, token: string): Store {
  const redis = new Redis({ url, token, automaticDeserialization: false });
  return {
    async getVersion(code) {
      const v = await redis.get<string>(versionKey(code));
      return v == null ? null : Number(v);
    },
    async load(code) {
      const raw = await redis.get<string>(stateKey(code));
      return raw ? (JSON.parse(raw) as RoomState) : null;
    },
    async save(state, expected) {
      const ok = await redis.eval(
        CAS_SCRIPT,
        [stateKey(state.code), versionKey(state.code)],
        [String(expected), JSON.stringify(state), String(state.version), String(TTL_SECONDS)],
      );
      return Number(ok) === 1;
    },
    async create(state) {
      const ok = await redis.set(stateKey(state.code), JSON.stringify(state), { nx: true, ex: TTL_SECONDS });
      if (ok !== "OK") return false;
      await redis.set(versionKey(state.code), String(state.version), { ex: TTL_SECONDS });
      return true;
    },
  };
}

/* ---------- In-memory (local dev) ---------- */

type Mem = Map<string, { state: string; expires: number }>;
const g = globalThis as unknown as { __mhRooms?: Mem };

function memoryStore(): Store {
  const rooms: Mem = (g.__mhRooms ??= new Map());
  const get = (code: string) => {
    const e = rooms.get(code);
    if (!e) return null;
    if (e.expires < Date.now()) {
      rooms.delete(code);
      return null;
    }
    return JSON.parse(e.state) as RoomState;
  };
  const put = (s: RoomState) =>
    rooms.set(s.code, { state: JSON.stringify(s), expires: Date.now() + TTL_SECONDS * 1000 });
  return {
    async getVersion(code) {
      return get(code)?.version ?? null;
    },
    async load(code) {
      return get(code);
    },
    async save(state, expected) {
      const cur = get(state.code);
      if ((cur?.version ?? 0) !== expected) return false;
      put(state);
      return true;
    },
    async create(state) {
      if (get(state.code)) return false;
      put(state);
      return true;
    },
  };
}

let store: Store | null = null;

export function getStore(): Store {
  if (store) return store;
  const url = process.env.KV_REST_API_URL ?? process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN ?? process.env.UPSTASH_REDIS_REST_TOKEN;
  if (url && token) store = redisStore(url, token);
  else if (process.env.VERCEL) {
    throw new Error(
      "No Redis configured. In your Vercel project, open Storage → add Upstash Redis, then redeploy.",
    );
  } else store = memoryStore();
  return store;
}

export class RoomNotFound extends Error {}

/** Load → change → save with optimistic concurrency, retrying on conflicts. */
export async function mutateRoom<T>(
  code: string,
  fn: (state: RoomState) => { state: RoomState; result: T },
): Promise<{ state: RoomState; result: T }> {
  const s = getStore();
  for (let attempt = 0; attempt < 8; attempt++) {
    const current = await s.load(code);
    if (!current) throw new RoomNotFound("Room not found");
    const out = fn(current);
    if (out.state.version === current.version) return out; // nothing changed
    if (await s.save(out.state, current.version)) return out;
    await new Promise((r) => setTimeout(r, 20 + Math.random() * 60));
  }
  throw new Error("The room is busy, please try again");
}
