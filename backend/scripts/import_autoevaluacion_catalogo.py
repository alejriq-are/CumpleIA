"""Importa el catálogo de la Autoevaluación (versionado e inmutable) con el rol de administración.

Uso:
    cd backend
    python -m scripts.import_autoevaluacion_catalogo
    python -m scripts.import_autoevaluacion_catalogo --archivo ruta/al/catalogo.json

Por defecto lee backend/seed_data/autoevaluacion/ (el JSON aportado por la persona responsable del
contenido jurídico, sin modificar). Es idempotente: reimportar el mismo contenido no cambia nada;
otro contenido con la misma versión se rechaza. No escribe ningún dato por organización.
"""

import argparse
import asyncio
import json
import sys
from pathlib import Path

from sqlalchemy.ext.asyncio import async_sessionmaker, create_async_engine

from app.core.config import get_settings
from app.services.assessment_catalog import CatalogError, import_catalog

DEFAULT_FILE = (
    Path(__file__).resolve().parent.parent
    / "seed_data"
    / "autoevaluacion"
    / "autoevaluacion_catalogo_1.1.0-prototipo-dos-etapas.json"
)


async def main(path: Path) -> int:
    catalog = json.loads(path.read_text(encoding="utf-8"))
    engine = create_async_engine(get_settings().database_url, echo=False)
    try:
        async with async_sessionmaker(engine, expire_on_commit=False)() as db:
            try:
                result = await import_catalog(db, catalog)
            except CatalogError as exc:
                await db.rollback()
                print(f"Catálogo rechazado: {exc}", file=sys.stderr)
                return 1
            await db.commit()
    finally:
        await engine.dispose()
    estado = "importada" if result.created else "ya estaba importada (sin cambios)"
    print(f"Versión {result.version} {estado}. SHA-256 {result.source_hash}")
    return 0


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--archivo", type=Path, default=DEFAULT_FILE)
    sys.exit(asyncio.run(main(parser.parse_args().archivo)))
