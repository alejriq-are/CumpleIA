"""Autoevaluación (F1a): validación, hash, importación e inmutabilidad del catálogo."""

import copy
import json
import uuid

import pytest
import pytest_asyncio
from sqlalchemy import delete, func, select, text
from sqlalchemy.exc import DBAPIError

from app.db.assessment_catalog import (
    AssessmentCatalogFlag,
    AssessmentCatalogQuestion,
    AssessmentCatalogSection,
    AssessmentCatalogVersion,
)
from app.services.assessment_catalog import (
    CatalogError,
    canonical_hash,
    import_catalog,
    validate_catalog,
    verify_stored_version,
)
from scripts.import_autoevaluacion_catalogo import DEFAULT_FILE


@pytest.fixture(scope="module")
def official_catalog() -> dict:
    return json.loads(DEFAULT_FILE.read_text(encoding="utf-8"))


@pytest.fixture
def catalog(official_catalog) -> dict:
    return copy.deepcopy(official_catalog)


@pytest_asyncio.fixture
async def test_version(_session_factory, catalog):
    """Versión de prueba con nombre único; se borra al final (el dueño sí puede borrar)."""
    catalog["version"] = f"test-{uuid.uuid4()}"
    yield catalog
    async with _session_factory() as db:
        version_id = await db.scalar(
            select(AssessmentCatalogVersion.id).where(
                AssessmentCatalogVersion.version == catalog["version"]
            )
        )
        if version_id:
            for model in (
                AssessmentCatalogQuestion,
                AssessmentCatalogFlag,
                AssessmentCatalogSection,
            ):
                await db.execute(delete(model).where(model.version_id == version_id))
            await db.execute(
                delete(AssessmentCatalogVersion).where(
                    AssessmentCatalogVersion.id == version_id
                )
            )
            await db.commit()


def test_official_catalog_is_valid_and_has_expected_shape(official_catalog):
    validate_catalog(official_catalog)
    assert len(official_catalog["questions"]) == 86
    assert len(official_catalog["sections"]) == 12
    assert official_catalog["status"] == "borrador_para_revision_juridica"


def test_hash_is_stable_and_detects_any_change(official_catalog):
    assert canonical_hash(official_catalog) == canonical_hash(
        json.loads(json.dumps(official_catalog, ensure_ascii=False))
    )
    changed = copy.deepcopy(official_catalog)
    changed["questions"][0]["text"] += " "
    assert canonical_hash(changed) != canonical_hash(official_catalog)


@pytest.mark.parametrize(
    "mutate, message",
    [
        (lambda c: c.pop("questions"), "questions"),
        (lambda c: c["questions"].pop(), "Conteo de preguntas"),
        (lambda c: c["sections"].pop(), "sección inexistente"),
        (lambda c: c["questions"][0].update(section_id="S99"), "sección inexistente"),
        (
            lambda c: c["questions"][0].update(applies_if="inventado"),
            "supuesto inexistente",
        ),
        (lambda c: c["questions"][0].update(base_risk="critico"), "riesgo base"),
        (lambda c: c["questions"][0].update(nature="otra"), "naturaleza"),
        (lambda c: c["questions"][0].update(default_answer="yes"), "unanswered"),
        (lambda c: c["questions"][1].update(id=c["questions"][0]["id"]), "repetida"),
        (lambda c: c["questions"][0].update(text="  "), "vacío"),
        (
            lambda c: c["catalog_integrity"]["nature_counts"].update(
                obligacion_legal=1
            ),
            "naturaleza",
        ),
        (lambda c: c.update(legal_effective_date="15-10-2027"), "fecha"),
    ],
)
def test_validation_rejects_broken_catalogs(catalog, mutate, message):
    mutate(catalog)
    with pytest.raises(CatalogError, match=message):
        validate_catalog(catalog)


async def test_import_stores_catalog_idempotently_and_verifies(
    _session_factory, test_version
):
    async with _session_factory() as db:
        first = await import_catalog(db, test_version)
        await db.commit()
    assert first.created is True
    async with _session_factory() as db:
        again = await import_catalog(db, test_version)
        await db.commit()
        assert again.created is False and again.source_hash == first.source_hash
        version_id = await db.scalar(
            select(AssessmentCatalogVersion.id).where(
                AssessmentCatalogVersion.version == test_version["version"]
            )
        )
        counts = {}
        for model in (
            AssessmentCatalogSection,
            AssessmentCatalogFlag,
            AssessmentCatalogQuestion,
        ):
            counts[model.__tablename__] = await db.scalar(
                select(func.count())
                .select_from(model)
                .where(model.version_id == version_id)
            )
        assert counts == {
            "assessment_catalog_sections": 12,
            "assessment_catalog_flags": 28,
            "assessment_catalog_questions": 86,
        }
        assert await verify_stored_version(db, test_version["version"]) is True


async def test_same_version_with_other_content_is_rejected(
    _session_factory, test_version
):
    async with _session_factory() as db:
        await import_catalog(db, test_version)
        await db.commit()
    other = copy.deepcopy(test_version)
    other["questions"][0]["text"] += " (otra redacción)"
    async with _session_factory() as db:
        with pytest.raises(CatalogError, match="ya está importada"):
            await import_catalog(db, other)


async def test_broken_catalog_imports_nothing(_session_factory, test_version):
    test_version["questions"][0]["section_id"] = "S99"
    async with _session_factory() as db:
        with pytest.raises(CatalogError):
            await import_catalog(db, test_version)
        await db.rollback()
        assert (
            await db.scalar(
                select(func.count())
                .select_from(AssessmentCatalogVersion)
                .where(AssessmentCatalogVersion.version == test_version["version"])
            )
            == 0
        )


async def test_rows_cannot_be_updated_even_by_the_owner(_session_factory, test_version):
    async with _session_factory() as db:
        await import_catalog(db, test_version)
        await db.commit()
    async with _session_factory() as db:
        with pytest.raises(DBAPIError, match="inmutable"):
            await db.execute(
                text(
                    "UPDATE assessment_catalog_questions SET text = 'x' "
                    "WHERE id = 'S01-001' AND version_id = (SELECT id FROM "
                    "assessment_catalog_versions WHERE version = :v)"
                ),
                {"v": test_version["version"]},
            )
        await db.rollback()


async def test_app_role_can_read_but_not_write(
    _app_session_factory, _session_factory, test_version
):
    async with _session_factory() as db:
        await import_catalog(db, test_version)
        await db.commit()
    async with _app_session_factory() as db:
        total = await db.scalar(
            select(func.count())
            .select_from(AssessmentCatalogQuestion)
            .join(
                AssessmentCatalogVersion,
                AssessmentCatalogVersion.id == AssessmentCatalogQuestion.version_id,
            )
            .where(AssessmentCatalogVersion.version == test_version["version"])
        )
        assert total == 86
    for statement in (
        "INSERT INTO assessment_catalog_flags (version_id, code, position, label) "
        "SELECT id, 'x', 999, 'x' FROM assessment_catalog_versions LIMIT 1",
        "UPDATE assessment_catalog_versions SET status = 'x'",
        "DELETE FROM assessment_catalog_sections",
        "TRUNCATE assessment_catalog_questions",
    ):
        async with _app_session_factory() as db:
            with pytest.raises(DBAPIError):
                await db.execute(text(statement))
            await db.rollback()
