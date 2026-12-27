"""Autoevaluación esencial (F2): índice, RUT, aislamiento por persona y datos comerciales."""

import json
import uuid

import pytest
import pytest_asyncio
from httpx import ASGITransport, AsyncClient
from sqlalchemy import text
from sqlalchemy.exc import DBAPIError

from app.core.deps import get_current_profile
from app.db.models import Profile
from app.db.session import get_db
from app.main import app
from app.services.assessment_catalog import import_catalog
from app.services.rut import check_digit, normalize_rut
from app.services.self_assessment import compute_index
from scripts.import_autoevaluacion_catalogo import DEFAULT_FILE
from tests.conftest import _make_profile_override_from_db, _make_rls_db_override

BASE = "/autoevaluacion/esencial"
COMMERCIAL = {
    "phone": "+56 9 1234 5678",
    "company_name": "Academia Horizonte SpA",
    "rut": "76.086.428-5",
    "industry": "Educación",
    "size": "pequeña",
    "accepts_notice": True,
    "commercial_opt_in": False,
}


@pytest.fixture(scope="module")
def official() -> dict:
    return json.loads(DEFAULT_FILE.read_text(encoding="utf-8"))


@pytest.fixture(scope="module")
def general_ids(official) -> list[str]:
    return [q["id"] for q in official["questions"] if q["applies_if"] == "all"]


@pytest.fixture(scope="module")
def conditional_id(official) -> str:
    return next(q["id"] for q in official["questions"] if q["applies_if"] != "all")


@pytest_asyncio.fixture(autouse=True)
async def _catalog_and_cleanup(_session_factory, official, profile_a_id, profile_b_id):
    async with _session_factory() as db:
        await import_catalog(db, official)
        await db.commit()
    yield
    async with _session_factory() as db:
        for pid in (profile_a_id, profile_b_id):
            await db.execute(
                text("DELETE FROM self_assessments WHERE profile_id = :p"), {"p": pid}
            )
            await db.execute(
                text("DELETE FROM profile_commercial_data WHERE profile_id = :p"),
                {"p": pid},
            )
        await db.commit()


@pytest_asyncio.fixture
async def lone(_session_factory, _app_session_factory):
    """Persona con cuenta y SIN organización ni membresía."""
    profile_id, auth_id = uuid.uuid4(), uuid.uuid4()
    async with _session_factory() as db:
        db.add(
            Profile(
                id=profile_id,
                auth_user_id=auth_id,
                email=f"sola-{profile_id}@example.invalid",
            )
        )
        await db.commit()
    app.dependency_overrides[get_current_profile] = _make_profile_override_from_db(
        auth_id
    )
    app.dependency_overrides[get_db] = _make_rls_db_override(
        auth_id, _app_session_factory
    )
    yield AsyncClient(transport=ASGITransport(app=app), base_url="http://test")
    app.dependency_overrides.pop(get_current_profile, None)
    app.dependency_overrides.pop(get_db, None)
    async with _session_factory() as db:
        await db.execute(
            text("DELETE FROM self_assessments WHERE profile_id = :p"),
            {"p": profile_id},
        )
        await db.execute(
            text("DELETE FROM profile_commercial_data WHERE profile_id = :p"),
            {"p": profile_id},
        )
        await db.execute(text("DELETE FROM profiles WHERE id = :p"), {"p": profile_id})
        await db.commit()


def http(app_for_user) -> AsyncClient:
    return AsyncClient(
        transport=ASGITransport(app=app_for_user), base_url="http://test"
    )


@pytest.fixture
def act_as(_app_session_factory):
    """Cambia de persona dentro de una misma prueba (client_a y client_b comparten `app`)."""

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


# --- RUT -------------------------------------------------------------------------------------


@pytest.mark.parametrize(
    "raw, expected",
    [
        ("12.345.678-5", "12345678-5"),
        ("12345678-5", "12345678-5"),
        ("123456785", "12345678-5"),
        ("76.086.428-5", "76086428-5"),
        ("11.111.111-1", "11111111-1"),
        (" 11111111-1 ", "11111111-1"),
    ],
)
def test_rut_valido(raw, expected):
    assert normalize_rut(raw) == expected


@pytest.mark.parametrize(
    "raw", ["12.345.678-9", "1234567", "abc", "", "12.345.678-", "123456789012-3", None]
)
def test_rut_invalido(raw):
    assert normalize_rut(raw) is None


def test_rut_con_k_acepta_minuscula():
    body = next(
        f"{n:08d}"[1:] if n < 10**7 else f"{n}"
        for n in range(10_000_000, 10_000_200)
        if check_digit(str(n)) == "K"
    )
    assert normalize_rut(f"{body}-k") == f"{body}-K"


