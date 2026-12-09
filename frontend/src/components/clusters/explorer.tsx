"use client";

import { useState } from "react";
import { ClusterCard, ClusterCardSkeleton } from "@/components/clusters/cluster-card";
import { Constellation } from "@/components/clusters/constellation";
import { EmptyState, ErrorState } from "@/components/feedback/states";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { SearchIcon } from "@/components/ui/icons";
import { cn } from "@/lib/cn";
import { useClusters, useSummary } from "@/lib/queries";
import { useDebounced } from "@/lib/use-debounced";

const MIN_SIZES = [0, 5, 8, 12, 20];
const PAGE = 12;

function Segmented<T extends string>({ label, value, options, onChange }: {
  label: string; value: T; options: { value: T; label: string }[]; onChange: (v: T) => void;
}) {
  return (
    <div role="group" aria-label={label} className="inline-flex rounded-xl border border-border bg-card p-1">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={value === o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            "rounded-lg px-3 py-1.5 text-sm font-medium transition-colors",
            value === o.value ? "bg-primary text-primary-foreground" : "text-foreground hover:bg-muted",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Explorer() {
  const [view, setView] = useState<"grid" | "graph">("grid");
  const [onlySig, setOnlySig] = useState(true);
  const [search, setSearch] = useState("");
  const [minSize, setMinSize] = useState(0);
  const [shown, setShown] = useState(PAGE);
  const debounced = useDebounced(search, 250).trim();

  const summary = useSummary();
  const clusters = useClusters({ significant_only: onlySig, q: debounced || undefined, min_size: minSize || undefined, limit: 200 });
  const items = clusters.data?.items ?? [];
  const hiddenCount = summary.data ? summary.data.n_clusters_tested - summary.data.n_significant : null;
  const reset = () => setShown(PAGE);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <header className="max-w-3xl">
        <h1 className="font-display text-4xl font-semibold tracking-tight">Cluster explorer</h1>
        <p className="mt-3 text-muted-foreground">
          Each cluster is a group of simulated patients who share an unusual combination of symptoms. “Significant” means the pattern is very
          unlikely to be chance after correcting for the number of groups tested. Everything else is shown too, so you can see what the method
          did not call.
        </p>
      </header>

      <div className="mt-8 flex flex-wrap items-end justify-between gap-4">
        <Segmented
          label="View"
          value={view}
          onChange={setView}
          options={[{ value: "grid", label: "Grid" }, { value: "graph", label: "Constellation" }]}
        />
        {view === "grid" ? (
          <div className="flex flex-wrap items-end gap-3">
            <label className="flex flex-col gap-1 text-sm font-medium">
              Search symptoms or diseases
              <span className="relative">
                <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => { setSearch(e.target.value); reset(); }}
                  placeholder="e.g. cleft palate"
                  maxLength={64}
                  className="h-11 w-64 rounded-xl border border-border bg-card pl-9 pr-3 text-sm text-foreground placeholder:text-muted-foreground"
                />
              </span>
            </label>
            <label className="flex flex-col gap-1 text-sm font-medium">
              Minimum patients
              <select
                value={minSize}
                onChange={(e) => { setMinSize(Number(e.target.value)); reset(); }}
                className="h-11 rounded-xl border border-border bg-card px-3 text-sm text-foreground"
              >
                {MIN_SIZES.map((m) => <option key={m} value={m}>{m === 0 ? "Any size" : `${m}+`}</option>)}
              </select>
            </label>
            <Segmented
              label="Significance"
              value={onlySig ? "sig" : "all"}
              onChange={(v) => { setOnlySig(v === "sig"); reset(); }}
              options={[{ value: "sig", label: "Significant" }, { value: "all", label: "All clusters" }]}
            />
          </div>
        ) : null}
      </div>

      <div className="mt-8">
        {view === "graph" ? (
          <Constellation />
        ) : clusters.isPending ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true" aria-label="Loading clusters">
            {[0, 1, 2, 3, 4, 5].map((i) => <ClusterCardSkeleton key={i} />)}
          </div>
        ) : clusters.isError ? (
          <ErrorState
            title="Could not load clusters"
            message={clusters.error instanceof Error ? clusters.error.message : undefined}
            onRetry={() => clusters.refetch()}
          />
        ) : items.length === 0 ? (
          <EmptyState
            title="No clusters match"
            action={<Button variant="outline" onClick={() => { setSearch(""); setMinSize(0); setOnlySig(false); reset(); }}>Clear filters and show all</Button>}
          >
            {onlySig ? "No significant cluster matches these filters. Try including non-significant clusters, or clear the search." : "Try a different search or a smaller minimum size."}
          </EmptyState>
        ) : (
          <>
            <p aria-live="polite" className="mb-4 text-sm text-muted-foreground">
              Showing {Math.min(shown, items.length)} of {clusters.data?.total ?? items.length} {onlySig ? "significant " : ""}clusters
            </p>
            <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {items.slice(0, shown).map((item, i) => (
                <li key={item.id} className={cn(i === 0 && item.significant && onlySig && "lg:col-span-2")}>
                  <ClusterCard item={item} featured={i === 0 && item.significant && onlySig} />
                </li>
              ))}
            </ul>
            {items.length > shown ? (
              <div className="mt-6 text-center">
                <Button variant="outline" onClick={() => setShown((n) => n + PAGE)}>Show more</Button>
              </div>
            ) : null}
            {onlySig && hiddenCount ? (
              <Card className="mt-8 flex flex-wrap items-center justify-between gap-4">
                <p className="max-w-2xl text-sm text-muted-foreground">
                  <strong className="text-foreground">{hiddenCount} more clusters were tested</strong> but did not pass the significance threshold. Some are near misses:
                  real groups that were found but not strongly enough to rule out chance. Include them to see everything the method looked at.
                </p>
                <Button onClick={() => { setOnlySig(false); reset(); }}>Include non-significant clusters</Button>
              </Card>
            ) : null}
          </>
        )}
      </div>
    </div>
  );
}
