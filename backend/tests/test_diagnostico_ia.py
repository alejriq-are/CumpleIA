"""Tests de app/services/diagnostico_ia.py (Fase 1, Módulo 1, Tarea 4).

Corren contra el rol admin (`_session_factory`, sin RLS) — igual que
test_diagnostico_service.py. El LLM y el RAG se mockean siempre (nunca se
gasta crédito real de Anthropic/Voyage en esta suite); la única llamada real
end-to-end vive fuera de los tests automatizados (ver plan de verificación).
"""

import pytest
import pytest_asyncio
from fastapi import HTTPException
from sqlalchemy import delete, select

from app.db.models import Diagnostic, DiagnosticAnswer, Finding, Pregunta
from app.services import diagnostico, diagnostico_ia


class _FakeLLMClient:
    def __init__(self, respuesta: dict):
        self._respuesta = respuesta

    async def generate_structured(
        self, *, system: str, prompt: str, schema: dict, tool_name: str = "responder"
    ) -> dict:
        return self._respuesta


@pytest_asyncio.fixture(autouse=True)
async def _limpiar_diagnosticos_org_a(_session_factory, org_a_id):
    """Mismo barrido que test_diagnostico_service.py: a lo sumo un Diagnostic
    por organización (UNIQUE desde la migración 0005)."""

    async def _borrar():
        async with _session_factory() as session:
            diagnostic_ids = (
                (
                    await session.execute(
                        select(Diagnostic.id).where(
                            Diagnostic.organization_id == org_a_id
                        )
                    )
                )
                .scalars()
                .all()
            )
            if diagnostic_ids:
                await session.execute(
                    delete(Finding).where(Finding.diagnostic_id.in_(diagnostic_ids))
                )
                await session.execute(
                    delete(DiagnosticAnswer).where(
                        DiagnosticAnswer.diagnostic_id.in_(diagnostic_ids)
                    )
                )
                await session.execute(
                    delete(Diagnostic).where(Diagnostic.id.in_(diagnostic_ids))
                )
                await session.commit()

    await _borrar()
    yield
    await _borrar()


@pytest_asyncio.fixture
async def diagnostico_completado_org_a(_session_factory, org_a_id, profile_a_id):
    """Diagnostic de la organización A, completado: las dos primeras preguntas
    en 'No' (generan hallazgos), el resto en 'Sí'."""
    async with _session_factory() as session:
        creado = await diagnostico.obtener_o_crear_diagnostico_vigente(
            session, org_a_id, profile_a_id
        )
        await session.commit()
        diagnostic_id = creado.id

    async with _session_factory() as session:
        pregunta_ids = (await session.execute(select(Pregunta.id))).scalars().all()

    async with _session_factory() as session:
        diagnostic = await session.get(Diagnostic, diagnostic_id)
        respuestas = [
            diagnostico.RespuestaGuardar(
                pregunta_id=pid, answer="No" if i < 2 else "Sí"
            )
            for i, pid in enumerate(pregunta_ids)
        ]
        hubo_cambio = await diagnostico.guardar_respuestas(
            session, diagnostic, respuestas, profile_a_id
        )
        await diagnostico.recalcular_diagnostico(session, diagnostic, hubo_cambio)
        await session.commit()
        assert diagnostic.status == "completado"

    return diagnostic_id


@pytest.mark.asyncio
async def test_generar_informe_rechaza_diagnostico_no_completado(
    _session_factory, org_a_id, profile_a_id
):
    async with _session_factory() as session:
        diagnostic = await diagnostico.obtener_o_crear_diagnostico_vigente(
            session, org_a_id, profile_a_id
        )
        await session.commit()

        with pytest.raises(HTTPException) as exc_info:
            await diagnostico_ia.generar_informe(session, diagnostic)
        assert exc_info.value.status_code == 409


