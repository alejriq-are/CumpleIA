# ruff: noqa: F401, F811
"""Autoevaluación completa (F5d): funciones, revisión y decisión sobre versiones registradas."""

import uuid
from datetime import UTC, datetime, timedelta, timezone

import pytest
import pytest_asyncio
from sqlalchemy import text
from sqlalchemy.exc import DBAPIError

from app.db.models import UserRole
from app.services.org_self_assessment import EXTRA
from tests.test_org_self_assessment import (  # noqa: F401 (fixtures)
    BASE,
    _catalog_and_cleanup,
    _first,
    act_as,
    general_ids,
    member,
    official,
    owner,
)
from tests.test_org_self_assessment_versions import V, _answer, _register

pytestmark = pytest.mark.asyncio

REVIEW_AUTH = f"{BASE}/funciones/revision"
DECISION_AUTH = f"{BASE}/funciones/decision"


async def _profile(session_factory, auth_id) -> uuid.UUID:
    async with session_factory() as db:
        return await db.scalar(
            text("SELECT id FROM profiles WHERE auth_user_id = :a"), {"a": auth_id}
        )


async def _complete(client, official):
    """Deja la evaluación sin supuestos ni preguntas aplicables pendientes."""
    for code in official["applicability_flags"]:
        if code == "all":
            continue
        r = await client.put(
            f"{BASE}/supuestos/{code}",
            json={"status": "no_aplicable", "rationale": "No aplica en la prueba"},
        )
        assert r.status_code == 200, r.text
    for q in official["questions"]:
        if q["nature"] not in EXTRA and q["applies_if"] in (None, "all"):
            await _answer(client, q["id"], "yes")
    preview = (await client.get(f"{V}/vista-previa")).json()
    summary = preview["bundle"]["results"]["summary"]
    assert (
        summary["pending_flags"] == 0
        and summary["unanswered_applicable_questions"] == 0
    )


def _auth(subject, **extra):
    return {
        "subject_id": str(subject),
        "action": "grant",
        "expected_sequence": 0,
        "reason": "Designación de prueba",
        "reference": "Acta 1",
    } | extra


async def _client(act_as, member, org_a_id, role):
    auth = await member(role)
    client = act_as(auth)
    client.headers["X-Organization-Id"] = str(org_a_id)
    return client, auth


async def _review(
    client, vid, authority_id, outcome="favorable", previous=None, **extra
):
    return await client.post(
        f"{V}/{vid}/revisiones",
        json={
            "request_id": str(uuid.uuid4()),
            "data_kind": "ficticios",
            "authority_id": str(authority_id),
            "expected_previous_id": previous,
            "outcome": outcome,
            "reason": "Revisé el contenido",
            "reference": "Correo de prueba",
        }
        | extra,
    )


async def _decide(client, vid, outcome="acepta", **extra):
    state = (await client.get(f"{V}/{vid}/estado-decision")).json()
    body = {
        "request_id": str(uuid.uuid4()),
        "data_kind": "ficticios",
        "expected_authority_id": state["authority_id"],
        "expected_review_id": state["latest_review_id"],
        "expected_decision_id": (
            state["decisions"][-1]["id"] if state["decisions"] else None
        ),
        "outcome": outcome,
        "reason": "Decisión de la organización",
        "reference": "Acta de directorio",
    } | extra
    return await client.post(f"{V}/{vid}/decisiones", json=body)


@pytest_asyncio.fixture
async def setup(act_as, member, org_a_id, owner, official, _session_factory, auth_a_id):
    """Versión completa registrada por el Propietario; revisora (Editor) y decisora (Admin)."""
    await _complete(owner, official)
    version = (await _register(owner)).json()
    reviewer, r_auth = await _client(act_as, member, org_a_id, UserRole.editor)
    decider, d_auth = await _client(act_as, member, org_a_id, UserRole.admin)
    r_profile = await _profile(_session_factory, r_auth)
    d_profile = await _profile(_session_factory, d_auth)
    owner = act_as(auth_a_id)
    owner.headers["X-Organization-Id"] = str(org_a_id)
    granted = await owner.post(REVIEW_AUTH, json=_auth(r_profile))
    assert granted.status_code == 201, granted.text
    granted = await owner.post(DECISION_AUTH, json=_auth(d_profile))
    assert granted.status_code == 201, granted.text
    # `act_as` reemplaza el usuario activo: el último cliente creado manda sobre los demás.
    return dict(
        version=version,
        owner_auth=None,
        reviewer=(r_auth, r_profile),
        decider=(d_auth, d_profile),
        act_as=act_as,
        org=org_a_id,
    )


