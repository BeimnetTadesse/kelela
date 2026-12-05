"""KELELA API entry point. Run from backend/:  uvicorn app.main:app --reload --port 8000"""
from fastapi import Depends, FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.logging_setup import configure_logging
from app.core.security_headers import SecurityHeadersMiddleware
from app.core.website import mount_website
from app.db.session import get_db
from app.modules.emergency.router import router as emergency_router
from app.modules.rag.router import router as rag_router
from app.modules.knowledge.router import router as knowledge_router
from app.modules.referrals.router import router as referrals_router
from app.modules.referrals.simulator import router as simulator_router
from app.modules.platform.manage import router as platform_manage_router
from app.modules.platform.knowledge_manage import router as platform_knowledge_router
from app.modules.platform.router import router as platform_router
from app.modules.staff.router import router as staff_router
from app.modules.services.router import router as services_router
from app.modules.session.router import router as session_router

configure_logging()

# The interactive API documentation is off in production unless API_DOCS is set.
_docs = settings.environment != "production" or settings.api_docs
app = FastAPI(title="KELELA API", version="0.1.0", docs_url="/api/docs" if _docs else None,
              redoc_url=None, openapi_url="/api/openapi.json" if _docs else None)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[o.strip() for o in settings.cors_origins.split(",")],
    allow_credentials=True,
    allow_methods=["GET", "POST", "DELETE"],
    allow_headers=["Content-Type", "Idempotency-Key", "X-Kelela-Client"],
)
app.add_middleware(SecurityHeadersMiddleware, website=bool(settings.web_dir))
if settings.web_dir:
    app.add_middleware(GZipMiddleware, minimum_size=1000)
app.include_router(session_router)
app.include_router(emergency_router)
app.include_router(services_router)
app.include_router(knowledge_router)
app.include_router(rag_router)
app.include_router(referrals_router)
app.include_router(simulator_router)
app.include_router(staff_router)
app.include_router(platform_router)
app.include_router(platform_manage_router)
app.include_router(platform_knowledge_router)


@app.get("/api/v1/health")
def health(db: Session = Depends(get_db)) -> dict:
    """Liveness + DB check. Contains no user data."""
    db.execute(text("select 1"))
    return {"status": "ok", "database": "ok", "stage": "hackathon-prototype", "data": "synthetic-only"}


if settings.web_dir:
    mount_website(app, settings.web_dir)  # last: it catches every address not matched above