@pytest.mark.asyncio
async def test_generar_informe_usa_solo_ley_21719(
    _session_factory, diagnostico_completado_org_a, monkeypatch
):
    """El retrieval RAG de la Tarea 4 se ancla solo a la ley 21.719: excluye
    ley_19628 (pedido explícito del usuario) y guia_ccs (pendiente de
    autorización de uso de la CCS) — se verifica el `sources` recibido, no el
    comportamiento genérico de search_chunks (ya probado en test_rag.py)."""
    llamada = {}

    async def _fake_search_chunks(query, db, top_k=12, sources=None):
        llamada["sources"] = sources
        return []

    monkeypatch.setattr(diagnostico_ia, "search_chunks", _fake_search_chunks)
    monkeypatch.setattr(
        diagnostico_ia,
        "get_llm_client",
        lambda settings: _FakeLLMClient(
            {"resumen_ejecutivo": "Resumen.", "narrativas": []}
        ),
    )

    async with _session_factory() as session:
        diagnostic = await session.get(Diagnostic, diagnostico_completado_org_a)
        await diagnostico_ia.generar_informe(session, diagnostic)
        await session.commit()

    assert llamada["sources"] == ["ley_21719"]
    assert "ley_19628" not in llamada["sources"]
    assert "guia_ccs" not in llamada["sources"]


@pytest.mark.asyncio
async def test_generar_informe_descarta_citas_y_findings_inventados(
    _session_factory, diagnostico_completado_org_a, monkeypatch
):
    async with _session_factory() as session:
        diagnostic = await session.get(Diagnostic, diagnostico_completado_org_a)
        hallazgos = (
            (
                await session.execute(
                    select(Finding).where(Finding.diagnostic_id == diagnostic.id)
                )
            )
            .scalars()
            .all()
        )
    assert hallazgos, "la fixture debe generar al menos un hallazgo"
    finding_real = hallazgos[0]

    async def _fake_search_chunks(query, db, top_k=12, sources=None):
        return [
            {
                "id": "chunk-1",
                "source": "ley_21719",
                "reference": "Art. 1",
                "content": "Contenido real recuperado.",
                "similarity": 0.9,
            }
        ]

    monkeypatch.setattr(diagnostico_ia, "search_chunks", _fake_search_chunks)
    monkeypatch.setattr(
        diagnostico_ia,
        "get_llm_client",
        lambda settings: _FakeLLMClient(
            {
                "resumen_ejecutivo": "Resumen de prueba.",
                "narrativas": [
                    {
                        "finding_id": str(finding_real.id),
                        "narrativa": "Narrativa real, con una cita válida y una inventada.",
                        "citas": [
                            {"source": "ley_21719", "reference": "Art. 1"},
                            {"source": "ley_19628", "reference": "Art. 99"},
                        ],
                    },
                    {
                        "finding_id": "finding-que-no-existe",
                        "narrativa": "No debería sobrevivir al guardarraíl.",
                        "citas": [],
                    },
                ],
            }
        ),
    )

    async with _session_factory() as session:
        diagnostic = await session.get(Diagnostic, diagnostico_completado_org_a)
        informe = await diagnostico_ia.generar_informe(session, diagnostic)
        await session.commit()

    assert len(informe["narrativas"]) == 1
    assert informe["narrativas"][0]["finding_id"] == str(finding_real.id)
    assert informe["narrativas"][0]["citas"] == [
        {"source": "ley_21719", "reference": "Art. 1"}
    ]

    async with _session_factory() as session:
        diagnostic = await session.get(Diagnostic, diagnostico_completado_org_a)
        assert diagnostic.informe_ia is not None
        assert diagnostic.informe_generado_en is not None
        assert diagnostic.informe_ia == informe


@pytest.mark.asyncio
async def test_generar_informe_quita_conteo_de_brechas_declarado_por_el_llm(
    _session_factory, diagnostico_completado_org_a, monkeypatch
):
    """BUG-01 (revisión manual del informe, 2026-08-10): la instrucción del
    prompt (regla 5) no bastó en producción — el LLM siguió declarando una
    cifra ('35 brechas') que no coincidía con el conteo real. Este test
    verifica el guardarraíl determinista (regex), no la instrucción."""

    async def _fake_search_chunks(query, db, top_k=12, sources=None):
        return []

    monkeypatch.setattr(diagnostico_ia, "search_chunks", _fake_search_chunks)
    monkeypatch.setattr(
        diagnostico_ia,
        "get_llm_client",
        lambda settings: _FakeLLMClient(
            {
                "resumen_ejecutivo": (
                    "Se detectaron 35 brechas abiertas en distintas secciones. "
                    "Hay 1 hallazgo de riesgo Alto que requiere atención inmediata."
                ),
                "narrativas": [],
            }
        ),
    )

    async with _session_factory() as session:
        diagnostic = await session.get(Diagnostic, diagnostico_completado_org_a)
        informe = await diagnostico_ia.generar_informe(session, diagnostic)
        await session.commit()

    assert "35" not in informe["resumen_ejecutivo"]
    assert "1" not in informe["resumen_ejecutivo"]
    assert "brechas abiertas" in informe["resumen_ejecutivo"]
    assert "hallazgo de riesgo Alto" in informe["resumen_ejecutivo"]


