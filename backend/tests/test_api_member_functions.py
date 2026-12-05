"""Resumen de funciones por persona en toda la organización (U2): solo lectura.

Se inserta el historial de funciones directamente (como superusuario) en las seis tablas y
se consulta por la API con el rol real de cada persona (`app_user`, RLS activo).
"""

import asyncio
from datetime import UTC, datetime, timedelta
from uuid import uuid4

import pytest
from httpx import ASGITransport, AsyncClient
from sqlalchemy import text

from app.db.models import Membership, UserRole
from tests.test_eipd_document_versions import rat_m3  # noqa: F401  (fixture)

pytestmark = pytest.mark.asyncio(loop_scope="session")

EVENT_TABLES = (
    "eipd_review_authority_events",
    "eipd_decision_authority_events",
    "base_fundamento_review_authorities",
    "base_fundamento_decision_authorities",
)
CHILD_TABLES = ("eipd_child_review_authorities", "organization_acceptance_authorities")


@pytest.fixture
async def case(client_a, rat_m3, org_a_id):  # noqa: F811
    tid, payload = rat_m3
    async with AsyncClient(
        transport=ASGITransport(app=client_a),
        base_url="http://test",
        headers={"X-Organization-Id": str(org_a_id)},
    ) as http:
        response = await http.post(
            f"/licitud/treatments/{tid}/assessments", json=payload
        )
        assert response.status_code == 201, response.text
    return tid, response.json(), org_a_id


async def _event(db, table, org, tid, aid, subject, by, seq, action, **extra):
    cols = dict(
        id=uuid4(),
        organization_id=org,
        treatment_id=tid,
        assessment_id=aid,
        subject_id=subject,
        created_by=by,
        sequence=seq,
        action=action,
        reason="[FICTICIO] prueba U2",
        reference="ACTA-FICTICIA-U2",
        **extra,
    )
    await db.execute(
        text(
            f"INSERT INTO {table} ({','.join(cols)}) "
            f"VALUES ({','.join(':' + c for c in cols)})"
        ),
        cols,
    )


async def _child(db, table, org, tid, aid, actor, by, revision, action, **extra):
    cols = dict(
        id=uuid4(),
        organization_id=org,
        treatment_id=tid,
        assessment_id=aid,
        actor_id=actor,
        created_by=by,
        revision=revision,
        action=action,
        faculty_reference="[FICTICIO] facultad",
        evidence_reference="ACTA-FICTICIA-U2",
        data_kind="ficticios",
        **extra,
    )
    await db.execute(
        text(
            f"INSERT INTO {table} ({','.join(cols)}) "
            f"VALUES ({','.join(':' + c for c in cols)})"
        ),
        cols,
    )


@pytest.fixture
async def history(case, profile_a_id, profile_b_id, _session_factory):
    """Persona B (Editora de la organización A en estas pruebas) con funciones variadas."""
    tid, assessment, org = case
    aid = assessment["id"]
    async with _session_factory() as db:
        db.add(
            Membership(
                organization_id=org, profile_id=profile_b_id, role=UserRole.editor
            )
        )
        await db.flush()
        # EIPD revisión: otorgada y vigente.
        await _event(
            db,
            "eipd_review_authority_events",
            org,
            tid,
            aid,
            profile_b_id,
            profile_a_id,
            1,
            "grant",
        )
        # EIPD decisión: otorgada y revocada después.
        await _event(
            db,
            "eipd_decision_authority_events",
            org,
            tid,
            aid,
            profile_b_id,
            profile_a_id,
            1,
            "grant",
        )
        await _event(
            db,
            "eipd_decision_authority_events",
            org,
            tid,
            aid,
            profile_b_id,
            profile_a_id,
            2,
            "revoke",
        )
        # Base y fundamento revisión: otorgada con vencimiento cercano (vence al terminar).
        await _event(
            db,
            "base_fundamento_review_authorities",
            org,
            tid,
            aid,
            profile_b_id,
            profile_a_id,
            1,
            "grant",
            expires_at=datetime.now(UTC) + timedelta(seconds=1),
        )
        # Base y fundamento decisión: otorgada y vigente.
        await _event(
            db,
            "base_fundamento_decision_authorities",
            org,
            tid,
            aid,
            profile_b_id,
            profile_a_id,
            1,
            "grant",
        )
        # Infancia: revisión vigente y decisión vigente como Encargado.
        await _child(
            db,
            "eipd_child_review_authorities",
            org,
            tid,
            aid,
            profile_b_id,
            profile_a_id,
            1,
            "otorgar",
        )
        await _child(
            db,
            "organization_acceptance_authorities",
            org,
            tid,
            aid,
            profile_b_id,
            profile_a_id,
            1,
            "otorgar",
            organization_role="encargado",
            responsible_party_reference="[FICTICIO] Responsable de prueba",
        )
        await db.commit()
    await asyncio.sleep(1.5)  # el vencimiento de arriba ya pasó
    yield tid, aid, org
    async with _session_factory() as db:
        for table in (*EVENT_TABLES, *CHILD_TABLES):
            await db.execute(
                text(f"DELETE FROM {table} WHERE assessment_id=:a"), {"a": aid}
            )
        await db.execute(
            text("DELETE FROM memberships WHERE organization_id=:o AND profile_id=:p"),
            {"o": org, "p": profile_b_id},
        )
        await db.commit()


