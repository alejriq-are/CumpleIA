# ruff: noqa: F401, F811
"""Autoevaluación completa (F5a): anulación por pregunta, resultados y plan de remediación."""

from datetime import date

import pytest
from sqlalchemy import text
from sqlalchemy.exc import DBAPIError

from app.db.models import UserRole
from app.services import org_self_assessment as svc
from app.services.risk_basis import risk_basis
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


def _by_id(items: list[dict]) -> dict:
    return {i["question_id"]: i for i in items}


async def _answer(owner, qid: str, answer: str, **extra):
    r = await owner.put(f"{BASE}/respuestas/{qid}", json={"answer": answer, **extra})
    assert r.status_code == 200, r.text
    return r


# --- Reglas puras de plazo ---------------------------------------------------------------------

POLICY = {
    "before_effective": {
        "alto": {"offset_days": -1},
        "medio": {"offset_days": 30},
        "bajo": {"offset_days": 60},
    },
    "after_effective": {"alto": 30, "medio": 60, "bajo": 90},
}


def test_plazo_recomendado_antes_y_despues_de_la_vigencia():
    eff = date(2027, 10, 15)
    assert svc.recommended_due("alto", date(2026, 12, 27), eff, POLICY) == date(
        2027, 10, 14
    )
    assert svc.recommended_due("medio", date(2026, 12, 27), eff, POLICY) == date(
        2027, 11, 14
    )
    assert svc.recommended_due("bajo", date(2026, 12, 27), eff, POLICY) == date(
        2027, 12, 14
    )
    assert svc.recommended_due("alto", date(2027, 11, 1), eff, POLICY) == date(
        2027, 12, 1
    )
    assert svc.recommended_due("bajo", date(2027, 10, 15), eff, POLICY) == date(
        2028, 1, 13
    )


# --- Resultados --------------------------------------------------------------------------------


async def test_resultados_vacios_no_crean_la_evaluacion(
    owner, _session_factory, org_a_id
):
    r = await owner.get(f"{BASE}/resultados")
    assert r.status_code == 200
    body = r.json()
    assert body["summary"]["gaps_total"] == 0 and body["gaps"] == []
    assert body["effective_date"] == "2027-10-15" and body["before_effective"] is True
    async with _session_factory() as db:
        n = await db.scalar(
            text("SELECT count(*) FROM org_self_assessments WHERE organization_id=:o"),
            {"o": org_a_id},
        )
    assert n == 0


async def test_brecha_con_riesgo_base_y_fecha_recomendada(owner, official):
    q = _first(official, "obligacion_legal")
    await _answer(owner, q["id"], "no")
    body = (await owner.get(f"{BASE}/resultados")).json()
    gap = _by_id(body["gaps"])[q["id"]]
    assert gap["risk"] == gap["base_risk"] == q["base_risk"]
    assert gap["answer"] == "no" and gap["plan"] is None
    assert gap["recommended_due"] in ("2027-10-14", "2027-11-14", "2027-12-14")
    assert body["summary"]["gaps_total"] == 1
    assert body["summary"]["gaps_by_risk"][gap["risk"]] == 1
    # El criterio que explica el riesgo base (F6b) coincide con el del catálogo del panel interno.
    basis = risk_basis(official["version"])["questions"][q["id"]]
    assert gap["criterion"] == basis["criterion"] and gap["criterion_name"]


async def test_si_no_es_brecha_y_se_declara_pendiente_de_comprobar(owner, official):
    q = _first(official, "obligacion_legal")
    await _answer(owner, q["id"], "yes")
    body = (await owner.get(f"{BASE}/resultados")).json()
    assert body["gaps"] == []
    assert body["summary"]["declared_compliant_pending_check"] == 1


async def test_parcial_es_brecha_y_se_ordena_por_riesgo(owner, official):
    legal = [q for q in official["questions"] if q["nature"] == "obligacion_legal"]
    alto = next(q for q in legal if q["base_risk"] == "alto")
    medio = next(q for q in legal if q["base_risk"] == "medio")
    await _answer(owner, medio["id"], "partial")
    await _answer(owner, alto["id"], "no")
    gaps = (await owner.get(f"{BASE}/resultados")).json()["gaps"]
    assert [g["risk"] for g in gaps] == ["alto", "medio"]


