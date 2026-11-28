"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Avatar } from "@/components/Avatar";
import { Background, type Mood } from "@/components/Background";
import { Logo } from "@/components/Logo";
import { burst } from "@/components/confetti";
import { JoinForm } from "@/components/play/JoinForm";
import { HuntBoard } from "@/components/hunt/HuntBoard";
import { HuntFinal } from "@/components/hunt/HuntFinal";
import { HuntLobby } from "@/components/hunt/HuntLobby";
import { Toast, teamById } from "@/components/hunt/bits";
import { compressPhoto } from "@/lib/client/compress";
import { getMuted, setMuted, sfx, unlockAudio } from "@/lib/client/sfx";
import { hostToken, playerToken, profile } from "@/lib/client/storage";
import { useRoom } from "@/lib/client/useRoom";
import type { HuntView } from "@/lib/hunt/types";

function moodFor(view: HuntView | null, now: number): Mood {
  if (!view) return "festive";
  if (view.phase === "final") return "win";
  if (view.phase === "hunting") return view.endsAt != null && view.endsAt - now < 5 * 60_000 ? "tense" : "calm";
  return "festive";
}

type ToastState = { message: string; tone: "info" | "error" | "good" } | null;

export default function PlayPage() {
  const code = String(useParams<{ code: string }>().code).toUpperCase().replace(/[^A-Z]/g, "").slice(0, 4);
  const [token, setToken] = useState<string | null>(null);
  const [checked, setChecked] = useState(false);
  const [joinError, setJoinError] = useState<string | null>(null);
  const [joining, setJoining] = useState(false);
  const [toast, setToast] = useState<ToastState>(null);
  const [mute, setMute] = useState(false);
  const toastTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    setToken(playerToken.get(code));
    setMute(getMuted());
    setChecked(true);
  }, [code]);

  const { view, status, offline, act, accept } = useRoom(code, token);

  // Phones' clocks drift: keep an offset to the server's clock for the countdown.
  const offset = useRef(0);
  useEffect(() => {
    if (view) offset.current = view.now - Date.now();
  }, [view]);
  const clock = useCallback(() => Date.now() + offset.current, []);

  const show = useCallback((message: string, tone: "info" | "error" | "good" = "info") => {
    clearTimeout(toastTimer.current);
    setToast({ message, tone });
    toastTimer.current = setTimeout(() => setToast(null), 3500);
  }, []);

  useFoundFeed(view, show);

  // Start each phase at the top of the page.
  const phase = view?.phase;
  useEffect(() => {
    if (phase) window.scrollTo({ top: 0 });
  }, [phase]);

  useEffect(() => {
    if (status === "kicked") playerToken.set(code, null);
  }, [status, code]);

  async function join(p: { name: string; avatar: string; color: string }) {
    unlockAudio();
    setJoining(true);
    setJoinError(null);
    profile.set(p);
    try {
      const res = await fetch(`/api/rooms/${code}/join`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...p, hostToken: hostToken.get(code) }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      playerToken.set(code, data.token);
      setToken(data.token);
      accept(data.view);
    } catch (e) {
      setJoinError(e instanceof Error ? e.message : "Couldn't join");
    } finally {
      setJoining(false);
    }
  }

  const upload = useCallback(
    async (itemId: string, file: File): Promise<string | null> => {
      unlockAudio();
      try {
        const image = await compressPhoto(file);
        const form = new FormData();
        form.set("token", token ?? "");
        form.set("itemId", itemId);
        form.set("image", image, "photo.jpg");
        const res = await fetch(`/api/rooms/${code}/photo`, { method: "POST", body: form });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          if (res.status === 409) sfx.sneaky();
          return data.error ?? "Couldn't send that photo, try again";
        }
        accept(data.view);
        return null;
      } catch {
        return "Connection problem: the photo didn't send. Try again!";
      }
    },
    [code, token, accept],
  );

  const onError = useCallback((e: string) => show(e, "error"), [show]);

  if (!checked) return null;

  const me = view?.me ? view.players.find((p) => p.id === view.me!.id) : null;
  const myTeam = view ? teamById(view, view.me?.teamId) : undefined;

  let body: React.ReactNode;
  if (status === "gone") {
    body = (
      <Message emoji="🫥" title={`Hunt ${code} doesn't exist`} text="Check the code, or the hunt may have expired (they last 12 hours).">
        <Link href="/" className="btn btn-primary">
          Try another code
        </Link>
      </Message>
    );
  } else if (status === "kicked" && token) {
    body = (
      <Message emoji="👋" title="You've left the hunt" text="You were removed from this hunt.">
        <button className="btn btn-primary" onClick={() => setToken(null)}>
          Rejoin
        </button>
      </Message>
    );
  } else if (!token || status === "noToken" || status === "kicked") {
    body = <JoinForm code={code} onJoin={join} error={joinError} busy={joining} />;
  } else if (!view || !view.me) {
    body = (
      <div className="grid flex-1 place-items-center">
        <p className="shimmer font-display text-2xl">Connecting…</p>
      </div>
    );
  } else if (view.phase === "lobby") {
    body = <HuntLobby view={view} act={act} onError={onError} />;
  } else if (view.phase === "hunting") {
    body = <HuntBoard view={view} act={act} upload={upload} clock={clock} onError={onError} />;
  } else {
    body = <HuntFinal view={view} act={act} onError={onError} />;
  }

  const screenKey = view ? `${status}-${view.phase}` : status;

  return (
    <main className="relative mx-auto flex min-h-dvh max-w-md flex-col px-4 pb-6 pt-4" onClick={unlockAudio}>
      <Background mood={moodFor(view, clock())} />
      <Toast message={toast?.message ?? null} tone={toast?.tone} />

      <header className="mb-4 flex h-11 items-center justify-between gap-2">
        <Link href="/">
          <Logo size="sm" />
        </Link>
        <div className="flex items-center gap-2">
          {me ? (
            <div
              className="glass flex items-center gap-2 rounded-full py-1 pl-1 pr-3"
              style={myTeam ? { borderColor: myTeam.color } : undefined}
            >
              <Avatar player={me} size={30} />
              <span className="max-w-20 truncate font-semibold">{me.name}</span>
              {myTeam && <span title={myTeam.name}>{myTeam.emoji}</span>}
              {me.isHost && <span title="Host">👑</span>}
            </div>
          ) : (
            <span className="glass rounded-full px-3 py-1 font-display tracking-widest">{code}</span>
          )}
          <button
            className="glass grid h-10 w-10 place-items-center rounded-full"
            onClick={() => {
              setMuted(!mute);
              setMute(!mute);
            }}
            aria-label={mute ? "Unmute" : "Mute"}
          >
            {mute ? "🔇" : "🔊"}
          </button>
        </div>
      </header>

      {offline && <div className="mb-3 rounded-full bg-hot/20 px-4 py-1.5 text-center text-sm text-hot">Reconnecting…</div>}

      <AnimatePresence mode="wait">
        <motion.div
          key={screenKey}
          className="flex flex-1 flex-col"
          initial={{ opacity: 0, x: 40 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -40 }}
          transition={{ duration: 0.3 }}
        >
          {body}
        </motion.div>
      </AnimatePresence>

      {view?.me && !view.me.isHost && view.phase === "lobby" && (
        <button
          className="mt-6 self-center text-sm text-white/40 underline-offset-4 hover:underline"
          onClick={async () => {
            await act({ type: "leave" });
            playerToken.set(code, null);
            setToken(null);
          }}
        >
          Leave hunt
        </button>
      )}
    </main>
  );
}

