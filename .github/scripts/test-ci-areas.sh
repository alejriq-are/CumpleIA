#!/usr/bin/env bash
# Autoprueba de la clasificación de .github/scripts/ci-areas.sh (corre en segundos, sin red).
set -u
here="$(cd "$(dirname "$0")" && pwd)"
fail=0

check() { # nombre, esperado "backend frontend eipd", archivos...
  local name="$1" expected="$2"; shift 2
  local out got
  out="$(printf '%s\n' "$@" | bash "$here/ci-areas.sh")"
  got="$(echo "$out" | sed 's/.*=//' | tr '\n' ' ' | sed 's/ $//')"
  if [ "$got" != "$expected" ]; then
    echo "FALLA: $name -> esperado [$expected], obtenido [$got]"; fail=1
  else
    echo "ok: $name"
  fi
}

check "solo frontend"            "false true true"  frontend/components/informe/ClientReportView.tsx
check "solo backend"             "true false true"  backend/app/api/rag.py backend/tests/test_rag.py
check "semillas del backend"     "true true true"   backend/seed_data/autoevaluacion/autoevaluacion_catalogo_1.1.0-prototipo-dos-etapas.json
check "solo documentación"       "false false false" docs/project/ai-rag.md README.md
check "evidencia del piloto"     "true false false" docs/project/pilot-evidence/populated-history-restore-20261016.json
check "frontend y backend"       "true true true"   frontend/lib/a.ts backend/app/b.py
check "workflow de la CI"        "true true true"   .github/workflows/ci.yml
check "scripts de la CI"         "true true true"   .github/scripts/ci-areas.sh
check "infra"                    "true true true"   infra/Dockerfile.backend
check "archivo desconocido"      "true true true"   algo-nuevo/archivo.txt
check "docs más frontend"        "false true true"  docs/project/x.md frontend/lib/y.ts
check "docs más backend"         "true false true"  docs/project/x.md backend/app/y.py
check "sin archivos"             "true true true"

exit "$fail"
