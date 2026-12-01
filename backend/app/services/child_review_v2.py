"""Revision de infancia V2: facultad expresa y conclusiones sobre una resolucion exacta.

No cambia la politica V1 ni su historial; no confirma ni activa EIPD.
"""

from fastapi import HTTPException
from sqlalchemy import func, select, text

from app.db.child_eipd import EipdChildResolution
from app.db.child_review_v2 import EipdChildReviewAuthority as Authority
from app.db.child_review_v2 import EipdChildReviewV2 as Review
from app.db.models import LegalAssessmentSeries, Membership, UserRole
from app.schemas.child_review_v2 import (
    ReviewAuthorityOut,
    ReviewAuthorityState,
    ReviewOutV2,
    ReviewStateV2,
)
from app.services import eipd_child_persistence as child
from app.services.child_adolescent_readiness import build_child_adolescent_readiness_v1
from app.services.organization_acceptance import member, series_lock, test_gate
from app.services.research_binding import digest

DOMAIN = "cumpleia.eipd.child.review.v2"


async def latest(db, org, aid, actor):
    return await db.scalar(
        select(Authority)
        .where(
            Authority.organization_id == org,
            Authority.assessment_id == aid,
            Authority.actor_id == actor,
        )
        .order_by(Authority.revision.desc())
        .limit(1)
    )


async def authority_state(db, org, tid, aid, actor):
    from app.services import licitud

    await licitud.get_legal_assessment_v1(db, org, tid, aid)
    membership = await db.scalar(
        select(Membership).where(
            Membership.organization_id == org, Membership.profile_id == actor
        )
    )
    rows = await db.scalars(
        select(Authority)
        .where(
            Authority.organization_id == org,
            Authority.treatment_id == tid,
            Authority.assessment_id == aid,
        )
        .order_by(Authority.created_at, Authority.id)
    )
    return ReviewAuthorityState(
        actor_id=actor,
        may_designate=membership is not None
        and membership.role in (UserRole.owner, UserRole.admin),
        authorities=[ReviewAuthorityOut.model_validate(r) for r in rows],
    )


async def designate(db, org, tid, aid, actor, payload):
    test_gate()
    await series_lock(db, org, tid, aid)
    await member(db, org, actor, manage=True)
    if payload.action == "otorgar":
        if payload.actor_id == actor:
            raise HTTPException(
                403, detail="No puedes otorgarte la facultad de revision"
            )
        await member(db, org, payload.actor_id)
    previous = await latest(db, org, aid, payload.actor_id)
    if payload.expected_revision != (previous.revision if previous else 0):
        child.conflict("facultad_revision_obsoleta")
    row = Authority(
        organization_id=org,
        treatment_id=tid,
        assessment_id=aid,
        created_by=actor,
        revision=payload.expected_revision + 1,
        **payload.model_dump(exclude={"expected_revision"}),
    )
    db.add(row)
    await db.flush()
    return ReviewAuthorityOut.model_validate(row)


async def child_complete(db, org, tid, aid):
    """True solo si el documento de infancia del expediente esta completo y vigente."""
    from app.services import licitud

    try:
        draft = await licitud.get_legal_assessment_draft_v1(db, org, tid, aid)
    except HTTPException:
        return False
    series = await db.scalar(
        select(LegalAssessmentSeries).where(
            LegalAssessmentSeries.id == draft.series_id,
            LegalAssessmentSeries.organization_id == org,
            LegalAssessmentSeries.treatment_id == tid,
        )
    )
    if series is None or draft.child_adolescent_assessment is None:
        return False
    bundle = await licitud.build_rat_context_bundle_from_m2_v1(
        db,
        org,
        tid,
        purpose_key=series.purpose_key,
        scope=licitud._scope_from_snapshot_v1(draft.rat_context_snapshot),
    )
    readiness = build_child_adolescent_readiness_v1(
        draft.child_adolescent_assessment,
        licitud._child_adolescent_context_v1(draft, bundle.snapshot),
    )
    return readiness.result == "completo"


async def history(db, org, tid, aid, rid):
    await child.get_resolution(db, org, tid, aid, rid)
    rows = await db.scalars(
        select(Review)
        .where(
            Review.organization_id == org,
            Review.treatment_id == tid,
            Review.assessment_id == aid,
            Review.resolution_id == rid,
        )
        .order_by(Review.created_at, Review.id)
    )
    return [ReviewOutV2.model_validate(r) for r in rows]


async def state(db, org, tid, aid, rid, actor):
    resolution = await child.get_resolution(db, org, tid, aid, rid)
    reviews = await history(db, org, tid, aid, rid)
    authority = await latest(db, org, aid, actor)
    reason = None
    try:
        await member(db, org, actor)
    except HTTPException:
        reason = "Se requiere membresia habilitada para revisar"
    if authority is None or authority.action != "otorgar":
        reason = "Se requiere una facultad expresa y vigente para este expediente"
    if resolution.created_by == actor:
        reason = "No puedes revisar una version registrada por ti"
    return ReviewStateV2(
        resolution_id=rid,
        reviews=reviews,
        authority_id=(
            authority.id if authority and authority.action == "otorgar" else None
        ),
        blocked_reason=reason,
        can_review=reason is None,
        can_favorable=await child_complete(db, org, tid, aid),
    )


async def record(db, org, tid, aid, rid, actor, payload):
    # Solicitud -> selector -> serie; la misma serie serializa facultad y conclusiones.
    await db.execute(
        text("SELECT pg_advisory_xact_lock(hashtextextended(:key,0))"),
        {"key": f"{DOMAIN}:{org}:{actor}:{payload.request_id}"},
    )
    context, _ = await child.locked_context(db, org, tid, aid)
    await member(db, org, actor)
    fingerprint = digest(
        DOMAIN + ".input",
        dict(resolution_id=str(rid), payload=payload.model_dump(mode="json")),
    )
    previous = await db.scalar(
        select(Review).where(
            Review.organization_id == org,
            Review.actor_id == actor,
            Review.request_id == payload.request_id,
        )
    )
    if previous is not None:
        if previous.input_hash != fingerprint:
            child.conflict("solicitud_revision_ya_utilizada")
        return ReviewOutV2.model_validate(previous)
    authority = await latest(db, org, aid, actor)
    if (
        authority is None
        or authority.action != "otorgar"
        or authority.id != payload.authority_id
    ):
        raise HTTPException(
            403, detail="Facultad de revision expresa y vigente requerida"
        )
    row = await child.get_resolution(db, org, tid, aid, rid)
    if row.created_by == actor:
        raise HTTPException(
            403, detail="No puedes revisar una version registrada por ti"
        )
    max_version = await db.scalar(
        select(func.max(EipdChildResolution.version)).where(
            EipdChildResolution.organization_id == org,
            EipdChildResolution.assessment_id == aid,
        )
    )
    if (
        row.version != max_version
        or row.context_hash != child.context_hash(context)
        or row.child_material_hash != child.child_hash(context)
    ):
        child.conflict("revision_material_obsoleto")
    if payload.outcome == "favorable" and not await child_complete(db, org, tid, aid):
        raise HTTPException(
            422, detail="El documento de infancia no cumple los requisitos documentales"
        )
    event = Review(
        organization_id=org,
        treatment_id=tid,
        assessment_id=aid,
        resolution_id=rid,
        actor_id=actor,
        created_by=actor,
        document_hash=row.document_hash,
        context_hash=row.context_hash,
        child_material_hash=row.child_material_hash,
        input_hash=fingerprint,
        **payload.model_dump(),
    )
    db.add(event)
    await db.flush()
    return ReviewOutV2.model_validate(event)
