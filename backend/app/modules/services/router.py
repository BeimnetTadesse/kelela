import uuid

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db.models import Region, Service, Organisation
from app.db.session import get_db
from app.modules.services.schemas import RegionOut, SearchRequest, SearchResponse, ServiceCard, ServiceDetail, Verification
from app.modules.services.service import get_visible_service, region_slugs, search_services

router = APIRouter(prefix="/api/v1", tags=["services"])


def _card(db: Session, s: Service, o: Organisation) -> dict:
    return dict(
        id=s.id, name=s.name, organisation=o.name, category=s.category, summary=s.summary,
        regions=region_slugs(db, s), covers_all_regions=s.covers_all_regions, languages=s.languages,
        access_mode=s.access_mode, cost=s.cost, hours=s.hours, synthetic=s.is_synthetic,
        verification=Verification(verifier=s.verifier, verified_at=s.verified_at, expires_at=s.expires_at, source=s.source),
    )


@router.get("/regions", response_model=list[RegionOut])
def list_regions(db: Session = Depends(get_db)):
    return [RegionOut(slug=r.slug, name=r.name_en) for r in db.scalars(select(Region).order_by(Region.name_en))]


@router.post("/services/search", response_model=SearchResponse)
def search(body: SearchRequest, db: Session = Depends(get_db)):
    """POST (not GET) on purpose: search text must not appear in URLs, browser history or
    server logs (FR-03, NFR-18). Read-only; creates nothing."""
    rows = search_services(db, category=body.category, region=body.region, language=body.language, q=body.q)
    items = [ServiceCard(**_card(db, s, o)) for s, o in rows]
    return SearchResponse(count=len(items), items=items)


@router.get("/services/{service_id}", response_model=ServiceDetail)
def detail(service_id: uuid.UUID, db: Session = Depends(get_db)):
    found = get_visible_service(db, service_id)
    if not found:
        # Same answer for "does not exist" and "hidden (unverified/expired/paused)".
        raise HTTPException(status_code=404, detail={"code": "not_found", "message": "Service not found."})
    s, o = found
    return ServiceDetail(
        **_card(db, s, o), offers=s.offers, serves=s.serves, accessibility=s.accessibility,
        safe_contact=s.safe_contact, how_to_reach=s.how_to_reach, locality=s.locality,
        accepts_requests=s.accepts_requests,
    )
