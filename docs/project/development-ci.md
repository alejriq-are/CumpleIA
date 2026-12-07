# Desarrollo, Git y CI

## Flujo Git observado

Convenciones usadas:

- `feature/moduloN-tareaM-...`
- `fix/moduloN-tareaM-...`
- PR por tarea/fix.
- Revisión de CI antes de merge.

El historial muestra PRs incrementales para RLS, scoring, API, IA, exportación y frontend.

## CI actual

### Backend

- Python 3.12
- Postgres 16 + pgvector como servicio
- `ruff check .`
- `black --check .`
- `alembic upgrade head`
- seed/config necesario para tests
- `pytest tests/ -v --tb=short`

### Frontend

- Node 20
- `npm install`
- `npm run lint`
- `npm run type-check`

Playwright cubre el flujo E2E mínimo del RAT con Supabase Auth real. Ver
[preparación y ejecución](frontend-e2e.md). Requiere servicios y fixture locales;
no se ejecuta automáticamente en el CI genérico.

## Configuración local para pruebas con datos ficticios de Infancia

Para registrar versiones, otorgar la facultad de revisión o registrar revisiones de Infancia en el entorno local, el backend exige `ENVIRONMENT=development` y `EIPD_CHILD_TEST_WRITES_ENABLED=true`. La segunda variable es `false` por defecto (ver `.env.example`); si falta en tu `.env` local, esas acciones responden 409 `aceptacion_solo_pruebas_ficticias` o `infancia_escritura_ficticia_no_habilitada`.

1. Añade `EIPD_CHILD_TEST_WRITES_ENABLED=true` a tu `.env` local (nunca lo commitees).
2. Recrea el backend: `docker compose up -d --force-recreate backend`.
3. Comprueba: `docker exec $(docker ps -qf "publish=8000") env | grep -iE "EIPD_CHILD|ENVIRONMENT"`.

Si el inicio de sesión falla con 401 «Token inválido o expirado» y el log del backend dice `ImmatureSignatureError`, el reloj de WSL va atrasado respecto del servidor de autenticación: sincroniza la hora de Windows y ejecuta `wsl --shutdown`.

## Checklist recomendado antes de una nueva tarea

1. `git fetch` y confirmar `main` remoto.
2. `git status` limpio.
3. `docker compose up -d`.
4. `alembic upgrade head`.
5. backend: lint + format-check + tests.
6. frontend: type-check + lint.
7. health check real.
8. crear rama nueva desde `main` actualizado.

## Regla operativa aprendida

El proyecto ya sufrió casos donde CI verde no detectaba un fallo real porque ciertos tests usaban un rol que bypassaba RLS. Por eso, cambios sensibles a tenant deben probarse con el rol restringido real y, cuando corresponda, con dos usuarios/dos organizaciones.

