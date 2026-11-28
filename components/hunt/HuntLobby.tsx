"use client";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { Avatar } from "@/components/Avatar";
import { QRJoin, useJoinUrl } from "@/components/QRJoin";
import { DURATIONS, MAX_ITEMS, MAX_TEAMS, MIN_ITEMS, MIN_TEAMS, type HuntView, type Team } from "@/lib/hunt/types";
import type { Act } from "./bits";

export function HuntLobby({ view, act, onError }: { view: HuntView; act: Act; onError: (e: string) => void }) {
  const isHost = !!view.me?.isHost;
  const unassigned = view.players.filter((p) => !p.teamId);
  const [starting, setStarting] = useState(false);

  async function run(a: Parameters<Act>[0]) {
    const e = await act(a);
    if (e) onError(e);
    return e;
  }

  return (
    <div className="flex flex-col gap-5">
      <ShareCard code={view.code} />

      <section>
        <h2 className="mb-2 font-display text-xl font-semibold">{view.me?.teamId ? "Your team" : "Pick a team"}</h2>
        <div className="grid grid-cols-2 gap-2.5">
          {view.teams.map((t) => (
            <TeamCard
              key={t.id}
              team={t}
              view={view}
              mine={view.me?.teamId === t.id}
              onPick={() => run({ type: "joinTeam", teamId: t.id })}
              onKick={isHost ? (id) => run({ type: "kick", playerId: id }) : undefined}
            />
          ))}
        </div>
        {unassigned.length > 0 && (
          <div className="mt-3 rounded-2xl border border-dashed border-line p-3">
            <p className="mb-2 text-sm text-muted">Still choosing (they&apos;ll be put in a team at the start)</p>
            <div className="flex flex-wrap gap-2">
              {unassigned.map((p) => (
                <span key={p.id} className="flex items-center gap-1.5 rounded-full bg-white/5 py-1 pl-1 pr-3 text-sm">
                  <Avatar player={p} size={24} /> {p.name}
                </span>
              ))}
            </div>
          </div>
        )}
      </section>

      {isHost ? (
        <HostSetup view={view} run={run} />
      ) : (
        <ItemPreview view={view} />
      )}

      {isHost ? (
        <div className="sticky bottom-3 z-10">
          <button
            className="btn btn-primary w-full py-4 text-xl shadow-2xl"
            disabled={starting}
            onClick={async () => {
              setStarting(true);
              await run({ type: "start" });
              setStarting(false);
            }}
          >
            {starting ? "Starting…" : "🎄 Start the hunt!"}
          </button>
        </div>
      ) : (
        <p className="text-center text-muted">Waiting for the host to start the hunt…</p>
      )}
    </div>
  );
}

