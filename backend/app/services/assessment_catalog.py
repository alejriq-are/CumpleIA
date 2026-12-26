"""Autoevaluación (F1a): validación, hash e importación del catálogo versionado.

El catálogo lo aporta la persona responsable del contenido jurídico; este módulo no redacta ni
modifica preguntas. Valida estructura y referencias, calcula un SHA-256 del contenido canónico y
lo guarda con la versión. Una versión ya importada no se modifica: reimportar el mismo contenido
no hace nada y un contenido distinto con la misma versión se rechaza.
"""

import hashlib
import json
from dataclasses import dataclass
from datetime import date

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.assessment_catalog import (
    AssessmentCatalogFlag,
    AssessmentCatalogQuestion,
    AssessmentCatalogSection,
    AssessmentCatalogVersion,
)

REQUIRED_KEYS = (
    "instrument",
    "version",
    "status",
    "normative_version",
    "legal_effective_date",
    "transitory_small_business_end_exclusive",
    "legal_caveat",
    "risk_levels",
    "applicability_flags",
    "sections",
    "questions",
    "nature_types",
    "catalog_integrity",
)
QUESTION_KEYS = (
    "id",
    "section_id",
    "article",
    "base_risk",
    "applies_if",
    "text",
    "evidence",
    "corrective_action",
    "obligation_type",
    "default_answer",
    "nature",
    "applicability_rule",
    "default_applicability",
)


class CatalogError(ValueError):
    """El catálogo no cumple el contrato o contradice una versión ya importada."""


@dataclass(frozen=True)
class ImportResult:
    version: str
    source_hash: str
    created: bool


def canonical_hash(catalog: dict) -> str:
    """SHA-256 del JSON canónico (claves ordenadas, UTF-8, sin espacios)."""
    canonical = json.dumps(
        catalog, sort_keys=True, ensure_ascii=False, separators=(",", ":")
    )
    return hashlib.sha256(canonical.encode("utf-8")).hexdigest()


def validate_catalog(catalog: dict) -> None:
    """Rechaza el catálogo con el primer problema encontrado; no corrige nada."""
    if not isinstance(catalog, dict):
        raise CatalogError("El catálogo debe ser un objeto JSON")
    for key in REQUIRED_KEYS:
        if key not in catalog:
            raise CatalogError(f"Falta el campo obligatorio «{key}»")
    for key in ("version", "status", "instrument", "normative_version", "legal_caveat"):
        if not isinstance(catalog[key], str) or not catalog[key].strip():
            raise CatalogError(f"El campo «{key}» debe ser un texto no vacío")
    for key in ("legal_effective_date", "transitory_small_business_end_exclusive"):
        try:
            date.fromisoformat(catalog[key])
        except (TypeError, ValueError) as exc:
            raise CatalogError(f"El campo «{key}» no es una fecha ISO válida") from exc

    sections = catalog["sections"]
    questions = catalog["questions"]
    flags = catalog["applicability_flags"]
    if not isinstance(sections, list) or not sections:
        raise CatalogError("El catálogo no tiene secciones")
    if not isinstance(questions, list) or not questions:
        raise CatalogError("El catálogo no tiene preguntas")
    if not isinstance(flags, dict) or not flags:
        raise CatalogError("El catálogo no tiene supuestos de aplicabilidad")

    section_ids = [s.get("id") for s in sections]
    if len(set(section_ids)) != len(section_ids) or not all(section_ids):
        raise CatalogError("Identificadores de sección repetidos o vacíos")
    for section in sections:
        for key in ("title", "articles"):
            if not isinstance(section.get(key), str) or not section[key].strip():
                raise CatalogError(f"La sección {section['id']} no tiene «{key}»")

    seen: set[str] = set()
    natures = set(catalog["nature_types"])
    risks = set(catalog["risk_levels"])
    nature_counts: dict[str, int] = {}
    for question in questions:
        qid = question.get("id")
        missing = [k for k in QUESTION_KEYS if k not in question]
        if not qid or missing:
            raise CatalogError(f"Pregunta {qid!r} incompleta: faltan {missing}")
        if qid in seen:
            raise CatalogError(f"Pregunta repetida: {qid}")
        seen.add(qid)
        if question["section_id"] not in section_ids:
            raise CatalogError(f"{qid}: sección inexistente {question['section_id']}")
        if question["applies_if"] not in flags:
            raise CatalogError(f"{qid}: supuesto inexistente {question['applies_if']}")
        if question["base_risk"] not in risks:
            raise CatalogError(f"{qid}: riesgo base no válido {question['base_risk']}")
        if question["nature"] not in natures:
            raise CatalogError(f"{qid}: naturaleza no válida {question['nature']}")
        if question["default_answer"] != "unanswered":
            raise CatalogError(f"{qid}: la respuesta inicial debe ser «unanswered»")
        for key in ("text", "evidence", "corrective_action", "article"):
            if not isinstance(question[key], str) or not question[key].strip():
                raise CatalogError(f"{qid}: «{key}» vacío")
        if not isinstance(question["applicability_rule"], dict):
            raise CatalogError(f"{qid}: «applicability_rule» debe ser un objeto")
        nature_counts[question["nature"]] = nature_counts.get(question["nature"], 0) + 1

    integrity = catalog["catalog_integrity"]
    if integrity.get("question_count") != len(questions):
        raise CatalogError(
            f"Conteo de preguntas: declara {integrity.get('question_count')}, "
            f"trae {len(questions)}"
        )
    if integrity.get("sections_count") != len(sections):
        raise CatalogError(
            f"Conteo de secciones: declara {integrity.get('sections_count')}, "
            f"trae {len(sections)}"
        )
    if integrity.get("nature_counts") != nature_counts:
        raise CatalogError(
            f"Conteo por naturaleza: declara {integrity.get('nature_counts')}, "
            f"trae {nature_counts}"
        )


