/**
 * Retry policy for TanStack Query. Free-tier hosts sleep, so "cannot reach the server" must be retried
 * patiently (with backoff), while a 404 or a 422 must fail immediately: retrying cannot fix them.
 */
export const MAX_RETRIES = 6;

function statusOf(error: unknown): number | null {
  if (error && typeof error === "object" && "status" in error) {
    const s = (error as { status: unknown }).status;
    if (typeof s === "number") return s;
  }
  return null;
}

export function isRetryableStatus(status: number): boolean {
  return status === 0 || status === 408 || status === 429 || status >= 500;
}

export function shouldRetry(failureCount: number, error: unknown): boolean {
  if (failureCount >= MAX_RETRIES) return false;
  const status = statusOf(error);
  return status !== null && isRetryableStatus(status);
}

/** Exponential backoff: 1s, 2s, 4s, 8s, 8s, 8s. Honours Retry-After when the server sent one. */
export function retryDelay(attempt: number, error?: unknown): number {
  if (error && typeof error === "object" && "retryAfterMs" in error) {
    const ra = (error as { retryAfterMs: unknown }).retryAfterMs;
    if (typeof ra === "number" && ra > 0) return Math.min(ra, 30_000);
  }
  return Math.min(1000 * 2 ** attempt, 8000);
}
