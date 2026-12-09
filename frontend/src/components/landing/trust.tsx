import { Reveal } from "@/components/motion/reveal";
import { Card } from "@/components/ui/card";
import { AlertIcon, FlaskIcon, ShieldIcon } from "@/components/ui/icons";

const ITEMS = [
  { icon: FlaskIcon, title: "Simulated data only", body: "Every patient here is synthetic. The method has never been tested on real patients, and nothing on this site is evidence of clinical validity." },
  { icon: AlertIcon, title: "Not a diagnostic tool", body: "Disease names are possible leads from published annotations, ranked by how well symptom lists match. They are never a diagnosis or a recommendation." },
  { icon: ShieldIcon, title: "Private by design", body: "Patterns need at least 5 patients behind them and no patient-level rows are served. The symptom checker stores nothing and never puts your symptoms in a web address." },
] as const;

export function TrustSection() {
  return (
    <section aria-labelledby="trust-heading" className="mx-auto max-w-6xl px-4 sm:px-6">
      <Reveal>
        <h2 id="trust-heading" className="font-display text-3xl font-semibold tracking-tight">What this is, and what it is not</h2>
      </Reveal>
      <div className="mt-8 grid gap-4 md:grid-cols-3">
        {ITEMS.map((it, i) => (
          <Reveal key={it.title} delay={i * 0.06} className="h-full">
            <Card className="h-full">
              <span className="inline-flex rounded-xl bg-secondary/10 p-2.5 text-secondary"><it.icon /></span>
              <h3 className="mt-4 text-base font-semibold">{it.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{it.body}</p>
            </Card>
          </Reveal>
        ))}
      </div>
    </section>
  );
}
