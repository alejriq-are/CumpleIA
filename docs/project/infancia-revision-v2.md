# Infancia: revisión favorable y facultad de revisión (política V2)

Estado: **PR 2a (backend)**. Aprobado por la usuaria el 01/12/2026 (ver `handoff/diseno_infancia_fases_2_3_2026-12-01.md` en el proyecto). Las reglas son propuestas de producto, no obligaciones legales comprobadas: validar con fuente jurídica antes de mostrarlas a clientes.

## Qué agrega
- Tablas nuevas de solo agregado, con RLS por tenant y sin UPDATE/DELETE para `app_user`:
  - `eipd_child_review_authorities`: facultad de revisión por expediente (otorgar/revocar con revisión esperada). Nadie se otorga la facultad a sí misma (CHECK en base de datos).
  - `eipd_child_reviews_v2`: conclusiones `favorable`, `requiere_cambios` y `no_continuar` sobre una resolución exacta (hashes de documento, contexto y material). Idempotente por `request_id` + huella de contenido.
- Endpoints bajo `/licitud/treatments/{tid}/assessments/{aid}/eipd-child/v4`:
  - `GET|POST review-authorities` (designar exige `manage_members`; leer `view_content`).
  - `GET resolutions/{rid}/review-state`, `GET|POST resolutions/{rid}/reviews-v2` (registrar exige `edit_content` y facultad vigente).
- Reglas al registrar: facultad expresa y vigente; no revisa quien registró la resolución; la resolución debe ser la última y coincidir con el material actual (`revision_material_obsoleto`); `favorable` solo si el documento de infancia está completo y vigente (misma comprobación de completitud del expediente).
- Escrituras solo en `development`/`test` con el opt-in `EIPD_CHILD_TEST_WRITES_ENABLED` y `data_kind` ficticios, igual que la aceptación.

## Qué no cambia
- La política V1 (`eipd_child_reviews`, solo revisiones negativas) y todo su historial quedan intactos. El POST V1 sigue funcionando en este PR: pasa a responder 409 (`infancia_politica_v2_vigente`) en el PR 2b, junto con la interfaz.
- Aceptar sigue sin exigir revisión favorable hasta el PR 3a.
- La confirmación y la activación de la EIPD siguen bloqueadas; las respuestas nunca autorizan acciones.

## PR 2b (frontend)
- Revisión de Infancia con la política V2 desde la interfaz: el formulario del historial de versiones de infancia ofrece «Favorable», «Requiere cambios» y «No continuar». Solo se habilita con la facultad de revisión vigente de la persona; «Favorable» además exige el documento de infancia completo (lo decide el servidor: `can_favorable`).
- El historial de cada versión muestra juntas las revisiones de la política anterior (V1) y de la V2, con su política registrada, en orden de fecha.
- «Funciones de este expediente»: nueva columna «Infancia y adolescencia · Revisión». El formulario de otorgar/revocar aplica la revisión también a Infancia (`review-authorities`, con revisión esperada); si Infancia no admite escritura en el entorno, ese resultado se informa por separado y EIPD/Base se registran igual.
- El Resumen y el estado actual de Infancia leen las revisiones V1+V2 y, para la última versión, quién puede revisar.
- No cambia: el POST V1 sigue habilitado en el servidor (la interfaz ya no lo usa). Cerrarlo con 409 `infancia_politica_v2_vigente` requiere migrar ~15 pruebas de backend que crean revisiones por esa vía; queda como PR aparte.
