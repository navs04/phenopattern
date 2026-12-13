import test from "node:test";
import assert from "node:assert/strict";
import { MAX_TERMS, addTerm, canAdd, canSubmit, filterHits, moveActive, removeTerm, type PickedTerm } from "../src/lib/picker.ts";

const t = (i: number): PickedTerm => ({ id: `HP:${String(i).padStart(7, "0")}`, name: `Term ${i}` });

test("adding appends, never mutates, and ignores duplicates", () => {
  const a: PickedTerm[] = [];
  const b = addTerm(a, t(1));
  assert.deepEqual(a, []);
  assert.deepEqual(b.map((x) => x.id), ["HP:0000001"]);
  assert.equal(addTerm(b, t(1)), b);                         // same array back: nothing changed
  assert.equal(addTerm(b, { id: "HP:0000001", name: "other name" }).length, 1);
});

test("the list is capped at the API limit of 20", () => {
  let sel: PickedTerm[] = [];
  for (let i = 1; i <= 25; i++) sel = addTerm(sel, t(i));
  assert.equal(sel.length, MAX_TERMS);
  assert.equal(canAdd(sel, t(99)), false);
  assert.equal(canAdd(sel.slice(0, 19), t(99)), true);
});

test("removing is by id and leaves others in order", () => {
  const sel = [t(1), t(2), t(3)];
  assert.deepEqual(removeTerm(sel, "HP:0000002").map((x) => x.id), ["HP:0000001", "HP:0000003"]);
  assert.deepEqual(removeTerm(sel, "HP:9999999"), sel);
});

test("suggestions that are already chosen are hidden", () => {
  const hits = [{ id: "HP:0000001", name: "a" }, { id: "HP:0000002", name: "b" }];
  assert.deepEqual(filterHits(hits, [t(1)]).map((h) => h.id), ["HP:0000002"]);
  assert.deepEqual(filterHits([], [t(1)]), []);
});

test("keyboard navigation wraps and handles an empty list", () => {
  assert.equal(moveActive(-1, 3, "ArrowDown"), 0);
  assert.equal(moveActive(0, 3, "ArrowDown"), 1);
  assert.equal(moveActive(2, 3, "ArrowDown"), 0);            // wraps
  assert.equal(moveActive(-1, 3, "ArrowUp"), 2);
  assert.equal(moveActive(0, 3, "ArrowUp"), 2);              // wraps
  assert.equal(moveActive(1, 3, "ArrowUp"), 0);
  assert.equal(moveActive(1, 3, "Home"), 0);
  assert.equal(moveActive(1, 3, "End"), 2);
  for (const k of ["ArrowDown", "ArrowUp", "Home", "End"] as const) assert.equal(moveActive(0, 0, k), -1);
});

test("submitting needs at least one term", () => {
  assert.equal(canSubmit([]), false);
  assert.equal(canSubmit([t(1)]), true);
});
