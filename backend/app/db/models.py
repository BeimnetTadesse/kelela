"""All SQLAlchemy models live here so Alembic sees them. Tables arrive per milestone."""
import uuid
from datetime import date, datetime

from sqlalchemy import (Boolean, CheckConstraint, Date, DateTime, Float, ForeignKey, Index, LargeBinary, String, Text,
                        UniqueConstraint, Uuid, func, text)
from pgvector.sqlalchemy import Vector
from sqlalchemy import Computed, Integer
from sqlalchemy.dialects.postgresql import ARRAY, JSONB, TSVECTOR
from sqlalchemy.orm import Mapped, mapped_column

from app.db.session import Base


class Region(Base):
    """Coarse region only (FR-29): never a precise location."""

    __tablename__ = "region"
    slug: Mapped[str] = mapped_column(String(40), primary_key=True)
    name_en: Mapped[str] = mapped_column(String(80), nullable=False)


# Shared verification rule (FR-31, FR-20): a row is either completely unverified, or has a
# named verifier, source, verification date and expiry. The DATABASE enforces this, so no
# bug in application code can store a half-verified emergency entry.
_VERIFIED_COMPLETE = (
    "(verified_at IS NULL AND verifier IS NULL AND expires_at IS NULL) OR "
    "(verified_at IS NOT NULL AND expires_at IS NOT NULL AND expires_at >= verified_at "
    "AND verifier IS NOT NULL AND length(btrim(verifier)) > 0 "
    "AND length(btrim(source)) > 0)"
)


class EmergencyNumber(Base):
    __tablename__ = "emergency_number"
    __table_args__ = (
        CheckConstraint("grp IN ('danger_now','talk_to_person')", name="ck_emergency_number_grp"),
        CheckConstraint("kind IS NULL OR kind IN ('police','ambulance','helpline','counselling')", name="ck_emergency_number_kind"),
        CheckConstraint(_VERIFIED_COMPLETE, name="ck_emergency_number_verified_complete"),
        # A fictional demo entry can never look callable: no digits at all, and it must say so.
        CheckConstraint("NOT is_synthetic OR number !~ '[0-9]'", name="ck_emergency_number_synthetic_no_digits"),
        CheckConstraint("NOT is_synthetic OR label ILIKE '%FICTIONAL%'", name="ck_emergency_number_synthetic_label"),
    )

    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    key: Mapped[str] = mapped_column(String(60), unique=True, nullable=False)  # stable id for seeding
    grp: Mapped[str] = mapped_column(String(20), nullable=False)
    kind: Mapped[str | None] = mapped_column(String(20))  # police | ambulance | helpline | counselling
    label: Mapped[str] = mapped_column(String(160), nullable=False)
    number: Mapped[str] = mapped_column(String(40), nullable=False)
    who_answers: Mapped[str | None] = mapped_column(String(200))
    hours: Mapped[str | None] = mapped_column(String(120))
    source: Mapped[str] = mapped_column(Text, nullable=False)
    verifier: Mapped[str | None] = mapped_column(String(120))
    verified_at: Mapped[date | None] = mapped_column(Date)
    expires_at: Mapped[date | None] = mapped_column(Date)
    is_synthetic: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())


class EmergencyFacility(Base):
    """Places to go in person, by coarse region (FR-27b, FR-28). No street address. Map position optional."""

    __tablename__ = "emergency_facility"
    __table_args__ = (
        CheckConstraint("kind IN ('osc','health_facility','police_unit','counselling','legal_aid','shelter')", name="ck_emergency_facility_kind"),
        CheckConstraint(_VERIFIED_COMPLETE, name="ck_emergency_facility_verified_complete"),
        CheckConstraint("NOT is_synthetic OR name ILIKE '%FICTIONAL%'", name="ck_emergency_facility_synthetic_label"),
        CheckConstraint("(lat IS NULL) = (lon IS NULL)", name="ck_emergency_facility_position_pair"),
        CheckConstraint("lat IS NULL OR (lat BETWEEN -90 AND 90 AND lon BETWEEN -180 AND 180)", name="ck_emergency_facility_position_range"),
    )

    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    key: Mapped[str] = mapped_column(String(60), unique=True, nullable=False)
    region_slug: Mapped[str] = mapped_column(ForeignKey("region.slug"), nullable=False)
    kind: Mapped[str] = mapped_column(String(20), nullable=False)
    name: Mapped[str] = mapped_column(String(160), nullable=False)
    details: Mapped[str | None] = mapped_column(Text)
    # Optional map position (WGS84 degrees). Only ever filled from a verified source; a fictional demo
    # entry gets an approximate city-centre sample point. Never guessed for a real place.
    lat: Mapped[float | None] = mapped_column(Float)
    lon: Mapped[float | None] = mapped_column(Float)
    source: Mapped[str] = mapped_column(Text, nullable=False)
    verifier: Mapped[str | None] = mapped_column(String(120))
    verified_at: Mapped[date | None] = mapped_column(Date)
    expires_at: Mapped[date | None] = mapped_column(Date)
    is_synthetic: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())


