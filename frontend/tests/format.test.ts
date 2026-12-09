import test from "node:test";
import assert from "node:assert/strict";
import {
  evidenceBullets, formatCount, formatLift, formatP, formatPercent, formatQ, formatSd, formatShare,
  headlineFromBenchmark, matchStrength, significanceLabel,
} from "../src/lib/format.ts";
import type { ClusterDetail } from "../src/lib/types.ts";

test("number formatting", () => {
  assert.equal(formatCount(1234567), "1,234,567");
  assert.equal(formatPercent(0.4721, 1), "47.2%");
  assert.equal(formatQ(0.0125), "0.013");
  assert.equal(formatQ(0.0004), "< 0.001");
  assert.equal(formatQ(NaN), "n/a");
  assert.equal(formatLift(5.818), "5.8×");
  assert.equal(formatLift(42.4), "42×");
  assert.equal(formatLift(null), "n/a");
  assert.equal(formatSd(8.025), "8.0 SD");
});

test("shares keep precision for small values", () => {
  assert.equal(formatShare(0), "0%");
  assert.equal(formatShare(0.0004), "< 0.1%");
  assert.equal(formatShare(0.0123), "1.2%");
  assert.equal(formatShare(0.456), "46%");
});

test("p-values at the floor say 'at most' instead of a false-precise number", () => {
  assert.equal(formatP(0.000521, 0.000521), "≤ 0.0005");
  assert.equal(formatP(0.0077, 0.0002), "0.0077");
  assert.equal(formatP(0.0304, 0.0002), "0.030");
  assert.equal(formatP(0.00001), "< 0.0001");
});

test("significance labels distinguish significant, near miss and chance-level", () => {
  assert.equal(significanceLabel(true, 0.0125).label, "Significant");
  assert.equal(significanceLabel(false, 0.1062).label, "Near miss");
  assert.equal(significanceLabel(false, 0.2).label, "Near miss");
  assert.equal(significanceLabel(false, 0.5).label, "Not significant");
});

test("match strength never claims diagnostic confidence", () => {
  for (const c of ["low", "medium", "high"] as const) {
    const m = matchStrength(c);
    assert.match(m.label, /match/i);
    assert.doesNotMatch(m.label + m.description, /diagnos|confiden|likely have/i);
  }
});

const base: Pick<ClusterDetail, "n_patients" | "significant" | "stats" | "consensus_terms"> = {
  n_patients: 8, significant: true,
  stats: { score: 345, p_value: 0.0005, q_value: 0.0125, p_value_floor: 0.0002, effect_size_z: 18.7, lift: 4.1, null_mean: 80, null_sd: 14, null_comparable_n: 5000, low_null_support: false },
  consensus_terms: [
    { id: "HP:1", name: "Cleft palate", count: 8, prevalence_in_cluster: 1, prevalence_background: 0.004, lift: 250, most_specific: true, descriptive_enrichment_p: 1e-9 },
    { id: "HP:2", name: "Abnormality of the face", count: 8, prevalence_in_cluster: 1, prevalence_background: 0.06, lift: 16, most_specific: false, descriptive_enrichment_p: 1e-6 },
  ],
};

test("evidence bullets for a significant cluster", () => {
  const b = evidenceBullets(base);
  assert.match(b[0]!, /8 simulated patients.*at least 5/);
  assert.ok(b.some((x) => /Cleft palate appears in 100% .* 0\.4% .*250× /.test(x)), b.join("\n"));   // uses the most SPECIFIC term
  assert.ok(b.some((x) => /18\.7 standard deviations/.test(x)));
  assert.ok(b.some((x) => /0\.013, below the 0\.05/.test(x)));
  assert.ok(!b.some((x) => /near miss|could plausibly be chance/i.test(x)));
});

test("evidence bullets for a near miss are honest about uncertainty", () => {
  const b = evidenceBullets({ ...base, significant: false, stats: { ...base.stats, q_value: 0.1062, low_null_support: true } });
  assert.ok(b.some((x) => /above the 0\.05 threshold.*chance/.test(x)));
  assert.ok(b.some((x) => /near miss/.test(x)));
  assert.ok(b.some((x) => /coarse/.test(x)));
});

test("evidence bullets cope with missing effect size and no terms", () => {
  const b = evidenceBullets({ ...base, consensus_terms: [], stats: { ...base.stats, effect_size_z: null } });
  assert.equal(b.length, 2);
});

const bench = {
  meta: { preset: "full" },
  null: { "sim-null": { n: 100, pipeline: { k: 4, n: 100, rate: 0.04 } }, "swap-null": { n: 50, pipeline: { k: 3, n: 50, rate: 0.06 } } },
  grid_overall: { recall: { pipeline: { rate: 0.47 }, plain_clustering: { rate: 0.62 } }, fdp: { pipeline: 0.01 } },
};

test("benchmark headline pools the null datasets and reads recall/FDP", () => {
  const h = headlineFromBenchmark(bench)!;
  assert.equal(h.preset, "full");
  assert.equal(h.nullDatasets, 150);
  assert.ok(Math.abs(h.nullRate - 7 / 150) < 1e-12);
  assert.equal(h.recall, 0.47);
  assert.equal(h.plainRecall, 0.62);
  assert.equal(h.fdp, 0.01);
});

test("benchmark headline returns null instead of crashing on unexpected shapes", () => {
  for (const bad of [null, undefined, 5, "x", [], {}, { null: {}, grid_overall: {} }, { ...bench, grid_overall: { recall: {}, fdp: {} } }])
    assert.equal(headlineFromBenchmark(bad), null);
});
