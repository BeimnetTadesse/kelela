"""Directory rules and search (FR-11, FR-12, FR-20).

A service is VISIBLE to survivors only when ALL of these hold, evaluated at query time (so
expiry never depends on a background job having run):
  - the service is `active` with a completed verification checklist,
  - a named verifier, source, verification date exist and the entry has not expired,
  - its organisation is `active` (verified through an independent channel, FR-46).
Everything else (draft/unverified, expired, paused, retired, unverified or suspended
organisation) is hidden from search AND from the detail endpoint.
"""
import uuid
from datetime import date

from sqlalchemy import and_, exists, or_, select
from sqlalchemy.orm import Session

from app.db.models import Organisation, Service, ServiceRegion

MAX_RESULTS = 50


def hidden_reason(s: Service, o: Organisation, today: date) -> str | None:
    if s.status != "active":
        return f"status is {s.status}"
    if not s.checklist_completed or s.verified_at is None:
        return "not verified"
    if s.expires_at is None or s.expires_at < today:
        return "verification expired"
    if o.status != "active":
        return "organisation not active"
    return None


def visible_clause(today: date):
    return and_(
        Service.status == "active",
        Service.checklist_completed.is_(True),
        Service.verified_at.is_not(None),
        Service.expires_at.is_not(None),
        Service.expires_at >= today,
        Organisation.status == "active",
    )


def search_services(
    db: Session,
    *,
    category: str | None = None,
    region: str | None = None,
    language: str | None = None,
    q: str | None = None,
    today: date | None = None,
) -> list[tuple[Service, Organisation]]:
    today = today or date.today()
    stmt = select(Service, Organisation).join(Organisation, Organisation.id == Service.organisation_id).where(visible_clause(today))

    if category:
        stmt = stmt.where(Service.category == category)
    if region:
        # Honest coverage: a service matches if it lists the region or covers every region.
        in_region = exists().where(and_(ServiceRegion.service_id == Service.id, ServiceRegion.region_slug == region))
        stmt = stmt.where(or_(Service.covers_all_regions.is_(True), in_region))
    if language:
        stmt = stmt.where(Service.languages.contains([language]))
    if q and q.strip():
        term = q.strip()
        stmt = stmt.where(
            or_(
                Service.name.icontains(term, autoescape=True),
                Service.summary.icontains(term, autoescape=True),
                Service.offers.icontains(term, autoescape=True),
                Service.serves.icontains(term, autoescape=True),
                Organisation.name.icontains(term, autoescape=True),
            )
        )
    # Services that name the region come before nationwide ones; then alphabetical.
    stmt = stmt.order_by(Service.covers_all_regions.asc(), Service.name.asc()).limit(MAX_RESULTS)
    return [(s, o) for s, o in db.execute(stmt).all()]


def get_visible_service(db: Session, service_id: uuid.UUID, today: date | None = None) -> tuple[Service, Organisation] | None:
    today = today or date.today()
    row = db.execute(
        select(Service, Organisation)
        .join(Organisation, Organisation.id == Service.organisation_id)
        .where(Service.id == service_id, visible_clause(today))
    ).first()
    return (row[0], row[1]) if row else None


def region_slugs(db: Session, service: Service) -> list[str]:
    return sorted(db.scalars(select(ServiceRegion.region_slug).where(ServiceRegion.service_id == service.id)))
