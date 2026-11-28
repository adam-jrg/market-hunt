"use client";
import { muted } from "./storage";

/** Tiny synthesized sound effects for the host screen: no audio files needed. */

let ctx: AudioContext | null = null;
let isMuted: boolean | null = null;

function ac(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (isMuted === null) isMuted = muted.get();
  if (isMuted) return null;
  try {
    ctx ??= new AudioContext();
    if (ctx.state === "suspended") void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

export function setMuted(m: boolean) {
  isMuted = m;
  muted.set(m);
}
export function getMuted() {
  if (isMuted === null) isMuted = muted.get();
  return isMuted;
}
/** Call from a click handler so browsers allow audio later. */
export function unlockAudio() {
  ac();
}

function tone(freq: number, start: number, dur: number, type: OscillatorType = "sine", vol = 0.2, slideTo?: number) {
  const a = ac();
  if (!a) return;
  const t = a.currentTime + start;
  const o = a.createOscillator();
  const g = a.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(a.destination);
  o.start(t);
  o.stop(t + dur + 0.05);
}

function noise(start: number, dur: number, vol = 0.15, freq = 1200) {
  const a = ac();
  if (!a) return;
  const t = a.currentTime + start;
  const buf = a.createBuffer(1, Math.ceil(a.sampleRate * dur), a.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const src = a.createBufferSource();
  src.buffer = buf;
  const f = a.createBiquadFilter();
  f.type = "bandpass";
  f.frequency.value = freq;
  const g = a.createGain();
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f).connect(g).connect(a.destination);
  src.start(t);
}

export const sfx = {
  join: () => {
    tone(520, 0, 0.12, "triangle", 0.25, 780);
    tone(780, 0.08, 0.18, "triangle", 0.2, 1040);
  },
  pop: () => tone(660, 0, 0.1, "sine", 0.25, 990),
  tick: () => tone(1200, 0, 0.05, "square", 0.05),
  whoosh: () => noise(0, 0.35, 0.12, 900),
  start: () => [392, 523, 659, 784].forEach((f, i) => tone(f, i * 0.09, 0.25, "triangle", 0.2)),
  clue: () => {
    tone(440, 0, 0.08, "sine", 0.2, 880);
    noise(0, 0.15, 0.05, 3000);
  },
  vote: () => tone(330, 0, 0.12, "triangle", 0.2, 495),
  drumroll: (seconds = 1.6) => {
    const hits = Math.floor(seconds * 22);
    for (let i = 0; i < hits; i++) noise(i / 22, 0.06, 0.05 + (i / hits) * 0.12, 220);
  },
  boom: () => {
    tone(110, 0, 0.5, "sine", 0.4, 40);
    noise(0, 0.4, 0.2, 150);
  },
  win: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, i * 0.12, i === 3 ? 0.6 : 0.2, "triangle", 0.22)),
  sneaky: () => [392, 370, 349, 330].forEach((f, i) => tone(f, i * 0.28, 0.32, "sawtooth", 0.08)),
};
