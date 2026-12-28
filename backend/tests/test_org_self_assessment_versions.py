# ruff: noqa: F401, F811
"""Autoevaluación completa (F5c): versiones registradas e inmutables."""

import uuid

import pytest
from sqlalchemy import text
from sqlalchemy.exc import DBAPIError

from app.db.models import UserRole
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

pytestmark = pytest.mark.asyncio

V = f"{BASE}/versiones"


async def _answer(client, qid: str, answer: str, **extra):
    r = await client.put(f"{BASE}/respuestas/{qid}", json={"answer": answer, **extra})
    assert r.status_code == 200, r.text


async def _register(client, note: str | None = None, request_id=None, **override):
    preview = (await client.get(f"{V}/vista-previa")).json()
    body = {
        "request_id": str(request_id or uuid.uuid4()),
        "data_kind": "ficticios",
        "expected_source_hash": preview["source_hash"],
        "expected_latest_version": preview["latest_version"],
        "note": note,
    } | override
    return await client.post(V, json=body)


async def test_sin_respuestas_no_hay_nada_que_registrar(owner):
    preview = (await owner.get(f"{V}/vista-previa")).json()
    assert preview["can_register"] is False
    r = await _register(owner)
    assert r.status_code == 409
    assert (await owner.get(V)).json() == []


async def test_registra_la_version_con_resultados_y_reglas_de_plazo(owner, official):
    q = _first(official, "obligacion_legal")
    await _answer(owner, q["id"], "no")
    await owner.put(f"{BASE}/plan/{q['id']}", json={"owner": "Gerencia General"})
    r = await _register(owner, note="Primera fotografía")
    assert r.status_code == 201, r.text
    body = r.json()
    assert body["version"] == 1 and body["note"] == "Primera fotografía"
    assert body["registered_by"]
    bundle = body["bundle"]
    assert bundle["catalog_version"] == official["version"]
    rules = bundle["rules"]
    assert rules["effective_date"] == "2027-10-15"
    assert rules["assessment_date"]
    assert rules["deadline_policy"]["after_effective"]["alto"] == 30
    assert "company_size" in rules
    gap = next(g for g in bundle["results"]["gaps"] if g["question_id"] == q["id"])
    assert gap["plan"]["owner"] == "Gerencia General"
    assert bundle["results"]["summary"]["gaps_total"] == 1
    assert any(a["question_id"] == q["id"] for a in bundle["answers"])
    assert bundle["predecessor_id"] is None
    history = (await owner.get(V)).json()
    assert [h["version"] for h in history] == [1]
    assert history[0]["gaps_total"] == 1
    detail = (await owner.get(f"{V}/{body['id']}")).json()
    assert detail["bundle_hash"] == body["bundle_hash"]


async def test_versiones_se_numeran_y_la_ultima_no_cambia_las_anteriores(
    owner, official
):
    q = _first(official, "obligacion_legal")
    await _answer(owner, q["id"], "no")
    first = (await _register(owner)).json()
    await _answer(owner, q["id"], "yes", change_reason="Se corrigió")
    second = (await _register(owner, note="Después del cambio")).json()
    assert second["version"] == 2
    assert second["bundle"]["predecessor_id"] == first["id"]
    assert second["bundle"]["results"]["summary"]["gaps_total"] == 0
    still_first = (await owner.get(f"{V}/{first['id']}")).json()
    assert still_first["bundle"]["results"]["summary"]["gaps_total"] == 1
    assert still_first["bundle_hash"] == first["bundle_hash"]


async def test_idempotencia_misma_solicitud_misma_version_otra_con_conflicto(
    owner, official
):
    q = _first(official, "obligacion_legal")
    await _answer(owner, q["id"], "no")
    preview = (await owner.get(f"{V}/vista-previa")).json()
    body = {
        "request_id": str(uuid.uuid4()),
        "data_kind": "ficticios",
        "expected_source_hash": preview["source_hash"],
        "expected_latest_version": preview["latest_version"],
        "note": "A",
    }
    one = await owner.post(V, json=body)
    again = await owner.post(V, json=body)  # reintento tras un corte de conexión
    assert one.status_code == 201
    assert again.status_code == 201
    assert again.json()["id"] == one.json()["id"]
    assert len((await owner.get(V)).json()) == 1
    other = await owner.post(V, json=body | {"note": "B"})
    assert other.status_code == 409


async def test_registrar_con_vista_previa_vieja_da_conflicto(owner, official):
    q = _first(official, "obligacion_legal")
    await _answer(owner, q["id"], "no")
    preview = (await owner.get(f"{V}/vista-previa")).json()
    await _answer(owner, q["id"], "partial", change_reason="Cambió")
    r = await owner.post(
        V,
        json={
            "request_id": str(uuid.uuid4()),
            "data_kind": "ficticios",
            "expected_source_hash": preview["source_hash"],
            "expected_latest_version": preview["latest_version"],
        },
    )
    assert r.status_code == 409
    assert (await owner.get(V)).json() == []


