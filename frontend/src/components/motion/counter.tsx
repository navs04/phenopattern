"use client";

import { animate, useInView, useReducedMotion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { formatCount } from "@/lib/format";

/** Counts up to `value` when scrolled into view. Shows the final number immediately for reduced motion. */
export function Counter({ value, duration = 1.2, className }: { value: number; duration?: number; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true });
  const reduce = useReducedMotion();
  const [shown, setShown] = useState(0);

  useEffect(() => {
    if (!inView) return;
    if (reduce) {
      setShown(value);
      return;
    }
    const controls = animate(0, value, { duration, ease: "easeOut", onUpdate: (v: number) => setShown(Math.round(v)) });
    return () => controls.stop();
  }, [inView, reduce, value, duration]);

  // aria-label carries the real number so screen readers never hear the intermediate counts
  return (
    <span ref={ref} className={className} aria-label={formatCount(value)}>
      <span aria-hidden>{formatCount(shown)}</span>
    </span>
  );
}
