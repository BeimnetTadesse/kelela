from datetime import date

from pydantic import BaseModel, Field


class Reviewer(BaseModel):
    name: str
    role: str
    date: date


class CardOut(BaseModel):
    slug: str
    topic: str
    title: str
    summary: str
    body: list[str]
    risk_class: str
    source: str
    reviewers: list[Reviewer]
    review_expires_at: date | None
    synthetic: bool


class CardListItem(BaseModel):
    slug: str
    topic: str
    title: str
    summary: str


class AskRequest(BaseModel):
    question: str = Field(min_length=1, max_length=2000)
    language: str = Field(default="en", max_length=5)
    topic: str | None = Field(default=None, max_length=40)


class AskResponse(BaseModel):
    outcome: str  # answered | fallback | emergency | refused
    message: str
    cards: list[CardOut] = []
