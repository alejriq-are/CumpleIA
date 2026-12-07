# IA, RAG y portabilidad de proveedor

## Dos conceptos distintos de “cambiar de IA”

### 1. Cambiar el agente que desarrolla el código

El proyecto es portable entre Claude Code, Codex, Cursor, Copilot, Gemini u otros porque el código vive en Git y usa tecnologías estándar. Para no perder contexto se propone `AGENTS.md` como memoria neutral.

### 2. Cambiar el LLM utilizado por la aplicación CumpleIA

La aplicación ya tiene una abstracción correcta, pero **hoy solo hay un adaptador LLM implementado**:

- `anthropic` -> `AnthropicLLMClient`

Y un adaptador de embeddings:

- `voyage` -> `VoyageEmbeddingClient`

Por lo tanto, cambiar `LLM_PROVIDER=openai` por env var **no basta todavía**. Primero hay que implementar un `OpenAILLMClient` compatible con `generate()` y `generate_structured()` y registrarlo en `_LLM_ADAPTERS`.

La misma regla aplica a embeddings.

## Uso de IA en Módulo 1

El diseño actual separa correctamente tareas deterministas y generativas:

- Scoring: determinista, sin LLM.
- Riesgo base/ajustado: determinista.
- Mapeo Pregunta -> Sección -> Obligación: estructurado.
- Narrativa del informe: LLM.
- Contexto legal: RAG.
- Citas: filtradas para aceptar solo referencias recuperadas realmente.

## Guardarraíles observados

- Tool calling estructurado para la salida del informe.
- Validación de `finding_id`.
- Validación de citas contra retrieval real.
- Eliminación determinista de conteos de “brechas/hallazgos” declarados por el LLM, para evitar una segunda fuente de verdad.

## Fuentes usadas por el informe

`FUENTES_ANCLAJE = ["ley_21719"]`.

La Ley 19.628 no se usa como fuente narrativa de ese informe, según la decisión documentada en ADR 0002.

Decisión del 7-dic-2026: el informe con IA se apoya solo en la ley. La guía CCS sigue ingerida en la base de conocimiento, pero no se usa como fuente de la narrativa mientras la CCS no autorice su uso en el producto. Para reincorporarla basta agregar `"guia_ccs"` a `FUENTES_ANCLAJE` y ajustar la prueba `test_generar_informe_usa_solo_ley_21719`.

## Riesgo de portabilidad en embeddings

`KnowledgeChunk.embedding` está definido como `Vector(1024)`. Si se cambia a un modelo con otra dimensión, se debe diseñar una migración o reingesta; no es una sustitución transparente por env var.

## Endpoint `POST /rag/search`

Herramienta de prueba de la Fase 0. Decisión del 7-dic-2026: requiere sesión, solo está disponible en `development` y `test` (409 en otros entornos) y busca únicamente en `ley_21719`. Así no sirve texto de la guía CCS ni de la Ley 19.628 mientras no haya autorización de uso. Ningún componente del frontend lo usa.
