from fastapi import Header, HTTPException

from app.core.cookies import CLIENT_HEADER


def require_client_header(x_kelela_client: str | None = Header(default=None, alias=CLIENT_HEADER)) -> None:
    """CSRF defence in depth for state-changing survivor endpoints."""
    if x_kelela_client != "1":
        # Generic, non-sensitive error (FR-56).
        raise HTTPException(status_code=403, detail={"code": "forbidden", "message": "Request not allowed."})
