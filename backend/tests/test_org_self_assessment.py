"""Autoevaluación completa (F4a): supuestos, respuestas, avance, permisos y aislamiento."""

import json
import uuid

import pytest
import pytest_asyncio
from httpx import ASGITransport, AsyncClient
from sqlalchemy import text
from sqlalchemy.exc import DBAPIError

from app.core.deps import get_current_profile
from app.db.models import Membership, Profile, UserRole
from app.db.session import get_db
from app.main import app
from app.services.assessment_catalog import import_catalog
from scripts.import_autoevaluacion_catalogo import DEFAULT_FILE
from tests.conftest import _make_profile_override_from_db, _make_rls_db_override

BASE = "/autoevaluacion/completa"
ESSENTIAL = "/autoevaluacion/esencial"


@pytest.fixture(scope="module")
def official() -> dict:
    return json.loads(DEFAULT_FILE.read_text(encoding="utf-8"))


@pytest.fixture(scope="module")
def general_ids(official) -> list[str]:
    return [q["id"] for q in official["questions"] if q["nature"] == "obligacion_legal"]


def _first(official, nature: str, flag: str | None = None) -> dict:
    return next(
        q
        for q in official["questions"]
        if q["nature"] == nature and (flag is None or q["applies_if"] == flag)
    )


@pytest_asyncio.fixture(autouse=True)
async def _catalog_and_cleanup(
    _session_factory, official, org_a_id, org_b_id, profile_a_id
):
    async with _session_factory() as db:
        await import_catalog(db, official)
        await db.commit()
    yield
    async with _session_factory() as db:
        await db.execute(
            text("DELETE FROM org_self_assessments WHERE organization_id IN (:a, :b)"),
            {"a": org_a_id, "b": org_b_id},
        )
        await db.execute(
            text("DELETE FROM self_assessments WHERE profile_id = :p"),
            {"p": profile_a_id},
        )
        await db.execute(
            text(
                "UPDATE subscriptions SET status = 'active' WHERE organization_id = :a"
            ),
            {"a": org_a_id},
        )
        await db.commit()


@pytest.fixture
def act_as(_app_session_factory):
    def _act(auth_id):
        app.dependency_overrides[get_current_profile] = _make_profile_override_from_db(
            auth_id
        )
        app.dependency_overrides[get_db] = _make_rls_db_override(
            auth_id, _app_session_factory
        )
        return AsyncClient(transport=ASGITransport(app=app), base_url="http://test")

    yield _act
    app.dependency_overrides.pop(get_current_profile, None)
    app.dependency_overrides.pop(get_db, None)


@pytest.fixture
def owner(act_as, auth_a_id, org_a_id, _seed_test_data):
    client = act_as(auth_a_id)
    client.headers["X-Organization-Id"] = str(org_a_id)
    return client


@pytest_asyncio.fixture
async def member(_session_factory, org_a_id):
    """Crea una persona con un rol dado en la organización A; limpia al terminar."""
    created: list[uuid.UUID] = []

    async def _make(role: UserRole) -> uuid.UUID:
        profile_id, auth_id = uuid.uuid4(), uuid.uuid4()
        async with _session_factory() as db:
            db.add(
                Profile(
                    id=profile_id,
                    auth_user_id=auth_id,
                    email=f"{role.value}-{profile_id}@example.invalid",
                )
            )
            await db.flush()
            db.add(
                Membership(organization_id=org_a_id, profile_id=profile_id, role=role)
            )
            await db.commit()
        created.append(profile_id)
        return auth_id

    yield _make
    async with _session_factory() as db:
        await db.execute(
            text("DELETE FROM org_self_assessments WHERE organization_id = :o"),
            {"o": org_a_id},
        )
        for pid in created:
            await db.execute(
                text("DELETE FROM memberships WHERE profile_id = :p"), {"p": pid}
            )
            await db.execute(text("DELETE FROM profiles WHERE id = :p"), {"p": pid})
        await db.commit()


# --- Catálogo ---------------------------------------------------------------------------------


async def test_catalogo_completo_con_evidencia_y_27_supuestos(owner, official):
    r = await owner.get(f"{BASE}/catalogo")
    assert r.status_code == 200
    body = r.json()
    questions = [q for s in body["sections"] for q in s["questions"]]
    assert len(questions) == 86
    assert len(body["flags"]) == 27 and "all" not in {f["code"] for f in body["flags"]}
    assert all(q["evidence"] and q["corrective_action"] for q in questions)
    assert body["catalog_status"] == "borrador_para_revision_juridica"
    # Desde F6b cada pregunta trae su riesgo base y criterio (decisión del 29‑dic).
    assert all(q["base_risk"] in {"alto", "medio"} for q in questions)


