"""Autoevaluación (F1a): catálogo global versionado; solo lectura para la aplicación."""

import uuid
from datetime import date, datetime

import sqlalchemy as sa
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base


class AssessmentCatalogVersion(Base):
    __tablename__ = "assessment_catalog_versions"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
        server_default=sa.text("gen_random_uuid()"),
    )
    version: Mapped[str] = mapped_column(sa.Text, nullable=False, unique=True)
    status: Mapped[str] = mapped_column(sa.Text, nullable=False)
    instrument: Mapped[str] = mapped_column(sa.Text, nullable=False)
    normative_version: Mapped[str] = mapped_column(sa.Text, nullable=False)
    legal_effective_date: Mapped[date] = mapped_column(sa.Date, nullable=False)
    transitory_small_business_end_exclusive: Mapped[date] = mapped_column(
        sa.Date, nullable=False
    )
    legal_caveat: Mapped[str] = mapped_column(sa.Text, nullable=False)
    question_count: Mapped[int] = mapped_column(sa.Integer, nullable=False)
    section_count: Mapped[int] = mapped_column(sa.Integer, nullable=False)
    source_hash: Mapped[str] = mapped_column(sa.Text, nullable=False)
    catalog_json: Mapped[dict] = mapped_column(JSONB, nullable=False)
    imported_at: Mapped[datetime] = mapped_column(
        sa.TIMESTAMP(timezone=True),
        nullable=False,
        server_default=sa.func.clock_timestamp(),
    )


class AssessmentCatalogSection(Base):
    __tablename__ = "assessment_catalog_sections"

    version_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        sa.ForeignKey("assessment_catalog_versions.id", ondelete="RESTRICT"),
        primary_key=True,
    )
    id: Mapped[str] = mapped_column(sa.Text, primary_key=True)
    position: Mapped[int] = mapped_column(sa.Integer, nullable=False)
    title: Mapped[str] = mapped_column(sa.Text, nullable=False)
    articles: Mapped[str] = mapped_column(sa.Text, nullable=False)


class AssessmentCatalogFlag(Base):
    __tablename__ = "assessment_catalog_flags"

    version_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        sa.ForeignKey("assessment_catalog_versions.id", ondelete="RESTRICT"),
        primary_key=True,
    )
    code: Mapped[str] = mapped_column(sa.Text, primary_key=True)
    position: Mapped[int] = mapped_column(sa.Integer, nullable=False)
    label: Mapped[str] = mapped_column(sa.Text, nullable=False)


class AssessmentCatalogQuestion(Base):
    __tablename__ = "assessment_catalog_questions"

    version_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True)
    id: Mapped[str] = mapped_column(sa.Text, primary_key=True)
    section_id: Mapped[str] = mapped_column(sa.Text, nullable=False)
    position: Mapped[int] = mapped_column(sa.Integer, nullable=False)
    article: Mapped[str] = mapped_column(sa.Text, nullable=False)
    base_risk: Mapped[str] = mapped_column(sa.Text, nullable=False)
    applies_if: Mapped[str] = mapped_column(sa.Text, nullable=False)
    text: Mapped[str] = mapped_column(sa.Text, nullable=False)
    evidence: Mapped[str] = mapped_column(sa.Text, nullable=False)
    corrective_action: Mapped[str] = mapped_column(sa.Text, nullable=False)
    obligation_type: Mapped[str] = mapped_column(sa.Text, nullable=False)
    interpretive_note: Mapped[str] = mapped_column(
        sa.Text, nullable=False, server_default=""
    )
    default_answer: Mapped[str] = mapped_column(sa.Text, nullable=False)
    nature: Mapped[str] = mapped_column(sa.Text, nullable=False)
    applicability_rule: Mapped[dict] = mapped_column(JSONB, nullable=False)
    default_applicability: Mapped[str] = mapped_column(sa.Text, nullable=False)
