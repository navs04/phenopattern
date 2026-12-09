"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { useHealth } from "@/lib/queries";
import { wakeMessage, wakeState } from "@/lib/wake";

/**
 * Pings /health on every page load. Free hosting sleeps when idle, so the first request can take up to a
 * minute: after 2.5 s this explains what is happening instead of leaving the page looking broken.
 */
export function ServerStatus() {
  const health = useHealth();
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    if (health.status !== "pending") return;
    const t0 = Date.now();
    const id = setInterval(() => setElapsed(Date.now() - t0), 500);
    return () => clearInterval(id);
  }, [health.status]);

  const state = wakeState(health.status, elapsed);
  const message = wakeMessage(state, elapsed);
  if (!message) return null;

  return (
    <div role="status" aria-live="polite" className="border-b border-border bg-card">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-3 px-4 py-3 text-sm sm:px-6">
        {state === "waking" ? <span aria-hidden className="h-2.5 w-2.5 rounded-full bg-warning motion-safe:animate-pulse" /> : null}
        <p>
          <strong className="font-semibold">{message.title}.</strong> <span className="text-muted-foreground">{message.body}</span>
        </p>
        {state === "failed" ? (
          <Button size="sm" variant="outline" onClick={() => health.refetch()} disabled={health.isFetching}>
            {health.isFetching ? "Retrying…" : "Retry"}
          </Button>
        ) : null}
      </div>
    </div>
  );
}
