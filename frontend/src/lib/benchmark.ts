/**
 * Turns benchmark.json (written by benchmarks/run_benchmark.py) into typed, chart-ready data.
 * The file is free-form from the browser's point of view, so everything is validated: a section that is missing or
 * malformed becomes an empty list / null instead of crashing the page.
 */
export interface Rate {
  k: number;
  n: number;
  rate: number | null;
  lo: number | null;
  hi: number | null;
}
export interface MethodRates {
  pipeline: Rate | null;
  plain: Rate | null;
  itemsets: Rate | null;
}
export interface MethodNumbers {
  pipeline: number | null;
  plain: number | null;
  itemsets: number | null;
}

export interface BenchmarkView {
  meta: { preset: string; B: number | null; source: string; date: string; wallMinutes: number | null };
  findings: string[];
  overall: { recall: MethodRates; fdp: MethodNumbers; mixed: MethodNumbers } | null;
  recoveryByNoise: { x: number; rates: MethodRates }[];
  byProfile: { label: string; rates: MethodRates }[];
  nulls: { kind: string; n: number; rates: MethodRates; meanFlagged: MethodNumbers }[];
  hard: { scenario: string; groups: number; rates: MethodRates; fdp: MethodNumbers; mixed: MethodNumbers; merged: Rate | null }[];
  calibration: { band: string; n: number; top1: Rate | null; top5: Rate | null }[];
  leads: { groups: number; recovered: number; top1: Rate | null; top5: Rate | null; top10: Rate | null; top1Overall: Rate | null } | null;
  tuning: { rows: { name: string; nTrials: number; nGroups: number; sig: number; disc: number; fdp: number }[]; chosen: string | null; reason: string | null };
  misses: { n: number; bins: { label: string; count: number }[]; medianQ: number | null } | null;
  sens: { scale: string; nullRate: Rate | null; recovery: Rate | null }[];
}

type Obj = Record<string, unknown>;
const obj = (v: unknown): Obj | null => (v && typeof v === "object" && !Array.isArray(v) ? (v as Obj) : null);
const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const num = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) ? v : null);
const str = (v: unknown, fallback = ""): string => (typeof v === "string" ? v : fallback);

export function asRate(v: unknown): Rate | null {
  const o = obj(v);
  if (!o) return null;
  const k = num(o.k);
  const n = num(o.n);
  if (k === null || n === null) return null;
  return { k, n, rate: num(o.rate), lo: num(o.lo), hi: num(o.hi) };
}

/** {pipeline, plain_clustering, itemsets} of Rate objects. */
function methodRates(v: unknown): MethodRates {
  const o = obj(v);
  return { pipeline: asRate(o?.pipeline), plain: asRate(o?.plain_clustering), itemsets: asRate(o?.itemsets) };
}
/** {pipeline, plain_clustering, itemsets} of plain numbers. */
function methodNumbers(v: unknown): MethodNumbers {
  const o = obj(v);
  return { pipeline: num(o?.pipeline), plain: num(o?.plain_clustering), itemsets: num(o?.itemsets) };
}

export function parseBenchmark(raw: unknown): BenchmarkView | null {
  const s = obj(raw);
  if (!s) return null;
  const meta = obj(s.meta);
  const overall = obj(s.grid_overall);
  const wall = num(meta?.wall_s);

  const recoveryByNoise = Object.entries(obj(obj(s.recovery_by)?.noise) ?? {})
    .map(([k, v]) => ({ x: Number(k), rates: methodRates(v) }))
    .filter((r) => Number.isFinite(r.x))
    .sort((a, b) => a.x - b.x);

  const byProfile = Object.entries(obj(obj(s.recovery_by_profile)?.["profile size"]) ?? {}).map(([label, v]) => ({ label, rates: methodRates(v) }));

  const nulls = Object.entries(obj(s.null) ?? {}).map(([kind, v]) => {
    const o = obj(v);
    return { kind, n: num(o?.n) ?? 0, rates: methodRates(o), meanFlagged: methodNumbers(o?.mean_flagged) };
  });

  const hard = Object.entries(obj(s.hard) ?? {}).map(([scenario, v]) => {
    const o = obj(v);
    return {
      scenario, groups: num(o?.n_groups) ?? 0, rates: methodRates(o?.recall), fdp: methodNumbers(o?.fdp),
      mixed: methodNumbers(o?.mixed), merged: asRate(o?.merged),
    };
  });

  const calibration = ["low", "medium", "high"].flatMap((band) => {
    const o = obj(obj(s.calibration)?.[band]);
    return o ? [{ band, n: num(o.n) ?? 0, top1: asRate(o.top1), top5: asRate(o.top5) }] : [];
  });

  const all = obj(obj(s.leads)?.all);
  const tuning = obj(s.tuning);
  const misses = obj(s.misses);
  const sens = Object.entries(obj(s.sens) ?? {}).map(([scale, v]) => {
    const o = obj(v);
    return { scale, nullRate: asRate(obj(o?.null)?.pipeline), recovery: asRate(obj(o?.recall)?.pipeline) };
  });

  return {
    meta: { preset: str(meta?.preset, "unknown"), B: num(meta?.B), source: str(meta?.source, "unknown"), date: str(meta?.date), wallMinutes: wall === null ? null : wall / 60 },
    findings: arr(s.findings).filter((f): f is string => typeof f === "string"),
    overall: overall ? { recall: methodRates(overall.recall), fdp: methodNumbers(overall.fdp), mixed: methodNumbers(overall.mixed) } : null,
    recoveryByNoise, byProfile, nulls, hard, calibration,
    leads: all
      ? {
          groups: num(all.n_groups) ?? 0, recovered: num(all.n_recovered) ?? 0, top1: asRate(all.top1_given_recovered),
          top5: asRate(all.top5_given_recovered), top10: asRate(all.top10_given_recovered), top1Overall: asRate(all.top1_overall),
        }
      : null,
    tuning: {
      rows: arr(tuning?.rows).flatMap((r) => {
        const o = obj(r);
        const name = str(o?.name);
        return o && name ? [{ name, nTrials: num(o.n_trials) ?? 0, nGroups: num(o.n_groups) ?? 0, sig: num(o.sig_recovery) ?? 0, disc: num(o.disc_recovery) ?? 0, fdp: num(o.mean_fdp) ?? 0 }] : [];
      }),
      chosen: str(obj(tuning?.chosen)?.name) || null,
      reason: str(obj(tuning?.chosen)?.reason) || null,
    },
    misses: misses
      ? {
          n: num(misses.n) ?? 0,
          bins: Object.entries(obj(misses.bins) ?? {}).flatMap(([label, c]) => (num(c) === null ? [] : [{ label, count: num(c) as number }])),
          medianQ: num(misses.median_q),
        }
      : null,
    sens,
  };
}

export const METHOD_LABELS = { pipeline: "Full pipeline", plain: "Plain clustering", itemsets: "Frequent itemsets" } as const;

/** "47% [44%-50%]" for tables (the same format as benchmark.md); "n/a" when there is nothing to report. */
export function formatRate(r: Rate | null): string {
  if (!r || r.rate === null) return "n/a";
  const pct = (x: number) => `${Math.round(x * 100)}%`;
  return r.lo !== null && r.hi !== null ? `${pct(r.rate)} [${pct(r.lo)}-${pct(r.hi)}]` : pct(r.rate);
}
