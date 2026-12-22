"""Informe para el cliente de un expediente. Solo lectura: no registra, no revisa, no decide.

Reune lo que el sistema ya guarda (versiones, revisiones, decisiones, valoracion de riesgos y
documento EIPD) y calcula por documento su estado registrado. No define ni cambia ningun flujo
de aprobacion y no acredita cumplimiento. La emision no queda registrada.
"""

from datetime import UTC, datetime

from fastapi import HTTPException
from sqlalchemy import select

from app.db.models import (
    LegalAssessment,
    Membership,
    Organization,
    Profile,
    Treatment,
    UserRole,
)
from app.schemas.client_report import ClientReportListOutV1, ClientReportOutV1
from app.services import assessment_support as support
from app.services import (
    base_fundamento_decisions,
    base_fundamento_reviews,
    base_fundamento_versions,
    child_review_v2,
    eipd_document_versions,
    eipd_version_decisions,
    eipd_version_reviews,
    licitud,
    member_functions,
)
from app.services import eipd_child_persistence as child
from app.services import organization_acceptance as acceptance

LABELS = {
    "eipd": "EIPD",
    "base": "Base y fundamento",
    "infancia": "Infancia y adolescencia",
}
REVIEW_TEXT = {
    "favorable": "favorable",
    "requiere_cambios": "requiere cambios",
    "no_continuar": "no continuar",
}
DECISION_TEXT = {
    "acepta": "acepta",
    "rechaza": "rechaza",
    "requiere_cambios": "requiere cambios",
}
EMIT_ROLES = (UserRole.owner, UserRole.admin, UserRole.editor)


def _person(people, pid):
    if pid is None:
        return None
    name, email = people.get(pid, (None, None))
    return dict(id=pid, name=name, email=email)


def _outcome(people, row, key, when="created_at", who="created_by"):
    if row is None:
        return None
    return dict(
        outcome=row[key],
        at=row[when],
        by=_person(people, row.get(who)),
    )


async def _names(db, ids):
    """Nombre (si existe) y correo de quienes actuaron en el expediente.

    Cualquier miembro que pueda ver el contenido los ve: son personas de su organizacion
    que dejaron un registro en ese expediente.
    """
    ids = {i for i in ids if i}
    if not ids:
        return {}
    rows = await db.execute(
        select(Profile.id, Profile.full_name, Profile.email).where(Profile.id.in_(ids))
    )
    return {r.id: ((r.full_name or "").strip() or None, r.email) for r in rows}


async def _flow(db, org, tid, aid, versions, reviews, decisions):
    """Ultima version de un flujo con su revision y decision, y el historial de eventos."""
    rows = list(await versions(db, org, tid, aid))
    latest = rows[-1] if rows else None
    review = decision = None
    all_reviews, all_decisions = [], []
    if latest is not None:
        all_reviews = await reviews(db, org, tid, aid, latest.id)
        all_decisions = await decisions(db, org, tid, aid, latest.id)
        review = all_reviews[-1] if all_reviews else None
        decision = all_decisions[-1] if all_decisions else None
    return rows, latest, review, decision, all_reviews, all_decisions


def _state(latest, review, decision):
    if latest is None:
        return "sin_version"
    if decision is not None:
        return "con_decision"
    return "con_revision" if review is not None else "version_registrada"


async def _draft_changes(db, org, tid, aid, latest):
    """Compara la huella actual del borrador EIPD con la de la ultima version registrada."""
    if latest is None:
        return "no_evaluado"
    try:
        _, token = await eipd_document_versions.source(db, org, tid, aid, locked=True)
    except HTTPException:
        return "no_comparable"
    return "sin_cambios" if token == latest.source_hash else "con_cambios"


def _version(people, row):
    return dict(
        version=row.version,
        at=row.created_at,
        by=_person(people, row.created_by),
        source_hash=getattr(row, "source_hash", None),
        bundle_hash=getattr(row, "bundle_hash", None),
    )


def _issues(readiness):
    found = []
    for name in type(readiness).model_fields:
        value = getattr(readiness, name, None)
        if hasattr(value, "result") and hasattr(value, "issues"):
            found.append(value)
    order = {"incompleto": 2, "requiere_revision": 1, "completo": 0}
    result = max(
        (v.result for v in found), key=lambda r: order.get(r, 0), default="completo"
    )
    seen, issues = set(), []
    for value in found:
        for issue in value.issues:
            key = (issue.field, issue.code)
            if key not in seen:
                seen.add(key)
                issues.append(
                    dict(field=issue.field, code=issue.code, category=issue.category)
                )
    return dict(result=result, issues=issues)