# ---------------------------------------------------------------------------------------------
# Directory (M3): organisations and services (FR-11, FR-20, FR-32, FR-46, section 24)
# ---------------------------------------------------------------------------------------------
SERVICE_CATEGORIES = (
    "osc", "health_facility", "police_unit", "legal_aid", "counselling",
    "shelter", "child_protection", "disability_support", "anti_trafficking", "online_abuse",
)
LANGUAGE_CODES = ("en", "am", "om", "ti")
SAFE_CONTACT = ("phone_call", "sms", "in_person")


def _in(col: str, values: tuple[str, ...]) -> str:
    return f"{col} IN (" + ",".join(f"'{v}'" for v in values) + ")"


def _arr(values: tuple[str, ...]) -> str:
    return "ARRAY[" + ",".join(f"'{v}'" for v in values) + "]::varchar[]"


class Organisation(Base):
    __tablename__ = "organisation"
    __table_args__ = (
        CheckConstraint("status IN ('pending_verification','active','suspended')", name="ck_organisation_status"),
        # FR-46: an organisation is active only after verification through an independent channel,
        # recorded with who verified it, when, and how.
        CheckConstraint(
            "status <> 'active' OR (verified_at IS NOT NULL AND length(btrim(coalesce(verified_by,''))) > 0 "
            "AND length(btrim(coalesce(verification_source,''))) > 0)",
            name="ck_organisation_active_verified",
        ),
        CheckConstraint("NOT is_synthetic OR name ILIKE '%FICTIONAL%'", name="ck_organisation_synthetic_label"),
    )

    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    key: Mapped[str] = mapped_column(String(60), unique=True, nullable=False)
    name: Mapped[str] = mapped_column(String(160), nullable=False)
    org_type: Mapped[str] = mapped_column(String(40), nullable=False)
    status: Mapped[str] = mapped_column(String(24), nullable=False, default="pending_verification")
    verified_by: Mapped[str | None] = mapped_column(String(120))
    verified_at: Mapped[date | None] = mapped_column(Date)
    verification_source: Mapped[str | None] = mapped_column(Text)
    is_synthetic: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())