async def test_solo_datos_ficticios_y_nota_en_blanco_es_nula(owner, official):
    q = _first(official, "obligacion_legal")
    await _answer(owner, q["id"], "no")
    r = await _register(owner, data_kind="reales")
    assert r.status_code == 422
    ok = await _register(owner, note="   ")
    assert ok.status_code == 201 and ok.json()["note"] is None


async def test_el_lector_consulta_pero_no_registra(
    act_as, member, org_a_id, owner, official
):
    q = _first(official, "obligacion_legal")
    await _answer(owner, q["id"], "no")
    created = (await _register(owner)).json()
    viewer = act_as(await member(UserRole.viewer))
    viewer.headers["X-Organization-Id"] = str(org_a_id)
    assert (await viewer.get(V)).status_code == 200
    assert (await viewer.get(f"{V}/vista-previa")).status_code == 200
    assert (await viewer.get(f"{V}/{created['id']}")).status_code == 200
    r = await viewer.post(
        V,
        json={
            "request_id": str(uuid.uuid4()),
            "data_kind": "ficticios",
            "expected_source_hash": "0" * 64,
            "expected_latest_version": 1,
        },
    )
    assert r.status_code == 403


async def test_el_editor_registra(act_as, member, org_a_id, owner, official):
    q = _first(official, "obligacion_legal")
    await _answer(owner, q["id"], "no")
    editor = act_as(await member(UserRole.editor))
    editor.headers["X-Organization-Id"] = str(org_a_id)
    r = await _register(editor)
    assert r.status_code == 201, r.text
    assert r.json()["version"] == 1


async def test_suscripcion_suspendida_lee_pero_no_registra(
    owner, official, _session_factory, org_a_id
):
    q = _first(official, "obligacion_legal")
    await _answer(owner, q["id"], "no")
    created = (await _register(owner)).json()
    async with _session_factory() as db:
        await db.execute(
            text(
                "UPDATE subscriptions SET status = 'suspended' WHERE organization_id = :a"
            ),
            {"a": org_a_id},
        )
        await db.commit()
    assert (await owner.get(V)).status_code == 200
    assert (await owner.get(f"{V}/{created['id']}")).status_code == 200
    r = await owner.post(
        V,
        json={
            "request_id": str(uuid.uuid4()),
            "data_kind": "ficticios",
            "expected_source_hash": "0" * 64,
            "expected_latest_version": 1,
        },
    )
    assert r.status_code == 402


async def test_otra_organizacion_no_ve_las_versiones(
    owner, act_as, auth_b_id, org_b_id, official
):
    q = _first(official, "obligacion_legal")
    await _answer(owner, q["id"], "no")
    created = (await _register(owner)).json()
    other = act_as(auth_b_id)
    other.headers["X-Organization-Id"] = str(org_b_id)
    assert (await other.get(V)).json() == []
    assert (await other.get(f"{V}/{created['id']}")).status_code == 404


async def test_la_version_es_inmutable_y_la_aplicacion_no_puede_modificarla(
    owner, official, _session_factory
):
    q = _first(official, "obligacion_legal")
    await _answer(owner, q["id"], "no")
    created = (await _register(owner)).json()
    async with _session_factory() as db:
        privileges = (
            await db.execute(
                text(
                    "SELECT has_table_privilege('app_user','org_self_assessment_versions','UPDATE'),"
                    "       has_table_privilege('app_user','org_self_assessment_versions','DELETE'),"
                    "       has_table_privilege('app_user','org_self_assessment_versions','INSERT')"
                )
            )
        ).one()
        assert tuple(privileges) == (False, False, True)
        with pytest.raises(DBAPIError):
            await db.execute(
                text(
                    "UPDATE org_self_assessment_versions SET note = 'x' WHERE id = :i"
                ),
                {"i": created["id"]},
            )
        await db.rollback()


async def test_una_huella_alterada_se_detecta_al_leer(
    owner, official, _session_factory
):
    q = _first(official, "obligacion_legal")
    await _answer(owner, q["id"], "no")
    created = (await _register(owner)).json()
    async with _session_factory() as db:
        await db.execute(
            text(
                "ALTER TABLE org_self_assessment_versions "
                "DISABLE TRIGGER immutable_org_self_assessment_version"
            )
        )
        try:
            await db.execute(
                text(
                    "UPDATE org_self_assessment_versions "
                    "SET bundle = jsonb_set(bundle, '{note}', '\"alterada\"') WHERE id = :i"
                ),
                {"i": created["id"]},
            )
            await db.commit()
        finally:
            await db.execute(
                text(
                    "ALTER TABLE org_self_assessment_versions "
                    "ENABLE TRIGGER immutable_org_self_assessment_version"
                )
            )
            await db.commit()
    r = await owner.get(f"{V}/{created['id']}")
    assert r.status_code == 409
