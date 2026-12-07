# CI: filtros por área

Desde el 7-dic-2026 la CI de un PR omite los jobs que no dependen de lo que cambió. En push a `main` y ante cualquier duda corre todo.

## Cómo funciona
El job `changes` ("Áreas modificadas") lista los archivos del PR con `gh api` y los clasifica con `.github/scripts/ci-areas.sh`. Los jobs `backend`, `frontend` y `eipd-integration` usan su salida en `if:`. Los nombres de los checks no cambian; un job omitido aparece como *skipped*.

| Si el PR toca… | Backend | Frontend | EIPD integrada |
|---|---|---|---|
| solo `frontend/**` | omitido | corre | corre |
| `backend/**` (salvo `seed_data/`) | corre | omitido | corre |
| `backend/seed_data/**` | corre | corre | corre |
| `docs/project/pilot-evidence/**` | corre | omitido | omitido |
| solo `docs/**` y `*.md` de la raíz | omitido | omitido | omitido |
| `.github/**`, `infra/**`, `db/**`, raíz desconocida o varias áreas mezcladas | corre | corre | corre |
| no se pudo leer la lista de archivos | corre | corre | corre |

## Por qué es seguro
- Las pruebas de navegador del backend (`test_*_browser_integration.py`) exigen `CUMPLEIA_UI_INTEGRATION=1` y no corren en la CI, así que el job de backend no usa el frontend.
- El frontend solo lee del backend `backend/seed_data/` (`e2e/connected-navigation.spec.ts`); por eso ese directorio activa los tres jobs.
- El job de backend lee `docs/project/pilot-evidence/` (`test_populated_pilot.py`).
- La integración EIPD usa frontend y backend juntos, así que corre con cualquiera de los dos.

## Mantenimiento
- Al agregar una dependencia entre áreas (por ejemplo, un test del frontend que lea otro archivo del backend), agregar su ruta en `ci-areas.sh` y un caso en `test-ci-areas.sh`. La autoprueba corre en cada PR.
- Cambiar `.github/**` siempre activa todo: un PR que modifica la CI se valida completo.
