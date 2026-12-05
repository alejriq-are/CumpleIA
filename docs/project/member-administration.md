# Administración de personas y funciones (R1, R2, R3, U1 y U2)

Alcance de la primera entrega: cambiar el rol de una persona y quitarla de la organización, con historial.
R2 añade invitaciones por enlace. R3 muestra como «Inactiva» la facultad de quien hoy no puede usarla.

## Reglas
- El Propietario gestiona a todas las personas, salvo a sí mismo. El Administrador gestiona solo Editores y Lectores.
- Nadie cambia ni quita su propio rol. El rol de Propietario no se asigna ni se transfiere desde la app.
- La organización conserva siempre al menos un Propietario.
- Rol `viewer` se muestra como «Lector».
- Quitar a alguien retira su acceso; su cuenta y lo que registró se conservan. Las facultades de revisión o decisión por expediente no se revocan automáticamente (se muestran «Inactiva» desde R3).

## Dónde se aplican
- API: `PATCH` y `DELETE /organizations/members/{profile_id}`, `GET /organizations/members/events` (requieren `manage_members`). Errores con `detail.code`: `autogestion_no_permitida`, `jerarquia_roles`, `ultimo_propietario`, `propiedad_no_transferible`, `sin_facultad_miembros`, `miembro_no_encontrado`.
- Base de datos (migración `a7c3e91f5b20`): políticas RLS de UPDATE/DELETE solo para owner/admin (reemplazan `tenant_isolation_modify`), disparador `membership_guard` que repite las reglas, y tabla de solo agregado `membership_events`. El superusuario de mantenimiento queda exento; la aplicación corre como `app_user`.
- Interfaz: Mi organización → «Personas y funciones» (selector de rol, «Quitar a…» con confirmación, «Historial de cambios de personas»).
- Pruebas: `backend/tests/test_api_member_admin.py` y tres pruebas en `frontend/e2e/connected-navigation.spec.ts`.

## Invitaciones por enlace (R2)
- El Propietario invita como Administrador, Editor o Lector; el Administrador, solo como Editor o Lector. Nunca se invita como Propietario.
- Se crea un enlace de un solo uso (`/invitacion#codigo=…`) que vence a los 7 días. La aplicación **no envía correos**: quien invita copia el enlace y lo envía. El código se muestra una sola vez; en la base solo se guarda su huella sha256.
- Quien recibe el enlace ingresa o se registra con **el mismo correo** invitado y pulsa «Aceptar invitación». Si no tiene cuenta, el enlace lo lleva al ingreso/registro y vuelve a la invitación al iniciar sesión (el código queda en `localStorage` hasta aceptarla o hasta que el servidor la rechace; el panel avisa si sigue pendiente).
- Una nueva invitación al mismo correo reemplaza a la pendiente anterior. No se invita a quien ya es miembro. La invitación cancelada, usada o caducada responde siempre «no válida».
- Supuesto de seguridad: la coincidencia se hace con el correo del token de Supabase; requiere que el proyecto Supabase tenga activada la confirmación de correo, para que nadie ingrese con un correo ajeno sin verificarlo.
- Base de datos (migración `b3d5f7a91c46`): tabla `organization_invitations` con RLS (solo owner/admin leen, crean y cancelan; el admin solo gestiona Editor/Lector; sin DELETE), disparador `invitation_guard` y funciones `SECURITY DEFINER` `invitation_preview` y `accept_organization_invitation` (la aceptación es atómica y no se repite).
- API: `POST`/`GET /organizations/invitations`, `DELETE /organizations/invitations/{id}`, `POST /invitations/preview` y `POST /invitations/accept`. Errores con `detail.code`: `invitacion_no_valida`, `correo_no_coincide`, `ya_es_miembro`, `rol_no_invitable`, `jerarquia_roles`, `correo_invalido`, `invitacion_no_encontrada`.
- Pruebas: `backend/tests/test_api_invitations.py`, `frontend/e2e/invitation-accept.spec.ts` y tres pruebas más en `connected-navigation.spec.ts`.
- Recordatorio de mantenimiento: al agregar una migración hay que actualizar `EXPECTED_HEAD` en `backend/scripts/run_eipd_tests.py` y la lista de cabezas en `backend/scripts/run_assessment_support_tests.py`.

## Facultades inactivas (R3)
- Solo interfaz; sin migración ni cambios de API. En «Funciones de este expediente», una facultad vigente (o con vencimiento) figura «Inactiva» si la persona hoy es Lector, tiene un rol sin permiso o ya no pertenece a la organización. La facultad se conserva y no se escribe ningún registro; vuelve a «Vigente» si la persona recupera un rol de Editor o superior. «Revocada» y los demás estados no cambian.
- Una persona quitada se nombra con el correo del último evento «removed» del historial (visible solo para quien administra); sin ese registro se muestra su identificador.
- Al bajar a alguien a Lector, el aviso informa que sus facultades de revisar o decidir quedan inactivas.
- Si la dirección apunta a una organización a la que ya no se pertenece, la pantalla ofrece «Ir a mi organización» en lugar de «Reintentar apertura».
- Pruebas: cinco pruebas nuevas y una ampliada en `frontend/e2e/connected-navigation.spec.ts`.

