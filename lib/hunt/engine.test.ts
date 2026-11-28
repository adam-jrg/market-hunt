import { describe, expect, it } from "vitest";
import {
  AlreadyFound,
  GameError,
  addPlayer,
  applyAction,
  checkClaim,
  claimItem,
  createHunt,
  droppedPhotos,
  scores,
  viewFor,
} from "./engine";
import type { HuntRoom } from "./types";

/** Deterministic rng so tests are repeatable. */
function seeded(seed = 1) {
  let x = seed;
  return () => {
    x = (x * 16807) % 2147483647;
    return (x - 1) / 2147483646;
  };
}

const T0 = 1_000_000;
const photo = (n: number) => ({ url: `https://photos/${n}.jpg`, key: `key-${n}` });

function lobby(players = ["Host", "Ana", "Ben", "Cat"]): HuntRoom {
  const rng = seeded();
  let s = createHunt("ABCD", "host-token", T0, rng);
  players.forEach((name, i) => {
    s = addPlayer(s, { id: `p${i}`, token: `t${i}`, name, avatar: "🦊", color: "#fff" }, T0, i === 0);
  });
  return s;
}

const act = (s: HuntRoom, id: string, a: Parameters<typeof applyAction>[2], now = T0) =>
  applyAction(s, id, a, seeded(7), now);

function started(durationMin = 60) {
  let s = lobby();
  s = act(s, "p0", { type: "setDuration", minutes: durationMin });
  s = act(s, "p0", { type: "joinTeam", teamId: "reindeer" });
  s = act(s, "p1", { type: "joinTeam", teamId: "reindeer" });
  s = act(s, "p2", { type: "joinTeam", teamId: "snowmen" });
  s = act(s, "p3", { type: "joinTeam", teamId: "snowmen" });
  return act(s, "p0", { type: "start" });
}

describe("lobby", () => {
  it("creates a hunt with random built-in items and two teams", () => {
    const s = createHunt("ABCD", "x", T0, seeded());
    expect(s.items).toHaveLength(12);
    expect(new Set(s.items.map((i) => i.bankId)).size).toBe(12);
    expect(s.teams.map((t) => t.id)).toEqual(["reindeer", "snowmen"]);
  });

  it("marks the host and rejects duplicate names", () => {
    const s = lobby();
    expect(s.hostPlayerId).toBe("p0");
    expect(() => addPlayer(s, { id: "z", token: "z", name: "ana", avatar: "🦊", color: "#fff" }, T0)).toThrow(
      /already has that name/,
    );
  });

  it("lets players switch teams in the lobby", () => {
    let s = lobby();
    s = act(s, "p1", { type: "joinTeam", teamId: "reindeer" });
    s = act(s, "p1", { type: "joinTeam", teamId: "snowmen" });
    expect(s.players[1].teamId).toBe("snowmen");
  });

  it("only lets the host change settings", () => {
    const s = lobby();
    expect(() => act(s, "p1", { type: "start" })).toThrow(/Only the host/);
    expect(() => act(s, "p1", { type: "setTeams", count: 4 })).toThrow(/Only the host/);
  });

  it("unassigns players when their team is removed", () => {
    let s = lobby();
    s = act(s, "p0", { type: "setTeams", count: 4 });
    s = act(s, "p1", { type: "joinTeam", teamId: "gingerbread" });
    s = act(s, "p0", { type: "setTeams", count: 2 });
    expect(s.players[1].teamId).toBeNull();
    expect(() => act(s, "p0", { type: "setTeams", count: 7 })).toThrow(GameError);
  });

  it("edits the item list", () => {
    let s = lobby();
    const first = s.items[0];
    s = act(s, "p0", { type: "swapItem", itemId: first.id });
    expect(s.items[0].id).not.toBe(first.id);
    expect(s.items).toHaveLength(12);
    s = act(s, "p0", { type: "removeItem", itemId: s.items[1].id });
    expect(s.items).toHaveLength(11);
    s = act(s, "p0", { type: "addItem", label: "  A  purple   reindeer " });
    expect(s.items.at(-1)).toMatchObject({ label: "A purple reindeer", bankId: null });
    s = act(s, "p0", { type: "addItem", label: "" });
    expect(s.items).toHaveLength(13);
    expect(s.items.at(-1)!.bankId).not.toBeNull();
    expect(() => act(s, "p0", { type: "addItem", label: "a purple reindeer" })).toThrow(/already on the list/);
  });

  it("shuffling keeps custom items", () => {
    let s = lobby();
    s = act(s, "p0", { type: "addItem", label: "My thing" });
    const before = s.items.filter((i) => i.bankId).map((i) => i.bankId);
    s = act(s, "p0", { type: "shuffleItems" });
    expect(s.items.some((i) => i.label === "My thing")).toBe(true);
    const after = s.items.filter((i) => i.bankId).map((i) => i.bankId);
    expect(after).toHaveLength(12);
    expect(after.some((id) => before.includes(id))).toBe(false);
  });
});

