"""Seed regions and emergency entries. Idempotent (upsert by `key`).

IMPORTANT (decision D9, FR-31):
  * Numbers below are research leads from SRS section 24.1 (public listings). Nobody on this project
    has phoned them; they are shown with a date and the note "from public listings, not yet checked".
  * Addis Ababa places come from OpenStreetMap (see addis_places.py), also marked as a listing only.
  * FICTIONAL demo rows still exist but are NOT exported by default (EMERGENCY_INCLUDE_SYNTHETIC). Their number field has no
    digits (enforced by the database) so they cannot be mistaken for a callable contact.
"""
import re
from datetime import date, timedelta
from pathlib import Path

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db.models import EmergencyFacility, EmergencyNumber, Region
from app.seeds.addis_places import ADDIS_PLACES

# Coarse region list (FR-29). Names should be confirmed with a local partner.
REGIONS = [
    ("addis-ababa", "Addis Ababa"), ("afar", "Afar"), ("amhara", "Amhara"),
    ("benishangul-gumuz", "Benishangul-Gumuz"), ("central-ethiopia", "Central Ethiopia"),
    ("dire-dawa", "Dire Dawa"), ("gambela", "Gambela"), ("harari", "Harari"), ("oromia", "Oromia"),
    ("sidama", "Sidama"), ("somali", "Somali"), ("south-ethiopia", "South Ethiopia"),
    ("south-west-ethiopia", "South West Ethiopia"), ("tigray", "Tigray"),
]

PUBLIC = "Public listing (SRS v3.0 section 24.1 research lead)."
CHECK_DAYS = 90  # the listing check lapses after this many days, then the entry hides until re-seeded
# These numbers come from public listings. Nobody at KELELA has phoned them, so the page says
# "from public listings, not yet checked by KELELA". They still follow the display rules: dates and a source.
PUBLIC_NUMBERS = [
    dict(key="lead-police-991", grp="danger_now", kind="police", label="Police", number="991", who_answers="Unconfirmed", source=PUBLIC + " Other sources give 911."),
    dict(key="lead-ambulance-907", grp="danger_now", kind="ambulance", label="Ambulance", number="907", who_answers="Unconfirmed", source=PUBLIC),
    dict(key="lead-hotline-7711", grp="talk_to_person", kind="helpline", label="National GBV hotline", number="7711", who_answers="Reported: Ethiopian Women Lawyers Association", source=PUBLIC + " Hours unconfirmed."),
    dict(key="lead-awsad", grp="talk_to_person", kind="helpline", label="AWSAD", number="+251 116 672 290", who_answers="Unconfirmed", source=PUBLIC + " Hours unconfirmed."),
]

DEMO = "Synthetic demo data created for this prototype. Not a real service."
NOT_REAL = "Nobody. This entry is fictional."
SYNTHETIC_NUMBERS = [
    dict(key="demo-danger", grp="danger_now", kind="police", label="FICTIONAL demo: police line", number="DEMO ONLY - NOT A NUMBER", who_answers=NOT_REAL, hours="Sample text: every hour of the day", source=DEMO, is_synthetic=True),
    dict(key="demo-ambulance", grp="danger_now", kind="ambulance", label="FICTIONAL demo: ambulance line", number="DEMO ONLY - NOT A NUMBER", who_answers=NOT_REAL, hours="Sample text: every hour of the day", source=DEMO, is_synthetic=True),
    dict(key="demo-talk", grp="talk_to_person", kind="helpline", label="FICTIONAL demo: advice line", number="DEMO ONLY - NOT A NUMBER", who_answers=NOT_REAL, hours="Sample text: daytime, every day", source=DEMO, is_synthetic=True),
    dict(key="demo-womens-helpline", grp="talk_to_person", kind="helpline", label="FICTIONAL demo: women's helpline", number="DEMO ONLY - NOT A NUMBER", who_answers="Nobody. Sample text: trained listeners, women only.", hours="Sample text: weekdays, office hours", source=DEMO, is_synthetic=True),
    dict(key="demo-counselling", grp="talk_to_person", kind="counselling", label="FICTIONAL demo: counselling centre line", number="DEMO ONLY - NOT A NUMBER", who_answers="Nobody. Sample text: a counsellor returns calls.", hours="Sample text: by appointment", source=DEMO, is_synthetic=True),
]

