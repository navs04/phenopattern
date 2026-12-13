/** Pure display helpers: numbers, labels and the plain-language evidence bullets. No React, no I/O. */
import type { ClusterDetail, Confidence } from "./types";

const ALPHA = 0.05;
const NEAR_MISS_Q = 0.2;
const MIN_PATTERN_SIZE = 5;

export function formatCount(n: number): string {
  return new Intl.NumberFormat("en-US").format(n);
}

export function formatPercent(x: number, digits = 0): string {
  return `${(x * 100).toFixed(digits)}%`;
}

/** Share of a cohort, with enough precision for small values (0.4% instead of "0%"). */
export function formatShare(x: number): string {
  if (x <= 0) return "0%";
  if (x < 0.001) return "< 0.1%";
  if (x < 0.1) return `${(x * 100).toFixed(1)}%`;
  return `${Math.round(x * 100)}%`;
}

export function formatQ(q: number): string {
  if (!Number.isFinite(q)) return "n/a";
  return q < 0.001 ? "< 0.001" : q.toFixed(3);
}

/** p-value; when it sits at the smallest value the null can express, say "at most" instead of a false-precise number. */
export function formatP(p: number, floor?: number | null): string {
  if (!Number.isFinite(p)) return "n/a";
  if (floor != null && p <= floor * 1.001) return `≤ ${floor < 0.001 ? floor.toFixed(4) : floor.toFixed(3)}`;
  if (p < 0.0001) return "< 0.0001";
  return p < 0.01 ? p.toFixed(4) : p.toFixed(3);
}

export function formatLift(lift: number | null | undefined): string {
  if (lift == null || !Number.isFinite(lift)) return "n/a";
  return `${lift >= 10 ? lift.toFixed(0) : lift.toFixed(1)}×`;
}

export function formatSd(z: number | null | undefined): string {
  return z == null || !Number.isFinite(z) ? "n/a" : `${z.toFixed(1)} SD`;
}

export type Tone = "success" | "warning" | "muted";

export function significanceLabel(significant: boolean, q: number): { label: string; tone: Tone; hint: string } {
  if (significant) {
    return { label: "Significant", tone: "success", hint: `Passes the ${formatPercent(ALPHA)} false-discovery threshold.` };
  }
  if (q <= NEAR_MISS_Q) {
    return { label: "Near miss", tone: "warning", hint: "Not significant, but close. Treat as a weak, exploratory signal." };
  }
  return { label: "Not significant", tone: "muted", hint: "Could plausibly be chance." };
}

/**
 * Lead "confidence" is only a heuristic band describing how well a symptom list matches published annotations.
 * It is NOT confidence that anyone has the disease, so the UI calls it match strength.
 */
export const MATCH_STRENGTH: Record<Confidence, { label: string; description: string; tone: Tone }> = {
  high: { label: "Strong match", tone: "success", description: "Top-ranked annotation fits much better than the typical disease." },
  medium: { label: "Moderate match", tone: "warning", description: "A reasonable fit, but several diseases may fit similarly." },
  low: { label: "Weak match", tone: "muted", description: "A loose fit. Treat with extra caution." },
};

export function matchStrength(c: Confidence) {
  return MATCH_STRENGTH[c];
}

type EvidenceInput = Pick<ClusterDetail, "n_patients" | "significant" | "stats" | "consensus_terms">;

