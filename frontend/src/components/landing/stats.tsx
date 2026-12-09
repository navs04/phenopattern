"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { Counter } from "@/components/motion/counter";
import { Reveal } from "@/components/motion/reveal";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { formatPercent, headlineFromBenchmark } from "@/lib/format";
import { useBenchmark, useSummary } from "@/lib/queries";

function Stat({ label, children, note }: { label: string; children: ReactNode; note?: string }) {
  return (
    <Card className="text-center">
      <div className="font-display text-4xl font-semibold tracking-tight text-primary">{children}</div>
      <p className="mt-1 text-sm font-medium">{label}</p>
      {note ? <p className="mt-1 text-xs text-muted-foreground">{note}</p> : null}
    </Card>
  );
}

export function StatsSection() {
  const summary = useSummary();
  const bench = useBenchmark();
  const s = summary.data;
  const planted = s?.planted ?? [];
  const recovered = planted.filter((p) => p.recovered).length;
  const headline = headlineFromBenchmark(bench.data?.summary);

  return (
    <section aria-labelledby="stats-heading" className="mx-auto max-w-6xl px-4 sm:px-6">
      <Reveal>
        <h2 id="stats-heading" className="font-display text-3xl font-semibold tracking-tight">The demo cohort, in numbers</h2>
        <p className="mt-2 max-w-2xl text-muted-foreground">
          A simulated cohort built from real disease descriptions, with some groups deliberately planted so we can check what the method finds.
        </p>
      </Reveal>

      {summary.isError ? (
        <p className="mt-6 text-sm text-muted-foreground">Live numbers are unavailable right now. The explorer will work once the server responds.</p>
      ) : (
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {s ? (
            <>
              <Stat label="Simulated patients"><Counter value={s.n_patients} /></Stat>
              <Stat label="Clusters tested"><Counter value={s.n_clusters_tested} /></Stat>
              <Stat label="Significant patterns" note="after false-discovery correction"><Counter value={s.n_significant} /></Stat>
              <Stat label="Planted groups recovered" note="the rest are shown honestly in the explorer">
                {planted.length ? <><Counter value={recovered} /> of {planted.length}</> : "n/a"}
              </Stat>
            </>
          ) : (
            [0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-32" />)
          )}
        </div>
      )}

      {headline ? (
        <Reveal className="mt-6">
          <Card>
            <h3 className="text-base font-semibold">What the benchmark found <span className="font-normal text-muted-foreground">(simulated data, {headline.preset} run)</span></h3>
            <ul className="mt-3 grid gap-3 text-sm sm:grid-cols-3">
              <li><strong className="text-foreground">{formatPercent(headline.nullRate, 1)}</strong> of {headline.nullDatasets} datasets with <em>no</em> real pattern still produced a flagged pattern (the target is 5%).</li>
              <li><strong className="text-foreground">{formatPercent(headline.recall)}</strong> of planted groups were recovered, against {formatPercent(headline.plainRecall)} for clustering without the statistical test, which also flags many false patterns.</li>
              <li><strong className="text-foreground">{formatPercent(headline.fdp, 0)}</strong> of flagged patterns in planted data were false discoveries on average.</li>
            </ul>
            <p className="mt-3 text-sm"><Link href="/benchmark" className="font-medium text-primary underline underline-offset-2">See all results and limitations</Link></p>
          </Card>
        </Reveal>
      ) : null}
    </section>
  );
}
