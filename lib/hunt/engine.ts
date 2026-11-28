import { ITEM_BANK, TEAM_DEFS, type BankItem } from "./items";
import {
  DEFAULT_DURATION,
  DEFAULT_ITEMS,
  DEFAULT_TEAMS,
  DURATIONS,
  MAX_ITEMS,
  MAX_PLAYERS,
  MAX_TEAMS,
  MIN_ITEMS,
  MIN_TEAMS,
  type Action,
  type HostAction,
  type HuntRoom,
  type HuntView,
  type Item,
  type Player,
  type PlayerAction,
  type TeamScore,
} from "./types";

export class GameError extends Error {}
/** Someone else's photo for this item landed first. */
export class AlreadyFound extends GameError {}

export type Rng = () => number;

const fail = (msg: string): never => {
  throw new GameError(msg);
};

function shuffle<T>(arr: T[], rng: Rng): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const clone = <T>(x: T): T => structuredClone(x);

const HOST_ACTIONS = new Set<HostAction["type"]>([
  "setTeams",
  "addItem",
  "removeItem",
  "swapItem",
  "shuffleItems",
  "setDuration",
  "start",
  "undoClaim",
  "end",
  "playAgain",
  "kick",
]);

/* ---------------- Room + players ---------------- */

export function createHunt(code: string, hostToken: string, now: number, rng: Rng = Math.random): HuntRoom {
  const s: HuntRoom = {
    code,
    hostToken,
    hostPlayerId: null,
    phase: "lobby",
    players: [],
    teams: TEAM_DEFS.slice(0, DEFAULT_TEAMS),
    items: [],
    nextItemId: 1,
    durationMin: DEFAULT_DURATION,
    startedAt: null,
    endsAt: null,
    endedAt: null,
    claims: {},
    version: 1,
    createdAt: now,
  };
  for (const b of randomBankItems(s, DEFAULT_ITEMS, rng)) s.items.push(fromBank(s, b));
  return s;
}

export function cleanName(raw: string): string {
  return raw.replace(/\s+/g, " ").trim().slice(0, 16);
}

export function cleanLabel(raw: string): string {
  return raw.replace(/\s+/g, " ").trim().slice(0, 60);
}

export function addPlayer(
  prev: HuntRoom,
  p: Omit<Player, "teamId" | "joinedAt">,
  now: number,
  asHost = false,
): HuntRoom {
  const s = clone(prev);
  const name = cleanName(p.name);
  if (!name) fail("Please enter a name");
  if (s.phase === "final") fail("This hunt has finished");
  if (s.players.length >= MAX_PLAYERS) fail(`This hunt is full (max ${MAX_PLAYERS})`);
  if (s.players.some((x) => x.name.toLowerCase() === name.toLowerCase())) fail("Someone already has that name");
  s.players.push({ ...p, name, teamId: null, joinedAt: now });
  if (asHost) s.hostPlayerId = p.id;
  s.version++;
  return s;
}

export function findPlayerByToken(s: HuntRoom, token: string): Player | undefined {
  return token ? s.players.find((p) => p.token === token) : undefined;
}

export const isHost = (s: HuntRoom, playerId: string) => s.hostPlayerId === playerId;

function removePlayer(s: HuntRoom, id: string) {
  if (isHost(s, id)) fail("The host can't leave the hunt");
  if (!s.players.some((p) => p.id === id)) fail("That player isn't here");
  s.players = s.players.filter((p) => p.id !== id);
  // Items they found still count for their team.
}

/* ---------------- Items ---------------- */

function fromBank(s: HuntRoom, b: BankItem): Item {
  return { id: `i${s.nextItemId++}`, label: b.label, emoji: b.emoji, bankId: b.id };
}

function randomBankItems(s: HuntRoom, count: number, rng: Rng, exclude: string[] = []): BankItem[] {
  const used = new Set([...s.items.map((i) => i.bankId), ...exclude]);
  return shuffle(
    ITEM_BANK.filter((b) => !used.has(b.id)),
    rng,
  ).slice(0, count);
}

/** Replaces every built-in item with fresh random ones. Items the host typed stay. */
function refreshItems(s: HuntRoom, rng: Rng, count?: number) {
  const custom = s.items.filter((i) => !i.bankId);
  const old = s.items.filter((i) => i.bankId).map((i) => i.bankId!);
  const want = Math.max(0, Math.min(MAX_ITEMS - custom.length, count ?? (old.length || DEFAULT_ITEMS)));
  s.items = custom;
  let picks = randomBankItems(s, want, rng, old);
  // Not enough unused items left? Allow repeats of the old list.
  if (picks.length < want) picks = [...picks, ...randomBankItems(s, want - picks.length, rng, picks.map((p) => p.id))];
  s.items = [...picks.map((b) => fromBank(s, b)), ...custom];
}

