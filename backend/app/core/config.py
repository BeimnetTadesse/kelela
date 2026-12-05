"""Typed settings read from environment / backend/.env (never hard-code secrets)."""
from pydantic import AliasChoices, Field, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    database_url: str = "postgresql+psycopg://localhost/kelal"
    cors_origins: str = "http://localhost:5173"
    # Folder holding the built website. When set, this service serves the website as well as the API.
    web_dir: str = ""
    # Show the interactive API documentation even in production.
    api_docs: bool = False
    environment: str = "development"
    # Fictional demo entries on the emergency page. Never exported when environment=production.
    emergency_include_synthetic: bool = False
    # Local embedding model for the vector half of hybrid retrieval (D8). Off unless enabled.
    knowledge_embeddings: bool = False
    assistant_rate_limit_per_minute: int = 20
    # RAG assistant (Gemini). The key stays server-side; models are configurable without code changes.
    gemini_api_key: str = ""
    # Optional second key used ONLY by document ingestion, so ingesting never uses up the chat quota.
    # It must come from a different Google AI Studio project, or it shares the same daily limit.
    gemini_ingest_api_key: str = ""
    # Optional second key (different project): used automatically when the first key hits its daily quota.
    gemini_api_key_2: str = ""
    gemini_chat_model: str = ""
    gemini_embedding_model: str = "gemini-embedding-2"
    gemini_embedding_dimension: int = 1536
    gemini_timeout_seconds: int = 30
    # Speech for read-aloud when the device has no voice for the language (Amharic).
    gemini_tts_model: str = "gemini-3.8-flash-lite-tts"
    gemini_tts_voice: str = "Kore"
    # Free-tier embedding quota is 30,000 tokens/minute; ingestion paces itself below this (raise on a paid plan).
    rag_embed_tokens_per_minute: int = 20000
    rag_top_k: int = 6
    rag_min_score: float = 0.012  # minimum fused (RRF) score for a chunk to count as evidence
    rag_min_semantic_similarity: float = 0.55  # cosine similarity needed for a semantic-only hit
    # DEV ONLY: allow answering from documents that no named person has approved yet.
    rag_allow_unreviewed: bool = False
    # Survivor session and referral behaviour (all configurable; prototype defaults).
    survivor_session_hours: int = 24
    consent_valid_minutes: int = 15
    no_response_hours: int = 72
    retention_days_synthetic: int = 7
    # Fernet key for the contact payload (local dev key lives in backend/.env, never committed).
    payload_key: str = ""
    # Demo-only provider simulator endpoint. Always off in production.
    enable_provider_simulator: bool = False
    # Provider staff sessions
    # Optional explicit URL for the restricted platform role (default: DATABASE_URL with user kelal_platform).
    platform_database_url: str = ""
    staff_session_hours: int = 8
    staff_idle_minutes: int = 30
    staff_max_failed_logins: int = 5
    staff_lockout_minutes: int = 15
    # Emailed sign-in codes. Off until a sender and either a Brevo key or an SMTP server are set.
    mail_from: str = ""
    # Resend web API. Without MAIL_FROM its test sender is used, which only reaches the Resend account owner.
    resend_api_key: str = Field(default="", validation_alias=AliasChoices("RESEND_API_KEY", "KELELA_RESEND"))
    brevo_api_key: str = ""
    smtp_host: str = ""
    smtp_port: int = 587
    smtp_user: str = ""
    smtp_password: str = ""
    email_code_minutes: int = 10
    # DEV ONLY: write the "email" to backend/dev_mail.local.txt instead of sending it.
    mail_dev_outbox: bool = False

    # Hosting dashboards give "postgresql://..." addresses; name the installed driver (psycopg 3) for them.
    @field_validator("database_url", "platform_database_url")
    @classmethod
    def _use_psycopg(cls, url: str) -> str:
        for prefix in ("postgresql://", "postgres://"):
            if url.startswith(prefix):
                return "postgresql+psycopg://" + url[len(prefix):]
        return url


settings = Settings()