def _treatment(name, row):
    snap = row.rat_context_snapshot or {}
    return dict(
        name=name,
        purpose=row.purpose_snapshot,
        organization_role=snap.get("organization_role"),
        categories=[
            dict(
                code=c.get("category_code"),
                name=c.get("category_name"),
                is_sensitive=bool(c.get("is_sensitive")),
            )
            for c in snap.get("data_categories", [])
        ],
        subjects=[s.get("category_name") for s in snap.get("data_subjects", [])],
    )


def _risk_section(row, evaluation):
    document = row.eipd_resolution_assessment
    if not document:
        return None
    valuation = None
    if evaluation:
        valuation = dict(
            revision=evaluation["revision"],
            saved_at=evaluation["created_at"],
            current=bool(evaluation.get("current")),
            risks=[
                dict(
                    risk_id=r["risk_id"],
                    inherent=r["inherent"],
                    projected=r["projected"],
                    residual=r["residual"],
                )
                for r in (evaluation.get("result") or {}).get("risks", [])
            ],
        )
    return dict(
        residual_risk_level=document.get("residual_risk_level"),
        risks=[
            dict(
                risk_id=r.get("risk_id"),
                description=r.get("description"),
                inherent_level=r.get("inherent_level"),
                residual_level=r.get("residual_level"),
                residual_follow_up=r.get("residual_follow_up"),
            )
            for r in document.get("risks", [])
        ],
        measures=[
            dict(
                measure_id=m.get("measure_id"),
                description=m.get("description"),
                implemented=(m.get("implemented") or {}).get("answer"),
                risk_ids=list(m.get("risk_ids") or []),
            )
            for m in document.get("measures", [])
        ],
        valuation=valuation,
    )


async def _can_emit(db, org, aid, actor):
    membership = await db.scalar(
        select(Membership).where(
            Membership.organization_id == org, Membership.profile_id == actor
        )
    )
    if membership is None or membership.role not in EMIT_ROLES:
        return (
            False,
            "Tu rol actual no permite ejercer las facultades de Revisión o Decisión.",
        )
    rows = await member_functions.member_functions(db, org)
    if any(
        r["profile_id"] == actor
        and r["assessment_id"] == aid
        and r["state"] == "vigente"
        for r in rows
    ):
        return True, None
    return (
        False,
        "Para emitir el informe necesitas una facultad de Revisión o Decisión vigente en este expediente.",
    )


async def _documents(db, org, tid, aid, extra_ids, compare_draft):
    """Estado por documento y eventos de un expediente, con los nombres que se pueden ver."""
    eipd = await _flow(
        db,
        org,
        tid,
        aid,
        eipd_document_versions.history,
        eipd_version_reviews.history,
        eipd_version_decisions.history,
    )
    base = await _flow(
        db,
        org,
        tid,
        aid,
        base_fundamento_versions.history,
        base_fundamento_reviews.history,
        base_fundamento_decisions.history,
    )
    resolutions = await child.list_resolutions(db, org, tid, aid)
    latest_child = max(resolutions, key=lambda r: r.version) if resolutions else None
    child_reviews, child_decisions = [], []
    if latest_child is not None:
        child_reviews = [
            dict(outcome=r.outcome, created_at=r.created_at, created_by=r.created_by)
            for r in await child_review_v2.history(db, org, tid, aid, latest_child.id)
        ] + [
            dict(outcome=r.decision, created_at=r.created_at, created_by=r.created_by)
            for r in await child.list_reviews(db, org, tid, aid, latest_child.id)
        ]
        child_reviews.sort(key=lambda r: r["created_at"])
        child_decisions = [
            dict(outcome=e.decision, created_at=e.created_at, created_by=e.created_by)
            for e in await acceptance.history(db, org, tid, aid, latest_child.id)
        ]

    ids = set(extra_ids)
    for rows, *_ in (eipd, base):
        ids |= {r.created_by for r in rows}
    ids |= {
        r["created_by"]
        for flow in (eipd, base)
        for r in (flow[4] + flow[5])
        if r.get("created_by")
    }
    ids |= {r.created_by for r in resolutions}
    ids |= {r["created_by"] for r in child_reviews + child_decisions}
    people = await _names(db, ids)

    documents = []
    events = []

    def add(key, rows, latest, review, decision, reviews, decisions, drafts):
        documents.append(
            dict(
                key=key,
                label=LABELS[key],
                state=_state(latest, review, decision),
                versions_count=len(rows),
                latest_version=_version(people, latest) if latest is not None else None,
                latest_review=_outcome(people, review, "outcome"),
                latest_decision=_outcome(people, decision, "outcome"),
                draft_changes=drafts,
            )
        )
        for r in rows:
            events.append(
                dict(
                    at=r.created_at,
                    kind="registro",
                    document=key,
                    text=f"Versión {r.version} de {LABELS[key]}",
                    by=_person(people, r.created_by),
                )
            )
        for r in reviews:
            events.append(
                dict(
                    at=r["created_at"],
                    kind="revision",
                    document=key,
                    text=f"Revisión de {LABELS[key]}: {REVIEW_TEXT.get(r['outcome'], r['outcome'])}",
                    by=_person(people, r.get("created_by")),
                )
            )
        for r in decisions:
            events.append(
                dict(
                    at=r["created_at"],
                    kind="decision",
                    document=key,
                    text=f"Decisión de {LABELS[key]}: {DECISION_TEXT.get(r['outcome'], r['outcome'])}",
                    by=_person(people, r.get("created_by")),
                )
            )

    rows, latest, review, decision, reviews, decisions = eipd
    add(
        "eipd",
        rows,
        latest,
        review,
        decision,
        reviews,
        decisions,
        (
            await _draft_changes(db, org, tid, aid, latest)
            if compare_draft
            else "no_evaluado"
        ),
    )
    rows, latest, review, decision, reviews, decisions = base
    add(
        "base",
        rows,
        latest,
        review,
        decision,
        reviews,
        decisions,
        "no_evaluado",
    )
    child_review = child_reviews[-1] if child_reviews else None
    child_decision = child_decisions[-1] if child_decisions else None
    add(
        "infancia",
        resolutions,
        latest_child,
        child_review,
        child_decision,
        child_reviews,
        child_decisions,
        "no_evaluado",
    )
    events.sort(key=lambda e: e["at"], reverse=True)
    return documents, events, people


