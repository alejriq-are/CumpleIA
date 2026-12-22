"""Informe para el cliente: solo lectura, estado por documento, versiones y quien puede emitir."""

# Los fixtures importados se usan como parametros (patron de las pruebas de versiones).
# ruff: noqa: F811

from types import SimpleNamespace
from uuid import UUID

import pytest
from sqlalchemy import text

from app.db.models import Membership, UserRole
from app.schemas.eipd_document_versions import EipdReviewAuthority
from app.services import assessment_support as support
from app.services import client_report
from app.services import eipd_version_reviews as review_service
from tests import test_eipd_document_versions as versions
from tests import test_eipd_version_reviews as review
from tests.test_eipd_version_decisions import (  # noqa: F401
    decision_case,
    payload,
)
from tests.test_eipd_version_decisions import grant as grant_decision
from tests.test_eipd_version_decisions import record as record_decision
from tests.test_eipd_version_reviews import (  # noqa: F401
    complete_resolution,  # noqa: F811
    explicit_review_policy,
    rat_m3,
    ready,
    review_case,
    saved,
)

pytestmark = pytest.mark.asyncio(loop_scope="session")


def url(state):
    return versions.cases.parent(state) + "/client-report/v1"


async def fetch(state):
    async with versions.cases.client(state) as http:
        response = await http.get(url(state))
        assert response.status_code == 200, response.text
        return response.json()


def doc(report, key):
    return next(d for d in report["documents"] if d["key"] == key)


async def test_version_only_is_reported_per_document(review_case):
    state, version, *_ = review_case
    report = await fetch(state)
    eipd = doc(report, "eipd")
    assert eipd["state"] == "version_registrada"
    assert eipd["versions_count"] == 1
    assert eipd["latest_version"]["version"] == version["version"]
    assert eipd["latest_version"]["bundle_hash"] == version["bundle_hash"]
    assert eipd["latest_review"] is None and eipd["latest_decision"] is None
    # Misma huella de origen que al registrar: el borrador no cambio.
    assert eipd["draft_changes"] == "sin_cambios"
    for key in ("base", "infancia"):
        other = doc(report, key)
        assert other["state"] == "sin_version" and other["latest_version"] is None
        assert other["draft_changes"] == "no_evaluado"
    assert [e["kind"] for e in report["events"]] == ["registro"]
    assert report["emission_recorded"] is False
    assert report["notice"] == "Esto no acredita cumplimiento"
    assert report["activation"] == "deshabilitada" and report["can_confirm"] is False
    assert report["authorizes_action"] is False
    # El informe dice de qué organización es, con el nombre registrado de la organización.
    assert report["organization_name"].startswith("Organización")


async def test_review_and_decision_are_reflected_without_changing_flows(
    decision_case,
):
    case = decision_case
    state = case[0]
    granted = await review.grant(case)
    reviewed = await review.record(case, review.body(UUID(granted["id"])))
    authority = await grant_decision(
        case, compatibility_reason="[FICTICIA] Compatibilidad documentada"
    )
    decided = await record_decision(
        case, payload(authority, expected_review_id=reviewed["id"])
    )
    report = await fetch(state)
    eipd = doc(report, "eipd")
    assert eipd["state"] == "con_decision"
    assert eipd["latest_review"]["outcome"] == reviewed["outcome"]
    assert eipd["latest_decision"]["outcome"] == decided["outcome"]
    assert sorted(e["kind"] for e in report["events"]) == [
        "decision",
        "registro",
        "revision",
    ]
    # Mas reciente primero.
    assert [e["at"] for e in report["events"]] == sorted(
        (e["at"] for e in report["events"]), reverse=True
    )
    # Leer el informe no cambia nada: al pedirlo otra vez el estado es el mismo.
    assert doc(await fetch(state), "eipd")["state"] == "con_decision"


async def test_draft_changes_after_last_version_are_detected(
    review_case, _session_factory
):
    state, *_ = review_case
    assert doc(await fetch(state), "eipd")["draft_changes"] == "sin_cambios"
    async with _session_factory() as db:
        await db.execute(
            text(
                "UPDATE legal_assessments SET updated_at = updated_at + interval '1 second' "
                "WHERE id=:aid"
            ),
            {"aid": UUID(state[1]["id"])},
        )
        await db.commit()
    assert doc(await fetch(state), "eipd")["draft_changes"] == "con_cambios"


async def test_who_can_emit_follows_functions_and_current_role(
    review_case, profile_a_id, _session_factory
):
    state, v, actor, auth, factory = review_case
    org, tid, aid = state[3], state[0], UUID(state[1]["id"])
    # Sin funciones: puede ver el informe pero no emitirlo.
    report = await fetch(state)
    assert report["can_emit"] is False
    assert "Revisión o Decisión" in report["emit_blocked_reason"]
    # B (administrador) otorga a A la funcion Revisar.
    async with review.runtime(factory, auth) as db:
        await review_service.designate(
            db,
            org,
            tid,
            aid,
            actor,
            EipdReviewAuthority(**review.faculty(profile_a_id)),
        )
    report = await fetch(state)
    assert report["can_emit"] is True and report["emit_blocked_reason"] is None
    # Revocada la funcion, deja de poder emitir.
    async with review.runtime(factory, auth) as db:
        await review_service.designate(
            db,
            org,
            tid,
            aid,
            actor,
            EipdReviewAuthority(
                **review.faculty(profile_a_id, sequence=1, action="revoke")
            ),
        )
    assert (await fetch(state))["can_emit"] is False
    # Con funcion vigente pero rol Lector, tampoco: el rol actual manda.
    async with review.runtime(factory, auth) as db:
        await review_service.designate(
            db,
            org,
            tid,
            aid,
            actor,
            EipdReviewAuthority(**review.faculty(profile_a_id, sequence=2)),
        )
    assert (await fetch(state))["can_emit"] is True
    async with _session_factory() as db:
        original = await db.scalar(
            text(
                "SELECT role FROM memberships "
                "WHERE organization_id=:o AND profile_id=:p"
            ),
            {"o": org, "p": profile_a_id},
        )
        await db.execute(
            text(
                "UPDATE memberships SET role='viewer' "
                "WHERE organization_id=:o AND profile_id=:p"
            ),
            {"o": org, "p": profile_a_id},
        )
        await db.commit()
    try:
        report = await fetch(state)
        assert report["can_emit"] is False
        assert "rol actual" in report["emit_blocked_reason"]
    finally:
        async with _session_factory() as db:
            await db.execute(
                text(
                    "UPDATE memberships SET role=:r "
                    "WHERE organization_id=:o AND profile_id=:p"
                ),
                {"o": org, "p": profile_a_id, "r": original},
            )
            await db.commit()