class Service(Base):
    __tablename__ = "service"
    __table_args__ = (
        CheckConstraint(_in("category", SERVICE_CATEGORIES), name="ck_service_category"),
        CheckConstraint("access_mode IN ('walk_in','appointment','walk_in_or_appointment')", name="ck_service_access_mode"),
        CheckConstraint("status IN ('draft','active','paused','retired')", name="ck_service_status"),
        CheckConstraint(f"languages <@ {_arr(LANGUAGE_CODES)} AND cardinality(languages) > 0", name="ck_service_languages"),
        CheckConstraint(f"safe_contact <@ {_arr(SAFE_CONTACT)}", name="ck_service_safe_contact"),
        # FR-32: every service says how to reach it directly, so a referral is always optional.
        CheckConstraint("length(btrim(how_to_reach)) > 0", name="ck_service_direct_contact_present"),
        # FR-11: shelters never show an address. There is no address column at all; coarse
        # `locality` exists for other types and is forbidden for shelters.
        CheckConstraint("category <> 'shelter' OR locality IS NULL", name="ck_service_shelter_no_locality"),
        # D5 / section 14.1: no operational referrals for children in the prototype.
        CheckConstraint("category <> 'child_protection' OR accepts_requests = false", name="ck_service_child_protection_no_requests"),
        # FR-20: verification is all-or-nothing; "active" requires a completed verification.
        CheckConstraint(
            "(verifier IS NULL AND verified_at IS NULL AND expires_at IS NULL AND source IS NULL) OR "
            "(verified_at IS NOT NULL AND expires_at IS NOT NULL AND expires_at >= verified_at "
            "AND length(btrim(coalesce(verifier,''))) > 0 AND length(btrim(coalesce(source,''))) > 0)",
            name="ck_service_verified_complete",
        ),
        CheckConstraint(
            "status <> 'active' OR (verified_at IS NOT NULL AND checklist_completed = true)",
            name="ck_service_active_requires_verification",
        ),
        # Fictional entries must say so and must never contain a callable-looking number.
        CheckConstraint("NOT is_synthetic OR name ILIKE '%FICTIONAL%'", name="ck_service_synthetic_label"),
        CheckConstraint("NOT is_synthetic OR how_to_reach !~ '[0-9]'", name="ck_service_synthetic_no_digits"),
    )

    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    key: Mapped[str] = mapped_column(String(60), unique=True, nullable=False)
    organisation_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("organisation.id"), nullable=False)
    name: Mapped[str] = mapped_column(String(160), nullable=False)
    category: Mapped[str] = mapped_column(String(30), nullable=False)
    summary: Mapped[str] = mapped_column(String(240), nullable=False)
    offers: Mapped[str] = mapped_column(Text, nullable=False)
    serves: Mapped[str] = mapped_column(Text, nullable=False)
    covers_all_regions: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    languages: Mapped[list[str]] = mapped_column(ARRAY(String(2)), nullable=False)
    access_mode: Mapped[str] = mapped_column(String(30), nullable=False)
    cost: Mapped[str] = mapped_column(String(200), nullable=False)
    hours: Mapped[str | None] = mapped_column(String(200))  # only where confirmed
    accessibility: Mapped[str | None] = mapped_column(Text)
    safe_contact: Mapped[list[str]] = mapped_column(ARRAY(String(20)), nullable=False, default=list)
    how_to_reach: Mapped[str] = mapped_column(Text, nullable=False)
    locality: Mapped[str | None] = mapped_column(String(120))  # coarse area name, never a street address
    accepts_requests: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    status: Mapped[str] = mapped_column(String(12), nullable=False, default="draft")
    verifier: Mapped[str | None] = mapped_column(String(120))
    verified_at: Mapped[date | None] = mapped_column(Date)
    expires_at: Mapped[date | None] = mapped_column(Date)
    source: Mapped[str | None] = mapped_column(Text)
    checklist_completed: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    is_synthetic: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())


class ServiceRegion(Base):
    """Which regions a service covers (honest coverage; FR-11)."""

    __tablename__ = "service_region"
    service_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("service.id", ondelete="CASCADE"), primary_key=True)
    region_slug: Mapped[str] = mapped_column(ForeignKey("region.slug"), primary_key=True)


# ---------------------------------------------------------------------------------------
# KELELA Intelligence (M5): governed, cards-first knowledge base.
# A card is only SERVABLE when the review gate passes at query time (see
# app/modules/knowledge/governance.py). The database stores facts (who decided what about
# which content hash); it never stores a "published" flag that code could forget to check.
# ---------------------------------------------------------------------------------------
CARD_RISK_CLASSES = ("general", "clinical", "legal")
REVIEW_ROLES = ("gbv_practitioner", "clinician", "lawyer", "native_speaker")


class KnowledgeSource(Base):
    __tablename__ = "knowledge_source"
    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    key: Mapped[str] = mapped_column(String(60), unique=True, nullable=False)
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    publisher: Mapped[str] = mapped_column(String(200), nullable=False)
    note: Mapped[str | None] = mapped_column(Text)


