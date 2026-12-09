"use client";

import { ErrorState } from "@/components/feedback/states";

export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="mx-auto max-w-3xl px-4 py-24 sm:px-6">
      <ErrorState title="Something went wrong" message="An unexpected error occurred while showing this page." onRetry={reset} />
    </div>
  );
}
