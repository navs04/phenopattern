"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { formatLift, formatShare } from "@/lib/format";
import type { ConsensusTerm } from "@/lib/types";

const INITIAL = 8;

/** For each typical symptom: how common it is inside this cluster (teal) versus across the whole cohort (grey). */
export function PrevalenceBars({ terms }: { terms: ConsensusTerm[] }) {
  const [all, setAll] = useState(false);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []); // bars grow from 0 after mount (CSS transition; disabled for reduced motion)
  const shown = all ? terms : terms.slice(0, INITIAL);

  return (
    <Card>
      <CardTitle>Typical symptoms</CardTitle>
      <p className="mt-2 text-sm text-muted-foreground">
        How common each symptom is in this cluster compared with the whole cohort. General terms (for example “Abnormality of the nervous system”) appear
        because every more specific symptom implies them.
      </p>
      <div className="mt-3 flex gap-4 text-xs text-muted-foreground" aria-hidden>
        <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-primary" />This cluster</span>
        <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-muted-foreground/60" />Whole cohort</span>
      </div>
      {terms.length === 0 ? (
        <p className="mt-4 text-sm text-muted-foreground">No single symptom stands out in this cluster.</p>
      ) : (
        <ul className="mt-4 space-y-4">
          {shown.map((t) => (
            <li key={t.id}>
              <div className="flex flex-wrap items-baseline justify-between gap-x-3 text-sm">
                <span className="font-medium">
                  {t.name}
                  {t.most_specific ? null : <span className="ml-1.5 text-xs font-normal text-muted-foreground">(general)</span>}
                </span>
                <span className="tabular-nums text-muted-foreground">
                  {formatShare(t.prevalence_in_cluster)} vs {formatShare(t.prevalence_background)} · {formatLift(t.lift)}
                </span>
              </div>
              <div
                className="mt-1.5 space-y-1"
                role="img"
                aria-label={`${t.name}: present in ${formatShare(t.prevalence_in_cluster)} of this cluster versus ${formatShare(t.prevalence_background)} of the whole cohort, ${formatLift(t.lift)} more than chance predicts`}
              >
                <div className="h-2 rounded-full bg-muted">
                  <div className="h-2 rounded-full bg-primary transition-[width] duration-700 ease-out"
                    style={{ width: mounted ? `${Math.max(2, t.prevalence_in_cluster * 100)}%` : "0%" }} />
                </div>
                <div className="h-2 rounded-full bg-muted">
                  <div className="h-2 rounded-full bg-muted-foreground/60 transition-[width] duration-700 ease-out"
                    style={{ width: mounted ? `${Math.max(1, t.prevalence_background * 100)}%` : "0%" }} />
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
      {terms.length > INITIAL ? (
        <div className="mt-4">
          <Button variant="ghost" size="sm" onClick={() => setAll((v) => !v)}>
            {all ? "Show fewer" : `Show all ${terms.length}`}
          </Button>
        </div>
      ) : null}
    </Card>
  );
}