function requireLobby(s: HuntRoom) {
  if (s.phase !== "lobby") fail("You can only change that before the hunt starts");
}

/* ---------------- Timing + scoring ---------------- */

/** Moves a hunt whose timer has run out into the final phase. Returns true if it changed. */
function settle(s: HuntRoom, now: number): boolean {
  if (s.phase === "hunting" && s.endsAt != null && now >= s.endsAt) {
    s.phase = "final";
    s.endedAt = s.endsAt;
    return true;
  }
  return false;
}

export function scores(s: HuntRoom): TeamScore[] {
  const rows = s.teams.map((t) => {
    const mine = Object.values(s.claims).filter((c) => c.teamId === t.id);
    return {
      teamId: t.id,
      found: mine.length,
      lastAt: mine.length ? Math.max(...mine.map((c) => c.at)) : null,
      rank: 0,
    };
  });
  // Most items wins. On a tie, the team that reached that total first wins.
  rows.sort((a, b) => b.found - a.found || (a.lastAt ?? Infinity) - (b.lastAt ?? Infinity));
  rows.forEach((r, i) => {
    const p = rows[i - 1];
    r.rank = p && p.found === r.found && p.lastAt === r.lastAt ? p.rank : i + 1;
  });
  return rows;
}

/* ---------------- Claiming ---------------- */

/** Throws if this player can't claim this item right now. Cheap check before uploading a photo. */
export function checkClaim(prev: HuntRoom, playerId: string, itemId: string, now: number) {
  const s = clone(prev);
  settle(s, now);
  const p = s.players.find((x) => x.id === playerId);
  if (!p) fail("You're not in this hunt");
  if (s.phase === "lobby") fail("The hunt hasn't started yet");
  if (s.phase === "final") fail("Time's up! The hunt is over");
  if (!p!.teamId) fail("Pick a team first");
  if (!s.items.some((i) => i.id === itemId)) fail("That item isn't on the list");
  const c = s.claims[itemId];
  if (c) {
    const t = s.teams.find((x) => x.id === c.teamId);
    if (c.teamId === p!.teamId) throw new AlreadyFound("Your team already found this one!");
    throw new AlreadyFound(`Too slow! ${t ? `${t.emoji} ${t.name}` : "Another team"} found it first`);
  }
}

export function claimItem(
  prev: HuntRoom,
  playerId: string,
  itemId: string,
  photo: { url: string; key: string },
  now: number,
): HuntRoom {
  checkClaim(prev, playerId, itemId, now);
  const s = clone(prev);
  const p = s.players.find((x) => x.id === playerId)!;
  s.claims[itemId] = { teamId: p.teamId!, playerId, photoUrl: photo.url, photoKey: photo.key, at: now };
  if (s.items.every((i) => s.claims[i.id])) {
    s.phase = "final";
    s.endedAt = now;
  }
  s.version = prev.version + 1;
  return s;
}

/* ---------------- Actions ---------------- */

