/**
 * Light falling snow over the Christmas home hero (owner request 2026-12-20). Pure CSS: a fixed set
 * of flakes (no script, nothing random at render, so server and browser agree), each with its own
 * position, size, speed and delay from a small deterministic sequence. Decorative only - hidden from
 * screen readers, never catches clicks, and off for anyone who asked for reduced motion (globals.css,
 * "CHRISTMAS").
 */
const FLAKES = Array.from({ length: 36 }, (_, i) => {
  const r = (n: number) => ((i * 9301 + n * 49297) % 233280) / 233280; // stable pseudo-random 0..1
  return {
    left: `${(r(1) * 100).toFixed(2)}%`,
    size: `${(3 + r(2) * 5).toFixed(1)}px`,
    duration: `${(9 + r(3) * 9).toFixed(1)}s`,
    delay: `-${(r(4) * 18).toFixed(1)}s`,
    drift: `${(r(5) * 60 - 30).toFixed(0)}px`,
    opacity: (0.45 + r(6) * 0.5).toFixed(2),
  };
});

export function Snowfall() {
  return (
    <div aria-hidden className="kv-snow">
      {FLAKES.map((f, i) => (
        <span
          key={i}
          style={{ left: f.left, width: f.size, height: f.size, opacity: f.opacity, animationDuration: f.duration, animationDelay: f.delay, "--kv-drift": f.drift } as React.CSSProperties}
        />
      ))}
    </div>
  );
}
