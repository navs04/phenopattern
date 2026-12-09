import Link from "next/link";
import { Reveal } from "@/components/motion/reveal";
import { buttonVariants } from "@/components/ui/button";
import { ArrowRightIcon, FlaskIcon } from "@/components/ui/icons";
import { cn } from "@/lib/cn";

/** Static decorative constellation (no data, hidden from assistive technology). */
function HeroArt() {
  const nodes: [number, number, number][] = [
    [60, 150, 14], [150, 60, 9], [170, 170, 7], [250, 110, 18], [330, 40, 8], [340, 190, 10], [420, 130, 7], [250, 230, 8], [90, 230, 6],
  ];
  const links: [number, number][] = [[0, 1], [0, 2], [1, 3], [2, 3], [3, 4], [3, 5], [5, 6], [3, 7], [0, 8], [7, 5]];
  return (
    <svg viewBox="0 0 480 280" aria-hidden className="h-auto w-full max-w-md">
      {links.map(([a, b], i) => (
        <line key={i} x1={nodes[a]![0]} y1={nodes[a]![1]} x2={nodes[b]![0]} y2={nodes[b]![1]} className="stroke-border" strokeWidth={1.5} />
      ))}
      {nodes.map(([x, y, r], i) => (
        <circle key={i} cx={x} cy={y} r={r} className={i === 3 || i === 0 ? "fill-primary" : "fill-secondary"} opacity={i === 3 || i === 0 ? 1 : 0.7} />
      ))}
    </svg>
  );
}

export function Hero() {
  return (
    <section className="relative isolate overflow-hidden">
      <div className="aurora" aria-hidden />
      <div className="relative z-10 mx-auto grid max-w-6xl items-center gap-10 px-4 pb-20 pt-14 sm:px-6 sm:pt-20 lg:grid-cols-[1.25fr_1fr] lg:pb-28">
        <div>
          <Reveal>
            <p className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-foreground">
              <FlaskIcon className="h-4 w-4 text-primary" />
              Research prototype · simulated patients only
            </p>
          </Reveal>
          <Reveal delay={0.05}>
            <h1 className="text-balance mt-5 font-display text-4xl font-semibold leading-[1.1] tracking-tight sm:text-5xl lg:text-6xl">
              Find symptom patterns that appear together more often than chance
            </h1>
          </Reveal>
          <Reveal delay={0.1}>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-foreground/80">
              Patients with rare conditions often see doctors who each hold one slice of the picture. PhenoPattern looks across many patients
              for unusual shared combinations of symptoms and flags them as leads for further investigation, with the statistics to tell a
              real pattern from coincidence.
            </p>
          </Reveal>
          <Reveal delay={0.15}>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/clusters" className={buttonVariants({ size: "lg" })}>
                Explore patterns <ArrowRightIcon className="h-4 w-4" />
              </Link>
              <Link href="/try" className={cn(buttonVariants({ variant: "outline", size: "lg" }))}>
                Try your own symptoms
              </Link>
            </div>
            <p className="mt-4 text-sm text-foreground/70">Not a diagnostic tool. Nothing you type is stored.</p>
          </Reveal>
        </div>
        <Reveal delay={0.2} className="hidden justify-self-center lg:block">
          <HeroArt />
        </Reveal>
      </div>
    </section>
  );
}
