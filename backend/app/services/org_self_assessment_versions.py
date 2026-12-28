"""F5c: versiones registradas e inmutables de la autoevaluación completa.

Registrar toma lo ya guardado (nunca campos del navegador), lo calcula en el servidor y guarda
una fotografía de solo agregado con huella SHA-256. Incluye las reglas con que se calcularon los
plazos (fecha de vigencia, fecha de la evaluación, tamaño de la empresa y política de plazos).
"""

import uuid
from datetime import date

from fastapi import HTTPException
from sqlalchemy import select, text
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.assessment_catalog import AssessmentCatalogVersion
from app.db.models import Organization, Profile
from app.db.org_self_assessment import OrgSelfAssessmentVersion as Version
from app.schemas.org_self_assessment_versions import OrgSelfAssessmentVersionRegister
from app.services import assessment_support as support
from app.services import org_self_assessment as svc
from app.services.eipd_document_versions import canonical

DOMAIN = "cumpleia.org_self_assessment.registered.v1"


def digest(value) -> str:
    return support.digest({"domain": DOMAIN, "material": value})


async def _names(db: AsyncSession, ids: set[uuid.UUID]) -> dict[uuid.UUID, str]:
    if not ids:
        return {}
    rows = await db.execute(
        select(Profile.id, Profile.full_name, Profile.email).where(Profile.id.in_(ids))
    )
    return {r.id: ((r.full_name or "").strip() or r.email) for r in rows}


async def history_rows(
    db: AsyncSession, org: uuid.UUID, assessment_id: uuid.UUID
) -> list[Version]:
    return list(
        (
            await db.scalars(
                select(Version)
                .where(
                    Version.organization_id == org,
                    Version.assessment_id == assessment_id,
                )
                .order_by(Version.version)
            )
        ).all()
    )


def summary_of(row: Version) -> dict:
    results = row.bundle["results"]
    return {
        "id": str(row.id),
        "version": row.version,
        "created_at": row.created_at.isoformat(),
        "note": row.note,
        "bundle_hash": row.bundle_hash,
        "gaps_total": results["summary"]["gaps_total"],
        "gaps_by_risk": results["summary"]["gaps_by_risk"],
        "opportunities_total": results["summary"]["opportunities_total"],
        "assessment_date": row.bundle["rules"]["assessment_date"],
    }


async def history(db: AsyncSession, org: uuid.UUID, assessment_id: uuid.UUID | None):
    if assessment_id is None:
        return []
    rows = await history_rows(db, org, assessment_id)
    names = await _names(db, {r.created_by for r in rows})
    return [summary_of(r) | {"registered_by": names.get(r.created_by)} for r in rows]


async def output(db: AsyncSession, row: Version) -> dict:
    if digest(row.bundle) != row.bundle_hash:
        support.conflict("Integridad de la versión no verificable")
    names = await _names(db, {row.created_by})
    return summary_of(row) | {
        "registered_by": names.get(row.created_by),
        "request_id": str(row.request_id),
        "source_hash": row.source_hash,
        "bundle": row.bundle,
    }


async def _material(
    db: AsyncSession,
    org: uuid.UUID,
    version: AssessmentCatalogVersion,
    today: date,
    assessment,
    profile_id: uuid.UUID,
) -> dict:
    """Todo lo que se congela, calculado en el servidor a partir de lo ya guardado."""
    results = await svc.build_results(db, org, version, today, assessment)
    evaluation = await svc.build_evaluation(db, org, version, profile_id, assessment)
    size = await db.scalar(select(Organization.size).where(Organization.id == org))
    return canonical(
        {
            "catalog_version": version.version,
            "rules": {
                "effective_date": results["effective_date"],
                "assessment_date": results["assessment_date"],
                "before_effective": results["before_effective"],
                "company_size": size,
                "deadline_policy": results["deadline_policy"],
            },
            "scope": evaluation["scope"],
            "question_overrides": evaluation["question_overrides"],
            "answers": evaluation["answers"],
            "progress": evaluation["progress"],
            "results": {
                "legal_caveat": results["legal_caveat"],
                "summary": results["summary"],
                "gaps": results["gaps"],
                "opportunities": results["opportunities"],
            },
        }
    )


async def preview(
    db: AsyncSession,
    org: uuid.UUID,
    version: AssessmentCatalogVersion,
    today: date,
    profile_id: uuid.UUID,
) -> dict:
    assessment = await svc.find_assessment(db, org, version.id)
    material = await _material(db, org, version, today, assessment, profile_id)
    rows = await history_rows(db, org, assessment.id) if assessment else []
    return {
        "can_register": assessment is not None,
        "source_hash": digest(material),
        "latest_version": rows[-1].version if rows else 0,
        "bundle": material,
    }


async def register(
    db: AsyncSession,
    org: uuid.UUID,
    version: AssessmentCatalogVersion,
    today: date,
    actor: uuid.UUID,
    payload: OrgSelfAssessmentVersionRegister,
) -> dict:
    # La clave de solicitud es por organización y persona; luego se serializa la numeración.
    await db.execute(
        text("SELECT pg_advisory_xact_lock(hashtextextended(:key, 0))"),
        {"key": f"{DOMAIN}:{org}:{actor}:{payload.request_id}"},
    )
    request_hash = digest(
        {"organization_id": str(org), "payload": payload.model_dump(mode="json")}
    )
    previous = await db.scalar(
        select(Version).where(
            Version.organization_id == org,
            Version.created_by == actor,
            Version.request_id == payload.request_id,
        )
    )
    if previous is not None:
        if previous.input_hash != request_hash:
            support.conflict("Solicitud ya utilizada con otro contenido")
        return await output(db, previous)
    assessment = await svc.find_assessment(db, org, version.id)
    if assessment is None:
        raise HTTPException(
            status_code=409,
            detail="Todavía no hay respuestas guardadas: no hay nada que registrar.",
        )
    await db.execute(
        text("SELECT pg_advisory_xact_lock(hashtextextended(:key, 0))"),
        {"key": f"{DOMAIN}:series:{assessment.id}"},
    )
    material = await _material(db, org, version, today, assessment, actor)
    token = digest(material)
    rows = await history_rows(db, org, assessment.id)
    latest = rows[-1].version if rows else 0
    if (
        token != payload.expected_source_hash
        or latest != payload.expected_latest_version
    ):
        support.conflict(
            "La evaluación cambió: consulta la vista previa de nuevo antes de registrar"
        )
    bundle = canonical(
        {
            **material,
            "version": latest + 1,
            "predecessor_id": str(rows[-1].id) if rows else None,
            "note": payload.note,
            "registered_by": str(actor),
        }
    )
    row = Version(
        organization_id=org,
        assessment_id=assessment.id,
        catalog_version_id=version.id,
        version=latest + 1,
        created_by=actor,
        request_id=payload.request_id,
        data_kind="ficticios",
        note=payload.note,
        source_hash=token,
        input_hash=request_hash,
        bundle_hash=digest(bundle),
        bundle=bundle,
    )
    db.add(row)
    await db.flush()
    await db.refresh(row)
    return await output(db, row)


async def detail(db: AsyncSession, org: uuid.UUID, version_id: uuid.UUID) -> dict:
    row = await db.scalar(
        select(Version).where(Version.id == version_id, Version.organization_id == org)
    )
    if row is None:
        raise HTTPException(status_code=404, detail="Versión no encontrada")
    return await output(db, row)
