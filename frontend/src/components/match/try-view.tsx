"use client";

import { useState } from "react";
import { MatchResults } from "@/components/match/match-results";
import { SymptomPicker } from "@/components/match/symptom-picker";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ShieldIcon } from "@/components/ui/icons";
import { api } from "@/lib/api";
import { canSubmit, type PickedTerm } from "@/lib/picker";
import { useMatch } from "@/lib/queries";

export function TryView() {
  const [selected, setSelected] = useState<PickedTerm[]>([]);
  const [includeAll, setIncludeAll] = useState(false);
  const [exampleBusy, setExampleBusy] = useState(false);
  const [exampleError, setExampleError] = useState<string | null>(null);
  const match = useMatch();

  const change = (next: PickedTerm[]) => {
    setSelected(next);
    match.reset(); // an old answer should not sit next to a changed list
  };
  const submit = () => match.mutate({ hpo_terms: selected.map((t) => t.id), significant_only: !includeAll, top: 5 });

  /** Fill the list with the typical symptoms of the top significant cluster, so there is something to try right away. */
  async function loadExample() {
    setExampleBusy(true);
    setExampleError(null);
    try {
      const list = await api.clusters({ significant_only: true, limit: 1 });
      const first = list.items[0];
      if (!first) throw new Error("There is no significant cluster to take an example from.");
      const detail = await api.cluster(first.id);
      const terms = detail.consensus_terms.filter((t) => t.most_specific).slice(0, 3).map((t) => ({ id: t.id, name: t.name }));
      if (terms.length === 0) throw new Error("That cluster has no specific symptoms to use.");
      change(terms);
    } catch (e) {
      setExampleError(e instanceof Error ? e.message : "Could not load an example.");
    } finally {
      setExampleBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <header>
        <h1 className="font-display text-4xl font-semibold tracking-tight">Try your own symptoms</h1>
        <p className="mt-3 text-muted-foreground">
          Choose symptoms from the standard vocabulary (HPO) and see which of the <strong className="text-foreground">simulated</strong> patient
          groups they resemble, and how. This is a way to explore the method, not a way to find out what is wrong with a person.
        </p>
      </header>

      <Card className="mt-6 border-warning/30">
        <div className="flex gap-3">
          <ShieldIcon className="mt-0.5 h-5 w-5 shrink-0 text-warning" />
          <ul className="space-y-1 text-sm">
            <li><strong>Not medical advice and not a diagnosis.</strong> The groups are made of simulated patients.</li>
            <li><strong>Nothing is stored.</strong> Your list is sent once, in the body of a request (never in a web address), and forgotten.</li>
            <li>If you are worried about your health, please talk to a clinician.</li>
          </ul>
        </div>
      </Card>

      <Card className="mt-6">
        <SymptomPicker selected={selected} onChange={change} />
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <Button size="lg" onClick={submit} disabled={!canSubmit(selected) || match.isPending}>
            {match.isPending ? "Comparing…" : "Find similar clusters"}
          </Button>
          <Button variant="outline" onClick={loadExample} disabled={exampleBusy}>
            {exampleBusy ? "Loading…" : "Use an example"}
          </Button>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={includeAll} onChange={(e) => { setIncludeAll(e.target.checked); match.reset(); }} className="h-4 w-4 accent-[var(--primary)]" />
            Also compare with clusters that did not pass the significance test
          </label>
        </div>
        {exampleError ? <p role="alert" className="mt-3 text-sm text-danger">{exampleError}</p> : null}
      </Card>

      <div className="mt-8" aria-live="polite">
        <MatchResults isPending={match.isPending} isError={match.isError} error={match.error} data={match.data} onRetry={submit} />
      </div>
    </div>
  );
}