def _as(setup, auth):
    client = setup["act_as"](auth)
    client.headers["X-Organization-Id"] = str(setup["org"])
    return client


async def test_otorgar_funciones_exige_administracion_y_no_a_si_mismo(
    act_as, member, org_a_id, owner, official, _session_factory, auth_a_id
):
    await _complete(owner, official)
    await _register(owner)
    me = await _profile(_session_factory, auth_a_id)
    r = await owner.post(REVIEW_AUTH, json=_auth(me))
    assert r.status_code == 403
    editor, e_auth = await _client(act_as, member, org_a_id, UserRole.editor)
    e_profile = await _profile(_session_factory, e_auth)
    assert (await editor.post(REVIEW_AUTH, json=_auth(e_profile))).status_code == 403
    viewer_auth = await member(UserRole.viewer)
    v_profile = await _profile(_session_factory, viewer_auth)
    owner = act_as(auth_a_id)
    owner.headers["X-Organization-Id"] = str(org_a_id)
    assert (await owner.post(REVIEW_AUTH, json=_auth(v_profile))).status_code == 403
    ok = await owner.post(REVIEW_AUTH, json=_auth(e_profile))
    assert ok.status_code == 201 and ok.json()["subject_id_name"]
    stale = await owner.post(REVIEW_AUTH, json=_auth(e_profile))
    assert stale.status_code == 409
    past = await owner.post(
        DECISION_AUTH,
        json=_auth(
            e_profile,
            expires_at=(datetime.now(UTC) - timedelta(days=1)).isoformat(),
        ),
    )
    assert past.status_code == 422
    listed = (await owner.get(REVIEW_AUTH)).json()
    assert [e["subject_id"] for e in listed] == [str(e_profile)]


async def test_flujo_completo_revision_favorable_y_aceptacion(setup, auth_a_id):
    vid = setup["version"]["id"]
    reviewer = _as(setup, setup["reviewer"][0])
    state = (await reviewer.get(f"{V}/{vid}/estado-revision")).json()
    assert state["can_review"] is True and state["favorable_blocked_reason"] is None
    r = await _review(reviewer, vid, state["authority_id"])
    assert r.status_code == 201, r.text
    assert r.json()["outcome"] == "favorable" and r.json()["created_by_name"]
    decider = _as(setup, setup["decider"][0])
    state = (await decider.get(f"{V}/{vid}/estado-decision")).json()
    assert state["can_decide"] is True and state["can_accept"] is True
    d = await _decide(decider, vid)
    assert d.status_code == 201, d.text
    assert d.json()["outcome"] == "acepta"
    owner = _as(setup, auth_a_id)
    listed = (await owner.get(V)).json()
    assert listed[0]["review"]["outcome"] == "favorable"
    assert listed[0]["decision"]["outcome"] == "acepta"
    assert listed[0]["decision"]["by"]


async def test_aceptar_exige_ultima_revision_favorable(setup):
    vid = setup["version"]["id"]
    reviewer = _as(setup, setup["reviewer"][0])
    state = (await reviewer.get(f"{V}/{vid}/estado-revision")).json()
    first = await _review(reviewer, vid, state["authority_id"], "requiere_cambios")
    assert first.status_code == 201
    decider = _as(setup, setup["decider"][0])
    blocked = await _decide(decider, vid, "acepta")
    assert blocked.status_code == 422
    assert "Favorable" in blocked.json()["detail"]
    pidio = await _decide(decider, vid, "requiere_cambios")
    assert pidio.status_code == 201
    reviewer = _as(setup, setup["reviewer"][0])
    second = await _review(
        reviewer, vid, state["authority_id"], "favorable", previous=first.json()["id"]
    )
    assert second.status_code == 201
    decider = _as(setup, setup["decider"][0])
    assert (await _decide(decider, vid, "acepta")).status_code == 201
    history = (await decider.get(f"{V}/{vid}/estado-decision")).json()["decisions"]
    assert [d["outcome"] for d in history] == ["requiere_cambios", "acepta"]
    assert [d["sequence"] for d in history] == [1, 2]


