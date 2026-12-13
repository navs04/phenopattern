import Link from "next/link";
import { EmptyState, ErrorState } from "@/components/feedback/states";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { formatPercent, formatQ, formatShare, significanceLabel } from "@/lib/format";
import type { MatchResponse, MatchResult } from "@/lib/types";

/** Friendly wording for the errors this endpoint can return (rate limit, unknown terms, offline server). */
export function matchErrorMessage(error: unknown): string {
  const e = error as { status?: number; message?: string; retryAfterMs?: number | null } | null;
  if (e?.status === 429) {
    const s = e.retryAfterMs ? Math.ceil(e.retryAfterMs / 1000) : null;
    return `Too many requests in a short time. ${s ? `Please wait about ${s} seconds and try again.` : "Please wait a moment and try again."}`;
  }
  if (e?.status === 0) return "Could not reach the server. It may be waking up; please try again in a few seconds.";
  return e?.message || "Something went wrong while comparing your symptoms.";
}

function ResultCard({ r }: { r: MatchResult }) {
  const sig = significanceLabel(r.significant, r.q_value);
  return (
    <Card>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-display text-xl font-semibold tracking-tight">
          <Link href={`/clusters/${r.cluster_id}`} className="text-primary underline underline-offset-2">Cluster {r.cluster_id}</Link>
        </h3>
        <div className="flex items-center gap-2">
          <Badge tone="muted">{r.n_patients} patients</Badge>
          <Badge tone={sig.tone} title={`q = ${formatQ(r.q_value)}`}>{sig.label}</Badge>
        </div>
      </div>

      <div className="mt-3 flex items-center gap-3">
        <div className="h-2.5 flex-1 rounded-full bg-muted" role="img" aria-label={`Overlap ${formatPercent(r.similarity)}`}>
          <div className="h-2.5 rounded-full bg-primary" style={{ width: `${Math.min(100, Math.max(2, r.similarity * 100))}%` }} />
        </div>
        <span className="w-14 text-right text-sm font-semibold tabular-nums">{formatPercent(r.similarity)}</span>
      </div>
      <p className="mt-1 text-xs text-muted-foreground">Overlap between your symptoms and this group's typical symptoms, weighted so rare symptoms count more. 0% means nothing in common.</p>
      <p className="mt-3 text-sm">{r.summary}</p>

      <div className="mt-4 grid gap-4 md:grid-cols-3">
        <section aria-label="Shared symptoms">
          <h4 className="text-sm font-semibold">Shared with this group</h4>
          {r.shared.length === 0 ? (
            <p className="mt-1 text-sm text-muted-foreground">Nothing specific.</p>
          ) : (
            <ul className="mt-2 space-y-1.5 text-sm">
              {r.shared.map((s) => (
                <li key={s.user_term.id}>
                  <span className="font-medium">{s.user_term.name}</span>
                  {s.matched_via.id !== s.user_term.id ? (
                    <span className="block text-xs text-muted-foreground">matches the group's typical symptom “{s.matched_via.name}”</span>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </section>
        <section aria-label="Only in your list">
          <h4 className="text-sm font-semibold">Only in your list</h4>
          {r.yours_only.length === 0 ? (
            <p className="mt-1 text-sm text-muted-foreground">Everything you listed overlaps.</p>
          ) : (
            <ul className="mt-2 flex flex-wrap gap-1.5">
              {r.yours_only.map((t) => <li key={t.id}><Badge tone="muted" className="whitespace-normal">{t.name}</Badge></li>)}
            </ul>
          )}
        </section>
        <section aria-label="Typical of this group but not in your list">
          <h4 className="text-sm font-semibold">Typical of this group, not in your list</h4>
          {r.cluster_only.length === 0 ? (
            <p className="mt-1 text-sm text-muted-foreground">None.</p>
          ) : (
            <ul className="mt-2 flex flex-wrap gap-1.5">
              {r.cluster_only.map((t) => (
                <li key={t.id}><Badge tone="secondary" className="whitespace-normal">{t.name} · {formatShare(t.prevalence_in_cluster)}</Badge></li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </Card>
  );
}

export function MatchResults({ isPending, isError, error, data, onRetry }: {
  isPending: boolean; isError: boolean; error: unknown; data: MatchResponse | undefined; onRetry: () => void;
}) {
  if (isPending) {
    return <p role="status" className="text-sm text-muted-foreground">Comparing your symptoms with the clusters…</p>;
  }
  if (isError) return <ErrorState title="Could not compare your symptoms" message={matchErrorMessage(error)} onRetry={onRetry} />;
  if (!data) return null;
  if (data.results.length === 0) {
    return (
      <EmptyState title="No similar cluster found">
        {data.message ?? "No cluster shares an informative combination of symptoms with these terms."}
      </EmptyState>
    );
  }
  return (
    <div className="space-y-4">
      <h2 className="font-display text-2xl font-semibold tracking-tight">
        {data.results.length} similar {data.results.length === 1 ? "cluster" : "clusters"}
      </h2>
      {data.results.map((r) => <ResultCard key={r.cluster_id} r={r} />)}
      <p className="text-xs text-muted-foreground">{data.disclaimer} Nothing you entered was stored.</p>
    </div>
  );
}
