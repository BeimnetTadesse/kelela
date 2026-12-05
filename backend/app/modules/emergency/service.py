"""Emergency content rules (FR-26..FR-31).

The same rule is applied in three places so it cannot drift:
  1. here (Python), when building the payload;
  2. the DB check constraints (a verified row must be complete);
  3. the static emergency page (TypeScript), which re-checks expiry by date in the browser
     so a stale file can never keep showing an expired number.
"""
from datetime import date

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import settings
from app.db.models import EmergencyFacility, EmergencyNumber, Region

SCHEMA_VERSION = 1


def is_displayable(row: EmergencyNumber | EmergencyFacility, today: date) -> bool:
    """Real entries need a completed verification that has not expired. Unverified or expired
    entries are never shown. Fictional demo entries (is_synthetic) are shown, always labelled."""
    if row.is_synthetic:
        return True
    return row.verified_at is not None and row.expires_at is not None and row.expires_at >= today


def include_synthetic_default() -> bool:
    return settings.environment != "production" and settings.emergency_include_synthetic


def build_payload(db: Session, today: date | None = None, include_synthetic: bool | None = None) -> dict:
    """Public emergency data. Unverified rows are excluded entirely, not merely flagged: they
    never leave the database, so no client can display them by mistake."""
    today = today or date.today()
    if include_synthetic is None:
        include_synthetic = include_synthetic_default()

    def keep(row: EmergencyNumber | EmergencyFacility) -> bool:
        if row.is_synthetic and not include_synthetic:
            return False
        return is_displayable(row, today)

    numbers = [n for n in db.scalars(select(EmergencyNumber).order_by(EmergencyNumber.grp, EmergencyNumber.label)) if keep(n)]
    facilities = [f for f in db.scalars(select(EmergencyFacility).order_by(EmergencyFacility.region_slug, EmergencyFacility.name)) if keep(f)]
    regions = list(db.scalars(select(Region).order_by(Region.name_en)))

    def common(r: EmergencyNumber | EmergencyFacility) -> dict:
        return {
            "id": str(r.id),
            "verifier": r.verifier,
            "verified_at": r.verified_at.isoformat() if r.verified_at else None,
            "expires_at": r.expires_at.isoformat() if r.expires_at else None,
            "source": r.source,
            "synthetic": r.is_synthetic,
        }

    return {
        "schema": SCHEMA_VERSION,
        "generated_on": today.isoformat(),
        "includes_synthetic": any(x.is_synthetic for x in [*numbers, *facilities]),
        "regions": [{"slug": r.slug, "name": r.name_en} for r in regions],
        "numbers": [
            {**common(n), "group": n.grp, "kind": n.kind, "label": n.label, "number": n.number, "who_answers": n.who_answers, "hours": n.hours}
            for n in numbers
        ],
        "facilities": [
            {
                **common(f), "region": f.region_slug, "kind": f.kind, "name": f.name, "details": f.details,
                # Optional map position, rounded to about 10 m. null when none is known: never guessed.
                "lat": round(f.lat, 4) if f.lat is not None else None,
                "lon": round(f.lon, 4) if f.lon is not None else None,
            }
            for f in facilities
        ],
    }
