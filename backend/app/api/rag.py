from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import get_settings
from app.core.deps import CurrentProfile
from app.db.session import get_db
from app.services.rag import search_chunks

router = APIRouter(prefix="/rag", tags=["RAG"])

# Herramienta de prueba de la Fase 0: no se ofrece en producción y, donde se ofrece,
# solo busca en la ley. La guía CCS no se sirve mientras no haya autorización de uso.
_ENTORNOS_DE_PRUEBA = ("development", "test")
_FUENTES_BUSQUEDA = ["ley_21719"]


class SearchRequest(BaseModel):
    query: str = Field(..., min_length=3, max_length=500)
    top_k: int = Field(default=5, ge=1, le=20)


class ChunkResult(BaseModel):
    id: str
    source: str
    reference: str | None
    content: str
    similarity: float


class SearchResponse(BaseModel):
    query: str
    results: list[ChunkResult]


@router.post("/search", response_model=SearchResponse)
async def rag_search(
    body: SearchRequest,
    current_profile: CurrentProfile,
    db: AsyncSession = Depends(get_db),
) -> SearchResponse:
    """Endpoint de prueba: busca fragmentos relevantes en la base de conocimiento.

    Requiere autenticación y solo está disponible en entornos de desarrollo y
    pruebas (409 fuera de ellos). Busca únicamente en la Ley 21.719 (`ley_21719`).
    La base de conocimiento (`knowledge_chunks`) es
    GLOBAL y compartida (Ley 21.719 / guía CCS): no contiene datos por tenant,
    por lo que no se filtra por organización. Ver hallazgo 4.4 del informe.

    Requiere VOYAGE_API_KEY configurada y al menos un chunk con embedding en la BD.
    """
    if get_settings().environment not in _ENTORNOS_DE_PRUEBA:
        raise HTTPException(
            409, detail="La búsqueda de prueba solo está disponible en desarrollo"
        )
    results = await search_chunks(
        body.query, db, top_k=body.top_k, sources=_FUENTES_BUSQUEDA
    )
    return SearchResponse(query=body.query, results=results)