/** "Why this is unusual" as short plain sentences, generated from the numbers (no language model). */
export function evidenceBullets(c: EvidenceInput, alpha = ALPHA, k = MIN_PATTERN_SIZE): string[] {
  const out: string[] = [];
  out.push(`Backed by ${c.n_patients} simulated patients (patterns need at least ${k}).`);

  const specific = c.consensus_terms.filter((t) => t.most_specific);
  const pool = specific.length ? specific : c.consensus_terms;
  const top = pool.reduce<(typeof pool)[number] | null>((best, t) => (best === null || t.lift > best.lift ? t : best), null);
  if (top) {
    out.push(
      `${top.name} appears in ${formatShare(top.prevalence_in_cluster)} of these patients versus ${formatShare(top.prevalence_background)} ` +
        `of the whole cohort (${formatLift(top.lift)} what chance alone predicts).`,
    );
  }
  if (c.stats.effect_size_z != null) {
    out.push(`The group's similarity score is ${c.stats.effect_size_z.toFixed(1)} standard deviations above comparable clusters found in shuffled data.`);
  }
  if (c.significant) {
    out.push(`Adjusted p-value (q) is ${formatQ(c.stats.q_value)}, below the ${alpha} false-discovery threshold.`);
  } else {
    out.push(`Adjusted p-value (q) is ${formatQ(c.stats.q_value)}, above the ${alpha} threshold, so this could plausibly be chance.`);
    if (c.stats.q_value <= NEAR_MISS_Q) out.push("It is a near miss: close to the threshold, so treat it as a weak, exploratory signal.");
  }
  if (c.stats.low_null_support) out.push("Few comparable shuffled clusters were available, so the p-value is coarse.");
  return out;
}

export interface BenchmarkHeadline {
  preset: string;
  nullRate: number;
  nullDatasets: number;
  recall: number;
  plainRecall: number;
  fdp: number;
}

function num(v: unknown): number | null {
  return typeof v === "number" && Number.isFinite(v) ? v : null;
}
function obj(v: unknown): Record<string, unknown> | null {
  return v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : null;
}

/** Pull a few headline numbers out of benchmark.json defensively: returns null if the shape is not as expected. */
export function headlineFromBenchmark(summary: unknown): BenchmarkHeadline | null {
  const s = obj(summary);
  const nulls = obj(s?.null);
  const overall = obj(s?.grid_overall);
  const recall = obj(overall?.recall);
  const fdp = obj(overall?.fdp);
  if (!s || !nulls || !recall || !fdp) return null;
  let k = 0;
  let n = 0;
  for (const kind of Object.values(nulls)) {
    const p = obj(obj(kind)?.pipeline);
    const kk = num(p?.k);
    const nn = num(p?.n);
    if (kk != null && nn != null) {
      k += kk;
      n += nn;
    }
  }
  const pipe = num(obj(recall.pipeline)?.rate);
  const plain = num(obj(recall.plain_clustering)?.rate);
  const f = num(fdp.pipeline);
  if (n === 0 || pipe == null || plain == null || f == null) return null;
  return { preset: String(obj(s.meta)?.preset ?? "unknown"), nullRate: k / n, nullDatasets: n, recall: pipe, plainRecall: plain, fdp: f };
}

export type OutcomeTone = "success" | "warning" | "muted";

/** One planted group's fate, in words. Falls back to the older boolean `recovered` if `status` is absent. */
export function plantedOutcome(p: {
  recovered: boolean;
  status?: "recovered" | "found_not_significant" | "not_found";
  found_as_cluster?: string | null;
  found_q_value?: number | null;
  matched_cluster?: string | null;
}): { label: string; tone: OutcomeTone; detail: string; cluster: string | null } {
  const status = p.status ?? (p.recovered ? "recovered" : "not_found");
  if (status === "recovered") {
    return { label: "Recovered", tone: "success", detail: "A significant cluster matches this group.", cluster: p.matched_cluster ?? p.found_as_cluster ?? null };
  }
  if (status === "found_not_significant") {
    const q = p.found_q_value != null ? ` (q = ${formatQ(p.found_q_value)})` : "";
    return { label: "Found, not significant", tone: "warning", detail: `Clustered together, but not strongly enough to rule out chance${q}.`, cluster: p.found_as_cluster ?? null };
  }
  return { label: "Not found", tone: "muted", detail: "No cluster matches this group.", cluster: null };
}

/** Split "plain **bold** plain" into segments so the UI can render <strong> without dangerouslySetInnerHTML. */
export function splitBold(text: string): { text: string; bold: boolean }[] {
  const out: { text: string; bold: boolean }[] = [];
  text.split(/\*\*/).forEach((part, i) => {
    if (part) out.push({ text: part, bold: i % 2 === 1 });
  });
  return out;
}