/** Announces new finds, start and end with toasts and sounds. */
function useFoundFeed(view: HuntView | null, show: (m: string, tone?: "info" | "error" | "good") => void) {
  const prev = useRef<HuntView | null>(null);
  useEffect(() => {
    const p = prev.current;
    prev.current = view;
    if (!view || !p) return;
    if (p.phase === "lobby" && view.phase === "hunting") {
      sfx.start();
      show("🎄 The hunt is on! Go go go!", "good");
      return;
    }
    if (view.phase === "lobby" && p.phase !== "lobby") return;
    if (view.players.length > p.players.length && view.phase === "lobby") sfx.join();

    const fresh = Object.entries(view.claims).filter(([id]) => !p.claims[id]);
    if (fresh.length === 0) return;
    const [itemId, c] = fresh.sort((a, b) => b[1].at - a[1].at)[0];
    const item = view.items.find((i) => i.id === itemId);
    const team = teamById(view, c.teamId);
    const who = view.players.find((x) => x.id === c.playerId);
    if (c.teamId === view.me?.teamId) {
      sfx.win();
      burst();
      show(`✅ ${c.playerId === view.me?.id ? "Got it" : `${who?.name ?? "Your team"} got it`}: ${item?.label ?? "an item"}!`, "good");
    } else {
      sfx.pop();
      show(`${team?.emoji ?? "👀"} ${team?.name ?? "Another team"} found ${item?.label ?? "something"}!`);
    }
  }, [view, show]);
}

function Message({ emoji, title, text, children }: { emoji: string; title: string; text: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-3 text-center">
      <div className="text-7xl">{emoji}</div>
      <h2 className="font-display text-3xl font-bold">{title}</h2>
      <p className="text-muted">{text}</p>
      <div className="mt-3">{children}</div>
    </div>
  );
}
