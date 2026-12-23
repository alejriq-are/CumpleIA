"""Historial automático de cambios del RAT (R1).

Cada operación que modifica una actividad de tratamiento toma una foto simple
antes de cambiar (`capture`) y, al terminar, compara con el estado nuevo y
agrega eventos de solo agregado (`record`). Se registra un evento por cada
sección que cambió, con los valores de antes y después. Si no cambió nada, no
se registra nada. Todo ocurre en la misma transacción que el cambio.
"""

import uuid
from datetime import date, datetime
from typing import Any

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.models import (
    InternationalTransfer,
    System,
    Treatment,
    TreatmentDataCategory,
    TreatmentDataSource,
    TreatmentDataSubject,
    TreatmentEvent,
    TreatmentPurpose,
    TreatmentSystem,
    TreatmentVendor,
    Vendor,
)

_SCALAR_FIELDS = (
    "name",
    "description",
    "organization_role",
    "business_area",
    "systems_declaration",
    "vendors_declaration",
    "international_transfers_declaration",
    "start_date",
    "last_reviewed_at",
    "next_review_at",
    "data_flow_description",
    "retention_rule",
    "deletion_method",
    "has_automated_decisions",
    "automated_decision_description",
)

# Campos de las filas hijas que no describen el contenido del RAT.
_ROW_EXCLUDED = {
    "id",
    "organization_id",
    "treatment_id",
    "created_by",
    "updated_by",
    "created_at",
    "updated_at",
}

_SECTIONS: tuple[tuple[str, str, Any], ...] = (
    ("finalidades", "finalidades_modificadas", TreatmentPurpose),
    ("categorias_datos", "categorias_datos_modificadas", TreatmentDataCategory),
    ("titulares_datos", "titulares_datos_modificados", TreatmentDataSubject),
    ("fuentes_datos", "fuentes_datos_modificadas", TreatmentDataSource),
    ("proveedores", "proveedores_modificados", TreatmentVendor),
    ("transferencias", "transferencias_modificadas", InternationalTransfer),
)


def _plain(value: Any) -> Any:
    if isinstance(value, datetime | date):
        return value.isoformat()
    if isinstance(value, uuid.UUID):
        return str(value)
    return value


def plain_row(item: Any) -> dict[str, Any]:
    return {
        column.key: _plain(getattr(item, column.key))
        for column in item.__mapper__.column_attrs
        if column.key not in _ROW_EXCLUDED
    }


def ordered(rows: list[dict[str, Any]]) -> list[dict[str, Any]]:
    return sorted(rows, key=lambda item: repr(sorted(item.items())))


async def capture(
    db: AsyncSession, organization_id: uuid.UUID, treatment_id: uuid.UUID
) -> dict[str, Any]:
    """Foto simple del estado actual de la actividad y de sus listas."""
    treatment = (
        await db.execute(
            select(Treatment).where(
                Treatment.id == treatment_id,
                Treatment.organization_id == organization_id,
            )
        )
    ).scalar_one_or_none()
    snapshot: dict[str, Any] = {
        "existe": treatment is not None,
        "campos": {},
        "estado": None,
        "secciones": {},
    }
    if treatment is None:
        return snapshot
    snapshot["campos"] = {
        field: _plain(getattr(treatment, field)) for field in _SCALAR_FIELDS
    }
    snapshot["estado"] = treatment.status
    for key, _action, model in _SECTIONS:
        rows = (
            (
                await db.execute(
                    select(model).where(
                        model.organization_id == organization_id,
                        model.treatment_id == treatment_id,
                    )
                )
            )
            .scalars()
            .all()
        )
        items = [plain_row(item) for item in rows]
        if key == "proveedores":
            names = dict(
                (
                    await db.execute(
                        select(Vendor.id, Vendor.name).where(
                            Vendor.organization_id == organization_id
                        )
                    )
                ).all()
            )
            for item in items:
                item["nombre"] = names.get(uuid.UUID(item["vendor_id"]))
        snapshot["secciones"][key] = ordered(items)
    systems = (
        await db.execute(
            select(System.id, System.name)
            .join(TreatmentSystem, TreatmentSystem.system_id == System.id)
            .where(
                TreatmentSystem.organization_id == organization_id,
                TreatmentSystem.treatment_id == treatment_id,
                System.organization_id == organization_id,
            )
        )
    ).all()
    snapshot["secciones"]["sistemas"] = ordered(
        [{"system_id": str(item.id), "nombre": item.name} for item in systems]
    )
    return snapshot


async def record(
    db: AsyncSession,
    organization_id: uuid.UUID,
    treatment_id: uuid.UUID,
    actor_profile_id: uuid.UUID,
    before: dict[str, Any],
    *,
    created: bool = False,
) -> list[TreatmentEvent]:
    """Compara con la foto previa y agrega los eventos de lo que cambió."""
    after = await capture(db, organization_id, treatment_id)
    events: list[tuple[str, dict[str, Any]]] = []
    if created:
        events.append(("creada", {"nombre": after["campos"].get("name")}))
    else:
        changed = {
            field: {"antes": before["campos"].get(field), "despues": value}
            for field, value in after["campos"].items()
            if before["campos"].get(field) != value
        }
        if changed:
            events.append(("campos_modificados", {"campos": changed}))
        if before["estado"] != after["estado"]:
            events.append(
                (
                    "estado_cambiado",
                    {"antes": before["estado"], "despues": after["estado"]},
                )
            )
        sections = [(key, action) for key, action, _model in _SECTIONS] + [
            ("sistemas", "sistemas_modificados")
        ]
        for key, action in sections:
            old = before["secciones"].get(key, [])
            new = after["secciones"].get(key, [])
            if old != new:
                events.append((action, {"antes": old, "despues": new}))
    rows = [
        TreatmentEvent(
            organization_id=organization_id,
            treatment_id=treatment_id,
            actor_profile_id=actor_profile_id,
            action=action,
            details=details,
        )
        for action, details in events
    ]
    db.add_all(rows)
    if rows:
        await db.flush()
    return rows


async def listar(
    db: AsyncSession, organization_id: uuid.UUID, treatment_id: uuid.UUID
) -> list[TreatmentEvent]:
    result = await db.execute(
        select(TreatmentEvent)
        .where(
            TreatmentEvent.organization_id == organization_id,
            TreatmentEvent.treatment_id == treatment_id,
        )
        .order_by(TreatmentEvent.created_at.desc(), TreatmentEvent.id.desc())
    )
    return list(result.scalars().all())