async def test_catalogo_trae_riesgo_base_y_criterio_igual_al_del_panel_interno(
    owner, official
):
    body = (await owner.get(f"{BASE}/catalogo")).json()
    questions = {q["id"]: q for s in body["sections"] for q in s["questions"]}
    assert sum(q["base_risk"] == "alto" for q in questions.values()) == 49
    assert sum(q["base_risk"] == "medio" for q in questions.values()) == 37
    s03 = questions["S03-001"]
    assert (s03["base_risk"], s03["criterion"]) == ("alto", "A1")
    assert s03["criterion_name"] == "Sustento del tratamiento"
    # Sin fundamento redactado el cliente no ve texto jurídico propuesto.
    assert "rationale" not in json.dumps(body)


async def test_las_86_preguntas_tienen_ayuda_orientativa(owner, official):
    body = (await owner.get(f"{BASE}/catalogo")).json()
    assert "no es asesoría legal" in body["help_disclaimer"].lower()
    questions = [q for s in body["sections"] for q in s["questions"]]
    assert len(questions) == 86
    for q in questions:
        h = q["help"]
        assert h, q["id"]
        assert h["meaning"].startswith("Pregunta si"), q["id"]
        assert len(h["examples"]) == 2 and all(h["examples"]), q["id"]
        assert h["partial"].startswith("Parcial si"), q["id"]
        # La ayuda no copia la evidencia esperada del catálogo.
        assert q["evidence"] not in json.dumps(h, ensure_ascii=False), q["id"]


# --- Lectura sin crear ------------------------------------------------------------------------


async def test_get_no_crea_la_evaluacion_y_parte_pendiente(
    owner, _session_factory, org_a_id
):
    r = await owner.get(BASE)
    assert r.status_code == 200
    body = r.json()
    assert body["id"] is None and body["answers"] == []
    assert len(body["scope"]) == 27 and {s["status"] for s in body["scope"]} == {
        "pendiente"
    }
    progress = body["progress"]
    assert progress["general"]["total"] == 38 and progress["general"]["answered"] == 0
    assert progress["conditional"]["total"] == 0
    assert progress["conditional"]["catalog_total"] == 44
    assert progress["conditional"]["pending_questions"] == 44
    assert progress["complementary"] == {"total": 4, "answered": 0}
    assert progress["scope_pending_flags"] == 27
    async with _session_factory() as db:
        count = await db.scalar(
            text(
                "SELECT count(*) FROM org_self_assessments WHERE organization_id = :o"
            ),
            {"o": org_a_id},
        )
    assert count == 0


# --- Etapa 1: generales -----------------------------------------------------------------------


async def test_responder_general_actualiza_el_indice(owner, general_ids):
    await owner.put(f"{BASE}/respuestas/{general_ids[0]}", json={"answer": "yes"})
    r = await owner.put(
        f"{BASE}/respuestas/{general_ids[1]}",
        json={"answer": "partial", "note": "  Falta formalizar  "},
    )
    assert r.status_code == 200
    body = r.json()
    general = body["progress"]["general"]
    assert (general["answered"], general["value"], general["provisional"]) == (
        2,
        75.0,
        True,
    )
    note = next(a for a in body["answers"] if a["question_id"] == general_ids[1])[
        "note"
    ]
    assert note == "Falta formalizar"


async def test_pregunta_inexistente_y_supuesto_general_dan_404(owner):
    assert (
        await owner.put(f"{BASE}/respuestas/S99-999", json={"answer": "yes"})
    ).status_code == 404
    assert (
        await owner.put(f"{BASE}/supuestos/all", json={"status": "aplicable"})
    ).status_code == 404
    assert (
        await owner.put(f"{BASE}/supuestos/inventado", json={"status": "aplicable"})
    ).status_code == 404


# --- Etapa 2 y 3: supuestos y condicionadas ---------------------------------------------------


async def test_condicionada_exige_supuesto_aplicable(owner, official):
    question = _first(official, "obligacion_condicionada", "consent")
    url = f"{BASE}/respuestas/{question['id']}"
    assert (await owner.put(url, json={"answer": "yes"})).status_code == 409
    pending = await owner.put(f"{BASE}/supuestos/consent", json={"status": "pendiente"})
    assert pending.status_code == 200
    assert (await owner.put(url, json={"answer": "yes"})).status_code == 409
    applicable = await owner.put(
        f"{BASE}/supuestos/consent", json={"status": "aplicable"}
    )
    progress = applicable.json()["progress"]["conditional"]
    assert progress["total"] == 4 and progress["pending_questions"] == 40
    ok = await owner.put(url, json={"answer": "no"})
    assert ok.status_code == 200
    assert ok.json()["progress"]["conditional"]["answered"] == 1


