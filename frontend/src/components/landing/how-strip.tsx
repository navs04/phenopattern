import Link from "next/link";
import { Reveal } from "@/components/motion/reveal";
import { Card } from "@/components/ui/card";
import { FlaskIcon, ShieldIcon, ShuffleIcon, UsersIcon } from "@/components/ui/icons";

const STEPS = [
  { icon: UsersIcon, title: "Group similar patients", body: "Symptoms use one shared vocabulary (HPO), so “focal seizure” and “seizure” count as related. Rare shared symptoms weigh more than common ones." },
  { icon: ShuffleIcon, title: "Compare with shuffled data", body: "The same grouping is re-run on copies where every symptom stays exactly as common, so common-symptom combinations are not mistaken for patterns." },
  { icon: FlaskIcon, title: "Correct for many looks", body: "Many groups are tested at once, so the false-discovery rate is controlled: of the patterns flagged, few should be chance." },
  { icon: ShieldIcon, title: "Keep it private and honest", body: "A pattern needs at least 5 patients to be shown, no patient rows are served, and disease names are leads, never diagnoses." },
] as const;

export function HowStrip() {
  return (
    <section aria-labelledby="how-heading" className="mx-auto max-w-6xl px-4 sm:px-6">
      <Reveal>
        <h2 id="how-heading" className="font-display text-3xl font-semibold tracking-tight">How it works, in four steps</h2>
      </Reveal>
      <ol className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {STEPS.map((s, i) => (
          <li key={s.title}>
            <Reveal delay={i * 0.06} className="h-full">
              <Card className="h-full">
                <span className="inline-flex rounded-xl bg-primary/10 p-2.5 text-primary"><s.icon /></span>
                <h3 className="mt-4 text-base font-semibold">{i + 1}. {s.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{s.body}</p>
              </Card>
            </Reveal>
          </li>
        ))}
      </ol>
      <p className="mt-6 text-sm">
        <Link href="/how-it-works" className="font-medium text-primary underline underline-offset-2">Read the plain-language explanation</Link>
      </p>
    </section>
  );
}
