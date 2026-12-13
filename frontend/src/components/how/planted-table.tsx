"use client";

import Link from "next/link";
import { ErrorState } from "@/components/feedback/states";
import { Badge } from "@/components/ui/badge";
import { Card, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { plantedOutcome } from "@/lib/format";
import { useSummary } from "@/lib/queries";

/** The demo cohort's ground truth: which planted groups the method recovered, nearly recovered, or missed. */
export function PlantedTable() {
  const q = useSummary();
  if (q.isPending) return <Skeleton className="h-48" />;
  if (q.isError) return <ErrorState title="Could not load the planted groups" message={q.error instanceof Error ? q.error.message : undefined} onRetry={() => q.refetch()} />;

  const planted = q.data.planted ?? [];
  if (planted.length === 0) {
    return <Card><CardTitle>Planted groups</CardTitle><p className="mt-2 text-sm text-muted-foreground">This run has no planted groups, so there is nothing to compare against.</p></Card>;
  }
  const rows = planted.map((p) => ({ p, o: plantedOutcome(p) }));
  const count = (label: string) => rows.filter((r) => r.o.label === label).length;

  return (
    <Card>
      <CardTitle>Planted versus found in the demo cohort</CardTitle>
      <p className="mt-2 text-sm text-muted-foreground">
        Because the cohort is simulated, we know which groups were planted. Of {planted.length} planted groups, <strong className="text-foreground">{count("Recovered")}</strong> were
        recovered, <strong className="text-foreground">{count("Found, not significant")}</strong> were clustered together but not strongly enough to call, and{" "}
        <strong className="text-foreground">{count("Not found")}</strong> were not found. Misses are expected: the benchmark shows how often and why.
      </p>
      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[34rem] text-left text-sm">
          <caption className="sr-only">Planted disease groups and what the method found</caption>
          <thead className="text-xs text-muted-foreground">
            <tr><th scope="col" className="py-2 pr-3 font-medium">Planted disease</th><th scope="col" className="py-2 pr-3 font-medium">Patients</th><th scope="col" className="py-2 pr-3 font-medium">Outcome</th><th scope="col" className="py-2 font-medium">Cluster</th></tr>
          </thead>
          <tbody>
            {rows.map(({ p, o }) => (
              <tr key={p.disease_id} className="border-t border-border align-top">
                <th scope="row" className="py-3 pr-3 font-medium">{p.disease_name}</th>
                <td className="py-3 pr-3 tabular-nums">{p.size}</td>
                <td className="py-3 pr-3"><Badge tone={o.tone}>{o.label}</Badge><span className="mt-1 block text-xs text-muted-foreground">{o.detail}</span></td>
                <td className="py-3">{o.cluster ? <Link href={`/clusters/${o.cluster}`} className="font-medium text-primary underline underline-offset-2">{o.cluster}</Link> : <span className="text-muted-foreground">none</span>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
