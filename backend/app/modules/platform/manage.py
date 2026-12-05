"""Platform management (M3): organisations, services and provider staff accounts.

Everything here runs under the restricted `kelal_platform` database role. Staff accounts are
managed only through narrow SECURITY DEFINER functions (migration 0007) that never return a
password hash or authenticator secret and never touch referral tables. Needs the verifier
permission (the same people who verify). Every change is audited; no survivor content is read.
"""
import re
import secrets
import uuid
from datetime import date
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, Response
from pydantic import BaseModel, Field, field_validator
from sqlalchemy import select, text
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.deps import require_client_header
from app.db.models import Organisation, PlatformUser, Region, Service, ServiceRegion
from app.db.platform_session import get_platform_db
from app.modules.platform import auth
from app.modules.referrals import crypto
from app.modules.services.service import hidden_reason
from app.modules.staff.auth import hash_password, new_totp_secret

router = APIRouter(prefix="/api/v1/platform", tags=["platform-manage"])
NOT_FOUND = {"code": "not_found", "message": "Not found."}

OrgType = Literal["ngo", "hospital", "health_centre", "government", "university", "other"]
Category = Literal["osc", "health_facility", "police_unit", "legal_aid", "counselling", "shelter", "child_protection",
                   "disability_support", "anti_trafficking", "online_abuse"]
Access = Literal["walk_in", "appointment", "walk_in_or_appointment"]
Lang = Literal["en", "am", "om", "ti"]
Contact = Literal["phone_call", "sms", "in_person"]
EMAIL = re.compile(r"^[^@\s]{1,80}@[^@\s]{1,80}\.[^@\s]{2,20}$")


def bad(code: str, message: str, status: int = 422):
    return HTTPException(status_code=status, detail={"code": code, "message": message})


def _slug(name: str) -> str:
    s = re.sub(r"[^a-z0-9]+", "-", name.lower().replace("fictional", "")).strip("-")
    return (s or "item")[:40]


def _get(db: Session, model, id_):
    obj = db.get(model, id_)
    if obj is None:
        raise HTTPException(status_code=404, detail=NOT_FOUND)
    return obj


# ---- organisations ---------------------------------------------------------------------
class OrgIn(BaseModel):
    name: str = Field(min_length=8, max_length=160)
    org_type: OrgType


class OrgPatch(BaseModel):
    name: str | None = Field(default=None, min_length=8, max_length=160)
    org_type: OrgType | None = None


def _need_fictional(name: str):
    if "fictional" not in name.lower():
        raise bad("fictional_label", "In this prototype every name must contain the word FICTIONAL.")


@router.post("/organisations", status_code=201, dependencies=[Depends(require_client_header)])
def create_org(body: OrgIn, u: PlatformUser = Depends(auth.require_verifier), db: Session = Depends(get_platform_db)):
    _need_fictional(body.name)
    key = f"org-{_slug(body.name)}"
    if db.scalar(select(Organisation).where(Organisation.key == key)):
        key = f"{key}-{secrets.token_hex(2)}"
    o = Organisation(key=key, name=body.name.strip(), org_type=body.org_type, status="pending_verification", is_synthetic=True)
    db.add(o)
    db.flush()
    auth.audit(db, "create_organisation", u, "organisation", o.id)
    db.commit()
    return {"id": o.id, "key": o.key, "status": o.status}


@router.patch("/organisations/{oid}", dependencies=[Depends(require_client_header)])
def edit_org(oid: uuid.UUID, body: OrgPatch, u: PlatformUser = Depends(auth.require_verifier), db: Session = Depends(get_platform_db)):
    o = _get(db, Organisation, oid)
    changed = []
    if body.name is not None and body.name.strip() != o.name:
        _need_fictional(body.name)
        o.name = body.name.strip()
        changed.append("name")
    if body.org_type is not None and body.org_type != o.org_type:
        o.org_type = body.org_type
        changed.append("org_type")
    if changed:
        auth.audit(db, "edit_organisation", u, "organisation", o.id)
    db.commit()
    return {"id": o.id, "name": o.name, "org_type": o.org_type, "changed": changed}


@router.post("/organisations/{oid}/reactivate", dependencies=[Depends(require_client_header)])
def reactivate_org(oid: uuid.UUID, u: PlatformUser = Depends(auth.require_verifier), db: Session = Depends(get_platform_db)):
    """Lifts a suspension. Only for an organisation that was verified earlier; a never-verified one
    must go through verification (with a source), not through this shortcut."""
    o = _get(db, Organisation, oid)
    if o.status != "suspended":
        raise bad("not_suspended", "Only a suspended organisation can be reactivated.", 409)
    if not (o.verified_at and o.verified_by and o.verification_source):
        raise bad("never_verified", "This organisation has no earlier verification. Verify it instead.", 409)
    o.status = "active"
    auth.audit(db, "reactivate_organisation", u, "organisation", o.id)
    db.commit()
    return {"id": o.id, "status": o.status}


