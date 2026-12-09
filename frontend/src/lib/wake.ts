/**
 * "Waking up the server" logic. A free host sleeps when idle and can take 30-60 s to start, so the UI
 * must say what is happening instead of showing a blank page.
 */
export type QueryStatus = "pending" | "success" | "error";
export type WakeState = "idle" | "waking" | "ready" | "failed";

export const SLOW_AFTER_MS = 2500;

export function wakeState(status: QueryStatus, elapsedMs: number, slowAfterMs = SLOW_AFTER_MS): WakeState {
  if (status === "success") return "ready";
  if (status === "error") return "failed";
  return elapsedMs >= slowAfterMs ? "waking" : "idle";
}

export function wakeMessage(state: WakeState, elapsedMs: number): { title: string; body: string } | null {
  const s = Math.round(elapsedMs / 1000);
  if (state === "waking") {
    return {
      title: "Waking up the server",
      body: s < 15
        ? "The free hosting tier sleeps when nobody is using it. This usually takes under a minute."
        : `Still waking up (${s}s). Cold starts on free hosting can take up to a minute. The page will load by itself.`,
    };
  }
  if (state === "failed") {
    return {
      title: "Can't reach the server",
      body: "The server did not respond. It may be down or still starting. Check your connection and try again.",
    };
  }
  return null;
}
