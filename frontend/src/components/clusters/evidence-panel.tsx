import { Badge } from "@/components/ui/badge";
import { Card, CardTitle } from "@/components/ui/card";
import { evidenceBullets, formatLift, formatP, formatQ, formatSd, significanceLabel } from "@/lib/format";
import type { ClusterDetail } from "@/lib/types";

function Stat({ term, children, hint }: { term: string; children: string; hint: string }) {
  return (
    <div className="rounded-xl bg-muted p-3">
      <dt className="text-xs text-muted-foreground">{term}</dt>
      <dd className="mt-0.5 text-lg font-semibold tabular-nums">{children}</dd>
      <p className="mt-1 text-xs text-muted-foreground">{hint}</p>
    </div>
  );
}

/** The statistical evidence: plain-language reasons first, then the numbers, then how to read them. */
export function EvidencePanel({ cluster: c }: { cluster: ClusterDetail }) {
  const sig = significanceLabel(c.significant, c.stats.q_value);
  const s = c.stats;
  return (
    <Card>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <CardTitle>Statistical evidence</CardTitle>
        <Badge tone={sig.tone}>{sig.label}</Badge>
      </div>

      <h3 className="mt-4 text-sm font-semibold">Why this is {c.significant ? "unusual" : "not clearly unusual"}</h3>
      <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm leading-relaxed">
        {evidenceBullets(c).map((b) => <li key={b}>{b}</li>)}
      </ul>

      <dl className="mt-5 grid grid-cols-2 gap-3">
        <Stat term="q-value (adjusted p)" hint="Chance of a false alarm after correcting for the number of groups tested.">{formatQ(s.q_value)}</Stat>
        <Stat term="p-value" hint="Share of comparable shuffled-data clusters that scored at least as high.">{formatP(s.p_value, s.p_value_floor)}</Stat>
        <Stat term="Effect size" hint="Standard deviations above comparable chance clusters.">{formatSd(s.effect_size_z)}</Stat>
        <Stat term="Lift" hint="Group similarity versus what shuffled data typically gives.">{formatLift(s.lift)}</Stat>
      </dl>

      <details className="mt-5 rounded-xl border border-border p-3 text-sm">
        <summary className="cursor-pointer font-medium">How to read these numbers</summary>
        <div className="mt-3 space-y-2 leading-relaxed text-muted-foreground">
          <p>
            <strong className="text-foreground">Shuffled data:</strong> the grouping was repeated on {s.null_comparable_n.toLocaleString("en-US")} comparable clusters
            found in copies of the data where every symptom stays exactly as common and every patient keeps their number of symptoms. That is what “chance” looks like here.
          </p>
          <p>
            <strong className="text-foreground">Similarity score {s.score.toFixed(1)}</strong>
            {s.null_mean != null ? <> versus {s.null_mean.toFixed(1)}{s.null_sd != null ? ` ± ${s.null_sd.toFixed(1)}` : ""} typical for chance clusters.</> : "."}{" "}
            Sharing a rare symptom adds a lot; sharing fatigue adds almost nothing.
          </p>
          <p>
            <strong className="text-foreground">Why the q-value, not the p-value:</strong> many groups are tested at once, so some would look unusual by luck. The
            q-value corrects for that. We call a cluster significant when q is at most 0.05.
          </p>
          {s.low_null_support ? <p><strong className="text-foreground">Note:</strong> few comparable shuffled clusters were available, so the p-value is coarse.</p> : null}
        </div>
      </details>
    </Card>
  );
}