async def build(db, org, tid, aid, profile):
    support.gate()
    row = await licitud.get_legal_assessment_v1(db, org, tid, aid)
    await db.refresh(row)
    name = await db.scalar(select(Treatment.name).where(Treatment.id == tid))
    org_name = await db.scalar(select(Organization.name).where(Organization.id == org))

    documents, events, people = await _documents(db, org, tid, aid, {profile.id}, True)

    evaluation = (await support.snapshot(db, org, tid, aid)).get("risk_evaluation")
    readiness = await licitud.get_legal_assessment_readiness_v1(db, org, tid, aid)
    can_emit, reason = await _can_emit(db, org, aid, profile.id)
    return ClientReportOutV1.model_validate(
        dict(
            organization_id=org,
            organization_name=(org_name or "").strip(),
            treatment_id=tid,
            assessment_id=aid,
            assessment_version=row.version,
            assessment_status=row.status,
            generated_at=datetime.now(UTC),
            generated_by=_person(people, profile.id),
            can_emit=can_emit,
            emit_blocked_reason=reason,
            treatment=_treatment(name, row),
            basis=dict(
                legal_basis=row.legal_basis,
                status=row.status,
                justification_present=bool((row.justification or "").strip()),
            ),
            readiness=_issues(readiness),
            documents=documents,
            risk_section=_risk_section(row, evaluation),
            events=events,
        )
    )


async def build_list(db, org, profile):
    """Listado de expedientes vigentes con el estado de cada documento (solo lectura)."""
    support.gate()
    rows = (
        await db.execute(
            select(
                LegalAssessment.id,
                LegalAssessment.treatment_id,
                LegalAssessment.version,
                LegalAssessment.status,
                LegalAssessment.legal_basis,
                Treatment.name,
            )
            .join(Treatment, Treatment.id == LegalAssessment.treatment_id)
            .where(
                LegalAssessment.organization_id == org,
                LegalAssessment.replaced_at.is_(None),
            )
            .order_by(Treatment.name, LegalAssessment.version)
        )
    ).all()
    membership = await db.scalar(
        select(Membership).where(
            Membership.organization_id == org, Membership.profile_id == profile.id
        )
    )
    role_ok = membership is not None and membership.role in EMIT_ROLES
    with_function = set()
    if role_ok:
        with_function = {
            r["assessment_id"]
            for r in await member_functions.member_functions(db, org)
            if r["profile_id"] == profile.id and r["state"] == "vigente"
        }
    items = []
    for aid, tid, version, status, basis, name in rows:
        documents, _, _ = await _documents(db, org, tid, aid, set(), False)
        items.append(
            dict(
                treatment_id=tid,
                treatment_name=name,
                assessment_id=aid,
                assessment_version=version,
                assessment_status=status,
                legal_basis=basis,
                can_emit=aid in with_function,
                documents=documents,
            )
        )
    return ClientReportListOutV1.model_validate(
        dict(organization_id=org, generated_at=datetime.now(UTC), items=items)
    )
