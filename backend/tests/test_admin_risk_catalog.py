"""Panel interno: catálogo de la autoevaluación con riesgo base y fundamento (solo lectura)."""

import json

import pytest

from app.services import risk_basis
from scripts.import_autoevaluacion_catalogo import DEFAULT_FILE

# Reutiliza los fixtures del panel de personas (perfiles, cliente por persona, catálogo importado).
from tests.test_admin_personas import act_as, make_person, official  # noqa: F401

CATALOG = json.loads(DEFAULT_FILE.read_text(encoding="utf-8"))
BASIS = risk_basis.risk_basis(CATALOG["version"])


def test_los_fundamentos_calzan_con_el_catalogo():
    assert BASIS is not None
    assert risk_basis.basis_problems(CATALOG, BASIS) == []


def test_los_fundamentos_cubren_las_86_preguntas_y_el_riesgo_de_cada_criterio():
    entries = BASIS["questions"]
    assert len(entries) == 86
    levels = [BASIS["criteria"][e["criterion"]]["level"] for e in entries.values()]
    assert levels.count("alto") == 49 and levels.count("medio") == 37
    assert all(e["rationale"].strip() for e in entries.values())
    assert sum(e["validate"] for e in entries.values()) == 22


def test_un_riesgo_distinto_al_del_criterio_se_detecta():
    broken = json.loads(json.dumps(BASIS))
    broken["questions"]["S01-002"]["criterion"] = "M1"
    problems = risk_basis.basis_problems(CATALOG, broken)
    assert len(problems) == 1 and "S01-002" in problems[0]


def test_los_fundamentos_de_otra_version_no_se_muestran():
    assert risk_basis.risk_basis("9.9.9-otra") is None


async def test_el_superadmin_ve_el_catalogo_con_riesgo_y_fundamento(
    make_person, act_as  # noqa: F811
):
    admin = await make_person(superadmin=True)
    async with act_as(admin) as c:
        r = await c.get("/admin/autoevaluacion/catalogo-riesgo")
    assert r.status_code == 200, r.text
    body = r.json()
    assert body["catalog_version"] == CATALOG["version"]
    assert body["basis_status"] == "borrador_para_revision_juridica"
    assert body["totals"] == {
        "questions": 86,
        "alto": 49,
        "medio": 37,
        "bajo": 0,
        "to_validate": 22,
    }
    assert len(body["criteria"]) == 11
    assert [s["id"] for s in body["sections"]][:2] == ["S01", "S02"]
    questions = {q["id"]: q for s in body["sections"] for q in s["questions"]}
    assert len(questions) == 86
    q = questions["S03-001"]
    assert q["base_risk"] == "alto" and q["criterion"] == "A1"
    assert q["criterion_name"] == "Sustento del tratamiento"
    assert q["rationale"] and q["needs_validation"] is False
    assert questions["S02-002"]["needs_validation"] is True
    assert questions["S03-002"]["applies_label"] == "Usa consentimiento"
    assert questions["S01-001"]["applies_label"] == "Todas"


async def test_quien_no_es_superadmin_no_ve_el_catalogo_de_riesgo(
    make_person, act_as  # noqa: F811
):
    person = await make_person()
    async with act_as(person) as c:
        r = await c.get("/admin/autoevaluacion/catalogo-riesgo")
    assert r.status_code == 403
    assert "rationale" not in r.text


@pytest.mark.parametrize("path", ["/admin/autoevaluacion/catalogo-riesgo"])
async def test_la_ruta_no_modifica_nada(make_person, act_as, path):  # noqa: F811
    admin = await make_person(superadmin=True)
    async with act_as(admin) as c:
        for method in ("post", "put", "patch", "delete"):
            r = await getattr(c, method)(path)
            assert r.status_code == 405
