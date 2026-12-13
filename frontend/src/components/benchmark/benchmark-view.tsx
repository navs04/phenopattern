"use client";

import { useMemo } from "react";
import { EmptyState, ErrorState } from "@/components/feedback/states";
import { Card, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { api } from "@/lib/api";
import { formatRate, METHOD_LABELS, parseBenchmark, type BenchmarkView as View } from "@/lib/benchmark";
import { formatPercent, splitBold } from "@/lib/format";
import { LIMITATIONS } from "@/lib/limitations";
import { useBenchmark } from "@/lib/queries";
import { CalibrationChart, HardCasesChart, NullChart, RecoveryByNoiseChart, RecoveryByProfileChart } from "./charts";

const pretty = (s: string) => s.replace(/-/g, " ").replace(/^./, (c) => c.toUpperCase());
const pct = (x: number | null, digits = 0) => (x === null ? "n/a" : formatPercent(x, digits));

function KeyNumber({ label, value, note }: { label: string; value: string; note: string }) {
  return (
    <Card>
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="mt-1 font-display text-4xl font-semibold tracking-tight text-primary">{value}</p>
      <p className="mt-1 text-xs text-muted-foreground">{note}</p>
    </Card>
  );
}

function pooledNull(nulls: View["nulls"]) {
  let k = 0;
  let n = 0;
  for (const x of nulls) {
    k += x.rates.pipeline?.k ?? 0;
    n += x.rates.pipeline?.n ?? 0;
  }
  return n > 0 ? { k, n, rate: k / n } : null;
}

function Th({ children }: { children: React.ReactNode }) {
  return <th scope="col" className="py-2 pr-3 font-medium">{children}</th>;
}

export function BenchmarkView() {
  const q = useBenchmark();
  const view = useMemo(() => (q.data?.summary ? parseBenchmark(q.data.summary) : null), [q.data]);

  if (q.isPending) return <div className="space-y-4" aria-busy="true" aria-label="Loading benchmark"><Skeleton className="h-32" /><Skeleton className="h-72" /></div>;
  if (q.isError) return <ErrorState title="Could not load the benchmark" message={q.error instanceof Error ? q.error.message : undefined} onRetry={() => q.refetch()} />;
  if (!q.data.available || !view) {
    return <EmptyState title="Benchmark results are not available on this server">Run the benchmark and copy its output next to the API's data (see the README), then reload.</EmptyState>;
  }

  const nullRate = pooledNull(view.nulls);
  const { meta, overall, leads } = view;

  return (
    <div className="space-y-10">
      <p className="text-sm text-muted-foreground">
        {meta.source} · {meta.preset} run{meta.B ? ` · ${meta.B} permutations per dataset` : ""}{meta.date ? ` · ${meta.date}` : ""}
        {meta.wallMinutes ? ` · ${Math.round(meta.wallMinutes)} minutes of compute` : ""}. All patients are simulated.
      </p>

      <section aria-label="Key numbers" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KeyNumber label="False alarms with no real pattern" value={nullRate ? pct(nullRate.rate, 1) : "n/a"} note={nullRate ? `${nullRate.k} of ${nullRate.n} datasets flagged something. Target: 5%.` : "No null datasets in this run."} />
        <KeyNumber label="False discoveries in planted data" value={pct(overall?.fdp.pipeline ?? null)} note={`Share of flagged patterns that were chance. Plain clustering: ${pct(overall?.fdp.plain ?? null)}.`} />
        <KeyNumber label="Planted groups recovered" value={pct(overall?.recall.pipeline?.rate ?? null)} note={`Plain clustering finds ${pct(overall?.recall.plain?.rate ?? null)}, but flags many false patterns.`} />
        <KeyNumber label="Right disease in the top 5 leads" value={pct(leads?.top5?.rate ?? null)} note="Given the group was recovered. Optimistic: see limitations." />
      </section>

      {view.findings.length > 0 ? (
        <Card>
          <CardTitle>What the numbers say</CardTitle>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-relaxed">
            {view.findings.map((f) => (
              <li key={f}>{splitBold(f).map((s, i) => (s.bold ? <strong key={i}>{s.text}</strong> : <span key={i}>{s.text}</span>))}</li>
            ))}
          </ul>
        </Card>
      ) : null}

      <section aria-labelledby="charts-h">
        <h2 id="charts-h" className="font-display text-2xl font-semibold tracking-tight">Results in charts</h2>
        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          {view.nulls.length > 0 ? <NullChart nulls={view.nulls} /> : null}
          {view.recoveryByNoise.length > 0 ? <RecoveryByNoiseChart items={view.recoveryByNoise} /> : null}
          {view.byProfile.length > 0 ? <RecoveryByProfileChart items={view.byProfile} /> : null}
          {view.calibration.length > 0 ? <CalibrationChart calibration={view.calibration} /> : null}
        </div>
        {view.hard.length > 0 ? <div className="mt-4"><HardCasesChart hard={view.hard} /></div> : null}
      </section>

      {view.hard.length > 0 ? (
        <Card>
          <CardTitle>Hard cases in detail</CardTitle>
          <p className="mt-2 text-sm text-muted-foreground">
            Recall and false discoveries must be read together: the itemset baseline finds many groups only because it flags hundreds of patterns, most of them false.
          </p>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[52rem] text-left text-sm">
              <caption className="sr-only">Hard-case scenarios</caption>
              <thead className="text-xs text-muted-foreground">
                <tr><Th>Scenario</Th><Th>Groups</Th><Th>{METHOD_LABELS.pipeline}</Th><Th>{METHOD_LABELS.plain}</Th><Th>{METHOD_LABELS.itemsets}</Th><Th>False discoveries (pipeline / plain / itemsets)</Th><Th>Merged groups</Th></tr>
              </thead>
              <tbody>
                {view.hard.map((h) => (
                  <tr key={h.scenario} className="border-t border-border align-top">
                    <th scope="row" className="py-2.5 pr-3 font-medium">{pretty(h.scenario)}</th>
                    <td className="py-2.5 pr-3 tabular-nums">{h.groups}</td>
                    <td className="py-2.5 pr-3 tabular-nums">{formatRate(h.rates.pipeline)}</td>
                    <td className="py-2.5 pr-3 tabular-nums">{formatRate(h.rates.plain)}</td>
                    <td className="py-2.5 pr-3 tabular-nums">{formatRate(h.rates.itemsets)}</td>
                    <td className="py-2.5 pr-3 tabular-nums">{pct(h.fdp.pipeline)} / {pct(h.fdp.plain)} / {pct(h.fdp.itemsets)}</td>
                    <td className="py-2.5 tabular-nums">{h.merged ? formatRate(h.merged) : "n/a"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      ) : null}

      {leads ? (
        <Card>
          <CardTitle>Disease-lead accuracy (given the group was recovered)</CardTitle>
          <p className="mt-2 text-sm text-muted-foreground">
            {leads.recovered} of {leads.groups} planted groups were recovered. Counting the groups that were missed, the true disease was the top lead for {formatRate(leads.top1Overall)}.
            <strong className="text-foreground"> These numbers are optimistic:</strong> the simulated patients were generated from the same published annotations the leads are ranked against.
          </p>
          <dl className="mt-3 grid gap-3 sm:grid-cols-3">
            {[["Top 1", leads.top1], ["Top 5", leads.top5], ["Top 10", leads.top10]].map(([label, r]) => (
              <div key={String(label)} className="rounded-xl bg-muted p-3">
                <dt className="text-xs text-muted-foreground">{String(label)}</dt>
                <dd className="mt-0.5 text-lg font-semibold tabular-nums">{typeof r === "object" ? formatRate(r) : "n/a"}</dd>
              </div>
            ))}
          </dl>
        </Card>
      ) : null}

      {view.tuning.rows.length > 0 ? (
        <Card>
          <CardTitle>How the clustering step was chosen</CardTitle>
          <p className="mt-2 text-sm text-muted-foreground">
            Several settings were compared on tuning seeds only, and the winner was then used unchanged on all the held-out results above.
            {view.tuning.chosen ? <> Chosen: <strong className="text-foreground">{view.tuning.chosen}</strong>.</> : null} With about 36 groups per setting, differences of a few points are noise.
          </p>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[30rem] text-left text-sm">
              <caption className="sr-only">Clustering settings compared on tuning seeds</caption>
              <thead className="text-xs text-muted-foreground"><tr><Th>Setting</Th><Th>Groups</Th><Th>Significant recovery</Th><Th>Found by clustering</Th><Th>False discoveries</Th></tr></thead>
              <tbody>
                {view.tuning.rows.map((r) => (
                  <tr key={r.name} className={`border-t border-border ${r.name === view.tuning.chosen ? "bg-primary/5" : ""}`}>
                    <th scope="row" className="py-2 pr-3 font-medium">{r.name}</th>
                    <td className="py-2 pr-3 tabular-nums">{r.nGroups}</td>
                    <td className="py-2 pr-3 tabular-nums">{pct(r.sig)}</td>
                    <td className="py-2 pr-3 tabular-nums">{pct(r.disc)}</td>
                    <td className="py-2 tabular-nums">{pct(r.fdp, 1)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      ) : null}

      {view.misses && view.misses.n > 0 ? (
        <Card>
          <CardTitle>Found by clustering, but not significant</CardTitle>
          <p className="mt-2 text-sm text-muted-foreground">
            {view.misses.n} planted groups were clustered together but did not pass the test. Their q-values{view.misses.medianQ !== null ? ` (median ${view.misses.medianQ.toFixed(2)})` : ""}:
            small values are near misses, large values are weak signal.
          </p>
          <ul className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {view.misses.bins.map((b) => <li key={b.label} className="rounded-xl bg-muted p-3 text-sm"><span className="block text-xs text-muted-foreground">{b.label}</span><span className="font-semibold tabular-nums">{b.count} groups</span></li>)}
          </ul>
        </Card>
      ) : null}

      {q.data.plots.length > 0 ? (
        <details className="rounded-2xl border border-border bg-card p-4">
          <summary className="cursor-pointer font-medium">Static plots from the benchmark script ({q.data.plots.length})</summary>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            {q.data.plots.map((name) => (
              <figure key={name}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={api.plotUrl(name)} alt={`Benchmark plot: ${name.replace(/\.png$/, "").replace(/_/g, " ")}`} loading="lazy" className="w-full rounded-xl border border-border bg-white" />
                <figcaption className="mt-1 text-xs text-muted-foreground">{name.replace(/\.png$/, "").replace(/_/g, " ")}</figcaption>
              </figure>
            ))}
          </div>
        </details>
      ) : null}

      <section id="limitations" aria-labelledby="limits-h" className="scroll-mt-24">
        <h2 id="limits-h" className="font-display text-2xl font-semibold tracking-tight">Limitations (please read)</h2>
        <ul className="mt-4 grid gap-3 md:grid-cols-2">
          {LIMITATIONS.map((l) => (
            <li key={l.title} className="rounded-2xl border border-border bg-card p-4">
              <h3 className="text-sm font-semibold">{l.title}</h3>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{l.body}</p>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