async def test_quien_registro_la_version_no_la_revisa_ni_decide(
    setup, auth_a_id, _session_factory
):
    vid = setup["version"]["id"]
    owner_profile = await _profile(_session_factory, auth_a_id)
    admin = _as(setup, setup["decider"][0])
    # Un administrador sí puede otorgar al Propietario una función sobre una versión suya.
    admin_grant = await admin.post(REVIEW_AUTH, json=_auth(owner_profile))
    assert admin_grant.status_code == 201
    admin_grant = await admin.post(DECISION_AUTH, json=_auth(owner_profile))
    assert admin_grant.status_code == 201
    owner = _as(setup, auth_a_id)
    state = (await owner.get(f"{V}/{vid}/estado-revision")).json()
    assert state["can_review"] is False
    assert "registrada por ti" in state["blocked_reason"]
    r = await _review(owner, vid, state["authority_id"])
    assert r.status_code == 403
    decision = await _decide(owner, vid, "rechaza")
    assert decision.status_code == 403
    assert "registrada por ti" in decision.json()["detail"]


async def test_sin_funcion_vigente_nadie_revisa(setup):
    vid = setup["version"]["id"]
    # El Administrador tiene función de decisión, pero no de revisión.
    admin = _as(setup, setup["decider"][0])
    state = (await admin.get(f"{V}/{vid}/estado-revision")).json()
    assert state["can_review"] is False and "vigente" in state["blocked_reason"]
    assert state["may_manage"] is True
    assert (await _review(admin, vid, uuid.uuid4())).status_code == 403
    # El Editor tiene función de revisión, pero no de decisión.
    editor = _as(setup, setup["reviewer"][0])
    state = (await editor.get(f"{V}/{vid}/estado-decision")).json()
    assert state["can_decide"] is False and "vigente" in state["blocked_reason"]
    assert state["may_manage"] is False


async def test_revocar_la_funcion_bloquea_actuaciones_nuevas(setup, auth_a_id):
    vid = setup["version"]["id"]
    reviewer = _as(setup, setup["reviewer"][0])
    state = (await reviewer.get(f"{V}/{vid}/estado-revision")).json()
    owner = _as(setup, auth_a_id)
    revoke = await owner.post(
        REVIEW_AUTH,
        json=_auth(setup["reviewer"][1], action="revoke", expected_sequence=1),
    )
    assert revoke.status_code == 201
    reviewer = _as(setup, setup["reviewer"][0])
    assert (await _review(reviewer, vid, state["authority_id"])).status_code == 403
    after = (await reviewer.get(f"{V}/{vid}/estado-revision")).json()
    assert after["can_review"] is False
    assert [e["action"] for e in after["authorities"]] == ["grant", "revoke"]


async def test_version_incompleta_se_registra_pero_no_se_revisa_favorable(
    act_as, member, org_a_id, owner, official, _session_factory
):
    q = _first(official, "obligacion_legal")
    await _answer(owner, q["id"], "no")
    version = (await _register(owner)).json()
    reviewer, r_auth = await _client(act_as, member, org_a_id, UserRole.editor)
    r_profile = await _profile(_session_factory, r_auth)
    reviewer_owner = act_as(await _owner_auth(_session_factory, org_a_id))
    reviewer_owner.headers["X-Organization-Id"] = str(org_a_id)
    assert (
        await reviewer_owner.post(REVIEW_AUTH, json=_auth(r_profile))
    ).status_code == 201
    reviewer = act_as(r_auth)
    reviewer.headers["X-Organization-Id"] = str(org_a_id)
    state = (await reviewer.get(f"{V}/{version['id']}/estado-revision")).json()
    assert state["can_review"] is True
    assert "incompleta" in state["favorable_blocked_reason"]
    blocked = await _review(reviewer, version["id"], state["authority_id"])
    assert blocked.status_code == 422
    allowed = await _review(
        reviewer, version["id"], state["authority_id"], "requiere_cambios"
    )
    assert allowed.status_code == 201


async def _owner_auth(session_factory, org):
    async with session_factory() as db:
        return await db.scalar(
            text(
                "SELECT p.auth_user_id FROM profiles p JOIN memberships m ON m.profile_id=p.id "
                "WHERE m.organization_id=:o AND m.role='owner' ORDER BY p.created_at LIMIT 1"
            ),
            {"o": org},
        )


