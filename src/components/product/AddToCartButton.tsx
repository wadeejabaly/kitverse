"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";

/**
 * The buy-box "Add to cart" button with visible feedback (owner request 2026-12-20: "you press it but
 * nothing happens visually"). The press itself squeezes the button (.btn:active, globals.css); when the
 * line really went into the cart (`onAdd` returns true) the button pops and reads "Added to cart" with a
 * tick for a moment, then goes back to normal so it can be pressed again.
 */
export function AddToCartButton({
  onAdd,
  className = "",
}: {
  onAdd: () => boolean;
  className?: string;
}) {
  const tCommon = useTranslations("common");
  const [done, setDone] = useState(0); // bumps on every successful add, restarting the animation
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  function press() {
    if (!onAdd()) return;
    setDone((n) => n + 1);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setDone(0), 1600);
  }

  const added = done > 0;
  return (
    <button
      type="button"
      onClick={press}
      className={`btn ${added ? `btn-added ${done % 2 ? "btn-pop-a" : "btn-pop-b"}` : ""} ${className}`}
    >
      {added ? (
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden className="btn-tick">
          <path d="M3 8.3 6.3 11.5 13 4.5" />
        </svg>
      ) : (
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
          <path d="M3.2 5.5h9.6l-.8 8.3H4z" strokeLinejoin="round" />
          <path d="M6 7.2V4.8a2 2 0 0 1 4 0v2.4" strokeLinecap="round" />
        </svg>
      )}
      {added ? tCommon("addedToCart") : tCommon("addToCart")}
    </button>
  );
}