async def test_no_aplicable_exige_solo_motivo(owner):
    for payload in (
        {"status": "no_aplicable"},
        {"status": "no_aplicable", "source": "Política interna"},
        {"status": "no_aplicable", "source": "Política interna", "rationale": "   "},
    ):
        r = await owner.put(f"{BASE}/supuestos/consent", json=payload)
        assert r.status_code == 422
    ok = await owner.put(
        f"{BASE}/supuestos/consent",
        json={"status": "no_aplicable", "rationale": "Solo usamos contrato"},
    )
    assert ok.status_code == 200
    scope = {s["flag_code"]: s for s in ok.json()["scope"]}["consent"]
    assert scope["status"] == "no_aplicable" and scope["source"] is None
    assert ok.json()["progress"]["conditional"]["not_applicable_questions"] == 4


async def test_cambiar_una_decision_tomada_exige_motivo(owner):
    url = f"{BASE}/supuestos/consent"
    # Sin decisión previa (o «pendiente») no se pide motivo.
    assert (await owner.put(url, json={"status": "aplicable"})).status_code == 200
    # Cambiar una decisión ya tomada sin motivo se rechaza y no cambia nada.
    for payload in (
        {"status": "pendiente"},
        {"status": "pendiente", "rationale": "   "},
        {"status": "no_aplicable", "source": "RAT 2026-12"},
    ):
        assert (await owner.put(url, json=payload)).status_code == 422
    same = await owner.put(url, json={"status": "aplicable"})
    scope = {s["flag_code"]: s for s in same.json()["scope"]}["consent"]
    assert scope["status"] == "aplicable"
    # Con motivo se acepta, sin largo mínimo, y el motivo queda guardado.
    changed = await owner.put(
        url, json={"status": "pendiente", "rationale": "Revisaremos con el DPO"}
    )
    assert changed.status_code == 200
    scope = {s["flag_code"]: s for s in changed.json()["scope"]}["consent"]
    assert scope["status"] == "pendiente"
    assert scope["rationale"] == "Revisaremos con el DPO"
    # Desde «pendiente» se decide sin pedir motivo.
    assert (await owner.put(url, json={"status": "aplicable"})).status_code == 200


async def test_cambiar_supuesto_no_borra_respuestas(owner, official):
    question = _first(official, "obligacion_condicionada", "processors")
    await owner.put(f"{BASE}/supuestos/processors", json={"status": "aplicable"})
    await owner.put(
        f"{BASE}/respuestas/{question['id']}",
        json={"answer": "partial", "note": "Contrato en revisión"},
    )
    r = await owner.put(
        f"{BASE}/supuestos/processors",
        json={"status": "no_aplicable", "rationale": "Cambió"},
    )
    body = r.json()
    kept = next(a for a in body["answers"] if a["question_id"] == question["id"])
    assert kept["answer"] == "partial" and kept["note"] == "Contrato en revisión"
    assert body["progress"]["conditional"]["answered"] == 0
    blocked = await owner.put(
        f"{BASE}/respuestas/{question['id']}", json={"answer": "yes"}
    )
    assert blocked.status_code == 409


async def test_complementarias_se_responden_sin_supuesto(owner, official):
    question = _first(official, "buena_practica")
    r = await owner.put(f"{BASE}/respuestas/{question['id']}", json={"answer": "yes"})
    assert r.status_code == 200
    assert r.json()["progress"]["complementary"] == {"total": 4, "answered": 1}


# --- Permisos, suscripción y aislamiento ------------------------------------------------------


async def test_lector_consulta_pero_no_escribe(
    member, act_as, org_a_id, general_ids, owner
):
    await owner.put(f"{BASE}/respuestas/{general_ids[0]}", json={"answer": "yes"})
    viewer = act_as(await member(UserRole.viewer))
    viewer.headers["X-Organization-Id"] = str(org_a_id)
    seen = await viewer.get(BASE)
    assert seen.status_code == 200 and len(seen.json()["answers"]) == 1
    assert (await viewer.get(f"{BASE}/catalogo")).status_code == 200
    for call in (
        viewer.put(f"{BASE}/respuestas/{general_ids[1]}", json={"answer": "no"}),
        viewer.put(f"{BASE}/supuestos/consent", json={"status": "aplicable"}),
        viewer.post(f"{BASE}/importar-esencial"),
    ):
        assert (await call).status_code == 403


