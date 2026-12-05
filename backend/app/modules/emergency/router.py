"""GET /api/v1/emergency: read-only, public, non-sensitive, cacheable (SRS section 8).

The static emergency page does NOT call this (it must work with the API down); it reads a
pre-exported file. This endpoint exists for the main app and for admins, and returns the
identical payload.
"""
from fastapi import APIRouter, Depends, Response
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.modules.emergency.service import build_payload

router = APIRouter(prefix="/api/v1/emergency", tags=["emergency"])


@router.get("")
def get_emergency(response: Response, db: Session = Depends(get_db)) -> dict:
    response.headers["Cache-Control"] = "public, max-age=60"
    return build_payload(db)
