"use client";

import Link from "next/link";
import { ErrorState } from "@/components/feedback/states";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { significanceLabel } from "@/lib/format";
import { useCluster } from "@/lib/queries";
import { EvidencePanel } from "./evidence-panel";
import { LeadsList } from "./leads-list";
import { PrevalenceBars } from "./prevalence-bars";
import { SimilarClusters } from "./similar-clusters";

function BackLink() {
  return <Link href="/clusters" className="text-sm font-medium text-primary underline underline-offset-2">← All clusters</Link>;
}

export function ClusterDetailView({ id }: { id: string }) {
  const q = useCluster(id);

  if (q.isPending) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6" aria-busy="true" aria-label="Loading cluster">
        <Skeleton className="h-6 w-32" />
        <Skeleton className="mt-4 h-12 w-72" />
        <Skeleton className="mt-4 h-16 max-w-3xl" />
        <div className="mt-8 grid gap-6 lg:grid-cols-5">
          <Skeleton className="h-96 lg:col-span-3" />
          <Skeleton className="h-96 lg:col-span-2" />
        </div>
      </div>
    );
  }

  if (q.isError) {
    const status = (q.error as { status?: number }).status;
    const notFound = status === 404 || status === 422;
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <ErrorState
          title={notFound ? "Cluster not found" : "Could not load this cluster"}
          message={notFound ? `There is no cluster “${id}” in this run.` : q.error instanceof Error ? q.error.message : undefined}
          onRetry={notFound ? undefined : () => q.refetch()}
        />
        <p className="mt-6 text-center"><Link href="/clusters" className={buttonVariants({ variant: "outline" })}>Back to the explorer</Link></p>
      </div>
    );
  }

  const c = q.data;
  const sig = significanceLabel(c.significant, c.stats.q_value);
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <BackLink />
      <header className="mt-4 flex flex-wrap items-center gap-3">
        <h1 className="font-display text-4xl font-semibold tracking-tight">Cluster {c.id}</h1>
        <Badge tone={sig.tone} title={sig.hint}>{sig.label}</Badge>
        <Badge tone="muted">{c.n_patients} simulated patients</Badge>
      </header>
      <p className="mt-4 max-w-3xl leading-relaxed text-muted-foreground">{c.plain_explanation}</p>

      <div className="mt-8 grid gap-6 lg:grid-cols-5">
        <div className="space-y-6 lg:col-span-3">
          <PrevalenceBars terms={c.consensus_terms} />
          <SimilarClusters similar={c.similar_clusters} />
        </div>
        <div className="space-y-6 lg:col-span-2">
          <EvidencePanel cluster={c} />
          <LeadsList leads={c.leads} significant={c.significant} />
        </div>
      </div>

      <p className="mt-10 text-xs text-muted-foreground">{c.disclaimer}</p>
    </div>
  );
}
