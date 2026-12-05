"""In-memory rate limit (D7): no IP address is ever stored on disk or logged.

Keys are a salted hash of the client address using a random per-process salt, kept only in
memory and discarded on restart. Cannot be linked back to a person after the process ends.
"""
import hashlib
import os
import time
from collections import defaultdict, deque

_SALT = os.urandom(16)
_hits: dict[str, deque] = defaultdict(deque)


def _key(addr: str) -> str:
    return hashlib.sha256(_SALT + addr.encode()).hexdigest()[:20]


def allow(addr: str, limit: int = 20, window: float = 60.0, now: float | None = None) -> bool:
    now = time.monotonic() if now is None else now
    q = _hits[_key(addr)]
    while q and now - q[0] > window:
        q.popleft()
    if len(q) >= limit:
        return False
    q.append(now)
    return True


def reset() -> None:
    _hits.clear()
