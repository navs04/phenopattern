"""Small in-memory sliding-window rate limiter (no extra dependency).

Per key (client IP) it remembers the timestamps of recent requests. A request is allowed if
fewer than `limit` happened in the last `window_s` seconds. Memory is bounded: when more than
`max_keys` clients are tracked, expired ones are dropped, then the least recently active.

Limits of this design (stated, not hidden): the state lives in ONE process, so it resets on
restart and is not shared if you run several workers (fine for a single free-tier instance).
"""
from __future__ import annotations

import math
import ipaddress
import threading
import time
from collections import OrderedDict, deque
from typing import Callable, Mapping


class RateLimiter:
    def __init__(self, limit: int, window_s: float = 60.0, max_keys: int = 10_000,
                 clock: Callable[[], float] = time.monotonic) -> None:
        if limit < 1 or window_s <= 0 or max_keys < 1:
            raise ValueError("limit, window_s and max_keys must be positive")
        self.limit, self.window_s, self.max_keys, self._clock = limit, window_s, max_keys, clock
        self._hits: OrderedDict[str, deque[float]] = OrderedDict()   # LRU order: oldest activity first
        self._lock = threading.Lock()

    def check(self, key: str) -> tuple[bool, int]:
        """Record a request attempt. Returns (allowed, retry_after_seconds)."""
        now = self._clock()
        with self._lock:
            q = self._hits.get(key)
            if q is None:
                q = self._hits[key] = deque()
            else:
                self._hits.move_to_end(key)
            while q and q[0] <= now - self.window_s:
                q.popleft()
            if len(q) >= self.limit:
                return False, max(1, math.ceil(q[0] + self.window_s - now))
            q.append(now)
            if len(self._hits) > self.max_keys:
                self._evict(now)
            return True, 0

    def _evict(self, now: float) -> None:
        for k in [k for k, q in self._hits.items() if not q or q[-1] <= now - self.window_s]:
            del self._hits[k]
        while len(self._hits) > self.max_keys:
            self._hits.popitem(last=False)

    def __len__(self) -> int:
        return len(self._hits)


def client_ip(headers: Mapping[str, str], client_host: str | None, trust_proxy: bool,
              trusted_proxy_hops: int = 1) -> str:
    """Key used for rate limiting.

    When enabled, select a configured hop counted from the RIGHT. Proxies append the
    connecting visitor address to X-Forwarded-For; taking the leftmost entry trusts spoofable
    caller input. Render appends the visitor address, so its safe setting is hop 1.
    """
    if trust_proxy:
        xff = headers.get("x-forwarded-for", "")
        entries = [item.strip() for item in xff.split(",")]
        if 1 <= trusted_proxy_hops <= len(entries):
            candidate = entries[-trusted_proxy_hops]
            try:
                return str(ipaddress.ip_address(candidate))
            except ValueError:
                pass
    return (client_host or "unknown")[:64]
