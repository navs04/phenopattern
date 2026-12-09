import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";

/** Placeholder for pages that arrive in the next step (6b). */
export function ComingSoon({ title }: { title: string }) {
  return (
    <div className="mx-auto max-w-3xl px-4 py-24 text-center sm:px-6">
      <h1 className="font-display text-4xl font-semibold tracking-tight">{title}</h1>
      <p className="mt-4 text-muted-foreground">This page is built in the next step.</p>
      <Link href="/clusters" className={`${buttonVariants()} mt-8`}>Open the explorer</Link>
    </div>
  );
}
