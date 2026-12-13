"use client";

import { useState } from "react";
import { Card, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/cn";
import { formatCount, formatLift } from "@/lib/format";
import { describeTail, evaluateToy, maxCooccurrence, PRESETS, type ToyInput } from "@/lib/toy-null";

function Slider({ id, label, value, min, max, step, shown, onChange }: {
  id: string; label: string; value: number; min: number; max: number; step: number; shown: string; onChange: (v: number) => void;
}) {
  return (
    <div>
      <label htmlFor={id} className="flex justify-between text-sm font-medium">
        <span>{label}</span>
        <output htmlFor={id} className="tabular-nums text-primary">{shown}</output>
      </label>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-valuetext={shown}
        onChange={(e) => onChange(Number(e.target.value))}
        className="mt-2 w-full accent-[var(--primary)]"
      />
    </div>
  );
}

/** Interactive demo: "unusual" is relative to how common each symptom already is. */
export function NullModelDemo() {
  const [preset, setPreset] = useState<string | null>(PRESETS[0]!.id);
  const [input, setInput] = useState<ToyInput>(PRESETS[0]!.input);

  const maxObs = maxCooccurrence(input.n, input.prevalenceA, input.prevalenceB);
  const observed = Math.min(input.observed, maxObs);
  const r = evaluateToy({ ...input, observed });
  const edit = (patch: Partial<ToyInput>) => {
    setPreset(null);
    setInput((cur) => ({ ...cur, ...patch }));
  };
  const scale = Math.max(r.expected, observed, 1);
  const tone = r.surprise.level === "ordinary" ? "text-muted-foreground" : r.surprise.level === "unusual" ? "text-warning" : "text-success";

  return (
    <Card>
      <CardTitle>Try it: when is a pair of symptoms unusual?</CardTitle>
      <p className="mt-2 text-sm text-muted-foreground">
        Pick a preset or move the sliders. The question is always the same: how many patients have <em>both</em> symptoms, compared with what chance predicts if the
        two symptoms were unrelated.
      </p>

      <div role="group" aria-label="Presets" className="mt-4 flex flex-wrap gap-2">
        {PRESETS.map((p) => (
          <button
            key={p.id}
            type="button"
            aria-pressed={preset === p.id}
            onClick={() => { setPreset(p.id); setInput(p.input); }}
            className={cn("rounded-xl border px-3 py-2 text-left text-sm transition-colors",
              preset === p.id ? "border-primary bg-primary/10 text-foreground" : "border-border bg-card hover:bg-muted")}
          >
            <span className="block font-medium">{p.label}</span>
            <span className="block text-xs text-muted-foreground">{p.blurb}</span>
          </button>
        ))}
      </div>

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <Slider id="toy-n" label="Patients in the cohort" value={input.n} min={200} max={5000} step={100} shown={formatCount(input.n)} onChange={(v) => edit({ n: v })} />
        <Slider id="toy-obs" label="Patients who have both" value={observed} min={0} max={Math.max(maxObs, 1)} step={1} shown={formatCount(observed)} onChange={(v) => edit({ observed: v })} />
        <Slider id="toy-a" label="Symptom A is present in" value={input.prevalenceA * 100} min={0.1} max={60} step={0.1} shown={`${(input.prevalenceA * 100).toFixed(1)}%`} onChange={(v) => edit({ prevalenceA: v / 100 })} />
        <Slider id="toy-b" label="Symptom B is present in" value={input.prevalenceB * 100} min={0.1} max={60} step={0.1} shown={`${(input.prevalenceB * 100).toFixed(1)}%`} onChange={(v) => edit({ prevalenceB: v / 100 })} />
      </div>

      <div className="mt-6 space-y-3" aria-live="polite">
        <div>
          <div className="flex justify-between text-sm"><span>Chance predicts</span><span className="font-semibold tabular-nums">{r.expected < 1 ? r.expected.toFixed(2) : r.expected.toFixed(0)} patients</span></div>
          <div className="mt-1 h-3 rounded-full bg-muted"><div className="h-3 rounded-full bg-muted-foreground/60" style={{ width: `${Math.max(1, (r.expected / scale) * 100)}%` }} /></div>
        </div>
        <div>
          <div className="flex justify-between text-sm"><span>You observe</span><span className="font-semibold tabular-nums">{observed} patients</span></div>
          <div className="mt-1 h-3 rounded-full bg-muted"><div className="h-3 rounded-full bg-primary" style={{ width: `${Math.max(1, (observed / scale) * 100)}%` }} /></div>
        </div>
        <p className="text-sm">
          <strong>Lift: {formatLift(r.lift)}.</strong> Chance alone gives at least this many {describeTail(r.tail)}.
        </p>
        <p className={cn("text-sm font-medium", tone)}>{r.surprise.text}</p>
      </div>

      <p className="mt-5 rounded-xl bg-muted p-3 text-xs leading-relaxed text-muted-foreground">
        <strong className="text-foreground">What this toy leaves out.</strong> It treats one pair of symptoms and assumes independence. The real pipeline tests whole
        groups of patients, repeats its grouping on shuffled copies of the data (which keep every symptom's frequency and every patient's number of symptoms), and
        corrects for the number of groups examined.
      </p>
    </Card>
  );
}
