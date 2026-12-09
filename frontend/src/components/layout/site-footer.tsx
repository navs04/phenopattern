import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-border">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 text-sm text-muted-foreground sm:px-6 md:grid-cols-3">
        <div className="space-y-2">
          <p className="font-display text-base font-semibold text-foreground">PhenoPattern</p>
          <p>A portfolio research prototype. It has only ever been tested on simulated data. It makes no clinical claims.</p>
        </div>
        <div className="space-y-2">
          <p className="font-semibold text-foreground">Explore</p>
          <ul className="space-y-1">
            <li><Link className="hover:text-foreground" href="/clusters">Cluster explorer</Link></li>
            <li><Link className="hover:text-foreground" href="/try">Try your own symptoms</Link></li>
            <li><Link className="hover:text-foreground" href="/how-it-works">How it works</Link></li>
            <li><Link className="hover:text-foreground" href="/benchmark">Benchmark results</Link></li>
          </ul>
        </div>
        <div className="space-y-2">
          <p className="font-semibold text-foreground">Data and disclaimers</p>
          <p>
            Contains data from the Human Phenotype Ontology (hpo.jax.org), used under its terms for research and education. Disease leads are
            possible leads from published annotations, never diagnoses. If you are worried about your health, talk to a clinician.
          </p>
        </div>
      </div>
    </footer>
  );
}
