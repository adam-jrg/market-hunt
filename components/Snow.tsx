/** Gentle CSS-only snowfall behind everything. Positions are fixed per flake so server and client match. */
const FLAKES = Array.from({ length: 28 }, (_, i) => {
  const r = (n: number) => Math.round((((Math.sin(i * 999 + n * 77) + 1) / 2) % 1) * 100) / 100;
  return {
    left: `${(r(1) * 100).toFixed(2)}%`,
    size: 8 + Math.round(r(2) * 10),
    duration: Math.round(9 + r(3) * 12),
    delay: -Math.round(r(4) * 20),
    drift: Math.round((r(5) - 0.5) * 120),
    opacity: 0.25 + r(6) * 0.5,
  };
});

export function Snow() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      {FLAKES.map((f, i) => (
        <span
          key={i}
          className="snowflake"
          style={
            {
              left: f.left,
              fontSize: f.size,
              opacity: f.opacity,
              animationDuration: `${f.duration}s`,
              animationDelay: `${f.delay}s`,
              "--drift": `${f.drift}px`,
            } as React.CSSProperties
          }
        >
          ❄
        </span>
      ))}
    </div>
  );
}
