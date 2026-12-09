import Link from "next/link";
import { Reveal } from "@/components/motion/reveal";
import { buttonVariants } from "@/components/ui/button";
import { ArrowRightIcon } from "@/components/ui/icons";

export function CtaSection() {
  return (
    <section className="mx-auto max-w-6xl px-4 sm:px-6">
      <Reveal>
        <div className="glass relative overflow-hidden rounded-2xl p-8 text-center shadow-soft sm:p-12">
          <h2 className="text-balance font-display text-3xl font-semibold tracking-tight">See what the method found, and what it missed</h2>
          <p className="mx-auto mt-3 max-w-xl text-muted-foreground">
            Browse the significant patterns, the near misses, and the planted groups that were not recovered.
          </p>
          <Link href="/clusters" className={`${buttonVariants({ size: "lg" })} mt-6`}>
            Open the explorer <ArrowRightIcon className="h-4 w-4" />
          </Link>
        </div>
      </Reveal>
    </section>
  );
}