# Fictional places, a few per region, so every region shows something in the demo. Names only:
# no street address, no phone number and no map position, so a fictional place never appears on a real map.
_REGION_NAMES = {s: n for s, n in REGIONS}
SYNTHETIC_FACILITIES = []
for _slug, _name in REGIONS:
    SYNTHETIC_FACILITIES.append(dict(key=f"demo-police-{_slug}", region_slug=_slug, kind="police_unit", name=f"FICTIONAL Demo Police Unit, {_name}", details="Not a real place. Sample text: a family and children's desk.", source=DEMO, is_synthetic=True))
    SYNTHETIC_FACILITIES.append(dict(key=f"demo-health-{_slug}", region_slug=_slug, kind="health_facility", name=f"FICTIONAL Demo Health Centre, {_name}", details="Not a real place. Shown only to demonstrate the page.", source=DEMO, is_synthetic=True))
for _slug in ("addis-ababa", "oromia", "amhara", "sidama", "dire-dawa", "tigray"):
    SYNTHETIC_FACILITIES.append(dict(key=f"demo-osc-{_slug}", region_slug=_slug, kind="osc", name=f"FICTIONAL Demo Hospital One-Stop Centre, {_REGION_NAMES[_slug]}", details="Not a real place. Sample text: medical care, police and legal advice together.", source=DEMO, is_synthetic=True))


def _upsert(db: Session, model, values: dict) -> None:
    row = db.scalar(select(model).where(model.key == values["key"]))
    if row is None:
        db.add(model(**values))
    else:
        for k, v in values.items():
            setattr(row, k, v)


def seed_regions(db: Session) -> None:
    for slug, name in REGIONS:
        if db.get(Region, slug) is None:
            db.add(Region(slug=slug, name_en=name))
    db.flush()


PARTNER_CSV = Path(__file__).parent / "data" / "partner_places.csv"
PARTNER_KINDS = {"counselling", "legal_aid", "shelter", "osc", "health_facility", "police_unit"}


def load_partner_places(db: Session, path: Path = PARTNER_CSV) -> int:
    """Load places supplied by a partner organisation. Nothing is invented: a row
    needs a kind, name, region, source, who checked it and when. Lat/lon are optional
    (without them the place is listed but has no map)."""
    import csv

    if not path.exists():
        return 0
    n = 0
    with path.open(newline="", encoding="utf-8") as fh:
        for r in csv.DictReader(fh):
            if not (r.get("name") or "").strip():
                continue
            kind = r["kind"].strip()
            if kind not in PARTNER_KINDS:
                raise ValueError(f"partner_places.csv: unknown kind {kind!r}")
            for need in ("region", "source", "checked_by", "checked_on"):
                if not (r.get(need) or "").strip():
                    raise ValueError(f"partner_places.csv: {r['name']!r} is missing {need}")
            checked = date.fromisoformat(r["checked_on"].strip())
            lat, lon = (r.get("lat") or "").strip(), (r.get("lon") or "").strip()
            _upsert(db, EmergencyFacility, dict(
                key="partner-" + re.sub(r"[^a-z0-9]+", "-", r["name"].lower()).strip("-"),
                region_slug=r["region"].strip(), kind=kind, name=r["name"].strip(),
                details=(r.get("details") or "").strip() or None, source=r["source"].strip(),
                verifier=r["checked_by"].strip(), verified_at=checked,
                expires_at=checked + timedelta(days=CHECK_DAYS),
                lat=float(lat) if lat and lon else None, lon=float(lon) if lat and lon else None,
                is_synthetic=False))
            n += 1
    return n


def seed_emergency(db: Session) -> None:
    seed_regions(db)
    today = date.today()
    listed = dict(verifier="public listing", verified_at=today, expires_at=today + timedelta(days=CHECK_DAYS))
    for v in PUBLIC_NUMBERS:
        _upsert(db, EmergencyNumber, {"is_synthetic": False, **listed, **v})
    for v in SYNTHETIC_NUMBERS:
        _upsert(db, EmergencyNumber, {"is_synthetic": False, **v})
    for v in SYNTHETIC_FACILITIES:
        _upsert(db, EmergencyFacility, v)
    for kind, name, lat, lon, osm, alt in ADDIS_PLACES:
        _upsert(db, EmergencyFacility, dict(
            key="osm-" + osm.replace("/", "-"), region_slug="addis-ababa", kind=kind, name=name,
            details=(alt + " " if alt else "") + "Listed on OpenStreetMap. Services and hours are not checked by KELELA: call ahead if you can.",
            source=f"OpenStreetMap contributors (ODbL), https://www.openstreetmap.org/{osm}. Listing only; not phone-checked by KELELA.",
            verifier="OpenStreetMap listing", verified_at=today, expires_at=today + timedelta(days=CHECK_DAYS),
            lat=lat, lon=lon, is_synthetic=False))
    load_partner_places(db)
    db.commit()
