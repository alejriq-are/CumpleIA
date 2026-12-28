"""F5d: funciones, revisiones y decisiones sobre versiones registradas de la autoevaluación.

Mismo modelo que el RAT (R4), con la función otorgada por evaluación de la organización. Solo se
agregan registros; las reglas se repiten con disparadores en la base de datos:
- nadie se otorga una función a sí mismo; Administrador y Propietario no la reciben automáticamente;
- quien registró la versión no la revisa ni decide sobre ella (separación estricta);
- la revisión favorable y la aceptación exigen una versión completa (sin supuestos ni preguntas
  aplicables pendientes); aceptar exige que la última revisión de esa versión sea favorable;
- si quien decide también revisó esa versión, su función debe documentar la compatibilidad.
"""

import json
import uuid
from typing import Any, Literal
from uuid import uuid4

from fastapi import HTTPException
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.org_self_assessment import OrgSelfAssessmentVersion as Version
from app.services import assessment_support as support
from app.services import org_self_assessment_versions as versions_svc
from app.services.eipd_version_reviews import rows
from app.services.organization_acceptance import member

DOMAIN = "cumpleia.org_self_assessment.review.v1"
Kind = Literal["review", "decision"]
AUTH_TABLE = {
    "review": "org_self_assessment_review_authorities",
    "decision": "org_self_assessment_decision_authorities",
}
INCOMPLETE = (
    "La versión está incompleta: quedan supuestos o preguntas aplicables sin responder"
)


def _scope(org: uuid.UUID, aid: uuid.UUID) -> dict[str, Any]:
    return dict(organization_id=org, assessment_id=aid)


async def _lock(db: AsyncSession, org: uuid.UUID, aid: uuid.UUID) -> None:
    # Misma clave que usan los disparadores de la base de datos.
    await db.execute(
        text("SELECT pg_advisory_xact_lock(hashtextextended(:key, 0))"),
        {"key": f"{DOMAIN}:{org}:{aid}"},
    )


async def _names(db: AsyncSession, items: list[dict], keys: tuple[str, ...]):
    ids = {i[k] for i in items for k in keys}
    names = await versions_svc._names(db, ids)
    return [i | {f"{k}_name": names.get(i[k]) for k in keys} for i in items]


def missing_for_acceptance(row: Version) -> str | None:
    """Una versión incompleta se conserva, pero no se revisa favorable ni se acepta."""
    summary = row.bundle["results"]["summary"]
    if (
        summary.get("pending_flags", 1)
        or summary.get("pending_questions", 1)
        or summary.get("unanswered_applicable_questions", 1)
    ):
        return INCOMPLETE
    return None


async def exact(
    db: AsyncSession, org: uuid.UUID, aid: uuid.UUID, vid: uuid.UUID
) -> Version:
    rows_ = await versions_svc.history_rows(db, org, aid)
    row = next((r for r in rows_ if r.id == vid), None)
    if row is None:
        raise HTTPException(404, detail="Versión no encontrada")
    await versions_svc.output(db, row)  # verifica la integridad antes de usarla
    return row


async def authorities(db, org, aid, kind: Kind):
    events = await rows(
        db,
        f"""SELECT * FROM {AUTH_TABLE[kind]}
        WHERE organization_id=:organization_id AND assessment_id=:assessment_id
        ORDER BY created_at, sequence, id""",
        _scope(org, aid),
    )
    return await _names(db, events, ("subject_id", "created_by"))


def _current(events: list[dict], subject: uuid.UUID, now):
    last = next((e for e in reversed(events) if e["subject_id"] == subject), None)
    valid = (
        last is not None
        and last["action"] == "grant"
        and (last["expires_at"] is None or last["expires_at"] > now)
    )
    return last, valid


async def designate(db, org, aid, actor, kind: Kind, payload):
    await _lock(db, org, aid)
    await member(db, org, actor, manage=True)
    await member(db, org, payload.subject_id)
    if payload.action == "grant" and actor == payload.subject_id:
        raise HTTPException(403, detail="No puedes otorgarte esta función")
    events = await authorities(db, org, aid, kind)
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
    values = dict(
        **_scope(org, aid),
        id=uuid4(),
        created_by=actor,
        sequence=payload.expected_sequence + 1,
        **payload.model_dump(exclude={"expected_sequence"}),
    )
    compat = ", compatibility_reason" if kind == "decision" else ""
    compat_value = ", :compatibility_reason" if kind == "decision" else ""
    created = (
        await rows(
            db,
            f"""INSERT INTO {AUTH_TABLE[kind]}
            (id, organization_id, assessment_id, subject_id, created_by, sequence, action,
             expires_at, reason, reference{compat})
            VALUES (:id,:organization_id,:assessment_id,:subject_id,:created_by,:sequence,
             :action,:expires_at,:reason,:reference{compat_value}) RETURNING *""",
            values,
        )
    )[0]
    return (await _names(db, [created], ("subject_id", "created_by")))[0]


