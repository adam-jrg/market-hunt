"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { motion } from "motion/react";
import { Background } from "@/components/Background";
import { Logo } from "@/components/Logo";
import { hostToken } from "@/lib/client/storage";

const STEPS = [
  { emoji: "🧑‍🤝‍🧑", title: "Split into teams", text: "Everyone joins on their phone and picks a team. The host is on a team too." },
  { emoji: "📜", title: "Get the list", text: "Every team hunts for the same Christmas market things: mulled wine, a nutcracker, Santa…" },
  { emoji: "📸", title: "Snap it first", text: "Take a photo of each one. The first team to send it wins that item. No seconds!" },
];

export default function Home() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function host() {
    setCreating(true);
    setError(null);
    try {
      const res = await fetch("/api/rooms", { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      hostToken.set(data.code, data.hostToken);
      router.push(`/play/${data.code}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't create a hunt");
      setCreating(false);
    }
  }

  function join(c = code) {
    if (c.length === 4) router.push(`/play/${c}`);
  }

  return (
    <main className="relative mx-auto flex min-h-dvh max-w-4xl flex-col items-center px-4 pb-16 pt-12 sm:pt-20">
      <Background mood="festive" />

      <motion.div
        className="mb-4 rounded-full px-4 py-1 text-sm font-semibold text-white/80 glass"
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
      >
        A Christmas market photo scavenger hunt
      </motion.div>
      <Logo />
      <motion.p
        className="mt-5 max-w-md text-center text-lg text-muted"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.6 }}
      >
        Same list, every team. Race around the stalls and snap each thing before anyone else does.
      </motion.p>

      <div className="mt-10 grid w-full max-w-3xl gap-4 sm:grid-cols-2">
        <motion.section
          className="glass flex flex-col rounded-3xl p-6"
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.7, type: "spring", stiffness: 200, damping: 20 }}
        >
          <div className="text-4xl">🎅</div>
          <h2 className="mt-2 font-display text-2xl font-semibold">Host a hunt</h2>
          <p className="mt-1 flex-1 text-muted">
            Set up the teams and the list on your phone, then play along. You can undo any cheeky photos.
          </p>
          <button className="btn btn-primary mt-5 w-full" onClick={host} disabled={creating}>
            {creating ? "Creating hunt…" : "Create a hunt"}
          </button>
          {error && <p className="mt-3 text-sm text-hot">{error}</p>}
        </motion.section>

        <motion.section
          className="glass flex flex-col rounded-3xl p-6"
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.8, type: "spring", stiffness: 200, damping: 20 }}
        >
          <div className="text-4xl">📱</div>
          <h2 className="mt-2 font-display text-2xl font-semibold">Join a hunt</h2>
          <p className="mt-1 text-muted">Type the 4-letter code from the host&apos;s phone, or scan their QR code.</p>
          <form
            className="mt-5 flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              join();
            }}
          >
            <input
              value={code}
              onChange={(e) => {
                const c = e.target.value.toUpperCase().replace(/[^A-Z]/g, "").slice(0, 4);
                setCode(c);
                if (c.length === 4) join(c);
              }}
              placeholder="ABCD"
              autoCapitalize="characters"
              autoComplete="off"
              spellCheck={false}
              aria-label="Hunt code"
              className="min-w-0 flex-1 rounded-full border border-line bg-black/30 px-5 text-center font-display text-2xl font-semibold tracking-[0.4em] text-white placeholder:text-white/20 focus:border-pop focus:outline-none"
            />
            <button className="btn btn-red" disabled={code.length !== 4}>
              Join
            </button>
          </form>
        </motion.section>
      </div>

      <section className="mt-16 w-full max-w-3xl">
        <h3 className="mb-5 text-center font-display text-xl font-semibold text-white/80">How to play</h3>
        <div className="grid gap-3 sm:grid-cols-3">
          {STEPS.map((s, i) => (
            <motion.div
              key={s.title}
              className="glass rounded-2xl p-5"
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.08 }}
            >
              <div className="text-3xl">{s.emoji}</div>
              <div className="mt-2 font-display text-lg font-semibold">
                <span className="text-pop">{i + 1}.</span> {s.title}
              </div>
              <p className="mt-1 text-sm text-muted">{s.text}</p>
            </motion.div>
          ))}
        </div>
        <p className="mt-6 text-center text-sm text-muted">
          2–6 teams · Most items wins · Tie? The team that got there first takes it
        </p>
      </section>
    </main>
  );
}
