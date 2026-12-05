"""RAG knowledge: documents, chunks (pgvector + full-text), ingestion jobs, retrieval feedback

Revision ID: 0011
Revises: 0010

Needs the pgvector extension installed in the PostgreSQL server (see README, "pgvector").
The vector size (1536) must match GEMINI_EMBEDDING_DIMENSION. To change it, write a new
migration and re-embed every chunk; never mix sizes.
"""
import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision = "0011"
down_revision = "0010"
branch_labels = None
depends_on = None

DIM = 1536


def upgrade() -> None:
    available = op.get_bind().execute(sa.text("select 1 from pg_available_extensions where name='vector'")).first()
    if not available:
        raise RuntimeError("pgvector is not installed in this PostgreSQL server. See README: 'pgvector setup'.")
    op.execute("CREATE EXTENSION IF NOT EXISTS vector")
    op.create_table(
        "knowledge_document",
        sa.Column("id", sa.Uuid(), primary_key=True),
        sa.Column("title", sa.String(300), nullable=False),
        sa.Column("issuer", sa.String(200), nullable=False),
        sa.Column("language", sa.String(5), nullable=False),
        sa.Column("country", sa.String(2), nullable=False, server_default="ET"),
        sa.Column("category", sa.String(40), nullable=False),
        sa.Column("source_url", sa.Text(), nullable=True),
        sa.Column("licence", sa.String(200), nullable=False, server_default="unknown: check before use"),
        sa.Column("publication_date", sa.Date(), nullable=True),
        sa.Column("file_name", sa.String(300), nullable=False),
        sa.Column("file_sha256", sa.String(64), nullable=False),
        sa.Column("page_count", sa.Integer(), nullable=True),
        sa.Column("review_status", sa.String(10), nullable=False, server_default="pending"),
        sa.Column("reviewed_by", sa.String(120), nullable=True),
        sa.Column("reviewed_on", sa.Date(), nullable=True),
        sa.Column("last_verified_at", sa.Date(), nullable=True),
        sa.Column("is_synthetic", sa.Boolean(), nullable=False, server_default=sa.text("false")),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
        sa.UniqueConstraint("file_sha256", name="uq_knowledge_document_sha"),
        sa.CheckConstraint("review_status IN ('pending','approved','rejected')", name="ck_kdoc_review_status"),
        sa.CheckConstraint(
            "(review_status <> 'approved') OR (reviewed_by IS NOT NULL AND length(btrim(reviewed_by)) > 0 AND reviewed_on IS NOT NULL)",
            name="ck_kdoc_approved_has_reviewer"),
    )
    op.create_table(
        "knowledge_chunk",
        sa.Column("id", sa.Uuid(), primary_key=True),
        sa.Column("document_id", sa.Uuid(), sa.ForeignKey("knowledge_document.id", ondelete="CASCADE"), nullable=False),
        sa.Column("chunk_index", sa.Integer(), nullable=False),
        sa.Column("content", sa.Text(), nullable=False),
        sa.Column("language", sa.String(5), nullable=False),
        sa.Column("page_number", sa.Integer(), nullable=True),
        sa.Column("section", sa.String(300), nullable=True),
        sa.Column("category", sa.String(40), nullable=False),
        sa.Column("token_estimate", sa.Integer(), nullable=False),
        sa.Column("metadata", postgresql.JSONB(), nullable=False, server_default=sa.text("'{}'::jsonb")),
        sa.UniqueConstraint("document_id", "chunk_index", name="uq_chunk_doc_index"),
    )
    op.execute(f"ALTER TABLE knowledge_chunk ADD COLUMN embedding vector({DIM})")
    # 'simple' config: no English stemming, so Amharic, Oromo and proper names are matched as written.
    op.execute("ALTER TABLE knowledge_chunk ADD COLUMN tsv tsvector GENERATED ALWAYS AS (to_tsvector('simple', coalesce(section,'') || ' ' || content)) STORED")
    op.execute("CREATE INDEX ix_chunk_tsv ON knowledge_chunk USING gin (tsv)")
    op.execute("CREATE INDEX ix_chunk_embedding ON knowledge_chunk USING hnsw (embedding vector_cosine_ops)")
    op.create_index("ix_chunk_doc", "knowledge_chunk", ["document_id"])
    op.create_index("ix_chunk_lang_cat", "knowledge_chunk", ["language", "category"])
    op.create_table(
        "ingestion_job",
        sa.Column("id", sa.Uuid(), primary_key=True),
        sa.Column("document_id", sa.Uuid(), sa.ForeignKey("knowledge_document.id", ondelete="SET NULL"), nullable=True),
        sa.Column("file_name", sa.String(300), nullable=False),
        sa.Column("status", sa.String(12), nullable=False, server_default="running"),
        sa.Column("chunks_total", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("chunks_embedded", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("error", sa.Text(), nullable=True),
        sa.Column("started_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
        sa.Column("finished_at", sa.DateTime(timezone=True), nullable=True),
        sa.CheckConstraint("status IN ('running','done','failed','duplicate')", name="ck_ingestion_status"),
    )
    op.create_table(
        "retrieval_feedback",
        sa.Column("id", sa.Uuid(), primary_key=True),
        sa.Column("day", sa.Date(), server_default=sa.text("CURRENT_DATE"), nullable=False),
        sa.Column("language", sa.String(5), nullable=False),
        sa.Column("kind", sa.String(20), nullable=False),
        sa.Column("chunk_ids", postgresql.ARRAY(sa.String(40)), nullable=True),
        sa.CheckConstraint("kind IN ('helpful','not_helpful','wrong_language','wrong_answer')", name="ck_feedback_kind"),
    )


def downgrade() -> None:
    op.drop_table("retrieval_feedback")
    op.drop_table("ingestion_job")
    op.drop_table("knowledge_chunk")
    op.drop_table("knowledge_document")