async def reviews_history(db, org, aid, vid):
    await exact(db, org, aid, vid)
    items = await rows(
        db,
        """SELECT * FROM org_self_assessment_reviews
        WHERE organization_id=:organization_id AND assessment_id=:assessment_id
        AND version_id=:version_id ORDER BY sequence""",
        dict(**_scope(org, aid), version_id=vid),
    )
    return await _names(db, items, ("created_by",))


async def decisions_history(db, org, aid, vid):
    await exact(db, org, aid, vid)
    items = await rows(
        db,
        """SELECT * FROM org_self_assessment_decisions
        WHERE organization_id=:organization_id AND assessment_id=:assessment_id
        AND version_id=:version_id ORDER BY sequence""",
        dict(**_scope(org, aid), version_id=vid),
    )
    return await _names(db, items, ("created_by",))


async def _manage_flag(db, org, actor) -> bool:
    try:
        await member(db, org, actor, manage=True)
        return True
    except HTTPException:
        return False


async def _is_member(db, org, actor) -> bool:
    try:
        await member(db, org, actor)
        return True
    except HTTPException:
        return False


async def review_state(db, org, aid, vid, actor):
    version = await exact(db, org, aid, vid)
    events = await authorities(db, org, aid, "review")
    now = await db.scalar(text("SELECT clock_timestamp()"))
    last, valid = _current(events, actor, now)
    reason = None
    if not await _is_member(db, org, actor):
        reason = "Se requiere membresía habilitada para revisar"
    elif not valid:
        reason = "Se requiere una función de revisión vigente"
    if version.created_by == actor:
        reason = "No puedes revisar una versión registrada por ti"
    incomplete = missing_for_acceptance(version)
    return dict(
        version_id=vid,
        organization_id=org,
        assessment_id=aid,
        reviews=await reviews_history(db, org, aid, vid),
        authority_id=last["id"] if last else None,
        blocked_reason=reason,
        can_review=reason is None,
        favorable_blocked_reason=incomplete,
        may_manage=await _manage_flag(db, org, actor),
        authorities=events,
    )


async def decision_state(db, org, aid, vid, actor):
    version = await exact(db, org, aid, vid)
    events = await authorities(db, org, aid, "decision")
    entries = await decisions_history(db, org, aid, vid)
    reviews = await reviews_history(db, org, aid, vid)
    last_review = reviews[-1] if reviews else None
    now = await db.scalar(text("SELECT clock_timestamp()"))
    faculty, valid = _current(events, actor, now)
    reason = None
    if not await _is_member(db, org, actor):
        reason = "Se requiere membresía habilitada para decidir"
    elif not valid:
        reason = "Se requiere una función de decisión vigente"
    elif not faculty["compatibility_reason"] and any(
        r["created_by"] == actor for r in reviews
    ):
        reason = "La función debe documentar la compatibilidad de revisión y decisión"
    if version.created_by == actor:
        reason = "No puedes decidir sobre una versión registrada por ti"
    accept = reason
    if accept is None:
        if not last_review or last_review["outcome"] != "favorable":
            accept = "La última revisión de esta versión debe ser Favorable"
        else:
            accept = missing_for_acceptance(version)
    return dict(
        version_id=vid,
        organization_id=org,
        assessment_id=aid,
        consulted_by=actor,
        decisions=entries,
        latest_review_id=last_review["id"] if last_review else None,
        authority_id=faculty["id"] if faculty else None,
        authorities=events,
        may_manage=await _manage_flag(db, org, actor),
        can_decide=reason is None,
        blocked_reason=reason,
        acceptance_blocked_reason=accept,
        can_accept=accept is None,
    )


async def _replay(db, table, org, actor, request_id, fingerprint):
    matches = await rows(
        db,
        f"""SELECT * FROM {table}
        WHERE organization_id=:org AND created_by=:actor AND request_id=:request""",
        dict(org=org, actor=actor, request=request_id),
    )
    if matches and matches[0]["input_hash"] != fingerprint:
        support.conflict("Solicitud ya utilizada con otro contenido")
    return matches[0] if matches else None


async def _request_lock(db, org, actor, request_id):
    # La solicitud va antes que la evaluación en el orden de bloqueos.
    await db.execute(
        text("SELECT pg_advisory_xact_lock(hashtextextended(:key,0))"),
        {"key": f"{DOMAIN}:request:{org}:{actor}:{request_id}"},
    )


async def lookup(db, org, aid, vid, actor, request_id, kind: Kind):
    entries = await (
        reviews_history(db, org, aid, vid)
        if kind == "review"
        else decisions_history(db, org, aid, vid)
    )
    found = next(
        (
            e
            for e in entries
            if e["created_by"] == actor and e["request_id"] == request_id
        ),
        None,
    )
    if found is None:
        raise HTTPException(404, detail="Solicitud no encontrada")
    return found


