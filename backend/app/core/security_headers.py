"""Security headers for every API response (NFR-06, NFR-17, FR-29).

- no-store: sensitive responses must never be cached by the browser or a proxy.
- no-referrer: never leak the page we came from.
- Permissions-Policy: geolocation etc. disabled (KELELA never asks for location).
- Strict CSP for the JSON API. Swagger UI (/api/docs) needs scripts, so it is skipped.
- When this service also serves the website, its pages get the same headers as the Caddy proxy sends: they need the
  microphone (voice questions) and location (nearby help), so the API-only restrictions are not applied to them.
"""
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.requests import Request
from starlette.types import ASGIApp

DOC_PATHS = ("/api/docs", "/api/openapi.json")

HEADERS = {
    "Cache-Control": "no-store",
    "Pragma": "no-cache",
    "Referrer-Policy": "no-referrer",
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Permissions-Policy": "geolocation=(), camera=(), microphone=(), payment=()",
}
API_CSP = "default-src 'none'; frame-ancestors 'none'"


class SecurityHeadersMiddleware(BaseHTTPMiddleware):
    def __init__(self, app: ASGIApp, website: bool = False) -> None:
        super().__init__(app)
        self.website = website

    async def dispatch(self, request: Request, call_next):
        response = await call_next(request)
        path = request.url.path
        page = self.website and not (path == "/api" or path.startswith("/api/"))
        for k, v in HEADERS.items():
            if page and k == "Permissions-Policy":
                continue
            if k in ("Cache-Control", "Pragma"):
                continue
            response.headers[k] = v
        # Sensitive by default. A route may opt in to caching by setting Cache-Control itself
        # (only the public, non-sensitive emergency list does).
        if "cache-control" not in response.headers:
            response.headers["Cache-Control"] = "no-store"
            response.headers["Pragma"] = "no-cache"
        if page:
            response.headers["Strict-Transport-Security"] = "max-age=31536000"
        elif not path.startswith(DOC_PATHS):
            response.headers["Content-Security-Policy"] = API_CSP
        return response