async def test_names_and_emails_are_visible_to_any_member(
    review_case, profile_a_id, _session_factory
):
    state, v, actor, *_ = review_case
    org = state[3]
    report = await fetch(state)
    assert report["generated_by"]["id"] == str(profile_a_id)
    assert report["generated_by"]["email"]
    assert doc(report, "eipd")["latest_version"]["by"]["email"]

    async def set_role(role):
        async with _session_factory() as db:
            await db.execute(
                text(
                    "UPDATE memberships SET role=:r "
                    "WHERE organization_id=:o AND profile_id=:p"
                ),
                {"o": org, "p": profile_a_id, "r": role},
            )
            await db.commit()

    await set_role("viewer")
    try:
        # Un Lector tambien ve quienes actuaron (nombre si existe, y correo).
        report = await fetch(state)
        by = doc(report, "eipd")["latest_version"]["by"]
        assert by["id"] == str(profile_a_id)
        assert by["email"]
        assert report["generated_by"]["email"]
    finally:
        await set_role("owner")
    async with _session_factory() as db:
        people = await client_report._names(db, {actor})
        assert people[actor][1]
        assert await client_report._names(db, set()) == {}


async def test_report_is_closed_to_non_fictitious_environments(
    review_case, monkeypatch
):
    state, *_ = review_case
    monkeypatch.setattr(
        support, "get_settings", lambda: SimpleNamespace(environment="production")
    )
    async with versions.cases.client(state) as http:
        assert (await http.get(url(state))).status_code == 409


async def test_membership_roles_used_for_emission_are_the_documented_ones():
    assert client_report.EMIT_ROLES == (UserRole.owner, UserRole.admin, UserRole.editor)
    assert Membership.__tablename__ == "memberships"


def list_url():
    return "/licitud/client-reports/v1"


async def test_list_shows_state_per_document_and_who_can_emit(
    review_case, profile_a_id
):
    state, v, actor, auth, factory = review_case
    org, tid, aid = state[3], state[0], UUID(state[1]["id"])
    async with versions.cases.client(state) as http:
        response = await http.get(list_url())
        assert response.status_code == 200, response.text
        body = response.json()
    item = next(i for i in body["items"] if i["assessment_id"] == str(aid))
    assert item["treatment_id"] == str(tid) and item["treatment_name"]
    states = {d["key"]: d["state"] for d in item["documents"]}
    assert states == {
        "eipd": "version_registrada",
        "base": "sin_version",
        "infancia": "sin_version",
    }
    # El listado no compara borradores: eso es del informe de un expediente.
    assert {d["draft_changes"] for d in item["documents"]} == {"no_evaluado"}
    assert item["can_emit"] is False
    assert body["organization_id"] == str(org) and body["can_confirm"] is False
    assert body["activation"] == "deshabilitada" and body["authorizes_action"] is False
    async with review.runtime(factory, auth) as db:
        await review_service.designate(
            db,
            org,
            tid,
            aid,
            actor,
            EipdReviewAuthority(**review.faculty(profile_a_id)),
        )
    async with versions.cases.client(state) as http:
        body = (await http.get(list_url())).json()
    assert next(i for i in body["items"] if i["assessment_id"] == str(aid))["can_emit"]


async def test_list_reflects_review_and_decision_per_document(decision_case):
    case = decision_case
    state = case[0]
    granted = await review.grant(case)
    reviewed = await review.record(case, review.body(UUID(granted["id"])))
    authority = await grant_decision(
        case, compatibility_reason="[FICTICIA] Compatibilidad documentada"
    )
    await record_decision(case, payload(authority, expected_review_id=reviewed["id"]))
    async with versions.cases.client(state) as http:
        body = (await http.get(list_url())).json()
    item = next(i for i in body["items"] if i["assessment_id"] == state[1]["id"])
    eipd = next(d for d in item["documents"] if d["key"] == "eipd")
    assert eipd["state"] == "con_decision"
    assert eipd["latest_review"]["outcome"] == reviewed["outcome"]
    other = [d["state"] for d in item["documents"] if d["key"] != "eipd"]
    assert other == ["sin_version", "sin_version"]


async def test_list_is_closed_to_non_fictitious_environments(review_case, monkeypatch):
    state, *_ = review_case
    monkeypatch.setattr(
        support, "get_settings", lambda: SimpleNamespace(environment="production")
    )
    async with versions.cases.client(state) as http:
        assert (await http.get(list_url())).status_code == 409
