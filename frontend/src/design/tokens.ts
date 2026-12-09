/**
 * JS-side design tokens (colours live in src/app/globals.css as CSS variables so they switch with
 * the theme; SVG and chart code reference them as var(--name) strings).
 */
export const motion = {
  fast: 0.15,
  base: 0.3,
  slow: 0.6,
  ease: [0.22, 1, 0.36, 1] as const,
  revealOffset: 16,
} as const;

/** Use these anywhere a hex colour is expected by a chart library: they follow light/dark mode. */
export const chartColors = {
  primary: "var(--primary)",
  secondary: "var(--secondary)",
  muted: "var(--muted-foreground)",
  border: "var(--border)",
  card: "var(--card)",
  success: "var(--success)",
  warning: "var(--warning)",
  danger: "var(--danger)",
} as const;

/** Mirrors the backend: patterns need at least this many patients to be shown. */
export const MIN_PATTERN_SIZE = 5;
/** FDR level used throughout the project. */
export const ALPHA = 0.05;
/** A cluster with q at or below this is called a "near miss" (still not significant). */
export const NEAR_MISS_Q = 0.2;
