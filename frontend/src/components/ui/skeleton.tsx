import type { HTMLAttributes } from "react";
import { cn } from "@/lib/cn";

/** Loading placeholder. `motion-safe:` so it does not pulse for people who prefer reduced motion. */
export function Skeleton({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div aria-hidden className={cn("rounded-xl bg-muted motion-safe:animate-pulse", className)} {...props} />;
}
