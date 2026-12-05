import uuid

from fastapi import APIRouter, Depends, Header, HTTPException, Request, Response
from sqlalchemy.orm import Session

from app.core.deps import require_client_header
from app.db.session import get_db
from app.modules.referrals import service as svc
from app.modules.referrals.schemas import ConsentIn, ConsentOut, ReferralIn, ReferralOut
from app.modules.referrals.sessions import create_session, current_session

router = APIRouter(prefix="/api/v1", tags=["referrals"])
GENERIC = {"code": "not_found", "message": "Not found."}


def _refuse(e: svc.RefusalError) -> HTTPException:
    return HTTPException(status_code=e.status, detail={"code": e.code, "message": "This request could not be completed."})


def _need_session(db: Session, request: Request):
    s = current_session(db, request)
    if s is None:
        raise HTTPException(status_code=404, detail=GENERIC)  # no session = nothing to show
    return s


@router.post("/consents", response_model=ConsentOut, status_code=201, dependencies=[Depends(require_client_header)])
def post_consent(body: ConsentIn, request: Request, response: Response, db: Session = Depends(get_db)):
    """Records exactly what she agrees to share. Creates her session lazily, only now."""
    sess = current_session(db, request) or create_session(db, response)
    try:
        c = svc.create_consent(db, sess, body.service_id, body.fields, body.text_version)
    except svc.RefusalError as e:
        db.rollback()
        raise _refuse(e)
    db.commit()
    return ConsentOut(consent_id=c.id, service_id=c.service_id, purpose=c.purpose, fields=c.fields,
                      text_version=c.text_version, expires_at=c.expires_at)


@router.post("/referrals", response_model=ReferralOut, dependencies=[Depends(require_client_header)])
def post_referral(body: ReferralIn, request: Request, response: Response, db: Session = Depends(get_db),
                  idempotency_key: str | None = Header(default=None, alias="Idempotency-Key")):
    if not idempotency_key or not (16 <= len(idempotency_key) <= 64):
        raise HTTPException(status_code=422, detail={"code": "idempotency_key_required", "message": "This request could not be completed."})
    sess = _need_session(db, request)
    try:
        out, created = svc.create_referral(db, sess, idempotency_key, body.consent_id, body.service_id, body.purpose, body.payload)
    except svc.RefusalError as e:
        db.rollback()
        raise _refuse(e)
    db.commit()
    response.status_code = 201 if created else 200
    return out


@router.get("/referrals", response_model=list[ReferralOut])
def list_mine(request: Request, db: Session = Depends(get_db)):
    sess = current_session(db, request)
    if sess is None:
        return []  # no session: nothing created, nothing to show
    out = svc.list_referrals(db, sess)
    db.commit()
    return out


@router.get("/referrals/{rid}", response_model=ReferralOut)
def get_one(rid: uuid.UUID, request: Request, db: Session = Depends(get_db)):
    sess = _need_session(db, request)
    r = svc.get_referral(db, sess, rid)
    db.commit()
    if r is None:
        raise HTTPException(status_code=404, detail=GENERIC)
    return svc._out(db, r)


@router.post("/referrals/{rid}/withdraw", response_model=ReferralOut, dependencies=[Depends(require_client_header)])
def withdraw(rid: uuid.UUID, request: Request, db: Session = Depends(get_db)):
    sess = _need_session(db, request)
    r = svc.get_referral(db, sess, rid)
    if r is None:
        raise HTTPException(status_code=404, detail=GENERIC)
    try:
        out = svc.withdraw(db, r)
    except svc.RefusalError as e:
        db.rollback()
        raise _refuse(e)
    db.commit()
    return out
