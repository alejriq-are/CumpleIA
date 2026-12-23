"""Versiones registradas del RAT (R2).

Una versión es una foto completa e inmutable de una actividad de tratamiento (campos,
listas, sistemas y proveedores) con número por actividad, motivo obligatorio y hash de
integridad. Se registra a mano; el historial automático de cambios vive en `rat_history`.
"""

import uuid
from typing import Any

from fastapi import HTTPException
from sqlalchemy import select, text
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.models import System, TreatmentEvent, TreatmentSystem, TreatmentVersion
from app.services import assessment_support as support
from app.services import rat_history
from app.services.eipd_document_versions import canonical
from app.services.organization_acceptance import member
from app.services.rat import obtener_tratamiento

DOMAIN = "cumpleia.rat.version.v1"


def digest(value: Any) -> str:
    return support.digest({"domain": DOMAIN, "material": value})


async def material(
    db: AsyncSession, organization_id: uuid.UUID, treatment_id: uuid.UUID
) -> dict[str, Any]:
    """Contenido actual de la actividad, sin datos de auditoría que cambian solos."""
    await obtener_tratamiento(db, organization_id, treatment_id)
    snapshot = await rat_history.capture(db, organization_id, treatment_id)
    systems = (
        (
            await db.execute(
                select(System)
                .join(TreatmentSystem, TreatmentSystem.system_id == System.id)
                .where(
                    TreatmentSystem.organization_id == organization_id,
                    TreatmentSystem.treatment_id == treatment_id,
                    System.organization_id == organization_id,
                )
            )
        )
        .scalars()
        .all()
    )
    sections = dict(snapshot["secciones"])
    sections["sistemas"] = rat_history.ordered(
        [rat_history.plain_row(item) for item in systems]
    )
    return {
        "actividad": snapshot["campos"],
        "estado": snapshot["estado"],
        "secciones": sections,
    }


def output(row: TreatmentVersion, *, with_bundle: bool = True) -> dict[str, Any]:
    if digest(row.bundle) != row.bundle_hash:
        support.conflict("Integridad de la versión del RAT no verificable")
    data = dict(
        id=str(row.id),
        organization_id=str(row.organization_id),
        treatment_id=str(row.treatment_id),
        version=row.version,
        created_by=str(row.created_by),
        created_at=row.created_at.isoformat(),
        request_id=str(row.request_id),
        reason=row.reason,
        source_hash=row.source_hash,
        bundle_hash=row.bundle_hash,
    )
    if with_bundle:
        data["bundle"] = row.bundle
    return data


async def history(
    db: AsyncSession, organization_id: uuid.UUID, treatment_id: uuid.UUID
) -> list[TreatmentVersion]:
    await obtener_tratamiento(db, organization_id, treatment_id)
    return list(
        (
            await db.scalars(
                select(TreatmentVersion)
                .where(
                    TreatmentVersion.organization_id == organization_id,
                    TreatmentVersion.treatment_id == treatment_id,
                )
                .order_by(TreatmentVersion.version)
            )
        ).all()
    )


async def preview(
    db: AsyncSession, organization_id: uuid.UUID, treatment_id: uuid.UUID
) -> dict[str, Any]:
    current = await material(db, organization_id, treatment_id)
    rows = await history(db, organization_id, treatment_id)
    return dict(
        material=current,
        source_hash=digest(current),
        latest_version=rows[-1].version if rows else 0,
        latest_source_hash=_source_of(rows[-1]) if rows else None,
    )


def _source_of(row: TreatmentVersion) -> str:
    return row.source_hash


async def detail(
    db: AsyncSession,
    organization_id: uuid.UUID,
    treatment_id: uuid.UUID,
    version_id: uuid.UUID,
) -> dict[str, Any]:
    rows = await history(db, organization_id, treatment_id)
    row = next((item for item in rows if item.id == version_id), None)
    if row is None:
        raise HTTPException(404, detail="Versión del RAT no encontrada")
    return output(row)


async def register(
    db: AsyncSession,
    organization_id: uuid.UUID,
    treatment_id: uuid.UUID,
    actor: uuid.UUID,
    payload: Any,
) -> dict[str, Any]:
    await member(db, organization_id, actor)
    # Orden de bloqueos: primero la solicitud, luego la actividad.
    await db.execute(
        text("SELECT pg_advisory_xact_lock(hashtextextended(:key, 0))"),
        {"key": f"{DOMAIN}:{organization_id}:{actor}:{payload.request_id}"},
    )
    await db.execute(
        text("SELECT pg_advisory_xact_lock(hashtextextended(:key, 0))"),
        {"key": f"{DOMAIN}:series:{organization_id}:{treatment_id}"},
    )
    request_hash = digest(
        dict(treatment_id=str(treatment_id), payload=payload.model_dump(mode="json"))
    )
    previous = await db.scalar(
        select(TreatmentVersion).where(
            TreatmentVersion.organization_id == organization_id,
            TreatmentVersion.created_by == actor,
            TreatmentVersion.request_id == payload.request_id,
        )
    )
    if previous:
        if previous.input_hash != request_hash:
            support.conflict("Solicitud ya utilizada con otro contenido")
        return output(previous)
    current = await material(db, organization_id, treatment_id)
    token = digest(current)
    rows = await history(db, organization_id, treatment_id)
    latest = rows[-1].version if rows else 0
    if (
        token != payload.expected_source_hash
        or latest != payload.expected_latest_version
    ):
        support.conflict(
            "La actividad cambió o hay otra versión nueva: consulta de nuevo antes de registrar"
        )
    bundle = canonical(
        dict(
            **current,
            version=latest + 1,
            predecessor_id=str(rows[-1].id) if rows else None,
            reason=payload.reason,
            registered_by=str(actor),
        )
    )
    row = TreatmentVersion(
        organization_id=organization_id,
        treatment_id=treatment_id,
        created_by=actor,
        request_id=payload.request_id,
        version=latest + 1,
        reason=payload.reason,
        source_hash=token,
        input_hash=request_hash,
        bundle_hash=digest(bundle),
        bundle=bundle,
    )
    db.add(row)
    db.add(
        TreatmentEvent(
            organization_id=organization_id,
            treatment_id=treatment_id,
            actor_profile_id=actor,
            action="version_registrada",
            details={"version": latest + 1, "motivo": payload.reason},
        )
    )
    await db.flush()
    await db.refresh(row)
    return output(row)