# --- Índice ----------------------------------------------------------------------------------


def test_indice_formula_y_provisional():
    index = compute_index(["yes", "yes", "partial", "no", "na"], total=38)
    assert index.value == 62.5  # (2 + 0,5) / 4 * 100
    assert (index.answered, index.provisional) == (5, True)


def test_indice_sin_denominador_y_solo_no_aplica():
    assert compute_index([], 38).value is None
    only_na = compute_index(["na", "na"], 38)
    assert only_na.value is None and only_na.na == 2


def test_indice_completo_deja_de_ser_provisional():
    index = compute_index(["partial"] * 38, total=38)
    assert index.value == 50.0 and index.provisional is False


# --- Catálogo gratuito -----------------------------------------------------------------------


async def test_catalogo_gratuito_solo_generales_y_sin_acciones_ni_riesgo(
    lone, general_ids
):
    r = await lone.get(f"{BASE}/catalogo")
    assert r.status_code == 200
    body = r.json()
    ids = [q["id"] for s in body["sections"] for q in s["questions"]]
    assert ids == general_ids and len(ids) == 38
    assert body["catalog_status"] == "borrador_para_revision_juridica"
    raw = r.text
    for forbidden in ("evidence", "corrective_action", "base_risk", "applies_if"):
        assert forbidden not in raw
    assert set(body["sections"][0]["questions"][0]) == {"id", "article", "text", "help"}


async def test_catalogo_incluye_ayuda_orientativa_para_las_38(lone, general_ids):
    body = (await lone.get(f"{BASE}/catalogo")).json()
    assert "no es asesoría legal" in body["help_disclaimer"].lower()
    for section in body["sections"]:
        for q in section["questions"]:
            h = q["help"]
            assert h and h["meaning"] and h["partial"] and len(h["examples"]) >= 1
    # La ayuda no copia la evidencia ni la acción correctiva del catálogo de pago.
    assert "Mapa de operaciones, sedes y alcance territorial" not in json.dumps(body)


def test_ayuda_solo_aplica_a_la_version_del_catalogo_para_la_que_se_redactó():
    from app.services.self_assessment import help_disclaimer, question_help

    assert question_help("1.1.0-prototipo-dos-etapas")
    assert question_help("9.9.9") == {} and help_disclaimer("9.9.9") is None


# --- Evaluación por persona (sin organización) -----------------------------------------------


async def test_persona_sin_organizacion_responde_y_ve_su_indice(lone, general_ids):
    first = (await lone.get(BASE)).json()
    assert first["index"]["answered"] == 0 and first["index"]["value"] is None
    for qid, answer in zip(general_ids, ("yes", "partial", "no", "na"), strict=False):
        r = await lone.put(f"{BASE}/respuestas/{qid}", json={"answer": answer})
        assert r.status_code == 200
    state = r.json()
    assert state["index"]["answered"] == 4 and state["index"]["provisional"] is True
    assert state["index"]["value"] == 50.0  # (1 + 0,5) / 3 * 100
    corrected = await lone.put(
        f"{BASE}/respuestas/{general_ids[2]}",
        json={"answer": "yes", "note": "  ya lo hago  "},
    )
    body = corrected.json()
    assert body["index"]["value"] == 83.3 and body["index"]["answered"] == 4
    note = next(a for a in body["answers"] if a["question_id"] == general_ids[2])[
        "note"
    ]
    assert note == "ya lo hago"
    assert (await lone.get(BASE)).json()["id"] == first["id"]


async def test_rechaza_preguntas_no_generales_respuestas_y_notas_invalidas(
    lone, conditional_id, general_ids
):
    r = await lone.put(f"{BASE}/respuestas/{conditional_id}", json={"answer": "yes"})
    assert r.status_code == 404
    assert (
        await lone.put(f"{BASE}/respuestas/NO-EXISTE", json={"answer": "yes"})
    ).status_code == 404
    assert (
        await lone.put(f"{BASE}/respuestas/{general_ids[0]}", json={"answer": "si"})
    ).status_code == 422
    too_long = {"answer": "yes", "note": "x" * 1001}
    assert (
        await lone.put(f"{BASE}/respuestas/{general_ids[0]}", json=too_long)
    ).status_code == 422


async def test_cada_persona_ve_solo_lo_suyo(act_as, auth_a_id, auth_b_id, general_ids):
    async with act_as(auth_a_id) as a:
        await a.put(f"{BASE}/respuestas/{general_ids[0]}", json={"answer": "yes"})
    async with act_as(auth_b_id) as b:
        mine = (await b.get(BASE)).json()
        assert mine["answers"] == [] and mine["index"]["answered"] == 0
        await b.put(f"{BASE}/respuestas/{general_ids[0]}", json={"answer": "no"})
    async with act_as(auth_a_id) as a:
        state = (await a.get(BASE)).json()
        assert [x["answer"] for x in state["answers"]] == ["yes"]


