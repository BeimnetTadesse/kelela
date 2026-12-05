"""Survivor session endpoints.

M1: only DELETE exists (used by Leave this page quickly). A session is created lazily in
M6, only when she acts (consent), so merely browsing creates nothing server-side.
"""
from fastapi import APIRouter, Depends, Response

from app.core.cookies import SURVIVOR_COOKIE
from app.core.deps import require_client_header

router = APIRouter(prefix="/api/v1/session", tags=["session"])


@router.delete("", status_code=204, dependencies=[Depends(require_client_header)])
def end_session(response: Response) -> Response:
    """Idempotent: expire the survivor cookie (safe to call with no session)."""
    response.delete_cookie(SURVIVOR_COOKIE, path="/", httponly=True, samesite="strict")
    response.status_code = 204
    return response
