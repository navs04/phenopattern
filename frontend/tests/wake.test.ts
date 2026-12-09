import test from "node:test";
import assert from "node:assert/strict";
import { SLOW_AFTER_MS, wakeMessage, wakeState } from "../src/lib/wake.ts";

test("fast responses never show the banner", () => {
  assert.equal(wakeState("pending", 0), "idle");
  assert.equal(wakeState("pending", SLOW_AFTER_MS - 1), "idle");
  assert.equal(wakeMessage("idle", 100), null);
});

test("a slow health check means the server is waking", () => {
  assert.equal(wakeState("pending", SLOW_AFTER_MS), "waking");
  assert.match(wakeMessage("waking", 4000)!.title, /Waking up/);
});

test("the message reassures longer waits instead of hiding them", () => {
  assert.doesNotMatch(wakeMessage("waking", 5000)!.body, /\d+s/);
  assert.match(wakeMessage("waking", 25_000)!.body, /25s/);
});

test("success hides the banner; error reports failure", () => {
  assert.equal(wakeState("success", 90_000), "ready");
  assert.equal(wakeMessage("ready", 90_000), null);
  assert.equal(wakeState("error", 0), "failed");
  assert.match(wakeMessage("failed", 0)!.title, /Can't reach/);
});