async def test_complementarias_son_oportunidades_y_no_brechas(owner, official):
    q = _first(official, "buena_practica")
    await _answer(owner, q["id"], "no")
    body = (await owner.get(f"{BASE}/resultados")).json()
    assert body["gaps"] == []
    assert [o["question_id"] for o in body["opportunities"]] == [q["id"]]
    assert body["summary"]["opportunities_total"] == 1


async def test_condicionada_solo_cuenta_con_su_supuesto_aplicable(owner, official):
    q = _first(official, "obligacion_condicionada", "consent")
    await owner.put(f"{BASE}/supuestos/consent", json={"status": "aplicable"})
    await _answer(owner, q["id"], "no")
    assert len((await owner.get(f"{BASE}/resultados")).json()["gaps"]) == 1
    r = await owner.put(
        f"{BASE}/supuestos/consent",
        json={"status": "no_aplicable", "rationale": "Solo usamos contrato"},
    )
    assert r.status_code == 200
    body = (await owner.get(f"{BASE}/resultados")).json()
    assert body["gaps"] == []


async def test_supuestos_pendientes_se_informan(owner):
    body = (await owner.get(f"{BASE}/resultados")).json()
    assert body["summary"]["pending_flags"] == 27
    assert body["summary"]["pending_questions"] == 44


# --- Anulación por pregunta -------------------------------------------------------------------


async def test_anular_general_exige_motivo_y_la_saca_del_calculo(owner, official):
    q = _first(official, "obligacion_legal")
    url = f"{BASE}/anulaciones/{q['id']}"
    assert (await owner.put(url, json={"status": "no_aplicable"})).status_code == 422
    assert (
        await owner.put(url, json={"status": "no_aplicable", "rationale": "  "})
    ).status_code == 422
    ok = await owner.put(
        url, json={"status": "no_aplicable", "rationale": "No trata datos de clientes"}
    )
    assert ok.status_code == 200
    ev = ok.json()
    assert ev["progress"]["general_not_applicable_questions"] == 1
    assert ev["progress"]["general"]["total"] == 37
    assert [o["question_id"] for o in ev["question_overrides"]] == [q["id"]]
    blocked = await owner.put(f"{BASE}/respuestas/{q['id']}", json={"answer": "no"})
    assert blocked.status_code == 409


async def test_anular_conserva_respuesta_y_sale_de_resultados(owner, official):
    q = _first(official, "obligacion_legal")
    await _answer(owner, q["id"], "no", note="Pendiente")
    assert len((await owner.get(f"{BASE}/resultados")).json()["gaps"]) == 1
    await owner.put(
        f"{BASE}/anulaciones/{q['id']}",
        json={"status": "no_aplicable", "rationale": "Fuera de ámbito"},
    )
    assert (await owner.get(f"{BASE}/resultados")).json()["gaps"] == []
    back = await owner.put(
        f"{BASE}/anulaciones/{q['id']}",
        json={"status": "automatico", "rationale": "Me equivoqué"},
    )
    assert back.status_code == 200
    gaps = (await owner.get(f"{BASE}/resultados")).json()["gaps"]
    assert gaps[0]["answer"] == "no" and gaps[0]["note"] == "Pendiente"


async def test_volver_a_automatico_exige_motivo(owner, official):
    q = _first(official, "obligacion_legal")
    url = f"{BASE}/anulaciones/{q['id']}"
    await owner.put(url, json={"status": "no_aplicable", "rationale": "Fuera"})
    assert (await owner.put(url, json={"status": "automatico"})).status_code == 422


async def test_forzar_aplicable_permite_responder_condicionada_sin_supuesto(
    owner, official
):
    q = _first(official, "obligacion_condicionada", "consent")
    assert (
        await owner.put(f"{BASE}/respuestas/{q['id']}", json={"answer": "no"})
    ).status_code == 409
    r = await owner.put(
        f"{BASE}/anulaciones/{q['id']}",
        json={"status": "aplicable", "rationale": "Aplica a este tratamiento"},
    )
    assert r.status_code == 200
    await _answer(owner, q["id"], "no")
    assert len((await owner.get(f"{BASE}/resultados")).json()["gaps"]) == 1


async def test_anulacion_solo_para_preguntas_legales(owner, official):
    q = _first(official, "buena_practica")
    r = await owner.put(
        f"{BASE}/anulaciones/{q['id']}",
        json={"status": "no_aplicable", "rationale": "No"},
    )
    assert r.status_code == 422
    r = await owner.put(
        f"{BASE}/anulaciones/NO-EXISTE",
        json={"status": "no_aplicable", "rationale": "No"},
    )
    assert r.status_code == 404


