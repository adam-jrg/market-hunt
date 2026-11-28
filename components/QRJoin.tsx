"use client";
import { QRCodeSVG } from "qrcode.react";
import { motion } from "motion/react";
import { useEffect, useState } from "react";

/** Works out the URL phones should open. In local dev that's the computer's Wi-Fi IP, not localhost. */
export function useJoinUrl(code: string) {
  const [base, setBase] = useState<string | null>(null);
  useEffect(() => {
    const { protocol, hostname, port, origin } = window.location;
    if (hostname === "localhost" || hostname === "127.0.0.1") {
      fetch("/api/lan")
        .then((r) => r.json())
        .then(({ ip }) => setBase(ip ? `${protocol}//${ip}${port ? `:${port}` : ""}` : origin))
        .catch(() => setBase(origin));
    } else setBase(origin);
  }, []);
  return base ? { base, url: `${base}/play/${code}` } : null;
}

export function QRJoin({ code, size = 220 }: { code: string; size?: number }) {
  const join = useJoinUrl(code);
  return (
    <motion.div
      className="rounded-3xl bg-white p-4 shadow-[0_20px_60px_-15px_rgba(61,220,151,0.5)]"
      initial={{ scale: 0.6, rotate: -8, opacity: 0 }}
      animate={{ scale: 1, rotate: 0, opacity: 1 }}
      transition={{ type: "spring", stiffness: 220, damping: 16, delay: 0.4 }}
      style={{ width: size + 32, height: size + 32 }}
    >
      {join && <QRCodeSVG value={join.url} size={size} level="M" fgColor="#0a1424" bgColor="#ffffff" />}
    </motion.div>
  );
}
