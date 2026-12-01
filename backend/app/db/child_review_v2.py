"""Facultad de revision y revisiones de infancia (politica V2); historial ficticio de solo agregado."""

import uuid

import sqlalchemy as sa
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base
from app.db.organization_acceptance import Identity

POLICY_REFERENCE = "m3-t1-infancia-revision-v2"


class EipdChildReviewAuthority(Identity, Base):
    __tablename__ = "eipd_child_review_authorities"
    __table_args__ = (
        sa.Index(
            "ix_eipd_child_review_authorities_history",
            "organization_id",
            "assessment_id",
            "created_at",
            "id",
        ),
        sa.ForeignKeyConstraint(
            ["assessment_id", "treatment_id", "organization_id"],
            [
                "legal_assessments.id",
                "legal_assessments.treatment_id",
                "legal_assessments.organization_id",
            ],
            ondelete="RESTRICT",
        ),
        sa.UniqueConstraint(
            "assessment_id",
            "actor_id",
            "revision",
            name="uq_child_review_authority_revision",
        ),
        sa.UniqueConstraint(
            "id",
            "assessment_id",
            "treatment_id",
            "organization_id",
            "actor_id",
            name="uq_child_review_authority_identity",
        ),
        sa.CheckConstraint("data_kind='ficticios'", name="data_kind"),
        sa.CheckConstraint("revision>0", name="revision"),
        sa.CheckConstraint("action IN ('otorgar','revocar')", name="action"),
        sa.CheckConstraint(
            "btrim(faculty_reference)<>'' AND btrim(evidence_reference)<>''",
            name="evidence",
        ),
        sa.CheckConstraint(
            "action='revocar' OR actor_id<>created_by", name="no_self_grant"
        ),
    )
    revision: Mapped[int] = mapped_column(sa.Integer, nullable=False)
    action: Mapped[str] = mapped_column(sa.Text, nullable=False)
    faculty_reference: Mapped[str] = mapped_column(sa.Text, nullable=False)
    evidence_reference: Mapped[str] = mapped_column(sa.Text, nullable=False)


class EipdChildReviewV2(Identity, Base):
    __tablename__ = "eipd_child_reviews_v2"
    __table_args__ = (
        sa.Index(
            "ix_eipd_child_reviews_v2_history",
            "organization_id",
            "assessment_id",
            "created_at",
            "id",
        ),
        sa.UniqueConstraint(
            "organization_id",
            "actor_id",
            "request_id",
            name="uq_child_review_v2_request",
        ),
        sa.ForeignKeyConstraint(
            [
                "authority_id",
                "assessment_id",
                "treatment_id",
                "organization_id",
                "actor_id",
            ],
            [
                "eipd_child_review_authorities.id",
                "eipd_child_review_authorities.assessment_id",
                "eipd_child_review_authorities.treatment_id",
                "eipd_child_review_authorities.organization_id",
                "eipd_child_review_authorities.actor_id",
            ],
            ondelete="RESTRICT",
        ),
        sa.ForeignKeyConstraint(
            [
                "resolution_id",
                "assessment_id",
                "treatment_id",
                "organization_id",
                "document_hash",
                "context_hash",
                "child_material_hash",
            ],
            [
                "eipd_child_resolutions.id",
                "eipd_child_resolutions.assessment_id",
                "eipd_child_resolutions.treatment_id",
                "eipd_child_resolutions.organization_id",
                "eipd_child_resolutions.document_hash",
                "eipd_child_resolutions.context_hash",
                "eipd_child_resolutions.child_material_hash",
            ],
            ondelete="RESTRICT",
        ),
        sa.CheckConstraint("data_kind='ficticios'", name="data_kind"),
        sa.CheckConstraint(
            "outcome IN ('favorable','requiere_cambios','no_continuar')", name="outcome"
        ),
        sa.CheckConstraint("created_by=actor_id", name="actor_identity"),
        sa.CheckConstraint(f"policy_reference='{POLICY_REFERENCE}'", name="policy"),
        sa.CheckConstraint(
            "document_hash ~ '^[0-9a-f]{64}$' AND context_hash ~ '^[0-9a-f]{64}$' AND child_material_hash ~ '^[0-9a-f]{64}$' AND input_hash ~ '^[0-9a-f]{64}$'",
            name="hashes",
        ),
        sa.CheckConstraint(
            "btrim(rationale)<>'' AND btrim(review_reference)<>''", name="human"
        ),
    )
    authority_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), nullable=False)
    resolution_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), nullable=False)
    request_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), nullable=False)
    input_hash: Mapped[str] = mapped_column(sa.Text, nullable=False)
    outcome: Mapped[str] = mapped_column(sa.Text, nullable=False)
    rationale: Mapped[str] = mapped_column(sa.Text, nullable=False)
    review_reference: Mapped[str] = mapped_column(sa.Text, nullable=False)
    policy_reference: Mapped[str] = mapped_column(
        sa.Text, nullable=False, default=POLICY_REFERENCE
    )
    document_hash: Mapped[str] = mapped_column(sa.Text, nullable=False)
    context_hash: Mapped[str] = mapped_column(sa.Text, nullable=False)
    child_material_hash: Mapped[str] = mapped_column(sa.Text, nullable=False)
