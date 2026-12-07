#!/usr/bin/env bash
# Decide qué jobs de la CI hacen falta según los archivos que cambia un PR.
# Entrada: un archivo por línea (stdin). Salida: líneas `clave=true|false` para $GITHUB_OUTPUT.
#
# Regla de seguridad: ante la duda se corre todo. Solo se omite un job cuando se sabe que
# no depende de lo que cambió:
#   - Backend: no usa el frontend en la CI (las pruebas de navegador exigen
#     CUMPLEIA_UI_INTEGRATION=1 y no corren aquí). Sí lee docs/project/pilot-evidence/.
#   - Frontend: no usa el backend, salvo backend/seed_data/ (lo lee e2e/connected-navigation).
#   - EIPD integrada: recorre frontend y backend juntos.
# En push a main y en cualquier otro evento que no sea un PR siempre corre todo.
set -u

backend=false
frontend=false
eipd=false
seen=0

while IFS= read -r file; do
  [ -z "$file" ] && continue
  seen=1
  case "$file" in
    frontend/*)
      frontend=true; eipd=true ;;
    backend/seed_data/*)
      backend=true; frontend=true; eipd=true ;;
    backend/*)
      backend=true; eipd=true ;;
    docs/project/pilot-evidence/*)
      backend=true ;;
    docs/* | README.md | CLAUDE.md | AGENTS.md | LICENSE)
      ;; # solo documentación
    *)
      backend=true; frontend=true; eipd=true ;; # .github/, infra/, db/, raíz desconocida: todo
  esac
done

# Sin archivos (diff vacío o error al obtenerlos) no se sabe qué cambió: todo.
if [ "$seen" -eq 0 ]; then
  backend=true; frontend=true; eipd=true
fi

echo "backend=$backend"
echo "frontend=$frontend"
echo "eipd=$eipd"
