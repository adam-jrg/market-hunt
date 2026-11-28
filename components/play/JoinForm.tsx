"use client";
import { motion } from "motion/react";
import { useEffect, useState } from "react";
import { AVATARS, COLORS } from "@/lib/hunt/cosmetics";
import { profile } from "@/lib/client/storage";
import { Avatar } from "@/components/Avatar";

export function JoinForm({
  code,
  onJoin,
  error,
  busy,
}: {
  code: string;
  onJoin: (p: { name: string; avatar: string; color: string }) => void;
  error: string | null;
  busy: boolean;
}) {
  const [name, setName] = useState("");
  const [avatar, setAvatar] = useState(AVATARS[0]);
  const [color, setColor] = useState(COLORS[0]);

  useEffect(() => {
    const saved = profile.get();
    setName(saved.name ?? "");
    setAvatar(saved.avatar && AVATARS.includes(saved.avatar) ? saved.avatar : AVATARS[Math.floor(Math.random() * AVATARS.length)]);
    setColor(saved.color && COLORS.includes(saved.color) ? saved.color : COLORS[Math.floor(Math.random() * COLORS.length)]);
  }, []);

  return (
    <motion.form
      className="flex w-full flex-col items-center gap-5"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      onSubmit={(e) => {
        e.preventDefault();
        if (name.trim()) onJoin({ name: name.trim(), avatar, color });
      }}
    >
      <div className="text-center">
        <p className="text-muted">Joining hunt</p>
        <p className="font-display text-4xl font-bold tracking-[0.3em] text-pop">{code}</p>
      </div>

      <motion.div key={avatar + color} initial={{ scale: 0.7, rotate: -15 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 400, damping: 12 }}>
        <Avatar player={{ avatar, color, name }} size={110} />
      </motion.div>

      <input
        value={name}
        onChange={(e) => setName(e.target.value.slice(0, 16))}
        placeholder="Your name"
        autoComplete="nickname"
        maxLength={16}
        className="w-full rounded-2xl border border-line bg-black/30 px-5 py-4 text-center font-display text-2xl font-semibold text-white placeholder:text-white/25 focus:border-pop focus:outline-none"
      />

      <div className="w-full">
        <p className="mb-2 text-sm text-muted">Pick your look</p>
        <div className="grid grid-cols-8 gap-1.5">
          {AVATARS.map((a) => (
            <button
              type="button"
              key={a}
              onClick={() => setAvatar(a)}
              className={`grid aspect-square place-items-center rounded-xl text-2xl transition ${
                a === avatar ? "scale-110 bg-white/25 ring-2 ring-white" : "bg-white/5 hover:bg-white/10"
              }`}
            >
              {a}
            </button>
          ))}
        </div>
        <div className="mt-3 flex justify-between gap-1">
          {COLORS.map((c) => (
            <button
              type="button"
              key={c}
              onClick={() => setColor(c)}
              aria-label={`Colour ${c}`}
              className={`h-8 w-8 rounded-full transition ${c === color ? "scale-125 ring-2 ring-white ring-offset-2 ring-offset-ink" : ""}`}
              style={{ background: c }}
            />
          ))}
        </div>
      </div>

      {error && <p className="text-center font-semibold text-hot">{error}</p>}

      <button className="btn btn-primary w-full py-4 text-xl" disabled={!name.trim() || busy}>
        {busy ? "Joining…" : "Join the hunt!"}
      </button>
    </motion.form>
  );
}