class KnowledgeCard(Base):
    __tablename__ = "knowledge_card"
    __table_args__ = (
        CheckConstraint("risk_class IN ('general','clinical','legal')", name="ck_card_risk_class"),
        CheckConstraint("status IN ('draft','retired','active')", name="ck_card_status"),
        UniqueConstraint("slug", "language", name="uq_card_slug_language"),
    )
    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    slug: Mapped[str] = mapped_column(String(80), nullable=False)
    language: Mapped[str] = mapped_column(String(5), nullable=False, default="en")
    topic: Mapped[str] = mapped_column(String(40), nullable=False)
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    summary: Mapped[str] = mapped_column(Text, nullable=False)
    body: Mapped[str] = mapped_column(Text, nullable=False)  # paragraphs separated by blank lines
    keywords: Mapped[str] = mapped_column(Text, nullable=False, default="")  # retrieval hints, not shown
    risk_class: Mapped[str] = mapped_column(String(12), nullable=False, default="general")
    status: Mapped[str] = mapped_column(String(10), nullable=False, default="draft")
    author: Mapped[str] = mapped_column(String(120), nullable=False)
    source_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("knowledge_source.id"))
    content_hash: Mapped[str] = mapped_column(String(64), nullable=False)
    review_expires_at: Mapped[date | None] = mapped_column(Date)
    embedding: Mapped[list[float] | None] = mapped_column(ARRAY(Float))
    is_synthetic: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class ReviewDecision(Base):
    __tablename__ = "review_decision"
    __table_args__ = (
        CheckConstraint("role IN ('gbv_practitioner','clinician','lawyer','native_speaker')", name="ck_review_role"),
        CheckConstraint("decision IN ('approve','reject')", name="ck_review_decision"),
    )
    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    card_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("knowledge_card.id", ondelete="CASCADE"), nullable=False)
    reviewer: Mapped[str] = mapped_column(String(120), nullable=False)
    role: Mapped[str] = mapped_column(String(20), nullable=False)
    decision: Mapped[str] = mapped_column(String(8), nullable=False)
    content_hash: Mapped[str] = mapped_column(String(64), nullable=False)  # what was actually reviewed
    decided_on: Mapped[date] = mapped_column(Date, nullable=False)
    is_synthetic: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)


class AssistantEvent(Base):
    """Minimal operational record. Deliberately has NO column for the question, the answer
    text, an IP address or any session identifier (SRS: no assistant conversations logged)."""

    __tablename__ = "assistant_event"
    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    day: Mapped[date] = mapped_column(Date, nullable=False, server_default=func.current_date())
    language: Mapped[str] = mapped_column(String(5), nullable=False)
    outcome: Mapped[str] = mapped_column(String(20), nullable=False)  # answered | fallback | emergency | refused
    card_ids: Mapped[list[str] | None] = mapped_column(ARRAY(String(40)))


# ---------------------------------------------------------------------------------------
# KELELA Connect (M6): survivor session, consent and referral ("request").
# No narrative, no precise location, no real identity. The contact payload is encrypted and
# deleted when a request is withdrawn before opening or times out.
# ---------------------------------------------------------------------------------------
REFERRAL_STATES = ("draft", "consent_pending", "submitted", "acknowledged", "accepted", "declined",
                   "in_progress", "closed", "cancelled", "no_response")
ACTIVE_STATES = ("submitted", "acknowledged", "accepted", "in_progress")


class SurvivorSession(Base):
    """Created lazily, only when she acts (consent). Stores only the HASH of the opaque token."""

    __tablename__ = "survivor_session"
    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    token_hash: Mapped[str] = mapped_column(String(64), unique=True, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)


class Consent(Base):
    """Versioned, purpose-specific consent evidence (FR-53). Never rewritten; withdrawal only
    stamps withdrawn_at. Holds categories authorised, never the values."""

    __tablename__ = "consent"
    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    session_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("survivor_session.id", ondelete="CASCADE"), nullable=False)
    service_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("service.id"), nullable=False)
    organisation_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("organisation.id"), nullable=False)
    purpose: Mapped[str] = mapped_column(String(30), nullable=False)
    fields: Mapped[list[str]] = mapped_column(ARRAY(String(30)), nullable=False)
    text_version: Mapped[str] = mapped_column(String(20), nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    withdrawn_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))


