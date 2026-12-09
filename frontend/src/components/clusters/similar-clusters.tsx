"use client";

import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Card, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { formatPercent, significanceLabel } from "@/lib/format";
import { useClusters } from "@/lib/queries";
import type { SimilarCluster } from "@/lib/types";

/** Other clusters whose typical symptoms overlap with this one (similarity = information-weighted overlap, 0 to 1). */
export function SimilarClusters({ similar }: { similar: SimilarCluster[] }) {
  const all = useClusters({ limit: 200 });
  const byId = new Map((all.data?.items ?? []).map((c) => [c.id, c] as const));

  return (
    <Card>
      <CardTitle>Similar clusters</CardTitle>
      {similar.length === 0 ? (
        <p className="mt-3 text-sm text-muted-foreground">No other cluster shares typical symptoms with this one.</p>
      ) : all.isPending ? (
        <Skeleton className="mt-3 h-16" />
      ) : (
        <ul className="mt-3 space-y-3">
          {similar.map((s) => {
            const c = byId.get(s.id);
            const sig = c ? significanceLabel(c.significant, c.q_value) : null;
            return (
              <li key={s.id}>
                <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                  <Link href={`/clusters/${s.id}`} className="font-medium text-primary underline underline-offset-2">Cluster {s.id}</Link>
                  <span className="flex items-center gap-2">
                    {c ? <span className="text-xs text-muted-foreground">{c.n_patients} patients</span> : null}
                    {sig ? <Badge tone={sig.tone}>{sig.label}</Badge> : null}
                  </span>
                </div>
                <div className="mt-1.5 flex items-center gap-3">
                  <div className="h-2 flex-1 rounded-full bg-muted" role="img" aria-label={`Overlap ${formatPercent(s.similarity)}`}>
                    <div className="h-2 rounded-full bg-primary" style={{ width: `${Math.min(100, Math.max(2, s.similarity * 100))}%` }} />
                  </div>
                  <span className="w-12 text-right text-xs tabular-nums text-muted-foreground">{formatPercent(s.similarity)}</span>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}
