/**
 * Typed client for the PhenoPattern API. Framework-free on purpose (and tested with a fake fetch).
 *
 * Errors are always ApiError:
 *   status 0    -> the server could not be reached, or the request timed out (a free-tier host may be asleep)
 *   status 4xx  -> the request was wrong (detail explains how)
 *   status 5xx  -> the server failed
 */
import type {
  BenchmarkResponse, ClusterDetail, ClusterList, ClusterQuery, Graph, Health, MatchRequest, MatchResponse, Summary, TermHit,
} from "./types";

export const DEFAULT_API_URL = "http://127.0.0.1:8000";

export class ApiError extends Error {
  readonly status: number;
  readonly detail: unknown;
  readonly retryAfterMs: number | null;
  readonly kind: "network" | "timeout" | "http";

  constructor(status: number, message: string, kind: "network" | "timeout" | "http", detail: unknown = null, retryAfterMs: number | null = null) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.kind = kind;
    this.detail = detail;
    this.retryAfterMs = retryAfterMs;
  }
}

/** FastAPI errors: {detail: "text"} | {detail: {message, ...}} | {detail: [{loc, msg, type}, ...]} */
export function messageFromDetail(detail: unknown, fallback: string): string {
  if (typeof detail === "string" && detail) return detail;
  if (Array.isArray(detail)) {
    const parts = detail
      .map((d) => (d && typeof d === "object" && "msg" in d ? String((d as { msg: unknown }).msg) : ""))
      .filter(Boolean);
    if (parts.length) return parts.join("; ");
  }
  if (detail && typeof detail === "object" && "message" in detail) {
    const m = (detail as { message: unknown }).message;
    if (typeof m === "string" && m) return m;
  }
  return fallback;
}

export function buildQuery(params: Record<string, string | number | boolean | undefined | null>): string {
  const sp = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === "") continue;
    sp.set(key, String(value));
  }
  const s = sp.toString();
  return s ? `?${s}` : "";
}

export interface ApiOptions {
  baseUrl: string;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
}

export function createApi({ baseUrl, fetchImpl, timeoutMs = 25_000 }: ApiOptions) {
  const base = baseUrl.replace(/\/+$/, "");
  const doFetch: typeof fetch = fetchImpl ?? ((input, init) => fetch(input, init));

  async function request<T>(path: string, init: RequestInit = {}, signal?: AbortSignal): Promise<T> {
    const ctrl = new AbortController();
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      ctrl.abort();
    }, timeoutMs);
    const onAbort = () => ctrl.abort();
    if (signal) {
      if (signal.aborted) ctrl.abort();
      else signal.addEventListener("abort", onAbort, { once: true });
    }
    let res: Response;
    try {
      res = await doFetch(`${base}${path}`, { ...init, signal: ctrl.signal, headers: { Accept: "application/json", ...(init.headers ?? {}) } });
    } catch (err) {
      if (timedOut) throw new ApiError(0, "The server took too long to respond.", "timeout");
      if (signal?.aborted) throw err; // cancelled by the caller (e.g. a newer search): not an error to report
      throw new ApiError(0, "Could not reach the server.", "network");
    } finally {
      clearTimeout(timer);
      signal?.removeEventListener("abort", onAbort);
    }
    if (!res.ok) {
      let detail: unknown = null;
      try {
        detail = ((await res.json()) as { detail?: unknown }).detail ?? null;
      } catch {
        /* body was not JSON */
      }
      const ra = Number(res.headers.get("retry-after"));
      throw new ApiError(res.status, messageFromDetail(detail, `Request failed (${res.status}).`), "http", detail,
        Number.isFinite(ra) && ra > 0 ? ra * 1000 : null);
    }
    try {
      return (await res.json()) as T;
    } catch {
      throw new ApiError(res.status, "The server sent an unreadable response.", "http");
    }
  }

  return {
    baseUrl: base,
    health: (signal?: AbortSignal) => request<Health>("/health", {}, signal),
    summary: (signal?: AbortSignal) => request<Summary>("/summary", {}, signal),
    clusters: (q: ClusterQuery = {}, signal?: AbortSignal) =>
      request<ClusterList>(`/clusters${buildQuery({ ...q })}`, {}, signal),
    cluster: (id: string, signal?: AbortSignal) => request<ClusterDetail>(`/clusters/${encodeURIComponent(id)}`, {}, signal),
    graph: (signal?: AbortSignal) => request<Graph>("/graph", {}, signal),
    searchTerms: (q: string, limit = 10, signal?: AbortSignal) =>
      request<TermHit[]>(`/terms/search${buildQuery({ q, limit })}`, {}, signal),
    match: (body: MatchRequest, signal?: AbortSignal) =>
      request<MatchResponse>("/match", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }, signal),
    benchmark: (signal?: AbortSignal) => request<BenchmarkResponse>("/benchmark", {}, signal),
    plotUrl: (name: string) => `${base}/benchmark/plots/${encodeURIComponent(name)}`,
  };
}

export type Api = ReturnType<typeof createApi>;

/** The shared instance. NEXT_PUBLIC_API_URL is inlined into the browser bundle at build time. */
export const api: Api = createApi({ baseUrl: process.env.NEXT_PUBLIC_API_URL || DEFAULT_API_URL });
