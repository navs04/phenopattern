import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { formatLift, formatQ, formatSd, matchStrength, significanceLabel } from "@/lib/format";
import type { ClusterListItem } from "@/lib/types";

/** One cluster in the bento grid. The whole card is a single link (named by its title, described by its contents). */
export function ClusterCard({ item, featured = false }: { item: ClusterListItem; featured?: boolean }) {
  const sig = significanceLabel(item.significant, item.q_value);
  const lead = item.top_lead && item.top_lead_confidence ? matchStrength(item.top_lead_confidence) : null;
  const shown = item.top_terms.slice(0, featured ? 6 : 4);
  const extra = item.top_terms.length - shown.length;

  return (
    <Link
      href={`/clusters/${item.id}`}
      aria-labelledby={`cluster-${item.id}-title`}
      aria-describedby={`cluster-${item.id}-desc`}
      className="block h-full rounded-2xl"
    >
      <Card interactive className="flex h-full flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 id={`cluster-${item.id}-title`} className="font-display text-xl font-semibold tracking-tight">
            Cluster {item.id}
          </h3>
          <div className="flex items-center gap-2">
            <Badge tone="muted">{item.n_patients} patients</Badge>
            <Badge tone={sig.tone} title={sig.hint}>{sig.label}</Badge>
          </div>
        </div>

        <div id={`cluster-${item.id}-desc`} className="flex flex-1 flex-col gap-4">
          <ul className="flex flex-wrap gap-1.5" aria-label="Typical symptoms">
            {shown.map((t) => (
              <li key={t}><Badge tone="primary" className="whitespace-normal">{t}</Badge></li>
            ))}
            {extra > 0 ? <li><Badge tone="muted">+{extra} more</Badge></li> : null}
          </ul>

          {lead ? (
            <p className="text-sm">
              <span className="text-muted-foreground">Possible lead: </span>
              <span className="font-medium">{item.top_lead}</span>{" "}
              <Badge tone={lead.tone}>{lead.label}</Badge>
            </p>
          ) : (
            <p className="text-sm text-muted-foreground">
              {item.significant ? "No disease lead available." : "No disease leads: leads are only given for significant clusters."}
            </p>
          )}
        </div>

        <dl className="grid grid-cols-3 gap-2 border-t border-border pt-3 text-xs">
          <div><dt className="text-muted-foreground">q-value</dt><dd className="font-semibold tabular-nums">{formatQ(item.q_value)}</dd></div>
          <div><dt className="text-muted-foreground">Effect size</dt><dd className="font-semibold tabular-nums">{formatSd(item.effect_size_z)}</dd></div>
          <div><dt className="text-muted-foreground">Lift</dt><dd className="font-semibold tabular-nums">{formatLift(item.lift)}</dd></div>
        </dl>
      </Card>
    </Link>
  );
}

export function ClusterCardSkeleton() {
  return (
    <div aria-hidden className="glass h-64 rounded-2xl p-6 shadow-soft">
      <div className="h-6 w-32 rounded-lg bg-muted motion-safe:animate-pulse" />
      <div className="mt-5 flex flex-wrap gap-2">
        {[24, 32, 20, 28].map((w, i) => <div key={i} className="h-6 rounded-full bg-muted motion-safe:animate-pulse" style={{ width: `${w * 3}px` }} />)}
      </div>
      <div className="mt-6 h-4 w-3/4 rounded-lg bg-muted motion-safe:animate-pulse" />
    </div>
  );
}