async def test_el_disparador_tambien_rechaza_favorable_sobre_version_incompleta(
    act_as, member, org_a_id, owner, official, _session_factory
):
    q = _first(official, "obligacion_legal")
    await _answer(owner, q["id"], "no")
    version = (await _register(owner)).json()
    auth = await member(UserRole.editor)
    profile = await _profile(_session_factory, auth)
    async with _session_factory() as db:
        owner_profile = await db.scalar(
            text(
                "SELECT profile_id FROM memberships WHERE organization_id=:o AND role='owner' LIMIT 1"
            ),
            {"o": org_a_id},
        )
        assessment = await db.scalar(
            text("SELECT assessment_id FROM org_self_assessment_versions WHERE id=:v"),
            {"v": version["id"]},
        )
        authority = uuid.uuid4()
        await db.execute(
            text(
                """INSERT INTO org_self_assessment_review_authorities
                (id, organization_id, assessment_id, subject_id, created_by, sequence, action,
                 reason, reference)
                VALUES (:id,:o,:a,:s,:c,1,'grant','x','x')"""
            ),
            dict(id=authority, o=org_a_id, a=assessment, s=profile, c=owner_profile),
        )
        with pytest.raises(DBAPIError, match="Version completa requerida"):
            await db.execute(
                text(
                    """INSERT INTO org_self_assessment_reviews
                    (organization_id, assessment_id, version_id, created_by, sequence, request_id,
                     authority_id, input_hash, outcome, reason, reference, observations)
                    VALUES (:o,:a,:v,:s,1,:r,:id,:h,'favorable','x','x','[]')"""
                ),
                dict(
                    o=org_a_id,
                    a=assessment,
                    v=version["id"],
                    s=profile,
                    r=uuid.uuid4(),
                    id=authority,
                    h="0" * 64,
                ),
            )
        await db.rollback()
        await db.execute(
            text("DELETE FROM org_self_assessment_review_authorities WHERE id=:i"),
            {"i": authority},
        )
        await db.commit()


async def test_compatibilidad_si_la_misma_persona_revisa_y_decide(setup, auth_a_id):
    vid = setup["version"]["id"]
    reviewer_auth, reviewer_profile = setup["reviewer"]
    owner = _as(setup, auth_a_id)
    grant = await owner.post(DECISION_AUTH, json=_auth(reviewer_profile))
    assert grant.status_code == 201
    reviewer = _as(setup, reviewer_auth)
    state = (await reviewer.get(f"{V}/{vid}/estado-revision")).json()
    assert (await _review(reviewer, vid, state["authority_id"])).status_code == 201
    reviewer = _as(setup, reviewer_auth)
    blocked = await _decide(reviewer, vid, "acepta")
    assert blocked.status_code == 403
    assert "compatibilidad" in blocked.json()["detail"]
    owner = _as(setup, auth_a_id)
    again = await owner.post(
        DECISION_AUTH,
        json=_auth(
            reviewer_profile,
            expected_sequence=1,
            compatibility_reason="Pyme pequeña: una sola persona experta",
        ),
    )
    assert again.status_code == 201
    reviewer = _as(setup, reviewer_auth)
    assert (await _decide(reviewer, vid, "acepta")).status_code == 201


async def test_idempotencia_y_conflicto_por_contenido_distinto(setup):
    vid = setup["version"]["id"]
    reviewer = _as(setup, setup["reviewer"][0])
    state = (await reviewer.get(f"{V}/{vid}/estado-revision")).json()
    body = {
        "request_id": str(uuid.uuid4()),
        "data_kind": "ficticios",
        "authority_id": state["authority_id"],
        "expected_previous_id": None,
        "outcome": "favorable",
        "reason": "Revisado",
        "reference": "Correo",
    }
    first = await reviewer.post(f"{V}/{vid}/revisiones", json=body)
    again = await reviewer.post(f"{V}/{vid}/revisiones", json=body)
    assert first.status_code == 201 and again.status_code == 201
    assert first.json()["id"] == again.json()["id"]
    other = await reviewer.post(
        f"{V}/{vid}/revisiones", json=body | {"outcome": "desfavorable"}
    )
    assert other.status_code == 409
    found = await reviewer.get(f"{V}/{vid}/revisiones/{body['request_id']}")
    assert found.status_code == 200 and found.json()["id"] == first.json()["id"]
    stale = await reviewer.post(
        f"{V}/{vid}/revisiones",
        json=body | {"request_id": str(uuid.uuid4()), "expected_previous_id": None},
    )
    assert stale.status_code == 409