function ShareCard({ code }: { code: string }) {
  const join = useJoinUrl(code);
  const [showQR, setShowQR] = useState(false);
  return (
    <section className="glass rounded-3xl p-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-sm text-muted">Hunt code</p>
          <p className="font-display text-4xl font-bold tracking-[0.25em] text-pop">{code}</p>
        </div>
        <div className="flex flex-col gap-2">
          <button className="btn btn-ghost px-4 py-2 text-base" onClick={() => setShowQR(!showQR)}>
            {showQR ? "Hide QR" : "Show QR"}
          </button>
          {join && (
            <button
              className="btn btn-ghost px-4 py-2 text-base"
              onClick={async () => {
                const data = { title: "Market Hunt", text: `Join my Christmas market hunt! Code ${code}`, url: join.url };
                try {
                  if (navigator.share) await navigator.share(data);
                  else await navigator.clipboard.writeText(join.url);
                } catch {
                  /* cancelled */
                }
              }}
            >
              Share link
            </button>
          )}
        </div>
      </div>
      <AnimatePresence>
        {showQR && (
          <motion.div
            className="mt-4 flex justify-center overflow-hidden"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
          >
            <QRJoin code={code} size={180} />
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}

function TeamCard({
  team,
  view,
  mine,
  onPick,
  onKick,
}: {
  team: Team;
  view: HuntView;
  mine: boolean;
  onPick: () => void;
  onKick?: (id: string) => void;
}) {
  const members = view.players.filter((p) => p.teamId === team.id);
  return (
    <motion.div
      layout
      role="button"
      tabIndex={0}
      onClick={onPick}
      onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && onPick()}
      className="no-callout relative cursor-pointer rounded-2xl p-3 transition"
      style={{
        background: mine ? `${team.color}40` : `${team.color}14`,
        border: `2px solid ${mine ? team.color : `${team.color}40`}`,
        boxShadow: mine ? `0 0 30px -8px ${team.color}` : undefined,
      }}
      whileTap={{ scale: 0.97 }}
    >
      <div className="flex items-center gap-2">
        <span className="text-3xl">{team.emoji}</span>
        <div className="min-w-0">
          <p className="font-display text-lg font-semibold leading-tight [overflow-wrap:anywhere]">{team.name}</p>
          <p className="text-xs text-muted">
            {members.length} {members.length === 1 ? "player" : "players"}
          </p>
        </div>
        {mine && <span className="absolute right-2 top-2 text-sm">✅</span>}
      </div>
      <ul className="mt-2 flex flex-col gap-1">
        {members.map((p) => (
          <li key={p.id} className="flex items-center gap-1.5 text-sm">
            <Avatar player={p} size={22} />
            <span className="truncate">{p.name}</span>
            {p.isHost && <span title="Host">👑</span>}
            {onKick && !p.isHost && (
              <button
                className="ml-auto rounded-full px-1.5 text-xs text-white/40 hover:bg-hot hover:text-white"
                aria-label={`Remove ${p.name}`}
                onClick={(e) => {
                  e.stopPropagation();
                  if (confirm(`Remove ${p.name} from the hunt?`)) onKick(p.id);
                }}
              >
                ✕
              </button>
            )}
          </li>
        ))}
      </ul>
    </motion.div>
  );
}

function ItemPreview({ view }: { view: HuntView }) {
  return (
    <section className="glass rounded-3xl p-4">
      <h2 className="font-display text-xl font-semibold">
        The list <span className="text-muted">({view.items.length})</span>
      </h2>
      <p className="mb-3 text-sm text-muted">
        {view.durationMin ? `${view.durationMin} minutes to find them all.` : "No time limit."} The host may still change it.
      </p>
      <ul className="flex flex-col gap-1.5">
        {view.items.map((it) => (
          <li key={it.id} className="flex items-center gap-2">
            <span className="w-7 text-center text-xl">{it.emoji}</span>
            <span>{it.label}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function HostSetup({ view, run }: { view: HuntView; run: (a: Parameters<Act>[0]) => Promise<string | null> }) {
  const [custom, setCustom] = useState("");
  return (
    <section className="glass flex flex-col gap-5 rounded-3xl p-4">
      <div className="flex items-center gap-2">
        <span className="text-2xl">👑</span>
        <h2 className="font-display text-xl font-semibold">Host setup</h2>
      </div>

      <div>
        <p className="mb-2 text-sm font-semibold text-muted">Teams</p>
        <div className="flex gap-1.5">
          {Array.from({ length: MAX_TEAMS - MIN_TEAMS + 1 }, (_, i) => i + MIN_TEAMS).map((n) => (
            <button
              key={n}
              className={`h-11 flex-1 rounded-xl font-display text-lg font-semibold transition ${
                view.teams.length === n ? "bg-pop text-ink" : "bg-white/8 hover:bg-white/15"
              }`}
              onClick={() => run({ type: "setTeams", count: n })}
            >
              {n}
            </button>
          ))}
        </div>
      </div>

      <div>
        <p className="mb-2 text-sm font-semibold text-muted">Time limit</p>
        <div className="flex flex-wrap gap-1.5">
          {DURATIONS.map((m) => (
            <button
              key={m}
              className={`h-10 rounded-xl px-3.5 font-semibold transition ${
                view.durationMin === m ? "bg-pop text-ink" : "bg-white/8 hover:bg-white/15"
              }`}
              onClick={() => run({ type: "setDuration", minutes: m })}
            >
              {m ? `${m} min` : "No limit"}
            </button>
          ))}
        </div>
      </div>

      <div>
        <div className="mb-2 flex items-center justify-between">
          <p className="text-sm font-semibold text-muted">
            Things to find ({view.items.length}/{MAX_ITEMS})
          </p>
          <button className="text-sm font-semibold text-sky hover:underline" onClick={() => run({ type: "shuffleItems" })}>
            🎲 New random list
          </button>
        </div>
        <ul className="flex flex-col gap-1">
          <AnimatePresence initial={false}>
            {view.items.map((it) => (
              <motion.li
                key={it.id}
                layout
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 10 }}
                className="flex items-center gap-2 rounded-xl bg-white/5 py-1.5 pl-2 pr-1"
              >
                <span className="w-7 shrink-0 text-center text-xl">{it.emoji}</span>
                <span className="min-w-0 flex-1 text-sm leading-snug">{it.label}</span>
                <button
                  className="grid h-9 w-9 shrink-0 place-items-center rounded-lg hover:bg-white/10"
                  aria-label={`Swap ${it.label} for something else`}
                  title="Swap for another idea"
                  onClick={() => run({ type: "swapItem", itemId: it.id })}
                >
                  🔄
                </button>
                <button
                  className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-white/50 hover:bg-hot hover:text-white"
                  aria-label={`Remove ${it.label}`}
                  title="Remove"
                  disabled={view.items.length <= MIN_ITEMS}
                  onClick={() => run({ type: "removeItem", itemId: it.id })}
                >
                  ✕
                </button>
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
        <form
          className="mt-2 flex gap-2"
          onSubmit={async (e) => {
            e.preventDefault();
            if (!custom.trim()) return;
            const err = await run({ type: "addItem", label: custom });
            if (!err) setCustom("");
          }}
        >
          <input
            value={custom}
            onChange={(e) => setCustom(e.target.value.slice(0, 60))}
            placeholder="Add your own…"
            className="min-w-0 flex-1 rounded-xl border border-line bg-black/30 px-3 py-2 text-white placeholder:text-white/30 focus:border-pop focus:outline-none"
          />
          <button className="btn btn-ghost px-4 py-2 text-base" disabled={!custom.trim()}>
            Add
          </button>
        </form>
        <button
          className="mt-2 w-full rounded-xl border border-dashed border-line py-2 text-sm font-semibold text-white/70 hover:bg-white/5"
          disabled={view.items.length >= MAX_ITEMS}
          onClick={() => run({ type: "addItem", label: "" })}
        >
          + Add a random idea
        </button>
      </div>
    </section>
  );
}
