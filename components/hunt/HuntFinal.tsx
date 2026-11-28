"use client";
import { motion } from "motion/react";
import { useEffect, useState } from "react";
import { burst } from "@/components/confetti";
import { sfx } from "@/lib/client/sfx";
import type { HuntView } from "@/lib/hunt/types";
import { Lightbox, TeamChip, teamById, type Act } from "./bits";

const MEDALS = ["🥇", "🥈", "🥉"];

export function HuntFinal({ view, act, onError }: { view: HuntView; act: Act; onError: (e: string) => void }) {
  const isHost = !!view.me?.isHost;
  const [photo, setPhoto] = useState<{ url: string; title: string; caption?: React.ReactNode } | null>(null);
  const [busy, setBusy] = useState(false);
  const ranked = view.scores.filter((s) => s.found > 0 || view.players.some((p) => p.teamId === s.teamId));
  const winners = ranked.filter((s) => s.rank === 1 && s.found > 0);
  const iWon = winners.some((w) => w.teamId === view.me?.teamId);
  const allFound = view.items.every((i) => view.claims[i.id]);
  const timedOut = view.endsAt != null && view.endedAt === view.endsAt;
  const tiebreak = ranked.length > 1 && ranked[0].found === ranked[1].found && ranked[0].found > 0;

  useEffect(() => {
    burst();
    if (iWon) sfx.win();
  }, [iWon]);

  const gallery = view.items
    .filter((i) => view.claims[i.id])
    .map((i) => ({ item: i, claim: view.claims[i.id] }))
    .sort((a, b) => a.claim.at - b.claim.at);

  return (
    <div className="flex flex-col gap-5">
      <div className="text-center">
        <p className="text-sm font-semibold uppercase tracking-widest text-muted">
          {allFound ? "Everything found!" : timedOut ? "Time's up!" : "Hunt over"}
        </p>
        {winners.length > 0 ? (
          <>
            <motion.div
              className="mt-2 text-7xl"
              initial={{ scale: 0, rotate: -30 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ type: "spring", stiffness: 200, damping: 10 }}
            >
              {winners.map((w) => teamById(view, w.teamId)?.emoji).join("")}
            </motion.div>
            <h2 className="mt-2 font-display text-4xl font-bold">
              {winners.map((w) => teamById(view, w.teamId)?.name).join(" & ")} win!
            </h2>
            {iWon && <p className="mt-1 text-lg text-pop">That&apos;s your team! 🎉</p>}
            {tiebreak && winners.length === 1 && (
              <p className="mt-1 text-sm text-muted">Tied on items, but they got there first.</p>
            )}
          </>
        ) : (
          <h2 className="mt-3 font-display text-3xl font-bold">Nobody found anything! 🙈</h2>
        )}
      </div>

      <ol className="flex flex-col gap-2">
        {ranked.map((s, i) => {
          const t = teamById(view, s.teamId)!;
          const members = view.players.filter((p) => p.teamId === t.id);
          return (
            <motion.li
              key={t.id}
              className="flex items-center gap-3 rounded-2xl p-3"
              style={{ background: `${t.color}22`, border: `1px solid ${t.color}66` }}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.3 + i * 0.12 }}
            >
              <span className="w-8 text-center text-2xl">{s.found > 0 ? (MEDALS[s.rank - 1] ?? `#${s.rank}`) : "–"}</span>
              <span className="text-3xl">{t.emoji}</span>
              <div className="min-w-0 flex-1">
                <p className="font-display text-lg font-semibold">{t.name}</p>
                <p className="truncate text-xs text-muted">{members.map((m) => m.name).join(", ")}</p>
              </div>
              <span className="font-display text-3xl font-bold">{s.found}</span>
            </motion.li>
          );
        })}
      </ol>

      {gallery.length > 0 && (
        <section>
          <h3 className="mb-2 font-display text-xl font-semibold">📸 The photos</h3>
          <div className="grid grid-cols-3 gap-1.5">
            {gallery.map(({ item, claim }) => {
              const t = teamById(view, claim.teamId);
              const who = view.players.find((p) => p.id === claim.playerId);
              return (
                <button
                  key={item.id}
                  className="relative aspect-square overflow-hidden rounded-xl bg-black/30"
                  style={{ boxShadow: `inset 0 0 0 3px ${t?.color ?? "#fff"}` }}
                  onClick={() =>
                    setPhoto({
                      url: claim.photoUrl,
                      title: `${item.emoji} ${item.label}`,
                      caption: (
                        <>
                          {t && <TeamChip team={t} />} {who ? `by ${who.name}` : ""}
                        </>
                      ),
                    })
                  }
                  aria-label={`${item.label}, found by ${t?.name ?? "a team"}`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={claim.photoUrl} alt="" className="h-full w-full object-cover" loading="lazy" />
                  <span className="absolute left-1 top-1 rounded-full bg-black/60 px-1.5 text-sm">{t?.emoji}</span>
                </button>
              );
            })}
          </div>
          <p className="mt-2 text-center text-xs text-muted">
            Want to keep one? Open it and long-press to save it. Photos are deleted when the host plays again.
          </p>
        </section>
      )}

      {isHost ? (
        <button
          className="btn btn-primary w-full py-4 text-xl"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            const e = await act({ type: "playAgain" });
            setBusy(false);
            if (e) onError(e);
          }}
        >
          🔁 Play again with a new list
        </button>
      ) : (
        <p className="text-center text-muted">The host can start another round.</p>
      )}

      <Lightbox photo={photo} onClose={() => setPhoto(null)} />
    </div>
  );
}