@pytest.mark.asyncio
async def test_recalcular_invalida_informe_generado_previamente(
    _session_factory, diagnostico_completado_org_a, profile_a_id, monkeypatch
):
    """Un informe ya generado no debe sobrevivir en silencio a un guardado que
    sí cambia una respuesta — se invalida
    (app/services/diagnostico.py::recalcular_diagnostico) para forzar una
    regeneración explícita en vez de mostrar datos obsoletos. Ver también los
    tests siguientes: un guardado que NO cambia nada (vacío, mismo valor, o
    solo las notas sin tocar la respuesta) no debe invalidar."""

    async def _fake_search_chunks(query, db, top_k=12, sources=None):
        return []

    monkeypatch.setattr(diagnostico_ia, "search_chunks", _fake_search_chunks)
    monkeypatch.setattr(
        diagnostico_ia,
        "get_llm_client",
        lambda settings: _FakeLLMClient(
            {"resumen_ejecutivo": "Resumen.", "narrativas": []}
        ),
    )

    async with _session_factory() as session:
        diagnostic = await session.get(Diagnostic, diagnostico_completado_org_a)
        await diagnostico_ia.generar_informe(session, diagnostic)
        await session.commit()
        assert diagnostic.informe_ia is not None

    async with _session_factory() as session:
        diagnostic = await session.get(Diagnostic, diagnostico_completado_org_a)
        pregunta_id = (await session.execute(select(Pregunta.id).limit(1))).scalar_one()
        hubo_cambio = await diagnostico.guardar_respuestas(
            session,
            diagnostic,
            [diagnostico.RespuestaGuardar(pregunta_id=pregunta_id, answer="Sí")],
            profile_a_id,
        )
        await diagnostico.recalcular_diagnostico(session, diagnostic, hubo_cambio)
        await session.commit()

    async with _session_factory() as session:
        diagnostic = await session.get(Diagnostic, diagnostico_completado_org_a)
        assert diagnostic.informe_ia is None
        assert diagnostic.informe_generado_en is None


@pytest.mark.asyncio
async def test_recalcular_no_invalida_informe_con_guardado_vacio(
    _session_factory, diagnostico_completado_org_a, profile_a_id, monkeypatch
):
    """guardar_respuestas con una lista vacía (payload válido de `POST
    /diagnostico/respuestas`) no cambia ninguna respuesta —
    recalcular_diagnostico no debe destruir un informe que sigue siendo
    exacto."""

    async def _fake_search_chunks(query, db, top_k=12, sources=None):
        return []

    monkeypatch.setattr(diagnostico_ia, "search_chunks", _fake_search_chunks)
    monkeypatch.setattr(
        diagnostico_ia,
        "get_llm_client",
        lambda settings: _FakeLLMClient(
            {"resumen_ejecutivo": "Resumen.", "narrativas": []}
        ),
    )

    async with _session_factory() as session:
        diagnostic = await session.get(Diagnostic, diagnostico_completado_org_a)
        informe = await diagnostico_ia.generar_informe(session, diagnostic)
        await session.commit()

    async with _session_factory() as session:
        diagnostic = await session.get(Diagnostic, diagnostico_completado_org_a)
        hubo_cambio = await diagnostico.guardar_respuestas(
            session, diagnostic, [], profile_a_id
        )
        await diagnostico.recalcular_diagnostico(session, diagnostic, hubo_cambio)
        await session.commit()

    async with _session_factory() as session:
        diagnostic = await session.get(Diagnostic, diagnostico_completado_org_a)
        assert diagnostic.informe_ia == informe
        assert diagnostic.informe_generado_en is not None


