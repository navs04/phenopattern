import test from "node:test";
import assert from "node:assert/strict";
import { PRESETS, binomialTail, describeSurprise, evaluateToy, expectedCooccurrence, lift, maxCooccurrence } from "../src/lib/toy-null.ts";

test("expected co-occurrence is n * pA * pB", () => {
  assert.equal(expectedCooccurrence(1000, 0.2, 0.18), 36);
  assert.equal(lift(72, 36), 2);
  assert.equal(lift(5, 0), null);
});

test("binomial tail matches exact textbook values", () => {
  assert.ok(Math.abs(binomialTail(4, 0.5, 2) - 11 / 16) < 1e-12);      // P(X >= 2), X ~ Bin(4, .5)
  assert.ok(Math.abs(binomialTail(10, 0.3, 1) - (1 - 0.7 ** 10)) < 1e-12);
  assert.ok(Math.abs(binomialTail(3, 0.5, 3) - 0.125) < 1e-12);
});

test("binomial tail edge cases and monotonicity", () => {
  assert.equal(binomialTail(100, 0.1, 0), 1);
  assert.equal(binomialTail(100, 0.1, 101), 0);
  assert.equal(binomialTail(100, 0, 1), 0);
  assert.equal(binomialTail(100, 1, 100), 1);
  let prev = 1;
  for (let k = 0; k <= 60; k++) { const t = binomialTail(500, 0.05, k); assert.ok(t <= prev + 1e-15); prev = t; }
});

test("no underflow for large n and large p", () => {
  // Bin(5000, .25): mean 1250, sd 30.6. P(X >= 1280) is about 0.17 by the normal approximation (z = 0.96, continuity-corrected).
  const t = binomialTail(5000, 0.25, 1280);
  assert.ok(Math.abs(t - 0.17) < 0.03, String(t));
  assert.ok(binomialTail(5000, 0.25, 1250) > 0.45 && binomialTail(5000, 0.25, 1250) < 0.55);   // the mean is the median, roughly
});

test("the two presets teach the intended lesson", () => {
  const [common, rare] = PRESETS.map((p) => evaluateToy(p.input));
  assert.equal(common!.expected, 36);
  assert.equal(common!.surprise.level, "ordinary");
  assert.ok(common!.tail > 0.05);
  assert.equal(rare!.surprise.level, "very-unusual");
  assert.ok(rare!.tail < 1e-6 && rare!.lift! > 20);
});

test("observed is clamped to what is possible", () => {
  assert.equal(maxCooccurrence(1000, 0.01, 0.5), 10);                  // cannot exceed the rarer symptom's carriers
  assert.equal(evaluateToy({ n: 1000, prevalenceA: 0.01, prevalenceB: 0.5, observed: 400 }).maxObserved, 10);
  assert.equal(evaluateToy({ n: 1000, prevalenceA: 0.2, prevalenceB: 0.2, observed: -5 }).tail, 1);
});

test("the reading mentions multiple comparisons in the middle band", () => {
  assert.equal(describeSurprise(0.5).level, "ordinary");
  assert.match(describeSurprise(0.01).text, /thousands of symptom pairs/);
  assert.equal(describeSurprise(1e-9).level, "very-unusual");
});

import { describeTail } from "../src/lib/toy-null.ts";
test("describeTail is readable at both ends", () => {
  assert.equal(describeTail(0.39), "about 39% of the time");
  assert.equal(describeTail(0.0534), "about 5.3% of the time");
  assert.equal(describeTail(2.91e-10), "about 1 time in 3,436,426,117");
  assert.equal(describeTail(0), "essentially never");
  assert.equal(describeTail(1e-15), "essentially never");
});
