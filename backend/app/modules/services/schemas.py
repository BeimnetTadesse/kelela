"""Request/response models. Responses list their fields explicitly, so nothing is exposed by
accident. There is deliberately no address field anywhere (shelters never show one, FR-11)."""
import uuid
from datetime import date
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

Category = Literal[
    "osc", "health_facility", "police_unit", "legal_aid", "counselling",
    "shelter", "child_protection", "disability_support", "anti_trafficking", "online_abuse",
]
Language = Literal["en", "am", "om", "ti"]


class SearchRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    category: Category | None = None
    region: str | None = Field(default=None, pattern=r"^[a-z-]{2,40}$")
    language: Language | None = None
    q: str | None = Field(default=None, max_length=100)


class Verification(BaseModel):
    verifier: str
    verified_at: date
    expires_at: date
    source: str


class ServiceCard(BaseModel):
    id: uuid.UUID
    name: str
    organisation: str
    category: Category
    summary: str
    regions: list[str]
    covers_all_regions: bool
    languages: list[Language]
    access_mode: Literal["walk_in", "appointment", "walk_in_or_appointment"]
    cost: str
    hours: str | None
    verification: Verification
    synthetic: bool


class ServiceDetail(ServiceCard):
    offers: str
    serves: str
    accessibility: str | None
    safe_contact: list[str]
    how_to_reach: str  # always present: a referral is optional (FR-32)
    locality: str | None  # coarse area name; always null for shelters
    accepts_requests: bool


class SearchResponse(BaseModel):
    count: int
    items: list[ServiceCard]


class RegionOut(BaseModel):
    slug: str
    name: str
