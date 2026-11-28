"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Action, HuntView as View } from "@/lib/hunt/types";

export type RoomStatus = "loading" | "ok" | "gone" | "kicked" | "noToken";

const POLL_MS = 1000;

/**
 * Keeps a screen in sync with the room. Polls a tiny cached version endpoint every second
 * and only downloads this screen's private view when something changed.
 */
export function useRoom(code: string, token: string | null) {
  const [view, setView] = useState<View | null>(null);
  const [status, setStatus] = useState<RoomStatus>(token ? "loading" : "noToken");
  const [offline, setOffline] = useState(false);
  const version = useRef(0);
  const tokenRef = useRef(token);
  tokenRef.current = token;

  const accept = useCallback((v: View) => {
    if (v.version >= version.current) {
      version.current = v.version;
      setView(v);
      setStatus("ok");
    }
  }, []);

  const refresh = useCallback(async () => {
    const t = tokenRef.current;
    if (!t) return;
    const res = await fetch(`/api/rooms/${code}/state?token=${encodeURIComponent(t)}`, { cache: "no-store" });
    if (res.status === 404) return setStatus("gone");
    if (res.status === 403) return setStatus("kicked");
    if (!res.ok) throw new Error("bad response");
    const data = await res.json();
    accept(data.view);
  }, [code, accept]);

  useEffect(() => {
    if (!token) {
      setStatus("noToken");
      return;
    }
    version.current = 0;
    setStatus("loading");
    let stopped = false;
    let timer: ReturnType<typeof setTimeout>;
    let failures = 0;

    const tick = async () => {
      if (stopped) return;
      try {
        if (version.current === 0) await refresh();
        else {
          const res = await fetch(`/api/rooms/${code}/v`, { cache: "no-store" });
          if (res.status === 404) {
            setStatus("gone");
            return;
          }
          const { v } = await res.json();
          if (v > version.current) await refresh();
        }
        failures = 0;
        setOffline(false);
      } catch {
        failures++;
        if (failures > 2) setOffline(true);
      }
      if (!stopped) timer = setTimeout(tick, document.hidden ? POLL_MS * 4 : POLL_MS);
    };
    tick();

    const onVisible = () => {
      if (!document.hidden) {
        clearTimeout(timer);
        tick();
      }
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      stopped = true;
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [code, token, refresh]);

  /** Sends an action. Resolves to an error message, or null on success. */
  const act = useCallback(
    async (action: Action): Promise<string | null> => {
      try {
        const res = await fetch(`/api/rooms/${code}/action`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ token: tokenRef.current, action }),
        });
        const data = await res.json();
        if (res.status === 403) {
          setStatus("kicked");
          return data.error;
        }
        if (res.status === 404) {
          setStatus("gone");
          return data.error;
        }
        if (data.left) {
          setStatus("kicked");
          return null;
        }
        if (!res.ok) return data.error ?? "Something went wrong";
        accept(data.view);
        return null;
      } catch {
        return "Connection problem, try again";
      }
    },
    [code, accept],
  );

  return { view, status, offline, act, accept, refresh };
}
