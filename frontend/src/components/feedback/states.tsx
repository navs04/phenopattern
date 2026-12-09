import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { AlertIcon, InfoIcon } from "@/components/ui/icons";

export function EmptyState({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="glass flex flex-col items-center gap-3 rounded-2xl px-6 py-12 text-center shadow-soft">
      <span className="rounded-full bg-muted p-3 text-muted-foreground">
        <InfoIcon className="h-6 w-6" />
      </span>
      <h2 className="font-display text-xl font-semibold">{title}</h2>
      {children ? <p className="max-w-md text-sm text-muted-foreground">{children}</p> : null}
      {action}
    </div>
  );
}

export function ErrorState({ title = "Something went wrong", message, onRetry }: { title?: string; message?: string; onRetry?: () => void }) {
  return (
    <div role="alert" className="glass flex flex-col items-center gap-3 rounded-2xl px-6 py-12 text-center shadow-soft">
      <span className="rounded-full bg-danger/10 p-3 text-danger">
        <AlertIcon className="h-6 w-6" />
      </span>
      <h2 className="font-display text-xl font-semibold">{title}</h2>
      {message ? <p className="max-w-md text-sm text-muted-foreground">{message}</p> : null}
      {onRetry ? (
        <Button variant="outline" onClick={onRetry}>
          Try again
        </Button>
      ) : null}
    </div>
  );
}
