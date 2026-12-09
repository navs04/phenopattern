import type { HTMLAttributes } from "react";
import { cn } from "@/lib/cn";

/** Soft glass card: rounded-2xl, layered shadow. `interactive` adds a lift on hover (for whole-card links). */
export function Card({ className, interactive, ...props }: HTMLAttributes<HTMLDivElement> & { interactive?: boolean }) {
  return (
    <div
      className={cn(
        "glass rounded-2xl p-5 shadow-soft sm:p-6",
        interactive && "transition-shadow transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-lift",
        className,
      )}
      {...props}
    />
  );
}

export function CardTitle({ className, ...props }: HTMLAttributes<HTMLHeadingElement>) {
  return <h2 className={cn("font-display text-xl font-semibold tracking-tight", className)} {...props} />;
}