# ---- services ---------------------------------------------------------------------------
class ServiceIn(BaseModel):
    organisation_id: uuid.UUID
    name: str = Field(min_length=8, max_length=160)
    category: Category
    summary: str = Field(min_length=5, max_length=240)
    offers: str = Field(min_length=5, max_length=2000)
    serves: str = Field(min_length=5, max_length=2000)
    regions: list[str] = Field(default_factory=list, max_length=14)
    covers_all_regions: bool = False
    languages: list[Lang] = Field(min_length=1, max_length=4)
    access_mode: Access
    cost: str = Field(min_length=2, max_length=200)
    hours: str | None = Field(default=None, max_length=200)
    accessibility: str | None = Field(default=None, max_length=1000)
    safe_contact: list[Contact] = Field(default_factory=list, max_length=3)
    how_to_reach: str = Field(min_length=3, max_length=1000)
    locality: str | None = Field(default=None, max_length=120)
    accepts_requests: bool = True

    @field_validator("how_to_reach")
    @classmethod
    def _no_digits(cls, v: str) -> str:
        if re.search(r"\d", v):
            raise ValueError("Synthetic entries must not contain digits or real numbers.")
        return v


class ServicePatch(BaseModel):
    name: str | None = Field(default=None, min_length=8, max_length=160)
    category: Category | None = None
    summary: str | None = Field(default=None, min_length=5, max_length=240)
    offers: str | None = Field(default=None, min_length=5, max_length=2000)
    serves: str | None = Field(default=None, min_length=5, max_length=2000)
    regions: list[str] | None = Field(default=None, max_length=14)
    covers_all_regions: bool | None = None
    languages: list[Lang] | None = Field(default=None, min_length=1, max_length=4)
    access_mode: Access | None = None
    cost: str | None = Field(default=None, min_length=2, max_length=200)
    hours: str | None = Field(default=None, max_length=200)
    accessibility: str | None = Field(default=None, max_length=1000)
    safe_contact: list[Contact] | None = Field(default=None, max_length=3)
    how_to_reach: str | None = Field(default=None, min_length=3, max_length=1000)
    locality: str | None = Field(default=None, max_length=120)
    accepts_requests: bool | None = None

    @field_validator("how_to_reach")
    @classmethod
    def _no_digits(cls, v):
        if v is not None and re.search(r"\d", v):
            raise ValueError("Synthetic entries must not contain digits or real numbers.")
        return v


# Changing any of these on a live entry takes it out of the directory until it is verified again,
# because survivors rely on them (who it is for, how to reach it, whether it accepts requests).
MATERIAL = {"name", "category", "regions", "covers_all_regions", "safe_contact", "how_to_reach", "accepts_requests",
            "access_mode", "languages"}
SCALAR = ("name", "category", "summary", "offers", "serves", "covers_all_regions", "access_mode", "cost", "hours",
          "accessibility", "how_to_reach", "locality", "accepts_requests")


def _check_rules(db: Session, d: dict) -> None:
    if d["category"] == "child_protection" and d["accepts_requests"]:
        raise bad("child_no_requests", "Child-protection entries never accept requests through KELELA.")
    if d["category"] == "shelter" and d.get("locality"):
        raise bad("shelter_no_locality", "A shelter's location is never stored.")
    if "fictional" not in d["name"].lower():
        raise bad("fictional_label", "In this prototype every name must contain the word FICTIONAL.")
    if not d["covers_all_regions"] and not d["regions"]:
        raise bad("region_required", "Choose at least one region, or mark the service as covering the whole country.")
    known = {r for (r,) in db.execute(select(Region.slug))}
    if set(d["regions"]) - known:
        raise bad("unknown_region", "Unknown region.")
    if not d["how_to_reach"].strip():
        raise bad("direct_contact_required", "Say how people can reach the service directly.")


def _set_regions(db: Session, s: Service, regions: list[str]) -> None:
    db.query(ServiceRegion).filter(ServiceRegion.service_id == s.id).delete()
    for slug in sorted(set(regions)):
        db.add(ServiceRegion(service_id=s.id, region_slug=slug))


