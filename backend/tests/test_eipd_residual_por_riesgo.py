"""Conclusion residual por riesgo: esquema, global calculado, diagnostico y hashes."""

from datetime import date

import pytest

from app.schemas.licitud import (
    EipdResolutionAssessmentStoredV1,
    EipdRiskV1,
    derive_global_residual_level_v1,
)
from app.services.eipd_resolution import (
    build_eipd_resolution_document_hash_v1,
    evaluate_eipd_resolution_document_v1,
)
from app.services.eipd_resolution_binding_v2 import (
    build_eipd_resolution_document_hash_v2,
)
from app.services.eipd_resolution_binding_v3 import (
    build_eipd_resolution_document_hash_v3,
)

H = "a" * 64


def legacy(**extra):
    return dict(
        document_reference="X-1",
        risks=[
            dict(risk_id="R1", description="d", residual_assessment_analysis="t"),
            dict(risk_id="R2"),
        ],
        measures=[dict(measure_id="M1")],
        residual_risk_level="alto",
        residual_risk_summary="s",
        **extra,
    )


def risks(*levels):
    return [EipdRiskV1(risk_id=f"R{i}", residual_level=v) for i, v in enumerate(levels)]


def test_documents_without_per_risk_fields_keep_their_hashes():
    # Valores calculados con el codigo anterior a este cambio.
    assert (
        build_eipd_resolution_document_hash_v1(
            dict(legacy(), context_binding=dict(binding_version=1, context_hash=H))
        )
        == "96624763f81c05b5c322b0e144e69cf4da387d40287af1d2957acf92f79795e8"
    )
    assert (
        build_eipd_resolution_document_hash_v2(
            dict(legacy(), context_binding=dict(binding_version=2, context_hash=H))
        )
        == "0058ab41e47f0372f3a3adf14c8402f4f7060b9f78c802d1f442273d9ad1d610"
    )
    assert (
        build_eipd_resolution_document_hash_v3(
            dict(legacy(), context_binding=dict(binding_version=3, context_hash=H))
        )
        == "06fbbbe56abf3756779a0b11a47486840a7266ab261518ab8ad695bc2b0d27b2"
    )


def test_empty_per_risk_fields_are_omitted_when_serialized():
    risk = EipdRiskV1(risk_id="R1").model_dump(mode="json")
    assert "residual_level" not in risk and "residual_follow_up" not in risk
    risk = EipdRiskV1(
        risk_id="R1", residual_level="medio", residual_follow_up="Revisar"
    ).model_dump(mode="json")
    assert risk["residual_level"] == "medio"
    assert risk["residual_follow_up"] == "Revisar"


def test_filled_per_risk_fields_change_the_hash():
    base = dict(legacy(), context_binding=dict(binding_version=1, context_hash=H))
    other = dict(base)
    other["risks"] = [dict(base["risks"][0], residual_level="bajo"), base["risks"][1]]
    assert build_eipd_resolution_document_hash_v1(
        other
    ) != build_eipd_resolution_document_hash_v1(base)


def mixed(*pairs):
    """Riesgos (residual, inherente)."""
    return [
        EipdRiskV1(risk_id=f"R{i}", residual_level=r, inherent_level=h)
        for i, (r, h) in enumerate(pairs)
    ]


@pytest.mark.parametrize(
    "pairs,expected",
    [
        ((), None),
        (((None, None), (None, None)), None),
        ((("bajo", None),), "bajo"),
        ((("bajo", None), ("medio", None)), "medio"),
        ((("medio", None), ("alto", None)), "alto"),
        ((("bajo", None), ("muy_alto", None)), "muy_alto"),
        # Sin resolver o sin concluir: cuenta con su nivel inherente.
        ((("bajo", None), ("sin_resolver", "medio")), "medio"),
        ((("bajo", None), (None, "muy_alto")), "muy_alto"),
        ((("sin_resolver", "bajo"),), "bajo"),
        ((("alto", None), ("sin_resolver", "bajo")), "alto"),
        # Sin residual ni inherente: criterio conservador, Alto.
        ((("bajo", None), ("sin_resolver", None)), "alto"),
        ((("bajo", None), (None, None)), "alto"),
        # El inherente no pisa un residual ya concluido.
        ((("bajo", "muy_alto"),), "bajo"),
        # Solo inherentes: ya es modo por riesgo.
        (((None, "medio"), (None, "alto")), "alto"),
    ],
)
def test_global_is_the_highest_effective_level(pairs, expected):
    assert derive_global_residual_level_v1(mixed(*pairs)) == expected


