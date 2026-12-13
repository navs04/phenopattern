import test from "node:test";
import assert from "node:assert/strict";
import { asRate, formatRate, parseBenchmark } from "../src/lib/benchmark.ts";
import { plantedOutcome, splitBold } from "../src/lib/format.ts";

const R = (k: number, n: number, lo: number, hi: number) => ({ k, n, rate: k / n, lo, hi });
const M = (a: number, b: number, c: number) => ({ pipeline: R(a, 100, a / 100 - 0.05, a / 100 + 0.05), plain_clustering: R(b, 100, 0, 1), itemsets: R(c, 100, 0, 1) });
const sample = {
  meta: { preset: "full", B: 100, source: "HPO x", date: "2026-10-28", wall_s: 9540 },
  findings: ["The **pipeline** is calibrated.", "Second."],
  grid_overall: { recall: M(47, 62, 89), fdp: { pipeline: 0.01, plain_clustering: 0.93, itemsets: 0.66 }, mixed: { pipeline: 0.01, plain_clustering: null, itemsets: 0.1 } },
  recovery_by: { noise: { "0.9": M(24, 30, 90), "0.1": M(68, 80, 95), "0.5": M(53, 70, 92) } },
  recovery_by_profile: { "profile size": { "<=8 terms": M(25, 30, 60), ">=21 terms": M(61, 70, 90) } },
  null: { "sim-null": { n: 100, pipeline: R(4, 100, 0.02, 0.1), plain_clustering: R(100, 100, 0.96, 1), itemsets: R(100, 100, 0.96, 1), mean_flagged: { pipeline: 0, plain_clustering: 46.1, itemsets: 264.8 } } },
  hard: { "common-flood": { n_groups: 36, recall: M(58, 92, 94), fdp: { pipeline: 0, plain_clustering: 0.98, itemsets: 0.89 }, mixed: { pipeline: 0, plain_clustering: 0, itemsets: 0.03 }, merged: null },
          "overlapping-diseases": { n_groups: 24, recall: M(38, 50, 83), fdp: { pipeline: 0.04, plain_clustering: 0.96, itemsets: 0.75 }, mixed: { pipeline: 0.29, plain_clustering: 0.01, itemsets: 0.1 }, merged: R(9, 16, 0.34, 0.75) } },
  calibration: { low: { n: 47, top1: R(26, 47, 0.41, 0.69), top5: R(40, 47, 0.7, 0.9) }, medium: { n: 162, top1: R(108, 162, 0.6, 0.74), top5: null }, high: { n: 202, top1: R(168, 202, 0.77, 0.88), top5: R(202, 202, 0.97, 1) } },
  leads: { all: { n_groups: 888, n_recovered: 411, top1_given_recovered: R(304, 411, 0.69, 0.78), top5_given_recovered: R(386, 411, 0.91, 0.96), top10_given_recovered: R(390, 411, 0.93, 0.97), top1_overall: R(304, 888, 0.31, 0.37) } },
  tuning: { rows: [{ name: "hdbscan-eom-ms3", n_trials: 24, n_groups: 36, sig_recovery: 0.75, disc_recovery: 0.89, mean_fdp: 0.056 }, { bad: true }], chosen: { name: "hdbscan-eom-ms3", reason: "highest recovery" } },
  misses: { n: 145, bins: { "q <= 0.10": 22, "q > 0.50": 62, broken: "x" }, median_q: 0.35 },
  sens: { "0.5": { null: { pipeline: R(0, 10, 0, 0.28) }, recall: { pipeline: R(19, 30, 0.46, 0.78) } } },
};

test("asRate validates its input", () => {
  assert.deepEqual(asRate(R(4, 100, 0.02, 0.1)), { k: 4, n: 100, rate: 0.04, lo: 0.02, hi: 0.1 });
  assert.deepEqual(asRate({ k: 0, n: 0, rate: null, lo: null, hi: null }), { k: 0, n: 0, rate: null, lo: null, hi: null });
  for (const bad of [null, undefined, 3, "x", [], {}, { k: "a", n: 1 }]) assert.equal(asRate(bad), null);
});