@pytest.mark.asyncio
async def test_recalcular_no_invalida_informe_al_reenviar_la_misma_respuesta(
    _session_factory, diagnostico_completado_org_a, profile_a_id, monkeypatch
):
    """Reenviar exactamente el mismo valor de una respuesta ya guardada no
    cambia el diagnóstico — tampoco debe invalidar el informe."""

    async def _fake_search_chunks(query, db, top_k=12, sources=None):
        return []

    monkeypatch.setattr(diagnostico_ia, "search_chunks", _fake_search_chunks)
    monkeypatch.setattr(
        diagnostico_ia,
        "get_llm_client",
        lambda settings: _FakeLLMClient(
            {"resumen_ejecutivo": "Resumen.", "narrativas": []}
        ),
    )

    async with _session_factory() as session:
        diagnostic = await session.get(Diagnostic, diagnostico_completado_org_a)
        hallazgo = (
            (
                await session.execute(
                    select(Finding).where(Finding.diagnostic_id == diagnostic.id)
                )
            )
            .scalars()
            .first()
        )
        assert hallazgo is not None, "la fixture debe generar al menos un hallazgo"
        pregunta_id_no = hallazgo.pregunta_id

        informe = await diagnostico_ia.generar_informe(session, diagnostic)
        await session.commit()

    async with _session_factory() as session:
        diagnostic = await session.get(Diagnostic, diagnostico_completado_org_a)
        hubo_cambio = await diagnostico.guardar_respuestas(
            session,
            diagnostic,
            [diagnostico.RespuestaGuardar(pregunta_id=pregunta_id_no, answer="No")],
            profile_a_id,
        )
        await diagnostico.recalcular_diagnostico(session, diagnostic, hubo_cambio)
        await session.commit()

    async with _session_factory() as session:
        diagnostic = await session.get(Diagnostic, diagnostico_completado_org_a)
        assert diagnostic.informe_ia == informe
        assert diagnostic.informe_generado_en is not None


@pytest.mark.asyncio
async def test_recalcular_invalida_informe_si_solo_cambian_las_notas(
    _session_factory, diagnostico_completado_org_a, profile_a_id, monkeypatch
):
    """Cambiar únicamente `notes` de una respuesta (misma `answer`) no mueve
    ningún puntaje ni hallazgo, pero sí cambia el contexto libre que
    diagnostico_ia.generar_informe incorpora al informe — por eso debe
    invalidarlo igual, aunque section_scores/status queden idénticos."""

    async def _fake_search_chunks(query, db, top_k=12, sources=None):
        return []

    monkeypatch.setattr(diagnostico_ia, "search_chunks", _fake_search_chunks)
    monkeypatch.setattr(
        diagnostico_ia,
        "get_llm_client",
        lambda settings: _FakeLLMClient(
            {"resumen_ejecutivo": "Resumen.", "narrativas": []}
        ),
    )

    async with _session_factory() as session:
        diagnostic = await session.get(Diagnostic, diagnostico_completado_org_a)
        respuesta_existente = (
            (
                await session.execute(
                    select(DiagnosticAnswer).where(
                        DiagnosticAnswer.diagnostic_id == diagnostic.id
                    )
                )
            )
            .scalars()
            .first()
        )
        assert respuesta_existente is not None
        pregunta_id = respuesta_existente.pregunta_id
        answer_actual = respuesta_existente.answer

        await diagnostico_ia.generar_informe(session, diagnostic)
        await session.commit()
        assert diagnostic.informe_ia is not None

    async with _session_factory() as session:
        diagnostic = await session.get(Diagnostic, diagnostico_completado_org_a)
        hubo_cambio = await diagnostico.guardar_respuestas(
            session,
            diagnostic,
            [
                diagnostico.RespuestaGuardar(
                    pregunta_id=pregunta_id, answer=answer_actual, notes="Nota nueva."
                )
            ],
            profile_a_id,
        )
        await diagnostico.recalcular_diagnostico(session, diagnostic, hubo_cambio)
        await session.commit()

    async with _session_factory() as session:
        diagnostic = await session.get(Diagnostic, diagnostico_completado_org_a)
        assert diagnostic.informe_ia is None
        assert diagnostic.informe_generado_en is None