def test_server_overrides_a_global_that_disagrees_with_the_risks():
    document = EipdResolutionAssessmentStoredV1.model_validate(
        dict(
            residual_risk_level="no_alto",
            risks=[
                dict(risk_id="R1", residual_level="bajo"),
                dict(risk_id="R2", residual_level="muy_alto"),
            ],
        )
    )
    assert document.residual_risk_level == "muy_alto"
    document = EipdResolutionAssessmentStoredV1.model_validate(
        dict(
            residual_risk_level="alto",
            risks=[dict(risk_id="R1", residual_level="medio")],
        )
    )
    assert document.residual_risk_level == "medio"
    document = EipdResolutionAssessmentStoredV1.model_validate(
        dict(
            residual_risk_level="alto",
            risks=[
                dict(risk_id="R1", residual_level="bajo"),
                dict(
                    risk_id="R2", residual_level="sin_resolver", inherent_level="medio"
                ),
            ],
        )
    )
    assert document.residual_risk_level == "medio"


def test_inherent_level_is_omitted_when_empty_and_changes_the_hash_when_set():
    assert "inherent_level" not in EipdRiskV1(risk_id="R1").model_dump(mode="json")
    assert (
        EipdRiskV1(risk_id="R1", inherent_level="alto").model_dump(mode="json")[
            "inherent_level"
        ]
        == "alto"
    )
    base = dict(legacy(), context_binding=dict(binding_version=1, context_hash=H))
    other = dict(base)
    other["risks"] = [dict(base["risks"][0], inherent_level="alto"), base["risks"][1]]
    assert build_eipd_resolution_document_hash_v1(
        other
    ) != build_eipd_resolution_document_hash_v1(base)


def test_legacy_mode_keeps_the_manual_global():
    document = EipdResolutionAssessmentStoredV1.model_validate(legacy())
    assert document.residual_risk_level == "alto"
    document = EipdResolutionAssessmentStoredV1.model_validate(
        dict(legacy(), residual_risk_level="no_alto")
    )
    assert document.residual_risk_level == "no_alto"


def rule_codes(document):
    result = evaluate_eipd_resolution_document_v1(
        document, None, evaluated_on=date(2026, 12, 6)
    )
    return {(i.field, i.code, i.category) for i in result.issues}


def test_diagnostic_is_unchanged_without_per_risk_conclusions():
    codes = rule_codes(legacy())
    assert not any(
        field.endswith((".residual_level", ".residual_follow_up"))
        for field, _, _ in codes
    )


def test_diagnostic_reports_each_risk_in_per_risk_mode():
    document = dict(
        risks=[
            dict(risk_id="R1", residual_level="bajo", residual_follow_up="Vigilar"),
            dict(risk_id="R2", residual_level="muy_alto", residual_follow_up="Vigilar"),
            dict(risk_id="R3", residual_level="sin_resolver", residual_follow_up="x"),
            dict(risk_id="R4", residual_follow_up="x"),
            dict(risk_id="R5", residual_level="medio"),
        ]
    )
    codes = rule_codes(document)
    assert (
        "risks.0.residual_level",
        "riesgo_residual_sin_resolver",
        "incompleto",
    ) not in codes
    assert (
        "risks.1.residual_level",
        "riesgo_residual_alto",
        "requiere_revision",
    ) in codes
    assert (
        "risks.2.residual_level",
        "riesgo_residual_sin_resolver",
        "incompleto",
    ) in codes
    assert (
        "risks.3.residual_level",
        "riesgo_residual_sin_resolver",
        "incompleto",
    ) in codes
    assert ("risks.4.residual_follow_up", "campo_obligatorio", "incompleto") in codes
    assert (
        "risks.0.residual_follow_up",
        "campo_obligatorio",
        "incompleto",
    ) not in codes
    # La global se calcula: hay un riesgo muy alto y otros sin inherente (Alto).
    assert ("residual_risk_level", "riesgo_residual_alto", "requiere_revision") in codes
    # R3 y R4 estan sin resolver / sin concluir y sin inherente: lo declara el diagnostico.
    assert ("risks.2.inherent_level", "riesgo_inherente_ausente", "incompleto") in codes
    assert ("risks.3.inherent_level", "riesgo_inherente_ausente", "incompleto") in codes
    assert not any(c[0] == "risks.0.inherent_level" for c in codes)