# --- Plan de remediación ----------------------------------------------------------------------


async def _gap(owner, official, risk: str = "alto") -> dict:
    q = next(
        q
        for q in official["questions"]
        if q["nature"] == "obligacion_legal" and q["base_risk"] == risk
    )
    await _answer(owner, q["id"], "no")
    return q


async def test_plan_guarda_responsable_estado_y_respaldo(owner, official):
    q = await _gap(owner, official)
    r = await owner.put(
        f"{BASE}/plan/{q['id']}",
        json={
            "owner": "Gerencia",
            "status": "en_curso",
            "evidence_ref": "Política v2, carpeta compartida",
        },
    )
    assert r.status_code == 200
    plan = _by_id(r.json()["gaps"])[q["id"]]["plan"]
    assert plan["owner"] == "Gerencia" and plan["status"] == "en_curso"
    assert plan["evidence_ref"] == "Política v2, carpeta compartida"


async def test_cambiar_el_riesgo_exige_motivo_y_igual_al_base_se_ignora(
    owner, official
):
    q = await _gap(owner, official, "alto")
    url = f"{BASE}/plan/{q['id']}"
    assert (await owner.put(url, json={"risk_adjusted": "medio"})).status_code == 422
    ok = await owner.put(
        url, json={"risk_adjusted": "medio", "risk_reason": "Pocos titulares"}
    )
    gap = _by_id(ok.json()["gaps"])[q["id"]]
    assert gap["risk"] == "medio" and gap["base_risk"] == "alto"
    same = await owner.put(url, json={"risk_adjusted": "alto"})
    gap = _by_id(same.json()["gaps"])[q["id"]]
    assert gap["risk"] == "alto" and gap["plan"]["risk_adjusted"] is None
    assert gap["plan"]["risk_reason"] is None


async def test_fecha_distinta_de_la_recomendada_exige_motivo(owner, official):
    q = await _gap(owner, official, "alto")
    url = f"{BASE}/plan/{q['id']}"
    assert (await owner.put(url, json={"agreed_due": "2027-06-30"})).status_code == 422
    ok = await owner.put(
        url, json={"agreed_due": "2027-06-30", "agreed_due_reason": "Adelantamos"}
    )
    plan = _by_id(ok.json()["gaps"])[q["id"]]["plan"]
    assert plan["agreed_due"] == "2027-06-30"
    suggested = _by_id(ok.json()["gaps"])[q["id"]]["recommended_due"]
    same = await owner.put(url, json={"agreed_due": suggested})
    plan = _by_id(same.json()["gaps"])[q["id"]]["plan"]
    assert plan["agreed_due"] == suggested and plan["agreed_due_reason"] is None


async def test_descartar_exige_motivo(owner, official):
    q = await _gap(owner, official)
    url = f"{BASE}/plan/{q['id']}"
    assert (await owner.put(url, json={"status": "descartada"})).status_code == 422
    ok = await owner.put(
        url, json={"status": "descartada", "status_reason": "Ya no corresponde"}
    )
    assert ok.status_code == 200


async def test_plan_solo_para_preguntas_legales(owner, official):
    q = _first(official, "buena_practica")
    assert (await owner.put(f"{BASE}/plan/{q['id']}", json={})).status_code == 422
    assert (await owner.put(f"{BASE}/plan/NO-EXISTE", json={})).status_code == 404


async def test_bitacora_registra_anulaciones_y_planes(
    owner, official, _session_factory, org_a_id
):
    q = await _gap(owner, official)
    await owner.put(f"{BASE}/plan/{q['id']}", json={"owner": "Ana"})
    await owner.put(
        f"{BASE}/anulaciones/{q['id']}",
        json={"status": "no_aplicable", "rationale": "Fuera"},
    )
    async with _session_factory() as db:
        kinds = (
            (
                await db.execute(
                    text(
                        "SELECT event_type FROM org_self_assessment_events "
                        "WHERE organization_id = :o ORDER BY created_at"
                    ),
                    {"o": org_a_id},
                )
            )
            .scalars()
            .all()
        )
    assert "plan" in kinds and "anulacion" in kinds


# --- Permisos y suscripción -------------------------------------------------------------------