def _service_view(db: Session, s: Service, o: Organisation) -> dict:
    regions = [r for (r,) in db.execute(select(ServiceRegion.region_slug).where(ServiceRegion.service_id == s.id).order_by(ServiceRegion.region_slug))]
    return dict(id=s.id, key=s.key, organisation_id=o.id, organisation=o.name, name=s.name, category=s.category, summary=s.summary,
                offers=s.offers, serves=s.serves, regions=regions, covers_all_regions=s.covers_all_regions, languages=list(s.languages),
                access_mode=s.access_mode, cost=s.cost, hours=s.hours, accessibility=s.accessibility, safe_contact=list(s.safe_contact),
                how_to_reach=s.how_to_reach, locality=s.locality, accepts_requests=s.accepts_requests, status=s.status,
                verified_by=s.verifier, verified_at=s.verified_at, expires_at=s.expires_at, source=s.source,
                hidden_reason=hidden_reason(s, o, date.today()))


@router.get("/services/{sid}")
def get_service(sid: uuid.UUID, u: PlatformUser = Depends(auth.current_admin), db: Session = Depends(get_platform_db)):
    s = _get(db, Service, sid)
    out = _service_view(db, s, db.get(Organisation, s.organisation_id))
    db.commit()
    return out


@router.post("/services", status_code=201, dependencies=[Depends(require_client_header)])
def create_service(body: ServiceIn, u: PlatformUser = Depends(auth.require_verifier), db: Session = Depends(get_platform_db)):
    o = _get(db, Organisation, body.organisation_id)
    d = body.model_dump()
    _check_rules(db, d)
    key = f"svc-{_slug(body.name)}"
    if db.scalar(select(Service).where(Service.key == key)):
        key = f"{key}-{secrets.token_hex(2)}"
    s = Service(key=key, organisation_id=o.id, status="draft", checklist_completed=False, is_synthetic=True,
                languages=list(body.languages), safe_contact=list(body.safe_contact),
                **{k: d[k] for k in SCALAR})
    db.add(s)
    db.flush()
    _set_regions(db, s, body.regions)
    auth.audit(db, "create_service", u, "service", s.id)
    db.commit()
    return _service_view(db, s, o)  # draft: hidden from survivors until verified


@router.patch("/services/{sid}", dependencies=[Depends(require_client_header)])
def edit_service(sid: uuid.UUID, body: ServicePatch, u: PlatformUser = Depends(auth.require_verifier), db: Session = Depends(get_platform_db)):
    s = _get(db, Service, sid)
    o = db.get(Organisation, s.organisation_id)
    current = _service_view(db, s, o)
    patch = body.model_dump(exclude_unset=True)
    merged = {k: current[k] for k in ("name", "category", "regions", "covers_all_regions", "how_to_reach", "locality", "accepts_requests")}
    merged.update({k: v for k, v in patch.items() if k in merged})
    _check_rules(db, merged)
    changed = []
    for k, v in patch.items():
        if v == current[k] or (k in ("languages", "safe_contact", "regions") and sorted(v) == sorted(current[k])):
            continue
        changed.append(k)
        if k == "regions":
            _set_regions(db, s, v)
        elif k in ("languages", "safe_contact"):
            setattr(s, k, list(v))
        else:
            setattr(s, k, v)
    reverify = s.status == "active" and bool(set(changed) & MATERIAL)
    if reverify:
        s.status, s.checklist_completed = "draft", False  # hidden until verified again; the old verification record stays for history
    if changed:
        auth.audit(db, "edit_service", u, "service", s.id)
    if reverify:
        auth.audit(db, "service_needs_reverification", u, "service", s.id)
    db.commit()
    out = _service_view(db, s, o)
    out["changed"], out["needs_reverification"] = changed, reverify
    return out


@router.post("/services/{sid}/reactivate", dependencies=[Depends(require_client_header)])
def reactivate_service(sid: uuid.UUID, u: PlatformUser = Depends(auth.require_verifier), db: Session = Depends(get_platform_db)):
    """Lifts a pause. The service is shown again only if its verification is still valid."""
    s = _get(db, Service, sid)
    if s.status != "paused":
        raise bad("not_paused", "Only a paused service can be reactivated.", 409)
    if not (s.verified_at and s.expires_at and s.verifier and s.source):
        raise bad("never_verified", "This service has no earlier verification. Verify it instead.", 409)
    s.status, s.checklist_completed = "active", True
    auth.audit(db, "reactivate_service", u, "service", s.id)
    db.commit()
    o = db.get(Organisation, s.organisation_id)
    return {"id": s.id, "status": s.status, "hidden_reason": hidden_reason(s, o, date.today())}


