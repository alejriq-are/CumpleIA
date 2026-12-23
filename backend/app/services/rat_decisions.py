"""RAT (R4-2): funciones de decisión y decisiones sobre versiones registradas del RAT.

Mismo modelo que Base y fundamento, con la función otorgada por actividad de tratamiento.
Aceptar exige que la última revisión de la versión sea favorable. La decisión es sobre la
versión exacta; que el RAT siga cambiando después no la invalida.
"""

from uuid import uuid4

from fastapi import HTTPException
from sqlalchemy import text

from app.services import assessment_support as support
from app.services import rat_reviews as reviews
from app.services import rat_versions
from app.services.eipd_version_reviews import rows
from app.services.organization_acceptance import member

DOMAIN = "cumpleia.rat.decision.v1"


def _scope(org, tid):
    return dict(organization_id=org, treatment_id=tid)


async def authorities(db, org, tid):
    await rat_versions.history(db, org, tid)  # 404 si la actividad no existe
    return await rows(
        db,
        """SELECT * FROM treatment_decision_authorities
        WHERE organization_id=:organization_id AND treatment_id=:treatment_id
        ORDER BY created_at, sequence, id""",
        _scope(org, tid),
    )


async def designate(db, org, tid, actor, payload):
    support.gate()
    await rat_versions.history(db, org, tid)
    await reviews._lock(db, org, tid)
    await member(db, org, actor, manage=True)
    await member(db, org, payload.subject_id)
    if payload.action == "grant" and actor == payload.subject_id:
        raise HTTPException(403, detail="No puedes otorgarte la función de decisión")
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
    if payload.action == "revoke" and payload.compatibility_reason is not None:
        raise HTTPException(422, detail="La compatibilidad se documenta al otorgar")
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
            """INSERT INTO treatment_decision_authorities
        (id, organization_id, treatment_id, subject_id, created_by,
         sequence, action, expires_at, reason, reference, compatibility_reason)
        VALUES (:id,:organization_id,:treatment_id,:subject_id,:created_by,
         :sequence,:action,:expires_at,:reason,:reference,:compatibility_reason) RETURNING *""",
            params,
        )
    )[0]


async def history(db, org, tid, vid):
    await reviews.exact(db, org, tid, vid)
    return await rows(
        db,
        """SELECT * FROM treatment_decisions
        WHERE organization_id=:organization_id AND treatment_id=:treatment_id
        AND version_id=:version_id ORDER BY sequence""",
        dict(**_scope(org, tid), version_id=vid),
    )


def acceptance_block(review):
    if not review or review["outcome"] != "favorable":
        return "La última revisión de esta versión debe ser Favorable"
    return None


async def state(db, org, tid, vid, actor):
    version = await reviews.exact(db, org, tid, vid)
    authorities_history = await authorities(db, org, tid)
    entries = await history(db, org, tid, vid)
    reviews_history = await reviews.history(db, org, tid, vid)
    last_review = reviews_history[-1] if reviews_history else None
    faculty = next(
        (e for e in reversed(authorities_history) if e["subject_id"] == actor), None
    )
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
        reason = "Se requiere membresía habilitada para decidir"
    if reason is None and (
        not faculty
        or faculty["action"] != "grant"
        or (faculty["expires_at"] is not None and faculty["expires_at"] <= now)
    ):
        reason = "Se requiere una función de decisión vigente para esta actividad"
    elif (
        reason is None
        and not faculty["compatibility_reason"]
        and any(r["created_by"] == actor for r in reviews_history)
    ):
        reason = "La función debe documentar la compatibilidad de revisión y decisión"
    if version.created_by == actor:
        reason = "No puedes decidir sobre una versión registrada por ti"
    accept_reason = reason or acceptance_block(last_review)
    return dict(
        **_scope(org, tid),
        version_id=vid,
        consulted_by=actor,
        decisions=entries,
        latest_review_id=last_review["id"] if last_review else None,
        authority_id=faculty["id"] if faculty else None,
        authorities=authorities_history,
        may_manage=may_manage,
        can_decide=reason is None,
        blocked_reason=reason,
        acceptance_blocked_reason=accept_reason,
        can_accept=accept_reason is None,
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
        raise HTTPException(404, detail="Solicitud de decisión no encontrada")
    return found


async def record(db, org, tid, vid, actor, payload):
    support.gate()
    await member(db, org, actor)
    await reviews.exact(db, org, tid, vid)
    fingerprint = rat_versions.digest(
        dict(
            domain=DOMAIN,
            version_id=str(vid),
            treatment_id=str(tid),
            payload=payload.model_dump(mode="json"),
        )
    )
    params = dict(org=org, actor=actor, request=payload.request_id)

    async def replay():
        matches = await rows(
            db,
            """SELECT * FROM treatment_decisions
            WHERE organization_id=:org AND created_by=:actor AND request_id=:request""",
            params,
        )
        if matches and matches[0]["input_hash"] != fingerprint:
            support.conflict("Solicitud ya utilizada con otro contenido")
        return matches[0] if matches else None

    previous = await replay()
    if previous:
        return previous
    await db.execute(
        text("SELECT pg_advisory_xact_lock(hashtextextended(:key, 0))"),
        {"key": f"{DOMAIN}:request:{org}:{actor}:{payload.request_id}"},
    )
    previous = await replay()
    if previous:
        return previous
    await reviews._lock(db, org, tid)
    current = await state(db, org, tid, vid, actor)
    if (
        current["authority_id"] is not None
        and payload.expected_authority_id != current["authority_id"]
    ):
        support.conflict("La función cambió; consulta su historial")
    if not current["can_decide"]:
        raise HTTPException(403, detail=current["blocked_reason"])
    entries = current["decisions"]
    if (
        payload.expected_decision_id != (entries[-1]["id"] if entries else None)
        or payload.expected_review_id != current["latest_review_id"]
    ):
        support.conflict("La revisión o decisión previa cambió; consulta el historial")
    if payload.outcome == "acepta" and not current["can_accept"]:
        raise HTTPException(422, detail=current["acceptance_blocked_reason"])
    return (
        await rows(
            db,
            """INSERT INTO treatment_decisions
        (id, organization_id, treatment_id, version_id, created_by,
         sequence, previous_id, review_id, request_id, outcome, reason, reference,
         authority_id, input_hash)
        VALUES (:id,:organization_id,:treatment_id,:version_id,:created_by,
          :sequence,:previous_id,:review_id,:request_id,:outcome,:reason,:reference,
          :authority_id,:input_hash)
        RETURNING *""",
            dict(
                **_scope(org, tid),
                id=uuid4(),
                version_id=vid,
                created_by=actor,
                sequence=len(entries) + 1,
                previous_id=payload.expected_decision_id,
                review_id=payload.expected_review_id,
                request_id=payload.request_id,
                outcome=payload.outcome,
                reason=payload.reason,
                reference=payload.reference,
                authority_id=payload.expected_authority_id,
                input_hash=fingerprint,
            ),
        )
    )[0]
