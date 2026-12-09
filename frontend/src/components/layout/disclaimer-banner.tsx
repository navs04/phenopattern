import Link from "next/link";
import { InfoIcon } from "@/components/ui/icons";

/** Always visible: this is a research prototype on simulated data, not a medical tool. */
export function DisclaimerBanner() {
  return (
    <div className="border-b border-border bg-muted">
      <p className="mx-auto flex max-w-6xl items-start gap-2 px-4 py-2 text-xs text-muted-foreground sm:px-6 sm:text-sm">
        <InfoIcon className="mt-0.5 h-4 w-4 shrink-0" />
        <span>
          <strong className="font-semibold text-foreground">Research prototype on simulated patients.</strong> For informational and research use
          only. Not medical advice and not a diagnostic tool.{" "}
          <Link href="/how-it-works" className="font-medium text-primary underline underline-offset-2">
            How it works
          </Link>
        </span>
      </p>
    </div>
  );
}