describe("starting", () => {
  it("needs at least two teams with players", () => {
    let s = lobby(["Host"]);
    expect(() => act(s, "p0", { type: "start" })).toThrow(/at least 2 teams/);
    s = lobby(["Host", "Ana"]);
    s = act(s, "p0", { type: "joinTeam", teamId: "reindeer" });
    s = act(s, "p1", { type: "joinTeam", teamId: "reindeer" });
    expect(() => act(s, "p0", { type: "start" })).toThrow(/at least 2 teams/);
  });

  it("puts players without a team into the smallest team", () => {
    let s = lobby();
    s = act(s, "p0", { type: "joinTeam", teamId: "reindeer" });
    s = act(s, "p0", { type: "start" });
    const counts = s.teams.map((t) => s.players.filter((p) => p.teamId === t.id).length);
    expect(counts).toEqual([2, 2]);
  });

  it("sets the timer", () => {
    const s = started(30);
    expect(s.phase).toBe("hunting");
    expect(s.endsAt).toBe(T0 + 30 * 60_000);
    expect(started(0).endsAt).toBeNull();
  });

  it("locks settings and team switching once running", () => {
    const s = started();
    expect(() => act(s, "p0", { type: "addItem", label: "x" })).toThrow(/before the hunt starts/);
    expect(() => act(s, "p1", { type: "joinTeam", teamId: "snowmen" })).toThrow(/No switching/);
  });

  it("lets latecomers join and pick a team mid-hunt", () => {
    let s = started();
    s = addPlayer(s, { id: "late", token: "tl", name: "Dee", avatar: "🦊", color: "#fff" }, T0);
    s = act(s, "late", { type: "joinTeam", teamId: "snowmen" });
    expect(s.players.find((p) => p.id === "late")!.teamId).toBe("snowmen");
  });
});

