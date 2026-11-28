"use client";
import { motion } from "motion/react";
import type { PublicPlayer } from "@/lib/hunt/types";

export function Avatar({
  player,
  size = 56,
  glow = false,
  dim = false,
  wobble = false,
  className = "",
}: {
  player: Pick<PublicPlayer, "avatar" | "color" | "name">;
  size?: number;
  glow?: boolean;
  dim?: boolean;
  wobble?: boolean;
  className?: string;
}) {
  return (
    <motion.div
      className={`relative grid shrink-0 place-items-center rounded-full ${glow ? "glow-ring" : ""} ${className}`}
      style={
        {
          width: size,
          height: size,
          fontSize: size * 0.55,
          background: `radial-gradient(circle at 30% 25%, ${player.color}ee, ${player.color}88 60%, ${player.color}55)`,
          boxShadow: `inset 0 -${size * 0.06}px 0 rgb(0 0 0 / 0.18), 0 ${size * 0.1}px ${size * 0.35}px -${size * 0.12}px ${player.color}`,
          "--ring": player.color,
          filter: dim ? "grayscale(0.7) brightness(0.6)" : undefined,
        } as React.CSSProperties
      }
      animate={wobble ? { rotate: [0, -8, 8, -5, 5, 0], y: [0, -4, 0] } : { rotate: 0, y: 0 }}
      transition={wobble ? { duration: 1.4, repeat: Infinity, repeatDelay: 0.4 } : { duration: 0.3 }}
      title={player.name}
    >
      <span className="leading-none drop-shadow-sm">{player.avatar}</span>
    </motion.div>
  );
}