async def test_una_version_nueva_parte_sin_revision_ni_decision(setup, auth_a_id):
    vid = setup["version"]["id"]
    reviewer = _as(setup, setup["reviewer"][0])
    state = (await reviewer.get(f"{V}/{vid}/estado-revision")).json()
    assert (await _review(reviewer, vid, state["authority_id"])).status_code == 201
    decider = _as(setup, setup["decider"][0])
    assert (await _decide(decider, vid)).status_code == 201
    owner = _as(setup, auth_a_id)
    second = (await _register(owner)).json()
    listed = (await owner.get(V)).json()
    assert listed[0]["decision"]["outcome"] == "acepta"
    assert listed[1]["id"] == second["id"]
    assert listed[1]["review"] is None and listed[1]["decision"] is None
    state2 = (
        await _as(setup, setup["decider"][0]).get(f"{V}/{second['id']}/estado-decision")
    ).json()
    assert state2["can_accept"] is False and state2["latest_review_id"] is None


async def test_el_lector_consulta_y_la_suscripcion_suspendida_solo_lee(
    setup, act_as, member, org_a_id, auth_a_id, _session_factory
):
    vid = setup["version"]["id"]
    viewer, _ = await _client(act_as, member, org_a_id, UserRole.viewer)
    assert (await viewer.get(REVIEW_AUTH)).status_code == 200
    assert (await viewer.get(f"{V}/{vid}/estado-decision")).status_code == 200
    assert (await _review(viewer, vid, uuid.uuid4())).status_code == 403
    reviewer = _as(setup, setup["reviewer"][0])
    state = (await reviewer.get(f"{V}/{vid}/estado-revision")).json()
    async with _session_factory() as db:
        await db.execute(
            text(
                "UPDATE subscriptions SET status='suspended' WHERE organization_id=:a"
            ),
            {"a": org_a_id},
        )
        await db.commit()
    assert (await reviewer.get(f"{V}/{vid}/estado-revision")).status_code == 200
    r = await _review(reviewer, vid, state["authority_id"])
    assert r.status_code == 402
    owner = _as(setup, auth_a_id)
    grant = await owner.post(
        REVIEW_AUTH, json=_auth(setup["decider"][1], expected_sequence=0)
    )
    assert grant.status_code == 402


async def test_otra_organizacion_no_ve_funciones_ni_estados(
    setup, act_as, auth_b_id, org_b_id
):
    vid = setup["version"]["id"]
    other = act_as(auth_b_id)
    other.headers["X-Organization-Id"] = str(org_b_id)
    assert (await other.get(f"{V}/{vid}/estado-revision")).status_code == 404
    assert (await other.get(f"{V}/{vid}/estado-decision")).status_code == 404
    assert (await other.get(REVIEW_AUTH)).status_code == 404


async def test_los_registros_son_de_solo_agregado(setup, _session_factory):
    vid = setup["version"]["id"]
    reviewer = _as(setup, setup["reviewer"][0])
    state = (await reviewer.get(f"{V}/{vid}/estado-revision")).json()
    created = (await _review(reviewer, vid, state["authority_id"])).json()
    async with _session_factory() as db:
        for table in (
            "org_self_assessment_review_authorities",
            "org_self_assessment_decision_authorities",
            "org_self_assessment_reviews",
            "org_self_assessment_decisions",
        ):
            privileges = (
                await db.execute(
                    text(
                        "SELECT has_table_privilege('app_user', :t, 'UPDATE'),"
                        " has_table_privilege('app_user', :t, 'DELETE'),"
                        " has_table_privilege('app_user', :t, 'INSERT')"
                    ),
                    {"t": table},
                )
            ).one()
            assert tuple(privileges) == (False, False, True), table
        with pytest.raises(DBAPIError):
            await db.execute(
                text("UPDATE org_self_assessment_reviews SET reason='x' WHERE id=:i"),
                {"i": created["id"]},
            )
        await db.rollback()
