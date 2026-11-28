"use client";
import { AnimatePresence, motion } from "motion/react";
import { useEffect } from "react";
import type { HuntView, Team } from "@/lib/hunt/types";

export type Act = (a: import("@/lib/hunt/types").Action) => Promise<string | null>;

export const teamById = (view: HuntView, id: string | null | undefined): Team | undefined =>
  id ? view.teams.find((t) => t.id === id) : undefined;

export function TeamChip({ team, className = "" }: { team: Team; className?: string }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-sm font-semibold ${className}`}
      style={{ background: `${team.color}33`, color: team.color, border: `1px solid ${team.color}66` }}
    >
      {team.emoji} {team.name}
    </span>
  );
}

export function ago(at: number, now: number) {
  const s = Math.max(0, Math.round((now - at) / 1000));
  if (s < 45) return "just now";
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min ago`;
  return `${Math.floor(m / 60)}h ${m % 60}m ago`;
}

/** Full-screen photo viewer. Tap anywhere or press Escape to close. */
export function Lightbox({
  photo,
  onClose,
}: {
  photo: { url: string; title: string; caption?: React.ReactNode } | null;
  onClose: () => void;
}) {
  useEffect(() => {
    if (!photo) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [photo, onClose]);
  return (
    <AnimatePresence>
      {photo && (
        <motion.div
          className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-3 bg-black/90 p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          role="dialog"
          aria-label={photo.title}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <motion.img
            src={photo.url}
            alt={photo.title}
            className="max-h-[78dvh] max-w-full rounded-2xl object-contain shadow-2xl"
            initial={{ scale: 0.9 }}
            animate={{ scale: 1 }}
          />
          <div className="text-center">
            <p className="font-display text-xl font-semibold">{photo.title}</p>
            {photo.caption && <div className="mt-1 text-sm text-muted">{photo.caption}</div>}
          </div>
          <button className="btn btn-ghost mt-1 px-5 py-2 text-base">Close</button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/** Small toast at the top of the screen. */
export function Toast({ message, tone = "info" }: { message: string | null; tone?: "info" | "error" | "good" }) {
  const bg = tone === "error" ? "bg-hot" : tone === "good" ? "bg-mint text-ink" : "bg-white text-ink";
  return (
    <AnimatePresence>
      {message && (
        <motion.div
          key={message}
          className={`fixed left-1/2 top-4 z-50 w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 rounded-2xl px-4 py-3 text-center font-semibold shadow-xl ${bg}`}
          initial={{ y: -40, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: -40, opacity: 0 }}
          role="status"
        >
          {message}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