async def record_review(db, org, aid, vid, actor, payload):
    await _request_lock(db, org, actor, payload.request_id)
    await _lock(db, org, aid)
    await member(db, org, actor)
    await exact(db, org, aid, vid)
    fingerprint = support.digest(
        dict(
            domain=DOMAIN,
            kind="review",
            version_id=str(vid),
            assessment_id=str(aid),
            payload=payload.model_dump(mode="json"),
        )
    )
    previous = await _replay(
        db, "org_self_assessment_reviews", org, actor, payload.request_id, fingerprint
    )
    if previous:
        return previous
    current = await review_state(db, org, aid, vid, actor)
    if not current["can_review"]:
        raise HTTPException(403, detail=current["blocked_reason"])
    if payload.authority_id != current["authority_id"]:
        support.conflict("La función cambió; consulta su historial")
    entries = current["reviews"]
    last = entries[-1] if entries else None
    if payload.expected_previous_id != (last["id"] if last else None):
        support.conflict("La revisión previa cambió; consulta el historial")
    if payload.outcome == "favorable" and current["favorable_blocked_reason"]:
        raise HTTPException(422, detail=current["favorable_blocked_reason"])
    created = (
        await rows(
            db,
            """INSERT INTO org_self_assessment_reviews
            (id,organization_id,assessment_id,version_id,created_by,sequence,previous_id,
             request_id,outcome,reason,reference,authority_id,input_hash,observations)
            VALUES (:id,:organization_id,:assessment_id,:version_id,:created_by,:sequence,
             :previous_id,:request_id,:outcome,:reason,:reference,:authority_id,:input_hash,
             CAST(:observations AS jsonb)) RETURNING *""",
            dict(
                **_scope(org, aid),
                id=uuid4(),
                version_id=vid,
                created_by=actor,
                sequence=len(entries) + 1,
                previous_id=payload.expected_previous_id,
                request_id=payload.request_id,
                outcome=payload.outcome,
                reason=payload.reason,
                reference=payload.reference,
                authority_id=payload.authority_id,
                input_hash=fingerprint,
                observations=json.dumps(
                    [o.model_dump(mode="json") for o in payload.observations]
                ),
            ),
        )
    )[0]
    return (await _names(db, [created], ("created_by",)))[0]


async def record_decision(db, org, aid, vid, actor, payload):
    await member(db, org, actor)
    await exact(db, org, aid, vid)
    fingerprint = support.digest(
        dict(
            domain=DOMAIN,
            kind="decision",
            version_id=str(vid),
            assessment_id=str(aid),
            payload=payload.model_dump(mode="json"),
        )
    )
    previous = await _replay(
        db, "org_self_assessment_decisions", org, actor, payload.request_id, fingerprint
    )
    if previous:
        return previous
    await _request_lock(db, org, actor, payload.request_id)
    previous = await _replay(
        db, "org_self_assessment_decisions", org, actor, payload.request_id, fingerprint
    )
    if previous:
        return previous
    await _lock(db, org, aid)
    current = await decision_state(db, org, aid, vid, actor)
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
    created = (
        await rows(
            db,
            """INSERT INTO org_self_assessment_decisions
            (id,organization_id,assessment_id,version_id,created_by,sequence,previous_id,
             review_id,request_id,outcome,reason,reference,authority_id,input_hash)
            VALUES (:id,:organization_id,:assessment_id,:version_id,:created_by,:sequence,
             :previous_id,:review_id,:request_id,:outcome,:reason,:reference,:authority_id,
             :input_hash) RETURNING *""",
            dict(
                **_scope(org, aid),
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
    return (await _names(db, [created], ("created_by",)))[0]


async def enrich(db, org, aid, items: list[dict]) -> list[dict]:
    """Agrega a cada versión del historial su última revisión y su última decisión."""
    if not items:
        return items
    reviews = await rows(
        db,
        """SELECT DISTINCT ON (version_id) version_id, id, outcome, created_at, created_by
        FROM org_self_assessment_reviews
        WHERE organization_id=:organization_id AND assessment_id=:assessment_id
        ORDER BY version_id, sequence DESC""",
        _scope(org, aid),
    )
    decisions = await rows(
        db,
        """SELECT DISTINCT ON (version_id) version_id, id, outcome, created_at, created_by
        FROM org_self_assessment_decisions
        WHERE organization_id=:organization_id AND assessment_id=:assessment_id
        ORDER BY version_id, sequence DESC""",
        _scope(org, aid),
    )
    names = await versions_svc._names(
        db, {r["created_by"] for r in reviews} | {d["created_by"] for d in decisions}
    )

    def brief(row):
        return dict(
            outcome=row["outcome"],
            at=row["created_at"].isoformat(),
            by=names.get(row["created_by"]),
        )

    by_review = {str(r["version_id"]): brief(r) for r in reviews}
    by_decision = {str(d["version_id"]): brief(d) for d in decisions}
    return [
        i | {"review": by_review.get(i["id"]), "decision": by_decision.get(i["id"])}
        for i in items
    ]
