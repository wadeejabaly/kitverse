"use client";

import { useEffect, useState } from "react";
import { SALE, saleOn, saleTheme } from "@/lib/sale";

const KEY = "kv-santa-flown";

/**
 * Santa's sleigh and reindeer fly once across the screen when a shopper arrives (owner request
 * 2026-12-20: "something magical from fairy tales... he doesn't stay, just flies"). Only while a
 * Christmas sale code runs (saleTheme() === "xmas"), once per browser tab session, after any pop-up
 * (language picker, "claim 10%?") has closed so it is actually seen. Our own drawing (a gold
 * silhouette with a sparkle trail), decorative only: hidden from screen readers, never catches a
 * click, removed from the page when it lands, and never shown to anyone who asked for reduced motion.
 */
export function SantaFlyby() {
  const [fly, setFly] = useState(false);

  useEffect(() => {
    if (!SALE || saleTheme(SALE) !== "xmas" || !saleOn()) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    try {
      if (sessionStorage.getItem(KEY)) return;
    } catch { /* storage blocked: still fly once */ }
    let tries = 0;
    let timer = 0;
    const go = () => {
      // wait (up to ~25 s) for any open dialog to close, so the flight isn't hidden behind it
      if (document.querySelector("dialog[open]") && tries++ < 25) {
        timer = window.setTimeout(go, 1000);
        return;
      }
      try { sessionStorage.setItem(KEY, "1"); } catch { /* ignore */ }
      setFly(true);
    };
    timer = window.setTimeout(go, 1400);
    return () => window.clearTimeout(timer);
  }, []);

  if (!fly) return null;
  return (
    <div aria-hidden className="kv-santa" onAnimationEnd={(e) => e.target === e.currentTarget && setFly(false)}>
      <div className="kv-santa-bob">
        <span className="kv-santa-trail">
          {Array.from({ length: 12 }, (_, i) => (
            <i key={i} style={{ "--i": i } as React.CSSProperties} />
          ))}
        </span>
        <svg viewBox="0 0 520 170" className="kv-santa-art" focusable="false">
          <defs>
            <linearGradient id="kv-santa-gold" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#fff4cc" />
              <stop offset="0.5" stopColor="#f2c463" />
              <stop offset="1" stopColor="#c48a2c" />
            </linearGradient>
            <g id="kv-santa-deer">
              <ellipse cx="40" cy="40" rx="25" ry="11" transform="rotate(-8 40 40)" />
              <path d="M57 35 C63 27 66 19 69 12 L77 14 C75 22 71 32 64 41 Z" />
              <ellipse cx="80" cy="13" rx="9" ry="5" transform="rotate(14 80 13)" />
              <path d="M73 9 L71 5 L76 7 Z" />
              <g fill="none" stroke="url(#kv-santa-gold)" strokeWidth="2.6" strokeLinecap="round">
                <path d="M72 8 C70 1 66 -5 60 -9 M68 2 L61 3 M65 -3 L68 -10" />
                <path d="M76 7 C77 0 76 -6 72 -12 M76 0 L81 -4 M75 -6 L71 -9" />
                <path d="M57 46 C64 51 72 51 77 45 M53 48 C59 57 67 59 72 55" strokeWidth="3.6" />
                <path d="M21 43 C11 48 3 52 -7 50 M24 46 C16 56 8 60 -1 62" strokeWidth="3.6" />
                <path d="M15 36 L9 33" strokeWidth="3" />
              </g>
            </g>
          </defs>
          <g fill="url(#kv-santa-gold)">
            {/* reins */}
            <path d="M126 74 C190 58 260 64 287 66 S 400 50 410 52" fill="none" stroke="#f2c463" strokeWidth="1.6" opacity="0.85" />
            {/* three reindeer, the lead one with a glowing red nose */}
            <use href="#kv-santa-deer" x="200" y="56" />
            <use href="#kv-santa-deer" x="300" y="46" />
            <use href="#kv-santa-deer" x="402" y="34" />
            <circle cx="490" cy="49" r="3.4" fill="#ff3b3b" className="kv-santa-nose" />
            {/* sack, Santa, sleigh */}
            <circle cx="56" cy="80" r="15" />
            <ellipse cx="90" cy="84" rx="20" ry="18" />
            <circle cx="98" cy="60" r="9" />
            <path d="M89 56 C93 42 106 37 116 45 L107 54 Z" />
            <circle cx="118" cy="46" r="3.8" />
            <path d="M90 64 C92 76 104 78 108 64 Z" fill="#fff4cc" />
            <path d="M100 78 C108 74 116 72 126 72" fill="none" stroke="url(#kv-santa-gold)" strokeWidth="5" strokeLinecap="round" />
            <path d="M30 120 C22 94 30 74 52 76 L60 98 L142 98 C153 98 158 107 152 120 Z" />
            <path d="M31 119 C11 111 9 82 31 75 C41 72 47 82 39 88" fill="none" stroke="url(#kv-santa-gold)" strokeWidth="4" strokeLinecap="round" />
            <g fill="none" stroke="url(#kv-santa-gold)" strokeWidth="4.5" strokeLinecap="round">
              <path d="M12 136 C40 144 132 144 162 131 C172 126 174 118 165 116" />
              <path d="M52 140 L58 120 M122 140 L118 120" strokeWidth="3.5" />
            </g>
          </g>
        </svg>
      </div>
    </div>
  );
}
