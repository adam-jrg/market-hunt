export type Phase = "lobby" | "hunting" | "final";

export const MIN_TEAMS = 2;
export const MAX_TEAMS = 6;
export const MAX_PLAYERS = 40;
export const MIN_ITEMS = 3;
export const MAX_ITEMS = 30;
export const DEFAULT_ITEMS = 12;
export const DEFAULT_TEAMS = 2;
export const DURATIONS = [0, 30, 45, 60, 90] as const; // minutes, 0 = no time limit
export const DEFAULT_DURATION = 60;

export interface Player {
  id: string;
  token: string; // private, never sent to other clients
  name: string;
  avatar: string; // emoji
  color: string; // hex
  teamId: string | null;
  joinedAt: number;
}

export interface Team {
  id: string;
  name: string;
  emoji: string;
  color: string;
}

export interface Item {
  id: string;
  label: string;
  emoji: string;
  bankId: string | null; // null for items the host typed in
}

export interface Claim {
  teamId: string;
  playerId: string;
  photoUrl: string;
  photoKey: string; // storage key used to delete the photo, server only
  at: number;
}

export interface HuntRoom {
  code: string;
  hostToken: string;
  hostPlayerId: string | null; // the host plays too, from their own phone
  phase: Phase;
  players: Player[];
  teams: Team[];
  items: Item[];
  nextItemId: number;
  durationMin: number;
  startedAt: number | null;
  endsAt: number | null;
  endedAt: number | null;
  claims: Record<string, Claim>; // itemId -> winning claim
  version: number;
  createdAt: number;
}

export type HostAction =
  | { type: "setTeams"; count: number }
  | { type: "addItem"; label: string }
  | { type: "removeItem"; itemId: string }
  | { type: "swapItem"; itemId: string }
  | { type: "shuffleItems"; count?: number }
  | { type: "setDuration"; minutes: number }
  | { type: "start" }
  | { type: "undoClaim"; itemId: string }
  | { type: "end" }
  | { type: "playAgain" }
  | { type: "kick"; playerId: string };

export type PlayerAction =
  | { type: "joinTeam"; teamId: string }
  | { type: "leave" }
  | { type: "tick" }; // sent when a countdown reaches zero so every screen moves on

export type Action = HostAction | PlayerAction;

/* ---------- What clients receive ---------- */

export interface PublicPlayer {
  id: string;
  name: string;
  avatar: string;
  color: string;
  teamId: string | null;
  isHost: boolean;
}

export interface PublicClaim {
  teamId: string;
  playerId: string;
  photoUrl: string;
  at: number;
}

export interface TeamScore {
  teamId: string;
  found: number;
  lastAt: number | null;
  rank: number; // 1-based, shared on an exact tie
}

export interface Me {
  id: string;
  teamId: string | null;
  isHost: boolean;
}

export interface HuntView {
  code: string;
  version: number;
  phase: Phase;
  now: number; // server time, so phones can correct their countdowns
  players: PublicPlayer[];
  teams: Team[];
  items: Item[];
  durationMin: number;
  startedAt: number | null;
  endsAt: number | null;
  endedAt: number | null;
  claims: Record<string, PublicClaim>;
  scores: TeamScore[]; // sorted, best first
  me: Me | null;
}