async def test_lector_consulta_resultados_pero_no_escribe(
    act_as, member, org_a_id, owner, official
):
    q = await _gap(owner, official)
    viewer = act_as(await member(UserRole.viewer))
    viewer.headers["X-Organization-Id"] = str(org_a_id)
    assert (await viewer.get(f"{BASE}/resultados")).status_code == 200
    assert (await viewer.put(f"{BASE}/plan/{q['id']}", json={})).status_code == 403
    assert (
        await viewer.put(
            f"{BASE}/anulaciones/{q['id']}",
            json={"status": "no_aplicable", "rationale": "x"},
        )
    ).status_code == 403


async def test_editor_ajusta_plan(act_as, member, org_a_id, owner, official):
    q = await _gap(owner, official)
    editor = act_as(await member(UserRole.editor))
    editor.headers["X-Organization-Id"] = str(org_a_id)
    r = await editor.put(f"{BASE}/plan/{q['id']}", json={"owner": "Editor"})
    assert r.status_code == 200


async def test_suscripcion_suspendida_lee_resultados_y_bloquea_plan(
    owner, official, _session_factory, org_a_id
):
    q = await _gap(owner, official)
    async with _session_factory() as db:
        await db.execute(
            text(
                "UPDATE subscriptions SET status = 'suspended' WHERE organization_id = :a"
            ),
            {"a": org_a_id},
        )
        await db.commit()
    assert (await owner.get(f"{BASE}/resultados")).status_code == 200
    assert (await owner.put(f"{BASE}/plan/{q['id']}", json={})).status_code == 402


async def test_la_base_rechaza_responder_una_pregunta_anulada(
    owner, official, _session_factory, org_a_id
):
    q = _first(official, "obligacion_legal")
    await owner.put(
        f"{BASE}/anulaciones/{q['id']}",
        json={"status": "no_aplicable", "rationale": "Fuera"},
    )
    async with _session_factory() as db:
        row = (
            await db.execute(
                text(
                    "SELECT id, catalog_version_id FROM org_self_assessments "
                    "WHERE organization_id = :o"
                ),
                {"o": org_a_id},
            )
        ).one()
        with pytest.raises(DBAPIError):
            await db.execute(
                text(
                    "INSERT INTO org_self_assessment_answers "
                    "(assessment_id, organization_id, catalog_version_id, question_id,"
                    " answer, answered_by) SELECT :a, :o, :v, :q, 'no', p.id "
                    "FROM profiles p JOIN memberships m ON m.profile_id = p.id "
                    "WHERE m.organization_id = :o LIMIT 1"
                ),
                {"a": row.id, "o": org_a_id, "v": row.catalog_version_id, "q": q["id"]},
            )
            await db.flush()


# --- Último motivo de cambio visible (solo lectura) ---------------------------------------------


async def test_ultimo_motivo_de_cambio_se_expone_en_evaluacion_y_resultados(
    owner, official
):
    q = _first(official, "obligacion_legal")
    await _answer(owner, q["id"], "yes")
    first = (await owner.get(BASE)).json()
    assert _by_id(first["answers"])[q["id"]]["last_change"] is None

    await _answer(
        owner, q["id"], "no", change_reason="Se detectó que faltaba la política"
    )
    evaluation = (await owner.get(BASE)).json()
    change = _by_id(evaluation["answers"])[q["id"]]["last_change"]
    assert change["reason"] == "Se detectó que faltaba la política"
    assert change["by"] and change["at"]

    gap = _by_id((await owner.get(f"{BASE}/resultados")).json()["gaps"])[q["id"]]
    assert gap["last_change"]["reason"] == "Se detectó que faltaba la política"

    # Un cambio posterior reemplaza al anterior; editar solo la nota no lo borra.
    await _answer(owner, q["id"], "partial", change_reason="Se completó a medias")
    await _answer(owner, q["id"], "partial", note="Solo cambia la nota")
    change = _by_id((await owner.get(BASE)).json()["answers"])[q["id"]]["last_change"]
    assert change["reason"] == "Se completó a medias"


async def test_complementaria_expone_motivo_en_oportunidades(owner, official):
    q = _first(official, "buena_practica")
    await _answer(owner, q["id"], "yes")
    await _answer(owner, q["id"], "no", change_reason="Ya no se considera")
    body = (await owner.get(f"{BASE}/resultados")).json()
    opp = _by_id(body["opportunities"])[q["id"]]
    assert opp["last_change"]["reason"] == "Ya no se considera"