export function applyAction(
  prev: HuntRoom,
  playerId: string,
  action: Action,
  rng: Rng = Math.random,
  now: number = Date.now(),
): HuntRoom {
  const s = clone(prev);
  const expired = settle(s, now);
  if (!s.players.some((p) => p.id === playerId)) fail("You're not in this hunt");

  if (HOST_ACTIONS.has(action.type as HostAction["type"])) {
    if (!isHost(s, playerId)) fail("Only the host can do that");
    const a = action as HostAction;
    switch (a.type) {
      case "setTeams": {
        requireLobby(s);
        const n = Math.round(Number(a.count));
        if (!(n >= MIN_TEAMS && n <= MAX_TEAMS)) fail(`Pick between ${MIN_TEAMS} and ${MAX_TEAMS} teams`);
        s.teams = TEAM_DEFS.slice(0, n);
        for (const p of s.players) if (p.teamId && !s.teams.some((t) => t.id === p.teamId)) p.teamId = null;
        break;
      }
      case "addItem": {
        requireLobby(s);
        if (s.items.length >= MAX_ITEMS) fail(`That's plenty! Max ${MAX_ITEMS} items`);
        const label = cleanLabel(typeof a.label === "string" ? a.label : "");
        if (label) {
          if (s.items.some((i) => i.label.toLowerCase() === label.toLowerCase())) fail("That's already on the list");
          s.items.push({ id: `i${s.nextItemId++}`, label, emoji: "📸", bankId: null });
        } else {
          const [b] = randomBankItems(s, 1, rng);
          if (!b) fail("No more ideas left, type your own!");
          s.items.push(fromBank(s, b));
        }
        break;
      }
      case "removeItem":
        requireLobby(s);
        if (!s.items.some((i) => i.id === a.itemId)) fail("That item isn't on the list");
        s.items = s.items.filter((i) => i.id !== a.itemId);
        break;
      case "swapItem": {
        requireLobby(s);
        const idx = s.items.findIndex((i) => i.id === a.itemId);
        if (idx < 0) fail("That item isn't on the list");
        const [b] = randomBankItems(s, 1, rng);
        if (!b) fail("No more ideas left, type your own!");
        s.items[idx] = fromBank(s, b);
        break;
      }
      case "shuffleItems":
        requireLobby(s);
        refreshItems(s, rng, a.count);
        break;
      case "setDuration": {
        requireLobby(s);
        const m = Number(a.minutes);
        if (!(DURATIONS as readonly number[]).includes(m)) fail("Pick one of the time limits");
        s.durationMin = m;
        break;
      }
      case "start": {
        requireLobby(s);
        if (s.items.length < MIN_ITEMS) fail(`Add at least ${MIN_ITEMS} things to find`);
        // Anyone who hasn't picked a team goes into the smallest one.
        for (const p of shuffle(s.players.filter((x) => !x.teamId), rng)) {
          const sizes = s.teams.map((t) => ({ t, n: s.players.filter((x) => x.teamId === t.id).length }));
          sizes.sort((x, y) => x.n - y.n);
          p.teamId = sizes[0].t.id;
        }
        const active = s.teams.filter((t) => s.players.some((p) => p.teamId === t.id));
        if (active.length < MIN_TEAMS) fail(`Need at least ${MIN_TEAMS} teams with players in them`);
        s.phase = "hunting";
        s.claims = {};
        s.startedAt = now;
        s.endsAt = s.durationMin > 0 ? now + s.durationMin * 60_000 : null;
        s.endedAt = null;
        break;
      }
      case "undoClaim":
        if (s.phase === "lobby") fail("The hunt hasn't started yet");
        if (!s.claims[a.itemId]) fail("Nobody has found that one yet");
        delete s.claims[a.itemId];
        break;
      case "end":
        if (s.phase !== "hunting") fail("The hunt isn't running");
        s.phase = "final";
        s.endedAt = now;
        break;
      case "playAgain":
        if (s.phase !== "final") fail("Finish this hunt first");
        s.phase = "lobby";
        s.claims = {};
        s.startedAt = s.endsAt = s.endedAt = null;
        refreshItems(s, rng);
        break;
      case "kick":
        removePlayer(s, a.playerId);
        break;
      default:
        fail("Unknown action");
    }
  } else {
    const a = action as PlayerAction;
    const me = s.players.find((p) => p.id === playerId)!;
    switch (a.type) {
      case "joinTeam":
        if (!s.teams.some((t) => t.id === a.teamId)) fail("That team doesn't exist");
        if (s.phase === "final") fail("The hunt is over");
        if (s.phase === "hunting" && me.teamId && me.teamId !== a.teamId) fail("No switching teams mid-hunt!");
        me.teamId = a.teamId;
        break;
      case "leave":
        removePlayer(s, playerId);
        break;
      case "tick":
        // Nothing to do unless the timer just ran out.
        if (!expired) return prev;
        break;
      default:
        fail("Unknown action");
    }
  }

  s.version = prev.version + 1;
  return s;
}

/** Photo keys that were in `before` but not in `after`, so the server can delete them. */
export function droppedPhotos(before: HuntRoom, after: HuntRoom): string[] {
  const keep = new Set(Object.values(after.claims).map((c) => c.photoKey));
  return Object.values(before.claims)
    .map((c) => c.photoKey)
    .filter((k) => !keep.has(k));
}

/* ---------------- Filtered views ---------------- */

export function viewFor(prev: HuntRoom, playerId: string | null, now: number = Date.now()): HuntView {
  const s = clone(prev);
  settle(s, now);
  const me = playerId ? s.players.find((p) => p.id === playerId) : undefined;
  return {
    code: s.code,
    version: s.version,
    phase: s.phase,
    now,
    players: s.players.map((p) => ({
      id: p.id,
      name: p.name,
      avatar: p.avatar,
      color: p.color,
      teamId: p.teamId,
      isHost: isHost(s, p.id),
    })),
    teams: s.teams,
    items: s.items,
    durationMin: s.durationMin,
    startedAt: s.startedAt,
    endsAt: s.endsAt,
    endedAt: s.endedAt,
    claims: Object.fromEntries(
      Object.entries(s.claims).map(([id, c]) => [id, { teamId: c.teamId, playerId: c.playerId, photoUrl: c.photoUrl, at: c.at }]),
    ),
    scores: scores(s),
    me: me ? { id: me.id, teamId: me.teamId, isHost: isHost(s, me.id) } : null,
  };
}