async def test_editor_puede_responder_y_definir_supuestos(
    member, act_as, org_a_id, general_ids
):
    editor = act_as(await member(UserRole.editor))
    editor.headers["X-Organization-Id"] = str(org_a_id)
    assert (
        await editor.put(f"{BASE}/respuestas/{general_ids[0]}", json={"answer": "no"})
    ).status_code == 200
    assert (
        await editor.put(f"{BASE}/supuestos/consent", json={"status": "aplicable"})
    ).status_code == 200


async def test_suscripcion_suspendida_conserva_lectura_y_bloquea_escritura(
    owner, _session_factory, org_a_id, general_ids
):
    await owner.put(f"{BASE}/respuestas/{general_ids[0]}", json={"answer": "yes"})
    async with _session_factory() as db:
        await db.execute(
            text(
                "UPDATE subscriptions SET status = 'suspended' WHERE organization_id = :o"
            ),
            {"o": org_a_id},
        )
        await db.commit()
    assert (await owner.get(BASE)).json()["progress"]["general"]["answered"] == 1
    assert (
        await owner.put(f"{BASE}/respuestas/{general_ids[1]}", json={"answer": "no"})
    ).status_code == 402
    assert (
        await owner.put(f"{BASE}/supuestos/consent", json={"status": "aplicable"})
    ).status_code == 402


async def test_otra_organizacion_no_ve_ni_escribe(
    act_as, auth_b_id, org_a_id, owner, general_ids
):
    await owner.put(f"{BASE}/respuestas/{general_ids[0]}", json={"answer": "yes"})
    intruder = act_as(auth_b_id)
    intruder.headers["X-Organization-Id"] = str(org_a_id)
    assert (await intruder.get(BASE)).status_code == 403
    assert (
        await intruder.put(f"{BASE}/respuestas/{general_ids[0]}", json={"answer": "no"})
    ).status_code == 403


async def test_cada_organizacion_tiene_su_propia_evaluacion(
    owner, act_as, auth_b_id, org_b_id, general_ids
):
    await owner.put(f"{BASE}/respuestas/{general_ids[0]}", json={"answer": "yes"})
    other = act_as(auth_b_id)
    other.headers["X-Organization-Id"] = str(org_b_id)
    body = (await other.get(BASE)).json()
    assert body["answers"] == [] and body["id"] is None


# --- Bitácora e inmutabilidad en la base ------------------------------------------------------


async def test_bitacora_registra_valor_anterior_y_nuevo(
    owner, _session_factory, org_a_id, general_ids
):
    url = f"{BASE}/respuestas/{general_ids[0]}"
    await owner.put(url, json={"answer": "no"})
    await owner.put(url, json={"answer": "no"})  # sin cambios: no genera evento
    sin_motivo = await owner.put(url, json={"answer": "yes"})
    assert sin_motivo.status_code == 422  # cambiar una respuesta guardada exige motivo
    await owner.put(
        url,
        json={"answer": "yes", "note": "Ya se formalizó", "change_reason": "Se aprobó"},
    )
    await owner.put(f"{BASE}/supuestos/consent", json={"status": "aplicable"})
    async with _session_factory() as db:
        rows = (
            await db.execute(
                text(
                    "SELECT event_type, subject, old_value, new_value "
                    "FROM org_self_assessment_events WHERE organization_id = :o "
                    "ORDER BY created_at, id"
                ),
                {"o": org_a_id},
            )
        ).all()
    assert [(r[0], r[1]) for r in rows] == [
        ("respuesta", general_ids[0]),
        ("respuesta", general_ids[0]),
        ("supuesto", "consent"),
    ]
    answers = [r for r in rows if r[0] == "respuesta"]
    assert answers[0][2] is None and answers[0][3]["answer"] == "no"
    assert answers[1][2]["answer"] == "no" and answers[1][3]["answer"] == "yes"
    assert answers[1][3]["change_reason"] == "Se aprobó"
    assert "change_reason" not in answers[0][3]
    assert len(answers) == 2


async def _app_session(_app_session_factory, auth_id):
    db = _app_session_factory()
    session = await db.__aenter__()
    await session.execute(
        text("SELECT set_config('request.jwt.claim.sub', :s, true)"),
        {"s": str(auth_id)},
    )
    return db, session


