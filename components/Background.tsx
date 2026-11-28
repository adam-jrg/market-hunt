"use client";
import { useEffect } from "react";

export type Mood = "festive" | "calm" | "tense" | "win";

const MOODS: Record<Mood, [string, string, string]> = {
  festive: ["#b3122e", "#0f7a3d", "#d99a00"],
  calm: ["#0f5f6e", "#1c3d8f", "#0f7a3d"],
  tense: ["#c0142f", "#7a1030", "#ff7a00"],
  win: ["#0f9a55", "#ffb300", "#c0142f"],
};

export function Background({ mood = "festive" }: { mood?: Mood }) {
  useEffect(() => {
    const [a, b, c] = MOODS[mood];
    const r = document.documentElement.style;
    r.setProperty("--blob-a", a);
    r.setProperty("--blob-b", b);
    r.setProperty("--blob-c", c);
  }, [mood]);
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <div className="blob blob-a" />
      <div className="blob blob-b" />
      <div className="blob blob-c" />
      <div className="grain" />
    </div>
  );
}
