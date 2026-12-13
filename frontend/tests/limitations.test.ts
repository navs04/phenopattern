import test from "node:test";
import assert from "node:assert/strict";
import { LIMITATIONS } from "../src/lib/limitations.ts";

test("the key admissions can never be dropped silently", () => {
  const text = LIMITATIONS.map((l) => `${l.title} ${l.body}`).join(" ").toLowerCase();
  for (const phrase of ["simulated", "circular", "optimistic", "correlations between common symptoms", "merge", "heuristic", "few annotated terms", "wide"]) {
    assert.ok(text.includes(phrase), `missing: ${phrase}`);
  }
});

test("every limitation has a title and a body", () => {
  assert.ok(LIMITATIONS.length >= 8);
  for (const l of LIMITATIONS) assert.ok(l.title.length > 3 && l.body.length > 30);
});