async def test_la_aplicacion_no_puede_modificar_ni_borrar_la_bitacora(
    owner, _app_session_factory, auth_a_id, general_ids
):
    await owner.put(f"{BASE}/respuestas/{general_ids[0]}", json={"answer": "yes"})
    ctx, session = await _app_session(_app_session_factory, auth_a_id)
    try:
        for sql in (
            "UPDATE org_self_assessment_events SET subject = 'x'",
            "DELETE FROM org_self_assessment_events",
            "DELETE FROM org_self_assessment_answers",
            "DELETE FROM org_self_assessments",
        ):
            with pytest.raises(DBAPIError):
                await session.execute(text(sql))
            await session.rollback()
            await session.execute(
                text("SELECT set_config('request.jwt.claim.sub', :s, true)"),
                {"s": str(auth_a_id)},
            )
    finally:
        await ctx.__aexit__(None, None, None)


async def test_la_base_rechaza_condicionada_sin_supuesto_aplicable(
    owner, _app_session_factory, auth_a_id, profile_a_id, official, general_ids
):
    await owner.put(f"{BASE}/respuestas/{general_ids[0]}", json={"answer": "yes"})
    conditional = _first(official, "obligacion_condicionada", "consent")["id"]
    ctx, session = await _app_session(_app_session_factory, auth_a_id)
    try:
        row = (
            await session.execute(
                text(
                    "SELECT id, organization_id, catalog_version_id FROM org_self_assessments"
                )
            )
        ).one()
        with pytest.raises(DBAPIError, match="supuesto en aplicable"):
            await session.execute(
                text(
                    "INSERT INTO org_self_assessment_answers (assessment_id, organization_id, "
                    "catalog_version_id, question_id, answer, answered_by) "
                    "VALUES (:a, :o, :v, :q, 'yes', :p)"
                ),
                {
                    "a": row[0],
                    "o": row[1],
                    "v": row[2],
                    "q": conditional,
                    "p": profile_a_id,
                },
            )
    finally:
        await ctx.__aexit__(None, None, None)


async def test_la_base_rechaza_escribir_con_perfil_ajeno(
    owner, _app_session_factory, auth_a_id, profile_b_id, general_ids
):
    await owner.put(f"{BASE}/respuestas/{general_ids[0]}", json={"answer": "yes"})
    ctx, session = await _app_session(_app_session_factory, auth_a_id)
    try:
        row = (
            await session.execute(
                text(
                    "SELECT id, organization_id, catalog_version_id FROM org_self_assessments"
                )
            )
        ).one()
        with pytest.raises(DBAPIError, match="Sin permiso"):
            await session.execute(
                text(
                    "INSERT INTO org_self_assessment_answers (assessment_id, organization_id, "
                    "catalog_version_id, question_id, answer, answered_by) "
                    "VALUES (:a, :o, :v, :q, 'no', :p)"
                ),
                {
                    "a": row[0],
                    "o": row[1],
                    "v": row[2],
                    "q": general_ids[1],
                    "p": profile_b_id,
                },
            )
    finally:
        await ctx.__aexit__(None, None, None)


# --- Traspaso de la prueba gratuita -----------------------------------------------------------


async def test_importar_la_prueba_gratuita_una_sola_vez(
    owner, general_ids, _session_factory, org_a_id
):
    for qid, answer in zip(general_ids[:3], ("yes", "partial", "na"), strict=False):
        r = await owner.put(
            f"{ESSENTIAL}/respuestas/{qid}", json={"answer": answer, "note": "nota"}
        )
        assert r.status_code == 200
    before = (await owner.get(BASE)).json()
    assert before["free_answers_available"] == 3 and before["answers"] == []
    done = await owner.post(f"{BASE}/importar-esencial")
    assert done.status_code == 200
    body = done.json()
    assert body["imported"] == 3 and body["evaluation"]["free_answers_available"] == 0
    assert {a["question_id"] for a in body["evaluation"]["answers"]} == set(
        general_ids[:3]
    )
    assert (await owner.post(f"{BASE}/importar-esencial")).status_code == 409
    free = (await owner.get(ESSENTIAL)).json()
    assert len(free["answers"]) == 3  # la prueba gratuita queda intacta


async def test_no_se_importa_si_la_evaluacion_ya_tiene_respuestas(owner, general_ids):
    await owner.put(f"{ESSENTIAL}/respuestas/{general_ids[0]}", json={"answer": "yes"})
    await owner.put(f"{BASE}/respuestas/{general_ids[1]}", json={"answer": "no"})
    assert (await owner.get(BASE)).json()["free_answers_available"] == 0
    assert (await owner.post(f"{BASE}/importar-esencial")).status_code == 409


async def test_sin_prueba_gratuita_no_hay_nada_que_importar(owner):
    assert (await owner.get(BASE)).json()["free_answers_available"] == 0
    assert (await owner.post(f"{BASE}/importar-esencial")).status_code == 409
