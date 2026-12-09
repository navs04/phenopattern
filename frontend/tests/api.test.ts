import test from "node:test";
import assert from "node:assert/strict";
import { ApiError, buildQuery, createApi, messageFromDetail } from "../src/lib/api.ts";

type Call = { url: string; init: RequestInit };
function fakeFetch(responder: (url: string, init: RequestInit) => Response | Promise<Response>) {
  const calls: Call[] = [];
  const impl = (async (input: RequestInfo | URL, init: RequestInit = {}) => {
    calls.push({ url: String(input), init });
    return responder(String(input), init);
  }) as typeof fetch;
  return { impl, calls };
}
const json = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", ...headers } });

test("buildQuery drops empty values and encodes the rest", () => {
  assert.equal(buildQuery({}), "");
  assert.equal(buildQuery({ a: undefined, b: null, c: "" }), "");
  assert.equal(buildQuery({ q: "focal seizure", limit: 10, significant_only: true, min_size: 0 }), "?q=focal+seizure&limit=10&significant_only=true&min_size=0");
  assert.equal(buildQuery({ q: "a&b=c" }), "?q=a%26b%3Dc");
});

test("messageFromDetail understands FastAPI error shapes", () => {
  assert.equal(messageFromDetail("Cluster not found", "x"), "Cluster not found");
  assert.equal(messageFromDetail([{ msg: "bad id" }, { msg: "too many" }], "x"), "bad id; too many");
  assert.equal(messageFromDetail({ message: "Some terms cannot be used", unknown: ["HP:1"] }, "x"), "Some terms cannot be used");
  assert.equal(messageFromDetail(null, "fallback"), "fallback");
  assert.equal(messageFromDetail([], "fallback"), "fallback");
});

test("clusters() builds the URL from filters and returns parsed JSON", async () => {
  const { impl, calls } = fakeFetch(() => json({ total: 0, limit: 50, offset: 0, items: [] }));
  const api = createApi({ baseUrl: "http://api.test/", fetchImpl: impl });
  const out = await api.clusters({ significant_only: true, q: "cleft", limit: 20 });
  assert.equal(out.total, 0);
  assert.equal(calls[0]!.url, "http://api.test/clusters?significant_only=true&q=cleft&limit=20");   // trailing slash trimmed
});

test("cluster id is URL-encoded", async () => {
  const { impl, calls } = fakeFetch(() => json({}));
  await createApi({ baseUrl: "http://x", fetchImpl: impl }).cluster("C01/../x");
  assert.equal(calls[0]!.url, "http://x/clusters/C01%2F..%2Fx");
});

test("match() POSTs JSON and sends the symptom list in the body, never in the URL", async () => {
  const { impl, calls } = fakeFetch(() => json({ query_terms: [], results: [], message: null, stored: false, disclaimer: "d" }));
  await createApi({ baseUrl: "http://x", fetchImpl: impl }).match({ hpo_terms: ["HP:0001250"], top: 3 });
  const c = calls[0]!;
  assert.equal(c.url, "http://x/match");
  assert.equal(c.init.method, "POST");
  assert.deepEqual(JSON.parse(String(c.init.body)), { hpo_terms: ["HP:0001250"], top: 3 });
  assert.equal((c.init.headers as Record<string, string>)["Content-Type"], "application/json");
});

test("HTTP errors become ApiError with the server's message", async () => {
  const api = createApi({ baseUrl: "http://x", fetchImpl: fakeFetch(() => json({ detail: "Cluster not found" }, 404)).impl });
  await assert.rejects(api.cluster("C99"), (e: unknown) => e instanceof ApiError && e.status === 404 && e.message === "Cluster not found" && e.kind === "http");
});

test("validation errors (422 with a list) are summarised", async () => {
  const api = createApi({ baseUrl: "http://x", fetchImpl: fakeFetch(() => json({ detail: [{ msg: "not a valid HPO id" }] }, 422)).impl });
  await assert.rejects(api.match({ hpo_terms: ["x"] }), (e: unknown) => e instanceof ApiError && e.status === 422 && /valid HPO id/.test(e.message));
});

test("429 carries Retry-After in milliseconds", async () => {
  const api = createApi({ baseUrl: "http://x", fetchImpl: fakeFetch(() => json({ detail: "Too many requests." }, 429, { "retry-after": "7" })).impl });
  await assert.rejects(api.graph(), (e: unknown) => e instanceof ApiError && e.status === 429 && e.retryAfterMs === 7000);
});

test("a non-JSON error body still yields a useful ApiError", async () => {
  const api = createApi({ baseUrl: "http://x", fetchImpl: fakeFetch(() => new Response("<html>bad gateway</html>", { status: 502 })).impl });
  await assert.rejects(api.health(), (e: unknown) => e instanceof ApiError && e.status === 502 && /502/.test(e.message));
});

test("network failure is status 0 / kind network", async () => {
  const api = createApi({ baseUrl: "http://x", fetchImpl: (async () => { throw new TypeError("fetch failed"); }) as typeof fetch });
  await assert.rejects(api.health(), (e: unknown) => e instanceof ApiError && e.status === 0 && e.kind === "network");
});

test("a slow server times out as status 0 / kind timeout", async () => {
  const slow = ((_: RequestInfo | URL, init?: RequestInit) =>
    new Promise((_res, rej) => init?.signal?.addEventListener("abort", () => rej(new DOMException("aborted", "AbortError"))))) as typeof fetch;
  const api = createApi({ baseUrl: "http://x", fetchImpl: slow, timeoutMs: 20 });
  await assert.rejects(api.health(), (e: unknown) => e instanceof ApiError && e.status === 0 && e.kind === "timeout");
});

test("caller cancellation is passed through, not reported as a network error", async () => {
  const hang = ((_: RequestInfo | URL, init?: RequestInit) =>
    new Promise((_res, rej) => init?.signal?.addEventListener("abort", () => rej(new DOMException("aborted", "AbortError"))))) as typeof fetch;
  const api = createApi({ baseUrl: "http://x", fetchImpl: hang, timeoutMs: 5000 });
  const ctrl = new AbortController();
  const p = api.searchTerms("seiz", 10, ctrl.signal);
  ctrl.abort();
  await assert.rejects(p, (e: unknown) => !(e instanceof ApiError) && e instanceof Error && e.name === "AbortError");
});

test("plotUrl encodes the name and uses the API base", () => {
  assert.equal(createApi({ baseUrl: "http://x/" }).plotUrl("null fdr.png"), "http://x/benchmark/plots/null%20fdr.png");
});
