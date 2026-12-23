"""RAT (R4-1): funciones de revisión y revisiones de versiones registradas del RAT.

Mismo modelo que Base y fundamento, pero la función se otorga por actividad de tratamiento.
Solo se agregan registros; las reglas de separación se repiten en la base de datos.
"""

import json
import uuid
from typing import Any
from uuid import uuid4

from fastapi import HTTPException
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.services import assessment_support as support
from app.services import rat_versions
from app.services.eipd_version_reviews import rows
from app.services.organization_acceptance import member

DOMAIN = "cumpleia.rat.review.v1"


def _scope(org: uuid.UUID, tid: uuid.UUID) -> dict[str, Any]:
    return dict(organization_id=org, treatment_id=tid)


async def _lock(db: AsyncSession, org: uuid.UUID, tid: uuid.UUID) -> None:
    # Misma clave que usa el disparador de la base de datos.
    await db.execute(
        text("SELECT pg_advisory_xact_lock(hashtextextended(:key, 0))"),
        {"key": f"{DOMAIN}:{org}:{tid}"},
    )


async def exact(db: AsyncSession, org: uuid.UUID, tid: uuid.UUID, vid: uuid.UUID):
    history = await rat_versions.history(db, org, tid)
    row = next((r for r in history if r.id == vid), None)
    if row is None:
        raise HTTPException(404, detail="Versión del RAT no encontrada")
    rat_versions.output(row)  # Verifica la integridad de la versión antes de usarla.
    return row


async def authorities(db: AsyncSession, org: uuid.UUID, tid: uuid.UUID):
    await rat_versions.history(db, org, tid)  # 404 si la actividad no existe
    return await rows(
        db,
        """SELECT * FROM treatment_review_authorities
        WHERE organization_id=:organization_id AND treatment_id=:treatment_id
        ORDER BY created_at, sequence, id""",
        _scope(org, tid),
    )


async def designate(db, org, tid, actor, payload):
    support.gate()
    await rat_versions.history(db, org, tid)
    await _lock(db, org, tid)
    await member(db, org, actor, manage=True)
    await member(db, org, payload.subject_id)
    if payload.action == "grant" and actor == payload.subject_id:
        raise HTTPException(403, detail="No puedes otorgarte la función de revisión")
    events = await authorities(db, org, tid)
    last = next(
        (e for e in reversed(events) if e["subject_id"] == payload.subject_id), None
    )
    if payload.expected_sequence != (last["sequence"] if last else 0):
        support.conflict("La función cambió; consulta su historial")
    now = await db.scalar(text("SELECT clock_timestamp()"))
    if payload.expires_at is not None and (
        payload.action != "grant"
        or payload.expires_at.tzinfo is None
        or payload.expires_at <= now
    ):
        raise HTTPException(422, detail="Vencimiento futuro con zona horaria requerido")
    params = dict(
        **_scope(org, tid),
        id=uuid4(),
        created_by=actor,
        sequence=payload.expected_sequence + 1,
        **payload.model_dump(exclude={"expected_sequence"}),
    )
    return (
        await rows(
            db,
            """INSERT INTO treatment_review_authorities
        (id, organization_id, treatment_id, subject_id, created_by,
         sequence, action, expires_at, reason, reference)
        VALUES (:id,:organization_id,:treatment_id,:subject_id,:created_by,
         :sequence,:action,:expires_at,:reason,:reference) RETURNING *""",
            params,
        )
    )[0]


async def history(db, org, tid, vid):
    await exact(db, org, tid, vid)
    return await rows(
        db,
        """SELECT * FROM treatment_reviews
        WHERE organization_id=:organization_id AND treatment_id=:treatment_id
        AND version_id=:version_id ORDER BY sequence""",
        dict(**_scope(org, tid), version_id=vid),
    )


async def state(db, org, tid, vid, actor):
    version = await exact(db, org, tid, vid)
    events = await authorities(db, org, tid)
    last = next((e for e in reversed(events) if e["subject_id"] == actor), None)
    now = await db.scalar(text("SELECT clock_timestamp()"))
    reason = None
    may_manage = False
    try:
        await member(db, org, actor, manage=True)
        may_manage = True
    except HTTPException:
        pass
    try:
        await member(db, org, actor)
    except HTTPException:
        reason = "Se requiere membresía habilitada para revisar"
    if (
        not last
        or last["action"] != "grant"
        or (last["expires_at"] is not None and last["expires_at"] <= now)
    ):
        reason = "Se requiere una función de revisión vigente para esta actividad"
    if version.created_by == actor:
        reason = "No puedes revisar una versión registrada por ti"
    return dict(
        version_id=vid,
        organization_id=org,
        treatment_id=tid,
        reviews=await history(db, org, tid, vid),
        authority_id=last["id"] if last else None,
        blocked_reason=reason,
        can_review=reason is None,
        may_manage=may_manage,
        authorities=events,
    )


async def lookup(db, org, tid, vid, actor, request_id):
    entries = await history(db, org, tid, vid)
    found = next(
        (
            e
            for e in entries
            if e["created_by"] == actor and e["request_id"] == request_id
        ),
        None,
    )
    if found is None:
        raise HTTPException(404, detail="Solicitud de revisión no encontrada")
    return found


async def record(db, org, tid, vid, actor, payload):
    support.gate()
    # La solicitud va antes que la actividad en el orden de bloqueos.
    await db.execute(
        text("SELECT pg_advisory_xact_lock(hashtextextended(:key,0))"),
        {"key": f"{DOMAIN}:request:{org}:{actor}:{payload.request_id}"},
    )
    await _lock(db, org, tid)
    await member(db, org, actor)
    await exact(db, org, tid, vid)
    fingerprint = rat_versions.digest(
        dict(
            version_id=str(vid),
            treatment_id=str(tid),
            payload=payload.model_dump(mode="json"),
        )
    )
    previous = await rows(
        db,
        """SELECT * FROM treatment_reviews
        WHERE organization_id=:org AND created_by=:actor AND request_id=:request""",
        dict(org=org, actor=actor, request=payload.request_id),
    )
    if previous:
        if previous[0]["input_hash"] != fingerprint:
            support.conflict("Solicitud ya utilizada con otro contenido")
        return previous[0]
    current = await state(db, org, tid, vid, actor)
    if not current["can_review"]:
        raise HTTPException(403, detail=current["blocked_reason"])
    if payload.authority_id != current["authority_id"]:
        support.conflict("La función cambió; consulta su historial")
    entries = current["reviews"]
    last = entries[-1] if entries else None
    if payload.expected_previous_id != (last["id"] if last else None):
        support.conflict("La revisión previa cambió; consulta el historial")
    params = dict(
        **_scope(org, tid),
        id=uuid4(),
        version_id=vid,
        created_by=actor,
        sequence=len(entries) + 1,
        previous_id=payload.expected_previous_id,
        input_hash=fingerprint,
        observations=json.dumps(
            [item.model_dump(mode="json") for item in payload.observations]
        ),
        **payload.model_dump(
            exclude={"expected_previous_id", "data_kind", "observations"}
        ),
    )
    return (
        await rows(
            db,
            """INSERT INTO treatment_reviews
        (id,organization_id,treatment_id,version_id,created_by,sequence,
         previous_id,request_id,outcome,reason,reference,authority_id,input_hash,observations)
        VALUES (:id,:organization_id,:treatment_id,:version_id,:created_by,
         :sequence,:previous_id,:request_id,:outcome,:reason,:reference,:authority_id,:input_hash,
         CAST(:observations AS jsonb))
        RETURNING *""",
            params,
        )
    )[0]
