"use client";
import { motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { Avatar } from "@/components/Avatar";
import type { HuntView, Item } from "@/lib/hunt/types";
import { Lightbox, TeamChip, ago, teamById, type Act } from "./bits";

export type Upload = (itemId: string, file: File) => Promise<string | null>;

export function HuntBoard({
  view,
  act,
  upload,
  clock,
  onError,
}: {
  view: HuntView;
  act: Act;
  upload: Upload;
  clock: () => number;
  onError: (e: string) => void;
}) {
  const isHost = !!view.me?.isHost;
  const myTeam = teamById(view, view.me?.teamId);
  const found = Object.keys(view.claims).length;
  const [photo, setPhoto] = useState<{ url: string; title: string; caption?: React.ReactNode } | null>(null);
  const [filter, setFilter] = useState<"open" | "all">("all");
  const now = useNow(5000, clock);

  if (!myTeam) return <PickTeamMidHunt view={view} act={act} onError={onError} />;

  const items = filter === "open" ? view.items.filter((i) => !view.claims[i.id]) : view.items;

  return (
    <div className="flex flex-col gap-4">
      <div className="sticky top-2 z-20 rounded-3xl border border-line bg-ink/90 p-3 shadow-xl backdrop-blur-xl">
        <div className="flex items-center justify-between gap-3">
          <Countdown view={view} act={act} clock={clock} />
          <div className="text-right">
            <p className="text-xs text-muted">Found so far</p>
            <p className="font-display text-xl font-bold">
              {found}
              <span className="text-muted">/{view.items.length}</span>
            </p>
          </div>
        </div>
        <ScoreStrip view={view} />
      </div>

      <div className="flex items-center justify-between">
        <TeamChip team={myTeam} />
        <div className="flex rounded-full bg-white/5 p-0.5 text-sm">
          {(["all", "open"] as const).map((f) => (
            <button
              key={f}
              className={`rounded-full px-3 py-1 font-semibold ${filter === f ? "bg-white text-ink" : "text-white/70"}`}
              onClick={() => setFilter(f)}
            >
              {f === "all" ? "All" : "Still to find"}
            </button>
          ))}
        </div>
      </div>

      <ul className="flex flex-col gap-2.5">
        {items.map((it) => (
          <ItemCard
            key={it.id}
            item={it}
            view={view}
            now={now}
            upload={upload}
            onError={onError}
            onOpen={setPhoto}
            onUndo={
              isHost
                ? async () => {
                    const e = await act({ type: "undoClaim", itemId: it.id });
                    if (e) onError(e);
                  }
                : undefined
            }
          />
        ))}
        {items.length === 0 && <p className="py-6 text-center text-muted">Everything&apos;s been found! 🎉</p>}
      </ul>

      {isHost && (
        <button
          className="btn btn-ghost mt-2 self-center text-base text-white/70"
          onClick={async () => {
            if (!confirm("End the hunt now for everyone?")) return;
            const e = await act({ type: "end" });
            if (e) onError(e);
          }}
        >
          🏁 End the hunt
        </button>
      )}

      <Lightbox photo={photo} onClose={() => setPhoto(null)} />
    </div>
  );
}

function useNow(ms: number, clock: () => number) {
  const [now, setNow] = useState(clock);
  useEffect(() => {
    const t = setInterval(() => setNow(clock()), ms);
    return () => clearInterval(t);
  }, [ms, clock]);
  return now;
}

function Countdown({ view, act, clock }: { view: HuntView; act: Act; clock: () => number }) {
  const now = useNow(250, clock);
  const ticked = useRef(false);
  const left = view.endsAt != null ? Math.max(0, view.endsAt - now) : null;

  useEffect(() => {
    if (left === 0 && !ticked.current) {
      ticked.current = true;
      void act({ type: "tick" });
    }
  }, [left, act]);

  if (left == null) {
    const elapsed = view.startedAt ? Math.max(0, now - view.startedAt) : 0;
    return (
      <div>
        <p className="text-xs text-muted">No time limit · running for</p>
        <p className="font-display text-3xl font-bold tabular-nums">{fmt(elapsed)}</p>
      </div>
    );
  }
  const urgent = left < 5 * 60_000;
  return (
    <div>
      <p className="text-xs text-muted">Time left</p>
      <p className={`font-display text-3xl font-bold tabular-nums ${urgent ? "pulse-red" : ""}`}>{fmt(left)}</p>
    </div>
  );
}

function fmt(ms: number) {
  const s = Math.ceil(ms / 1000);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = String(s % 60).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${sec}` : `${m}:${sec}`;
}

function ScoreStrip({ view }: { view: HuntView }) {
  const active = view.scores.filter((s) => s.found > 0 || view.players.some((p) => p.teamId === s.teamId));
  const max = Math.max(1, ...active.map((s) => s.found));
  return (
    <div className="mt-3 flex flex-col gap-1.5">
      {active.map((s) => {
        const t = teamById(view, s.teamId)!;
        const mine = view.me?.teamId === t.id;
        return (
          <div key={t.id} className="flex items-center gap-2 text-sm">
            <span className="w-6 text-center">{t.emoji}</span>
            <div className="relative h-6 flex-1 overflow-hidden rounded-full bg-white/5">
              <motion.div
                className="absolute inset-y-0 left-0 rounded-full"
                style={{ background: t.color, opacity: mine ? 1 : 0.7 }}
                initial={false}
                animate={{ width: `${Math.max(4, (s.found / max) * 100)}%` }}
                transition={{ type: "spring", stiffness: 120, damping: 18 }}
              />
              <span className={`relative px-2.5 leading-6 font-semibold ${mine ? "" : "text-white/90"}`}>{t.name}</span>
            </div>
            <motion.span key={s.found} className="w-6 text-right font-display text-lg font-bold" initial={{ scale: 1.8 }} animate={{ scale: 1 }}>
              {s.found}
            </motion.span>
          </div>
        );
      })}
    </div>
  );
}

function ItemCard({
  item,
  view,
  now,
  upload,
  onError,
  onOpen,
  onUndo,
}: {
  item: Item;
  view: HuntView;
  now: number;
  upload: Upload;
  onError: (e: string) => void;
  onOpen: (p: { url: string; title: string; caption?: React.ReactNode }) => void;
  onUndo?: () => void;
}) {
  const claim = view.claims[item.id];
  const input = useRef<HTMLInputElement>(null);
  const [sending, setSending] = useState(false);

  if (claim) {
    const team = teamById(view, claim.teamId);
    const who = view.players.find((p) => p.id === claim.playerId);
    const mine = claim.teamId === view.me?.teamId;
    const caption = (
      <>
        {team && <TeamChip team={team} />} {who ? `by ${who.name}` : ""} · {ago(claim.at, now)}
      </>
    );
    return (
      <motion.li
        layout
        className="flex items-center gap-3 rounded-2xl p-2 pr-3"
        style={{ background: `${team?.color ?? "#fff"}1f`, border: `1px solid ${team?.color ?? "#fff"}55` }}
        initial={{ scale: 0.96 }}
        animate={{ scale: 1 }}
      >
        <button
          className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-black/30"
          onClick={() => onOpen({ url: claim.photoUrl, title: `${item.emoji} ${item.label}`, caption })}
          aria-label={`See the photo of ${item.label}`}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={claim.photoUrl} alt="" className="h-full w-full object-cover" loading="lazy" />
        </button>
        <div className="min-w-0 flex-1">
          <p className={`text-sm leading-snug ${mine ? "" : "text-white/70"}`}>
            {item.emoji} {item.label}
          </p>
          <p className="mt-0.5 flex flex-wrap items-center gap-1 text-xs text-muted">
            {mine ? "✅ " : ""}
            {team && <span style={{ color: team.color }} className="font-semibold">{team.emoji} {team.name}</span>}
            {who && <span>· {who.name}</span>}
            <span>· {ago(claim.at, now)}</span>
          </p>
        </div>
        {onUndo && (
          <button
            className="shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold text-white/60 ring-1 ring-white/20 hover:bg-hot hover:text-white"
            onClick={() => {
              if (confirm(`Undo ${team?.name ?? "this team"}'s photo for "${item.label}"? The item opens up again.`)) onUndo();
            }}
          >
            Undo
          </button>
        )}
      </motion.li>
    );
  }

  return (
    <motion.li layout className="glass flex items-center gap-3 rounded-2xl p-2 pr-2">
      <span className="grid h-16 w-16 shrink-0 place-items-center rounded-xl bg-white/5 text-3xl">{item.emoji}</span>
      <p className="min-w-0 flex-1 font-semibold leading-snug">{item.label}</p>
      <input
        ref={input}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={async (e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (!file) return;
          setSending(true);
          const err = await upload(item.id, file);
          setSending(false);
          if (err) onError(err);
        }}
      />
      <button
        className="btn btn-red shrink-0 px-3.5 py-2.5 text-base"
        disabled={sending}
        onClick={() => input.current?.click()}
        aria-label={`Take a photo of ${item.label}`}
      >
        {sending ? <span className="animate-pulse">Sending…</span> : "📸 Snap"}
      </button>
    </motion.li>
  );
}

