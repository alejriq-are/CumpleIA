"""Autoevaluación (F2): datos de la persona (RLS por persona)."""

import uuid
from datetime import datetime

import sqlalchemy as sa
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base


class ProfileCommercialData(Base):
    __tablename__ = "profile_commercial_data"

    profile_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), sa.ForeignKey("profiles.id"), primary_key=True
    )
    phone: Mapped[str] = mapped_column(sa.Text, nullable=False)
    company_name: Mapped[str] = mapped_column(sa.Text, nullable=False)
    rut: Mapped[str] = mapped_column(sa.Text, nullable=False)
    industry: Mapped[str] = mapped_column(sa.Text, nullable=False)
    size: Mapped[str] = mapped_column(sa.Text, nullable=False)
    notice_version: Mapped[str] = mapped_column(sa.Text, nullable=False)
    notice_accepted_at: Mapped[datetime] = mapped_column(
        sa.TIMESTAMP(timezone=True), nullable=False
    )
    commercial_opt_in: Mapped[bool] = mapped_column(
        sa.Boolean, nullable=False, server_default="false"
    )
    commercial_opt_in_at: Mapped[datetime | None] = mapped_column(
        sa.TIMESTAMP(timezone=True), nullable=True
    )
    created_at: Mapped[datetime] = mapped_column(
        sa.TIMESTAMP(timezone=True), nullable=False, server_default=sa.func.now()
    )
    updated_at: Mapped[datetime] = mapped_column(
        sa.TIMESTAMP(timezone=True), nullable=False, server_default=sa.func.now()
    )


class SelfAssessment(Base):
    __tablename__ = "self_assessments"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
        server_default=sa.text("gen_random_uuid()"),
    )
    profile_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), sa.ForeignKey("profiles.id"), nullable=False
    )
    catalog_version_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        sa.ForeignKey("assessment_catalog_versions.id"),
        nullable=False,
    )
    status: Mapped[str] = mapped_column(
        sa.Text, nullable=False, server_default="borrador"
    )
    created_at: Mapped[datetime] = mapped_column(
        sa.TIMESTAMP(timezone=True), nullable=False, server_default=sa.func.now()
    )
    updated_at: Mapped[datetime] = mapped_column(
        sa.TIMESTAMP(timezone=True), nullable=False, server_default=sa.func.now()
    )


class SelfAssessmentAnswer(Base):
    __tablename__ = "self_assessment_answers"

    assessment_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True
    )
    question_id: Mapped[str] = mapped_column(sa.Text, primary_key=True)
    catalog_version_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), nullable=False
    )
    answer: Mapped[str] = mapped_column(sa.Text, nullable=False)
    note: Mapped[str | None] = mapped_column(sa.Text, nullable=True)
    updated_at: Mapped[datetime] = mapped_column(
        sa.TIMESTAMP(timezone=True), nullable=False, server_default=sa.func.now()
    )
