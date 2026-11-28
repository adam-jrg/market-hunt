"use client";
import { motion } from "motion/react";

export function Logo({ size = "lg" }: { size?: "sm" | "lg" }) {
  if (size === "sm") {
    return (
      <span className="font-display text-lg font-bold">
        🎄 Market <span className="text-gradient">Hunt</span>
      </span>
    );
  }
  return (
    <motion.h1
      className="text-center font-display text-6xl font-bold leading-none sm:text-7xl"
      initial={{ scale: 0.6, opacity: 0, rotate: -4 }}
      animate={{ scale: 1, opacity: 1, rotate: 0 }}
      transition={{ type: "spring", stiffness: 180, damping: 12 }}
    >
      <span className="block text-5xl sm:text-6xl">🎄📸</span>
      Market <span className="text-gradient">Hunt</span>
    </motion.h1>
  );
}