function PickTeamMidHunt({ view, act, onError }: { view: HuntView; act: Act; onError: (e: string) => void }) {
  return (
    <div className="flex flex-col gap-4">
      <div className="text-center">
        <div className="text-6xl">🏃</div>
        <h2 className="mt-2 font-display text-3xl font-bold">The hunt is on!</h2>
        <p className="text-muted">Pick your team to jump in.</p>
      </div>
      <div className="grid grid-cols-2 gap-2.5">
        {view.teams.map((t) => {
          const members = view.players.filter((p) => p.teamId === t.id);
          const sc = view.scores.find((s) => s.teamId === t.id);
          return (
            <button
              key={t.id}
              className="rounded-2xl p-3 text-left"
              style={{ background: `${t.color}22`, border: `2px solid ${t.color}66` }}
              onClick={async () => {
                const e = await act({ type: "joinTeam", teamId: t.id });
                if (e) onError(e);
              }}
            >
              <p className="text-3xl">{t.emoji}</p>
              <p className="font-display text-lg font-semibold">{t.name}</p>
              <p className="text-xs text-muted">
                {members.length} players · {sc?.found ?? 0} found
              </p>
              <div className="mt-1 flex -space-x-1.5">
                {members.slice(0, 6).map((p) => (
                  <Avatar key={p.id} player={p} size={22} />
                ))}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
