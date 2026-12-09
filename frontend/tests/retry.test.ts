import test from "node:test";
import assert from "node:assert/strict";
import { MAX_RETRIES, retryDelay, shouldRetry } from "../src/lib/retry.ts";

test("network failures, timeouts, 5xx and 429 are retried", () => {
  for (const status of [0, 408, 429, 500, 502, 503]) assert.equal(shouldRetry(0, { status }), true, String(status));
});

test("client errors are never retried (retrying cannot fix them)", () => {
  for (const status of [400, 403, 404, 413, 422]) assert.equal(shouldRetry(0, { status }), false, String(status));
});

test("unknown errors are not retried, and retries are capped", () => {
  assert.equal(shouldRetry(0, new Error("boom")), false);
  assert.equal(shouldRetry(0, null), false);
  assert.equal(shouldRetry(MAX_RETRIES - 1, { status: 0 }), true);
  assert.equal(shouldRetry(MAX_RETRIES, { status: 0 }), false);
});

test("backoff doubles and is capped at 8 s", () => {
  assert.deepEqual([0, 1, 2, 3, 4, 5].map((a) => retryDelay(a)), [1000, 2000, 4000, 8000, 8000, 8000]);
});

test("Retry-After from the server wins, within a sane cap", () => {
  assert.equal(retryDelay(0, { retryAfterMs: 5000 }), 5000);
  assert.equal(retryDelay(0, { retryAfterMs: 999_000 }), 30_000);
  assert.equal(retryDelay(2, { retryAfterMs: null }), 4000);
});

test("the total patience covers a free-tier cold start (about a minute)", () => {
  const total = Array.from({ length: MAX_RETRIES }, (_, a) => retryDelay(a)).reduce((x, y) => x + y, 0);
  assert.ok(total >= 30_000, `only waits ${total} ms in backoff`);
});