@router.post("/services/{sid}/retire", dependencies=[Depends(require_client_header)])
def retire_service(sid: uuid.UUID, u: PlatformUser = Depends(auth.require_verifier), db: Session = Depends(get_platform_db)):
    s = _get(db, Service, sid)
    s.status = "retired"
    auth.audit(db, "retire_service", u, "service", s.id)
    db.commit()
    return {"id": s.id, "status": s.status}


# ---- provider staff accounts --------------------------------------------------------------
class StaffIn(BaseModel):
    email: str = Field(max_length=160)
    display_name: str = Field(min_length=3, max_length=120)


def _no_store(response: Response) -> None:
    response.headers["Cache-Control"] = "no-store"


@router.get("/staff")
def list_staff(u: PlatformUser = Depends(auth.current_admin), db: Session = Depends(get_platform_db)):
    rows = db.execute(text("select id, organisation_id, email, display_name, active, totp_enrolled, locked from platform_staff_list()")).mappings().all()
    auth.audit(db, "list_staff", u)
    db.commit()
    return [dict(r) for r in rows]


@router.post("/organisations/{oid}/staff", status_code=201, dependencies=[Depends(require_client_header)])
def create_staff(oid: uuid.UUID, body: StaffIn, response: Response, u: PlatformUser = Depends(auth.require_verifier),
                 db: Session = Depends(get_platform_db)):
    """Creates a provider account with a one-time temporary password, shown ONCE in this response.
    The authenticator is enrolled by the staff member at first sign-in (mandatory)."""
    _get(db, Organisation, oid)
    email = body.email.strip().lower()
    if not EMAIL.match(email):
        raise bad("bad_email", "Enter a valid email address.")
    pw = secrets.token_urlsafe(12)
    try:
        sid = db.execute(text("select platform_staff_create(:o, :e, :n, :h, :t)"),
                         {"o": oid, "e": email, "n": body.display_name.strip(), "h": hash_password(pw),
                          "t": crypto.encrypt_text(new_totp_secret())}).scalar_one()
    except IntegrityError:
        db.rollback()
        raise bad("email_in_use", "A staff account with this email already exists.", 409)
    auth.audit(db, "create_staff", u, "staff", sid)
    db.commit()
    _no_store(response)
    return {"id": sid, "email": email, "temporary_password": pw,
            "note": "Shown once. Give it to the staff member through a private channel. They enrol their authenticator at first sign-in."}


def _staff_call(db: Session, u: PlatformUser, fn: str, sid: uuid.UUID, action: str, extra: dict | None = None) -> bool:
    ok = db.execute(text(f"select {fn}"), {"s": sid, **(extra or {})}).scalar_one()
    if not ok:
        db.rollback()
        raise HTTPException(status_code=404, detail=NOT_FOUND)
    auth.audit(db, action, u, "staff", sid)
    db.commit()
    return ok


@router.post("/staff/{sid}/deactivate", dependencies=[Depends(require_client_header)])
def deactivate_staff(sid: uuid.UUID, u: PlatformUser = Depends(auth.require_verifier), db: Session = Depends(get_platform_db)):
    _staff_call(db, u, "platform_staff_set_active(:s, false)", sid, "deactivate_staff")
    return {"id": sid, "active": False}


@router.post("/staff/{sid}/activate", dependencies=[Depends(require_client_header)])
def activate_staff(sid: uuid.UUID, u: PlatformUser = Depends(auth.require_verifier), db: Session = Depends(get_platform_db)):
    _staff_call(db, u, "platform_staff_set_active(:s, true)", sid, "activate_staff")
    return {"id": sid, "active": True}


@router.post("/staff/{sid}/unlock", dependencies=[Depends(require_client_header)])
def unlock_staff(sid: uuid.UUID, u: PlatformUser = Depends(auth.require_verifier), db: Session = Depends(get_platform_db)):
    _staff_call(db, u, "platform_staff_unlock(:s)", sid, "unlock_staff")
    return {"id": sid, "locked": False}


@router.post("/staff/{sid}/reset-credentials", dependencies=[Depends(require_client_header)])
def reset_staff(sid: uuid.UUID, response: Response, u: PlatformUser = Depends(auth.require_verifier), db: Session = Depends(get_platform_db)):
    """New one-time password and a fresh authenticator enrolment; the person is signed out everywhere."""
    pw = secrets.token_urlsafe(12)
    _staff_call(db, u, "platform_staff_reset(:s, :h, :t)", sid, "reset_staff_credentials",
                {"h": hash_password(pw), "t": crypto.encrypt_text(new_totp_secret())})
    _no_store(response)
    return {"id": sid, "temporary_password": pw, "note": "Shown once. They enrol a new authenticator at next sign-in."}