test("parseBenchmark extracts every section in chart-ready order", () => {
  const v = parseBenchmark(sample)!;
  assert.deepEqual(v.meta, { preset: "full", B: 100, source: "HPO x", date: "2026-10-28", wallMinutes: 159 });
  assert.equal(v.findings.length, 2);
  assert.equal(v.overall!.recall.pipeline!.rate, 0.47);
  assert.equal(v.overall!.fdp.plain, 0.93);
  assert.deepEqual(v.recoveryByNoise.map((r) => r.x), [0.1, 0.5, 0.9]);              // sorted numerically, not as strings
  assert.deepEqual(v.byProfile.map((p) => p.label), ["<=8 terms", ">=21 terms"]);
  assert.equal(v.nulls[0]!.kind, "sim-null");
  assert.equal(v.nulls[0]!.meanFlagged.itemsets, 264.8);
  assert.equal(v.hard.length, 2);
  assert.equal(v.hard[0]!.merged, null);
  assert.equal(v.hard[1]!.merged!.k, 9);
  assert.deepEqual(v.calibration.map((c) => c.band), ["low", "medium", "high"]);
  assert.equal(v.calibration[1]!.top5, null);                                          // malformed/absent -> null, not a crash
  assert.equal(v.leads!.top1!.k, 304);
  assert.equal(v.leads!.recovered, 411);
  assert.equal(v.tuning.chosen, "hdbscan-eom-ms3");
  assert.equal(v.tuning.rows.length, 1);                                               // the junk row is skipped
  assert.deepEqual(v.misses!.bins, [{ label: "q <= 0.10", count: 22 }, { label: "q > 0.50", count: 62 }]);
  assert.equal(v.sens[0]!.scale, "0.5");
});

test("a missing or malformed file degrades gracefully", () => {
  assert.equal(parseBenchmark(null), null);
  assert.equal(parseBenchmark("x"), null);
  assert.equal(parseBenchmark([]), null);
  const empty = parseBenchmark({})!;
  assert.equal(empty.overall, null);
  assert.deepEqual([empty.recoveryByNoise, empty.nulls, empty.hard, empty.calibration, empty.sens], [[], [], [], [], []]);
  assert.equal(empty.leads, null);
  assert.equal(empty.meta.preset, "unknown");
  const partial = parseBenchmark({ null: "nope", hard: 5, recovery_by: { noise: { abc: M(1, 2, 3) } } })!;
  assert.deepEqual([partial.nulls, partial.hard, partial.recoveryByNoise], [[], [], []]);   // non-numeric noise key dropped
});

test("formatRate", () => {
  assert.equal(formatRate(R(47, 100, 0.44, 0.5)), "47% [44%-50%]");
  assert.equal(formatRate({ k: 0, n: 0, rate: null, lo: null, hi: null }), "n/a");
  assert.equal(formatRate(null), "n/a");
  assert.equal(formatRate({ k: 1, n: 2, rate: 0.5, lo: null, hi: null }), "50%");
});

test("splitBold renders **bold** markers without HTML injection", () => {
  assert.deepEqual(splitBold("a **b** c"), [{ text: "a ", bold: false }, { text: "b", bold: true }, { text: " c", bold: false }]);
  assert.deepEqual(splitBold("plain"), [{ text: "plain", bold: false }]);
  assert.deepEqual(splitBold(""), []);
  assert.equal(splitBold("<b>x</b> **y**").map((s) => s.text).join(""), "<b>x</b> y");          // tags stay inert text
});

test("plantedOutcome tells the three fates apart, and tolerates the older data shape", () => {
  assert.equal(plantedOutcome({ recovered: true, status: "recovered", matched_cluster: "C01" }).cluster, "C01");
  const near = plantedOutcome({ recovered: false, status: "found_not_significant", found_as_cluster: "C04", found_q_value: 0.1062 });
  assert.equal(near.tone, "warning");
  assert.match(near.detail, /q = 0\.106/);
  assert.equal(near.cluster, "C04");
  assert.equal(plantedOutcome({ recovered: false, status: "not_found" }).label, "Not found");
  assert.equal(plantedOutcome({ recovered: true }).label, "Recovered");                              // no status field (older export)
  assert.equal(plantedOutcome({ recovered: false }).label, "Not found");
});
