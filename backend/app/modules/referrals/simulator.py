"""SIMULATION ONLY. Stands in for the provider dashboard (built for real in M8) so the survivor
journey can be demonstrated. Disabled unless ENABLE_PROVIDER_SIMULATOR=true and never in
production. Uses the same state machine and the same provider authorisation as the real thing."""
import uuid

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.core.config import settings
from app.db.models import ReferralRequest
from app.db.session import get_db
from app.modules.referrals.states import PROVIDER, InvalidTransition, transition

router = APIRouter(prefix="/api/v1/simulator", tags=["simulation"])
ACTIONS = {"acknowledge": ("acknowledged", None), "accept": ("accepted", None), "decline": ("declined", "out_of_scope"),
           "start": ("in_progress", None), "close": ("closed", "support_arranged")}


class Sim(BaseModel):
    request_id: uuid.UUID
    action: str


def _enabled() -> bool:
    return settings.enable_provider_simulator and settings.environment != "production"


@router.post("/provider-action")
def provider_action(body: Sim, db: Session = Depends(get_db)):
    if not _enabled() or body.action not in ACTIONS:
        raise HTTPException(status_code=404, detail={"code": "not_found", "message": "Not found."})
    r = db.get(ReferralRequest, body.request_id)
    if r is None:
        raise HTTPException(status_code=404, detail={"code": "not_found", "message": "Not found."})
    to, code = ACTIONS[body.action]
    try:
        transition(db, r, to, PROVIDER, org_id=r.organisation_id, outcome_code=code)
    except InvalidTransition:
        db.rollback()
        raise HTTPException(status_code=409, detail={"code": "invalid_transition", "message": "Not allowed."})
    db.commit()
    return {"status": r.status, "simulated": True}
