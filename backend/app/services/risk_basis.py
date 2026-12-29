"""Catálogo de la autoevaluación con riesgo base y fundamento (panel interno, solo lectura).

El catálogo aprobado asigna un riesgo base a cada pregunta pero no registra el motivo. El
criterio y el fundamento por pregunta son una propuesta de CumpleIA para la revisión jurídica y
viven en un archivo aparte (`data/autoevaluacion_riesgo_fundamentos.json`), atado a una versión
del catálogo: con otra versión no se muestra, para no desalinear texto y pregunta. Este módulo
no modifica el catálogo ni calcula riesgos.
"""

import json
from functools import lru_cache
from pathlib import Path

from sqlalchemy.ext.asyncio import AsyncSession

from app.services.self_assessment import current_catalog_version

_BASIS_FILE = (
    Path(__file__).resolve().parent.parent
    / "data"
    / "autoevaluacion_riesgo_fundamentos.json"
)


@lru_cache(maxsize=1)
def _basis_data() -> dict:
    return json.loads(_BASIS_FILE.read_text(encoding="utf-8"))


def risk_basis(catalog_version: str) -> dict | None:
    """Criterios y fundamentos, solo si se redactaron para esta versión del catálogo."""
    data = _basis_data()
    return data if data.get("catalog_version") == catalog_version else None


def basis_problems(catalog: dict, basis: dict) -> list[str]:
    """Incoherencias entre el catálogo y los fundamentos (vacío si calzan)."""
    problems: list[str] = []
    questions = {q["id"]: q for q in catalog["questions"]}
    entries = basis["questions"]
    for qid in sorted(set(questions) - set(entries)):
        problems.append(f"{qid}: falta el fundamento")
    for qid in sorted(set(entries) - set(questions)):
        problems.append(f"{qid}: el fundamento no corresponde a una pregunta")
    for qid, entry in entries.items():
        criterion = basis["criteria"].get(entry["criterion"])
        if criterion is None:
            problems.append(f"{qid}: criterio desconocido {entry['criterion']}")
        elif qid in questions and criterion["level"] != questions[qid]["base_risk"]:
            problems.append(
                f"{qid}: el criterio {entry['criterion']} es de riesgo "
                f"{criterion['level']} y la pregunta tiene riesgo {questions[qid]['base_risk']}"
            )
    return problems


async def risk_catalog(db: AsyncSession) -> dict:
    """Preguntas de la versión vigente por sección, con riesgo base y, si hay, su fundamento."""
    version = await current_catalog_version(db)
    catalog = version.catalog_json
    basis = risk_basis(version.version)
    flags = catalog.get("applicability_flags", {})
    natures = catalog.get("nature_types", {})
    sections = []
    for section in catalog["sections"]:
        rows = []
        for q in catalog["questions"]:
            if q["section_id"] != section["id"]:
                continue
            entry = basis["questions"].get(q["id"]) if basis else None
            rows.append(
                {
                    "id": q["id"],
                    "article": q["article"],
                    "text": q["text"],
                    "nature": q["nature"],
                    "nature_label": natures.get(q["nature"], q["nature"]),
                    "applies_if": q["applies_if"],
                    "applies_label": (
                        "Todas"
                        if q["applies_if"] == "all"
                        else flags.get(q["applies_if"], q["applies_if"])
                    ),
                    "base_risk": q["base_risk"],
                    "criterion": entry["criterion"] if entry else None,
                    "criterion_name": (
                        basis["criteria"][entry["criterion"]]["name"] if entry else None
                    ),
                    "rationale": entry["rationale"] if entry else None,
                    "needs_validation": entry["validate"] if entry else None,
                }
            )
        sections.append(
            {
                "id": section["id"],
                "title": section["title"],
                "articles": section.get("articles", ""),
                "questions": rows,
            }
        )
    questions = [q for s in sections for q in s["questions"]]
    return {
        "catalog_version": version.version,
        "catalog_status": version.status,
        "basis_status": basis["status"] if basis else None,
        "basis_disclaimer": basis["disclaimer"] if basis else None,
        "criteria": [
            {"code": code, **criterion}
            for code, criterion in (basis["criteria"].items() if basis else [])
        ],
        "totals": {
            "questions": len(questions),
            "alto": sum(q["base_risk"] == "alto" for q in questions),
            "medio": sum(q["base_risk"] == "medio" for q in questions),
            "bajo": sum(q["base_risk"] == "bajo" for q in questions),
            "to_validate": sum(bool(q["needs_validation"]) for q in questions),
        },
        "sections": sections,
    }