class ReferralRequest(Base):
    __tablename__ = "referral_request"
    __table_args__ = (
        CheckConstraint("status IN ('draft','consent_pending','submitted','acknowledged','accepted','declined',"
                        "'in_progress','closed','cancelled','no_response')", name="ck_referral_status"),
        UniqueConstraint("consent_id", name="uq_referral_consent"),
        UniqueConstraint("session_id", "idempotency_key", name="uq_referral_idempotency"),
        # One active request per organisation per need per person (FR-36), enforced by the database.
        Index("uq_referral_one_active", "session_id", "organisation_id", "need",
              unique=True, postgresql_where=text("status IN ('submitted','acknowledged','accepted','in_progress')")),
    )
    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    session_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("survivor_session.id", ondelete="CASCADE"), nullable=False)
    consent_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("consent.id"), nullable=False)
    service_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("service.id"), nullable=False)
    organisation_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("organisation.id"), nullable=False)
    need: Mapped[str] = mapped_column(String(30), nullable=False)  # = service category
    status: Mapped[str] = mapped_column(String(20), nullable=False, default="submitted")
    outcome_code: Mapped[str | None] = mapped_column(String(30))
    idempotency_key: Mapped[str] = mapped_column(String(64), nullable=False)
    payload_enc: Mapped[bytes | None] = mapped_column(LargeBinary)  # encrypted; NULL once purged
    opened_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())
    no_response_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)


class ReferralEvent(Base):
    """Status history. Contains no survivor information."""

    __tablename__ = "referral_event"
    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    request_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("referral_request.id", ondelete="CASCADE"), nullable=False)
    from_state: Mapped[str | None] = mapped_column(String(20))
    to_state: Mapped[str] = mapped_column(String(20), nullable=False)
    actor: Mapped[str] = mapped_column(String(12), nullable=False)  # survivor | provider | system
    outcome_code: Mapped[str | None] = mapped_column(String(30))
    at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


# ---------------------------------------------------------------------------------------
# KELELA Connect (M8): provider staff, MFA-gated sessions and audit trail.
# ---------------------------------------------------------------------------------------
class StaffUser(Base):
    __tablename__ = "staff_user"
    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    organisation_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("organisation.id"), nullable=False)
    email: Mapped[str] = mapped_column(String(160), unique=True, nullable=False)
    display_name: Mapped[str] = mapped_column(String(120), nullable=False)
    password_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    totp_secret_enc: Mapped[bytes] = mapped_column(LargeBinary, nullable=False)
    totp_enrolled: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    last_totp_step: Mapped[int | None] = mapped_column()  # replay protection
    failed_attempts: Mapped[int] = mapped_column(nullable=False, default=0)
    locked_until: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    active: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    is_synthetic: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)


class StaffSession(Base):
    __tablename__ = "staff_session"
    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    token_hash: Mapped[str] = mapped_column(String(64), unique=True, nullable=False)
    staff_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("staff_user.id", ondelete="CASCADE"), nullable=False)
    mfa_verified: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    last_seen_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    # Emailed second-step code: a keyed hash only (see modules/staff/email_code.py).
    email_code_hash: Mapped[str | None] = mapped_column(String(64))
    email_code_expires_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    email_code_sent_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    email_code_sends: Mapped[int] = mapped_column(nullable=False, default=0)


class AuditEvent(Base):
    """Who did what to which record. Never contains survivor information or request content."""

    __tablename__ = "audit_event"
    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    actor_type: Mapped[str] = mapped_column(String(12), nullable=False)  # staff | platform | system
    actor_id: Mapped[uuid.UUID | None] = mapped_column(Uuid)
    organisation_id: Mapped[uuid.UUID | None] = mapped_column(Uuid)
    action: Mapped[str] = mapped_column(String(40), nullable=False)
    target_type: Mapped[str | None] = mapped_column(String(30))
    target_id: Mapped[uuid.UUID | None] = mapped_column(Uuid)
    outcome: Mapped[str] = mapped_column(String(12), nullable=False, default="ok")  # ok | denied | failed


# ---------------------------------------------------------------------------------------
# Platform administration (M9, decision D13): a SEPARATE identity realm from provider staff.
# Platform users live in their own table, sign in with their own cookie and reach only
# /api/v1/platform/*. Their database connection uses a restricted role with no grants on
# survivor, consent, referral or staff tables.
# ---------------------------------------------------------------------------------------
class PlatformUser(Base):
    __tablename__ = "platform_user"
    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    email: Mapped[str] = mapped_column(String(160), unique=True, nullable=False)
    display_name: Mapped[str] = mapped_column(String(120), nullable=False)
    password_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    totp_secret_enc: Mapped[bytes] = mapped_column(LargeBinary, nullable=False)
    totp_enrolled: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    last_totp_step: Mapped[int | None] = mapped_column()
    failed_attempts: Mapped[int] = mapped_column(nullable=False, default=0)
    locked_until: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    active: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    # Verification duties and, for content review, which expert role this person may act as.
    can_verify: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    reviewer_roles: Mapped[list[str]] = mapped_column(ARRAY(String(20)), nullable=False, default=list)
    is_synthetic: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)


