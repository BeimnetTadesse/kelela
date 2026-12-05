from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, Field


class ConsentIn(BaseModel):
    service_id: UUID
    fields: list[str] = Field(max_length=12)
    text_version: str = Field(max_length=20)


class ConsentOut(BaseModel):
    consent_id: UUID
    service_id: UUID
    purpose: str
    fields: list[str]
    text_version: str
    expires_at: datetime


class ReferralIn(BaseModel):
    consent_id: UUID
    service_id: UUID
    purpose: str = Field(max_length=30)
    payload: dict[str, str]


class EventOut(BaseModel):
    to_state: str
    at: datetime
    outcome_code: str | None = None


class ReferralOut(BaseModel):
    id: UUID
    service_id: UUID
    service_name: str
    organisation: str
    need: str
    status: str
    status_text: str
    outcome_code: str | None
    created_at: datetime
    updated_at: datetime
    no_response_at: datetime
    shared_fields: list[str]
    can_withdraw: bool
    opened: bool
    simulated: bool = True
    replayed: bool = False
    events: list[EventOut] = []
