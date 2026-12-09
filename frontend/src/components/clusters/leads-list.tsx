import { Badge } from "@/components/ui/badge";
import { Card, CardTitle } from "@/components/ui/card";
import { AlertIcon } from "@/components/ui/icons";
import { matchStrength } from "@/lib/format";
import type { Lead } from "@/lib/types";

const SHOWN = 5;

/** Disease leads. The caveat is deliberately prominent and always shown. */
export function LeadsList({ leads, significant }: { leads: Lead[]; significant: boolean }) {
  return (
    <Card>
      <CardTitle>Possible leads</CardTitle>
      <div role="note" className="mt-3 flex gap-2 rounded-xl border border-warning/30 bg-warning/10 p-3 text-sm text-warning">
        <AlertIcon className="mt-0.5 h-4 w-4 shrink-0" />
        <p>
          <strong>Possible leads from published annotations, not a diagnosis.</strong> These rank known diseases by how well their published symptom lists
          resemble this group. They are based on simulated data and on symptom lists only.
        </p>
      </div>

      {leads.length === 0 ? (
        <p className="mt-4 text-sm text-muted-foreground">
          {significant ? "No disease leads are available for this cluster." : "Leads are only given for clusters that pass the significance test, so none are shown here."}
        </p>
      ) : (
        <ol className="mt-4 space-y-4">
          {leads.slice(0, SHOWN).map((l, i) => {
            const m = matchStrength(l.confidence);
            return (
              <li key={l.disease_id}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-medium"><span className="mr-1.5 text-muted-foreground">{i + 1}.</span>{l.name}</p>
                  <Badge tone={m.tone} title={m.description}>{m.label}</Badge>
                </div>
                <div className="mt-1.5 flex items-center gap-3">
                  <div className="h-2 flex-1 rounded-full bg-muted" role="img" aria-label={`Similarity ${l.score.toFixed(2)} out of 1`}>
                    <div className="h-2 rounded-full bg-secondary" style={{ width: `${Math.min(100, Math.max(2, l.score * 100))}%` }} />
                  </div>
                  <span className="w-24 text-right text-xs tabular-nums text-muted-foreground">{l.disease_id}</span>
                </div>
              </li>
            );
          })}
        </ol>
      )}
      {leads.length > 0 ? (
        <p className="mt-4 text-xs text-muted-foreground">
          “Match strength” is a heuristic band for how far the top annotation stands out from the typical disease. It is not the probability that anyone has the disease.
        </p>
      ) : null}
    </Card>
  );
}