class PlatformSession(Base):
    __tablename__ = "platform_session"
    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    token_hash: Mapped[str] = mapped_column(String(64), unique=True, nullable=False)
    platform_user_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("platform_user.id", ondelete="CASCADE"), nullable=False)
    mfa_verified: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    last_seen_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    # Emailed second-step code: a keyed hash only (see modules/staff/email_code.py).
    email_code_hash: Mapped[str | None] = mapped_column(String(64))
    email_code_expires_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    email_code_sent_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    email_code_sends: Mapped[int] = mapped_column(nullable=False, default=0)


class KnowledgeDocument(Base):
    """An ingested source document. The original file is NOT stored here (only its sha256);
    keep originals in a separate folder. Chunks are only served when review_status='approved'."""

    __tablename__ = "knowledge_document"
    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    title: Mapped[str] = mapped_column(String(300), nullable=False)
    issuer: Mapped[str] = mapped_column(String(200), nullable=False)
    language: Mapped[str] = mapped_column(String(5), nullable=False)
    country: Mapped[str] = mapped_column(String(2), nullable=False, default="ET")
    category: Mapped[str] = mapped_column(String(40), nullable=False)
    source_url: Mapped[str | None] = mapped_column(Text)
    licence: Mapped[str] = mapped_column(String(200), nullable=False, default="unknown: check before use")
    publication_date: Mapped[date | None] = mapped_column(Date)
    file_name: Mapped[str] = mapped_column(String(300), nullable=False)
    file_sha256: Mapped[str] = mapped_column(String(64), nullable=False, unique=True)
    page_count: Mapped[int | None] = mapped_column(Integer)
    review_status: Mapped[str] = mapped_column(String(10), nullable=False, default="pending")
    reviewed_by: Mapped[str | None] = mapped_column(String(120))
    reviewed_on: Mapped[date | None] = mapped_column(Date)
    last_verified_at: Mapped[date | None] = mapped_column(Date)
    is_synthetic: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), nullable=False)


class KnowledgeChunk(Base):
    __tablename__ = "knowledge_chunk"
    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    document_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("knowledge_document.id", ondelete="CASCADE"), nullable=False)
    chunk_index: Mapped[int] = mapped_column(Integer, nullable=False)
    content: Mapped[str] = mapped_column(Text, nullable=False)
    language: Mapped[str] = mapped_column(String(5), nullable=False)
    page_number: Mapped[int | None] = mapped_column(Integer)
    section: Mapped[str | None] = mapped_column(String(300))
    category: Mapped[str] = mapped_column(String(40), nullable=False)
    token_estimate: Mapped[int] = mapped_column(Integer, nullable=False)
    meta: Mapped[dict] = mapped_column("metadata", JSONB, nullable=False, default=dict)
    embedding = mapped_column(Vector(1536), nullable=True)
    tsv = mapped_column(TSVECTOR, Computed("to_tsvector('simple', coalesce(section,'') || ' ' || content)", persisted=True), deferred=True)


class IngestionJob(Base):
    __tablename__ = "ingestion_job"
    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    document_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("knowledge_document.id", ondelete="SET NULL"))
    file_name: Mapped[str] = mapped_column(String(300), nullable=False)
    status: Mapped[str] = mapped_column(String(12), nullable=False, default="running")
    chunks_total: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    chunks_embedded: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    error: Mapped[str | None] = mapped_column(Text)
    started_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    finished_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))


class RetrievalFeedback(Base):
    """Content-free: no question, no answer, no session. Only which kind of feedback, the language and chunk ids."""

    __tablename__ = "retrieval_feedback"
    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    day: Mapped[date] = mapped_column(Date, nullable=False, server_default=func.current_date())
    language: Mapped[str] = mapped_column(String(5), nullable=False)
    kind: Mapped[str] = mapped_column(String(20), nullable=False)
    chunk_ids: Mapped[list[str] | None] = mapped_column(ARRAY(String(40)))