async def import_catalog(db: AsyncSession, catalog: dict) -> ImportResult:
    """Importa el catálogo en la transacción de `db`; el llamador hace commit.

    Idempotente por versión y hash. Debe ejecutarse con el rol de administración: el rol de la
    aplicación solo puede leer estas tablas.
    """
    validate_catalog(catalog)
    source_hash = canonical_hash(catalog)
    existing = await db.scalar(
        select(AssessmentCatalogVersion).where(
            AssessmentCatalogVersion.version == catalog["version"]
        )
    )
    if existing is not None:
        if existing.source_hash == source_hash:
            return ImportResult(catalog["version"], source_hash, created=False)
        raise CatalogError(
            f"La versión {catalog['version']} ya está importada con otro contenido; "
            "una versión no se modifica: publica una versión nueva"
        )

    version = AssessmentCatalogVersion(
        version=catalog["version"],
        status=catalog["status"],
        instrument=catalog["instrument"],
        normative_version=catalog["normative_version"],
        legal_effective_date=date.fromisoformat(catalog["legal_effective_date"]),
        transitory_small_business_end_exclusive=date.fromisoformat(
            catalog["transitory_small_business_end_exclusive"]
        ),
        legal_caveat=catalog["legal_caveat"],
        question_count=len(catalog["questions"]),
        section_count=len(catalog["sections"]),
        source_hash=source_hash,
        catalog_json=catalog,
    )
    db.add(version)
    await db.flush()
    for index, section in enumerate(catalog["sections"], start=1):
        db.add(
            AssessmentCatalogSection(
                version_id=version.id,
                id=section["id"],
                position=index,
                title=section["title"],
                articles=section["articles"],
            )
        )
    for index, (code, label) in enumerate(
        catalog["applicability_flags"].items(), start=1
    ):
        db.add(
            AssessmentCatalogFlag(
                version_id=version.id, code=code, position=index, label=label
            )
        )
    await db.flush()
    for index, question in enumerate(catalog["questions"], start=1):
        db.add(
            AssessmentCatalogQuestion(
                version_id=version.id,
                position=index,
                interpretive_note=question.get("interpretive_note", ""),
                **{key: question[key] for key in QUESTION_KEYS},
            )
        )
    await db.flush()
    return ImportResult(catalog["version"], source_hash, created=True)


async def verify_stored_version(db: AsyncSession, version: str) -> bool:
    """True si el JSON guardado coincide con su hash y las tablas con ese JSON."""
    row = await db.scalar(
        select(AssessmentCatalogVersion).where(
            AssessmentCatalogVersion.version == version
        )
    )
    if row is None or canonical_hash(row.catalog_json) != row.source_hash:
        return False
    stored = (
        await db.scalars(
            select(AssessmentCatalogQuestion.id)
            .where(AssessmentCatalogQuestion.version_id == row.id)
            .order_by(AssessmentCatalogQuestion.position)
        )
    ).all()
    return list(stored) == [q["id"] for q in row.catalog_json["questions"]]