## Funciones unificadas (U1)
- Solo interfaz; sin migración ni cambios de API. Aprobado el 4-dic-2026 (vocabulario: **Rol** = Propietario/Administrador/Editor/Lector; **Función** = Revisar y Decidir, por expediente y documento; **Calidad** = Responsable/Encargado).
- «Otorgar o revocar funciones» (Resumen de la evaluación) cubre ahora los tres documentos y las dos funciones, incluida la **decisión de Infancia y adolescencia**, que se escribe en `organization-acceptance/v1/authority` con el mismo motivo y referencia. Al marcar «Decisión» el formulario pide la **calidad con que decide** (Responsable o Encargado; el Encargado exige el responsable por cuya cuenta actúa). No es el rol de acceso de la persona.
- La decisión de Infancia sigue limitada a desarrollo y pruebas con datos ficticios; si el entorno no lo admite, el resultado se informa por documento, como ya ocurría con la revisión.
- En el panel de aceptación de cada versión de Infancia (vista guiada), «Gestionar facultades de la organización» y el identificador técnico se reemplazan por un texto y el botón «Gestionar funciones de este expediente», que lleva al Resumen. Sin ese enlace (usos sin navegación) el panel conserva su formulario anterior.
- No cambia la compatibilidad entre quien revisa y quien acepta en Infancia (entrega posterior, fase 3a).
- Pruebas: tres pruebas nuevas y dos ampliadas en `frontend/e2e/connected-navigation.spec.ts` y una nueva en `frontend/e2e/organization-acceptance.spec.ts`.

## Resumen de funciones por persona (U2)
- Sin migración. Un endpoint de solo lectura, `GET /organizations/members/functions` (requiere `manage_members`: Propietario o Administrador), reúne el **último estado de cada función por persona y evaluación** en las seis tablas donde se registran: `eipd_review_authority_events`, `eipd_decision_authority_events`, `base_fundamento_review_authorities`, `base_fundamento_decision_authorities`, `eipd_child_review_authorities` y `organization_acceptance_authorities` (decisión de Infancia, con su calidad Responsable/Encargado). Cada fila trae persona, tratamiento, evaluación y versión, documento (`eipd`, `base`, `infancia`), función (`revision`, `decision`), estado (`vigente`, `vencida`, `revocada`), vencimiento y calidad. Implementación: `app/services/member_functions.py`; pruebas: `backend/tests/test_api_member_functions.py`.
- No otorga ni revoca nada y no acredita cumplimiento. «Inactiva» no se guarda: la interfaz lo muestra cuando la función está vigente y la persona hoy es Lector (misma regla que «Funciones de este expediente»).
- Mi organización → «Personas y funciones»: cada persona tiene un bloque plegable «Funciones en expedientes · …» con una línea por evaluación (tratamiento, versión), sus funciones con estado y el enlace «Abrir expediente» (lleva al Resumen de esa evaluación, en la misma pestaña). Si el servidor no responde, se avisa y no se afirma nada de nadie.
- U2b: el listado va **numerado** (expedientes 1, 2, … y, dentro de cada uno, sus funciones 1, 2, …) y cada función indica **«Registrada el 04-12-2026 14:03»** (fecha y hora local del último registro, otorgada o revocada) y «vence el …» (o «venció el …») cuando tiene vencimiento. El endpoint agrega `registered_at` (`created_at` del último evento).
- U2c: cuando se cambia un rol o se quita a alguien en Mi organización, las pantallas que ya estaban abiertas con la lista de personas (p. ej. «Funciones de este expediente») la consultan de nuevo, así que «Inactiva» o «Vigente» se actualiza sin recargar la página. Un cambio hecho por otra persona o desde otro navegador se ve al volver a abrir la pantalla.
- Avisos con conteo: al bajar a alguien a Lector («Tenía 4 funciones vigentes en 2 expedientes; quedan inactivas mientras sea Lector.») y al pedir confirmación para quitarla («Hoy tiene … funciones vigentes en … expedientes.»). Cuentan solo las vigentes.
- Vocabulario unificado en esta pantalla: Rol (Propietario, Administrador, Editor, Lector), Función (Revisión, Decisión, por expediente y documento) y Calidad (Responsable, Encargado).
- Pruebas de interfaz: tres nuevas y dos ampliadas en `frontend/e2e/connected-navigation.spec.ts`.
- **Pulido 1:** «función» en vez de «facultad» en los mensajes de la decisión de Infancia; el resultado de «Otorgar o revocar funciones» dice a quién y qué actuación corresponde; los selectores en línea del espacio de licitud se separan de su rótulo; texto de `/invitacion` («…con el mismo correo electrónico al que te invitaron»); la barra Anterior/Siguiente ignora el `step` de la URL en las secciones que no tienen pasos.