async def test_rls_oculta_y_protege_lo_ajeno(
    client_a, _app_session_factory, auth_b_id, profile_a_id, general_ids
):
    async with http(client_a) as a:
        await a.put(f"{BASE}/respuestas/{general_ids[0]}", json={"answer": "yes"})
    async with _app_session_factory() as db:
        await db.execute(
            text("SELECT set_config('request.jwt.claim.sub', :s, true)"),
            {"s": str(auth_b_id)},
        )
        seen = await db.scalar(
            text("SELECT count(*) FROM self_assessments WHERE profile_id = :p"),
            {"p": profile_a_id},
        )
        changed = await db.execute(
            text("UPDATE self_assessment_answers SET answer = 'no'")
        )
        assert seen == 0 and changed.rowcount == 0
        await db.rollback()


async def test_la_base_rechaza_preguntas_condicionadas_y_borrados(
    _session_factory, _app_session_factory, lone, general_ids, conditional_id, auth_a_id
):
    await lone.put(f"{BASE}/respuestas/{general_ids[0]}", json={"answer": "yes"})
    async with _session_factory() as db:
        row = (
            await db.execute(
                text(
                    "SELECT assessment_id, catalog_version_id FROM self_assessment_answers "
                    "ORDER BY updated_at DESC LIMIT 1"
                )
            )
        ).one()
        with pytest.raises(DBAPIError, match="solo admite preguntas generales"):
            await db.execute(
                text(
                    "INSERT INTO self_assessment_answers "
                    "(assessment_id, catalog_version_id, question_id, answer) "
                    "VALUES (:a, :v, :q, 'yes')"
                ),
                {"a": row[0], "v": row[1], "q": conditional_id},
            )
        await db.rollback()
    async with _app_session_factory() as db:
        with pytest.raises(DBAPIError):
            await db.execute(text("DELETE FROM self_assessment_answers"))
        await db.rollback()


# --- Datos comerciales -----------------------------------------------------------------------


async def test_datos_comerciales_crear_leer_y_consentimiento(lone):
    empty = (await lone.get("/me/datos-comerciales")).json()
    assert empty["data"] is None and empty["current_notice_version"]
    saved = (await lone.put("/me/datos-comerciales", json=COMMERCIAL)).json()["data"]
    assert saved["rut"] == "76086428-5" and saved["phone"] == "+56912345678"
    assert saved["commercial_opt_in"] is False and saved["commercial_opt_in_at"] is None
    opted = (
        await lone.put(
            "/me/datos-comerciales", json={**COMMERCIAL, "commercial_opt_in": True}
        )
    ).json()["data"]
    assert opted["commercial_opt_in_at"] is not None
    again = (
        await lone.put(
            "/me/datos-comerciales",
            json={**COMMERCIAL, "commercial_opt_in": True, "industry": "Capacitación"},
        )
    ).json()["data"]
    assert again["commercial_opt_in_at"] == opted["commercial_opt_in_at"]
    assert again["notice_accepted_at"] == saved["notice_accepted_at"]
    assert again["industry"] == "Capacitación"
    withdrawn = (await lone.put("/me/datos-comerciales", json=COMMERCIAL)).json()[
        "data"
    ]
    assert (
        withdrawn["commercial_opt_in"] is False
        and withdrawn["commercial_opt_in_at"] is None
    )


@pytest.mark.parametrize(
    "change",
    [
        {"rut": "12.345.678-9"},
        {"phone": "123"},
        {"phone": "+56 9 abcd 5678"},
        {"company_name": "   "},
        {"industry": ""},
        {"size": "gigante"},
        {"accepts_notice": False},
    ],
)
async def test_datos_comerciales_validaciones(lone, change):
    r = await lone.put("/me/datos-comerciales", json={**COMMERCIAL, **change})
    assert r.status_code == 422


async def test_datos_comerciales_son_privados_y_fuera_de_me(
    act_as, auth_a_id, auth_b_id
):
    async with act_as(auth_a_id) as a:
        assert (
            await a.put("/me/datos-comerciales", json=COMMERCIAL)
        ).status_code == 200
        me = (await a.get("/me")).json()
        assert set(me) == {"id", "email", "full_name", "is_superadmin"}
    async with act_as(auth_b_id) as b:
        assert (await b.get("/me/datos-comerciales")).json()["data"] is None