describe("claiming", () => {
  it("first photo wins, later ones are refused", () => {
    let s = started();
    const item = s.items[0].id;
    s = claimItem(s, "p2", item, photo(1), T0 + 1000);
    expect(s.claims[item]).toMatchObject({ teamId: "snowmen", playerId: "p2" });
    expect(() => claimItem(s, "p1", item, photo(2), T0 + 2000)).toThrow(AlreadyFound);
    expect(() => claimItem(s, "p1", item, photo(2), T0 + 2000)).toThrow(/Too slow! ⛄ Snowmen/);
    expect(() => checkClaim(s, "p3", item, T0 + 2000)).toThrow(/already found/);
  });

  it("refuses claims before the start and after the timer", () => {
    const l = lobby();
    expect(() => checkClaim(l, "p1", l.items[0].id, T0)).toThrow(/hasn't started/);
    const s = started(30);
    expect(() => claimItem(s, "p1", s.items[0].id, photo(1), T0 + 30 * 60_000)).toThrow(/Time's up/);
  });

  it("refuses players without a team and unknown items", () => {
    let s = started();
    s = addPlayer(s, { id: "late", token: "tl", name: "Dee", avatar: "🦊", color: "#fff" }, T0);
    expect(() => checkClaim(s, "late", s.items[0].id, T0)).toThrow(/Pick a team/);
    expect(() => checkClaim(s, "p1", "nope", T0)).toThrow(/isn't on the list/);
  });

  it("ends the hunt when every item is found", () => {
    let s = started();
    s.items.forEach((it, i) => {
      s = claimItem(s, i % 2 ? "p1" : "p2", it.id, photo(i), T0 + i);
    });
    expect(s.phase).toBe("final");
  });

  it("host undo reopens an item and drops its photo", () => {
    let s = started();
    const item = s.items[0].id;
    const before = claimItem(s, "p2", item, photo(1), T0 + 1000);
    s = act(before, "p0", { type: "undoClaim", itemId: item });
    expect(s.claims[item]).toBeUndefined();
    expect(droppedPhotos(before, s)).toEqual(["key-1"]);
    s = claimItem(s, "p1", item, photo(2), T0 + 2000);
    expect(s.claims[item].teamId).toBe("reindeer");
  });
});

describe("timer + ending", () => {
  it("tick only changes state once time is up", () => {
    const s = started(30);
    expect(act(s, "p1", { type: "tick" }, T0 + 1000)).toBe(s);
    const done = act(s, "p1", { type: "tick" }, T0 + 30 * 60_000);
    expect(done.phase).toBe("final");
    expect(done.version).toBe(s.version + 1);
  });

  it("views show final once the timer has run out, even before a tick", () => {
    const s = started(30);
    expect(viewFor(s, "p1", T0 + 31 * 60_000).phase).toBe("final");
    expect(viewFor(s, "p1", T0 + 60_000).phase).toBe("hunting");
  });

  it("host can end early and play again with a fresh list", () => {
    let s = started();
    s = claimItem(s, "p1", s.items[0].id, photo(1), T0 + 10);
    s = act(s, "p0", { type: "end" });
    expect(s.phase).toBe("final");
    const oldIds = s.items.map((i) => i.bankId);
    const again = act(s, "p0", { type: "playAgain" });
    expect(again.phase).toBe("lobby");
    expect(again.claims).toEqual({});
    expect(again.items.some((i) => oldIds.includes(i.bankId))).toBe(false);
    expect(again.players.every((p) => p.teamId)).toBe(true); // teams kept
    expect(droppedPhotos(s, again)).toEqual(["key-1"]);
  });

  it("the host can't be kicked or leave", () => {
    const s = lobby();
    expect(() => act(s, "p1", { type: "leave" })).not.toThrow();
    expect(() => act(s, "p0", { type: "leave" })).toThrow(/host can't leave/);
    expect(() => act(s, "p0", { type: "kick", playerId: "p0" })).toThrow(/host can't leave/);
  });
});

describe("scores", () => {
  it("ranks by items found, then by who got there first", () => {
    let s = started();
    const [a, b, c, d] = s.items;
    s = claimItem(s, "p1", a.id, photo(1), T0 + 10); // reindeer
    s = claimItem(s, "p2", b.id, photo(2), T0 + 20); // snowmen
    s = claimItem(s, "p2", c.id, photo(3), T0 + 30); // snowmen
    s = claimItem(s, "p1", d.id, photo(4), T0 + 40); // reindeer reaches 2 later
    const sc = scores(s);
    expect(sc.map((r) => [r.teamId, r.found, r.rank])).toEqual([
      ["snowmen", 2, 1],
      ["reindeer", 2, 2],
    ]);
  });

  it("teams with nothing share a rank", () => {
    const sc = scores(started());
    expect(sc.map((r) => r.rank)).toEqual([1, 1]);
  });
});

describe("views", () => {
  it("never leak tokens or photo storage keys", () => {
    let s = started();
    s = claimItem(s, "p1", s.items[0].id, photo(1), T0 + 10);
    const json = JSON.stringify(viewFor(s, "p1", T0 + 20));
    expect(json).not.toContain("host-token");
    expect(json).not.toContain('"t1"');
    expect(json).not.toContain("key-1");
    expect(json).toContain("https://photos/1.jpg");
  });

  it("tells a player who they are and whether they host", () => {
    const s = lobby();
    expect(viewFor(s, "p0").me).toMatchObject({ id: "p0", isHost: true });
    expect(viewFor(s, "p1").me).toMatchObject({ id: "p1", isHost: false });
    expect(viewFor(s, null).me).toBeNull();
  });
});