async def _get(app, org):
    async with AsyncClient(
        transport=ASGITransport(app=app),
        base_url="http://test",
        headers={"X-Organization-Id": str(org)},
    ) as http:
        return await http.get("/organizations/members/functions")


async def test_resumen_reune_las_seis_tablas_con_su_estado(
    client_a, history, profile_b_id
):
    tid, aid, org = history
    response = await _get(client_a, org)
    assert response.status_code == 200, response.text
    mine = {
        (r["document"], r["function"]): r
        for r in response.json()
        if r["profile_id"] == str(profile_b_id) and r["assessment_id"] == str(aid)
    }
    assert {k: v["state"] for k, v in mine.items()} == {
        ("eipd", "revision"): "vigente",
        ("eipd", "decision"): "revocada",
        ("base", "revision"): "vencida",
        ("base", "decision"): "vigente",
        ("infancia", "revision"): "vigente",
        ("infancia", "decision"): "vigente",
    }
    # Fecha y hora del último registro de cada función (otorgada o revocada).
    stamps = {k: datetime.fromisoformat(v["registered_at"]) for k, v in mine.items()}
    assert stamps[("eipd", "decision")] > stamps[("eipd", "revision")]
    assert stamps[("infancia", "decision")] > stamps[("infancia", "revision")]
    assert mine[("infancia", "decision")]["quality"] == "encargado"
    assert mine[("eipd", "revision")]["quality"] is None
    sample = mine[("eipd", "revision")]
    assert sample["treatment_id"] == str(tid)
    assert sample["treatment_name"]
    assert sample["assessment_version"] == 1


async def test_resumen_usa_solo_el_ultimo_evento_de_cada_funcion(
    client_a, history, profile_a_id, profile_b_id, _session_factory
):
    tid, aid, org = history
    # Se vuelve a otorgar la decisión de EIPD (secuencia 3): pasa de revocada a vigente.
    async with _session_factory() as db:
        await _event(
            db,
            "eipd_decision_authority_events",
            org,
            tid,
            aid,
            profile_b_id,
            profile_a_id,
            3,
            "grant",
        )
        await db.commit()
    rows = (await _get(client_a, org)).json()
    decision = [
        r
        for r in rows
        if r["profile_id"] == str(profile_b_id)
        and r["assessment_id"] == str(aid)
        and (r["document"], r["function"]) == ("eipd", "decision")
    ]
    assert [r["state"] for r in decision] == ["vigente"]


async def test_resumen_no_se_consulta_en_otra_organizacion(client_a, history, org_b_id):
    # La persona A administra la organización A, pero no es miembro de la B.
    response = await _get(client_a, org_b_id)
    assert response.status_code in (403, 404), response.text


async def test_resumen_exige_administrar_personas(history, client_b, org_a_id):
    # La persona B es Editora en la organización A: no administra personas.
    response = await _get(client_b, org_a_id)
    assert response.status_code in (403, 404), response.text
