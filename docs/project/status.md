## LIC-DOC-001 — 5B.2 aceptado; publicación autorizada, 03/11/2026

Checklist asistido completado por el usuario: registro, consulta, copia, conflicto de origen, recuperación sin duplicados, teclado y ventana estrecha. Antecedentes conservados presentados con etiquetas legibles. Ver `docs/project/eipd-versiones-5b2.md` para evidencia y límites. Commit/push autorizados; sin merge ni despliegue. Lector de pantalla pendiente. Próximo bloque 5C; 5D y FORM-R01–R05 abiertos. Confirmación/activación EIPD bloqueadas. Esta nota supera las menciones inferiores de aceptación pendiente. Excluir `frontend/next-env.d.ts` y `outputs/` preexistentes.

## LIC-DOC-001 — 5B.2: interfaz implementada; aceptación pendiente, 02/11/2026

Rama `feature/eipd-versiones-5b2`, base `e83b706`. Registro explícito desde lo guardado, motivo, historial/detalle de solo lectura, recuperación idempotente y copia confirmada al borrador local. [Contrato, evidencia y checklist](eipd-versiones-5b2.md). TypeScript/ESLint aprobados; 32 casos Chromium distintos aprobados con respuestas controladas (una integración opcional omitida). Migración `b95e7f3d1204` aplicada al desarrollo local `cumpleia` con conteos de evaluaciones/soportes conservados; cero versiones creadas. Rutas locales presentes; pendiente registro autenticado y validación visual conjunta. 5C/5D y FORM-R01–R05 abiertos. Confirmación/activación EIPD bloqueadas. Sin commit/push autorizado de 5B.2, merge ni despliegue. Excluir `frontend/next-env.d.ts` y `outputs/` preexistentes. Supera las notas inferiores de interfaz y migración local pendientes.

## LIC-DOC-001 — 5B.1 implementado localmente, 02/11/2026

Servidor de versiones EIPD general separado del borrador: registro inmutable, origen esperado, idempotencia, consulta de historial/solicitud y permisos/RLS. [Contrato técnico y límites](eipd-versiones-5b1.md). Migración `b95e7f3d1204` aplicada solo en base aislada; sin interfaz nueva ni cambio operacional. Validación final: 191 pruebas aprobadas en PostgreSQL aislado, incluida concurrencia entre series; Ruff, Black y diferencias verificados. Próximo sublote 5B.2, interfaz y validación conjunta; 5C/5D y FORM-R01 a FORM-R05 abiertos. Commit y push de 5B.1 autorizados por el usuario el 02/11/2026; sin merge ni despliegue. Confirmación/activación EIPD bloqueadas. Excluir `frontend/next-env.d.ts` y `outputs/` preexistentes. Supera las notas inferiores de 5B.1 pendiente de iniciar.

## Paso 5A — aprobación funcional, 02/11/2026

Actuaciones y reglas V1–V3 aprobadas expresamente. [Contrato y alcance de la aprobación](circuito-documental-comun.md). Siguiente trabajo previsto: 5B.1, contrato técnico y versiones registradas EIPD general; implementación pendiente. No se infiere aprobación de restricciones adicionales de autoría/revisión. FORM-R01 a FORM-R05 abiertos; infancia sin cambios; confirmación/activación EIPD bloqueadas. Registro local sin nuevo commit/push. Supera las notas inferiores de validación V1–V3 pendiente.

## Paso 5A — propuesta contractual preparada, 02/11/2026

LIC-DOC-001 preparado; pendiente de validar V1–V3 con el usuario. [Contrato común y lotes 5B–5D](circuito-documental-comun.md). Solo documentación, sin nuevas capacidades, migraciones o pruebas funcionales. LIC-GOV-001 conserva su diseño aprobado y su implementación pendiente; FORM-R01 a FORM-R05 siguen abiertos. Commit/push de la propuesta documental autorizados el 02/11/2026; V1–V3 siguen pendientes de validación funcional. Sin activación EIPD.

## Paso 4 — cierre aceptado y publicación autorizada, 02/11/2026

Entrega v1 aceptada; commit/push autorizados en `feature/consentimiento-lia-formularios`. Verificación final repetida: 172 pruebas de servicios y 41 Chromium con respuestas controladas aprobadas; tipos, lint, formato dirigidos y diferencias aprobados. Persistencia real aislada pendiente. LIC-FORM-001 mantiene FORM-R01 a FORM-R05; continuidad 5A–5D según [cierre y remanentes](paso4-consentimiento-lia.md). LIC-GOV-001 es diseño aprobado, pendiente implementación. Sin merge/despliegue ni activación EIPD. Este registro supera las notas históricas inferiores de publicación pendiente.

## Paso 3 — LIC-UX-013: detalle relacionado preparado, 31/10/2026

> Actualización 02/11/2026: entrega v1 del Paso 4 aceptada y cerrada; LIC-FORM-001 mantiene FORM-R01 a FORM-R05 abiertos. Próxima tarea: Paso 5A, contrato común del circuito documental. Cambios locales sin nueva publicación. Ver [cierre y remanentes](paso4-consentimiento-lia.md) y [handoff](../HANDOFF.md).

## Paso 3 — aceptación asistida y publicación autorizada, 31/10/2026

El usuario confirmó «Recorrido OK» para Consultar anexo desde una valoración asociada al documento actual, tras aceptar la consulta histórica y los ajustes de nombres y títulos. Queda aceptado LIC-UX-013 en este alcance: consulta de relaciones guardadas y navegación a la ficha del anexo correspondiente. La evidencia asistida es el resultado comunicado por el usuario; no equivale a auditoría jurídica ni verificación real de controles.

Verificación técnica previa: 83 pruebas Chromium aprobadas con respuestas controladas; tipos, ESLint, formato y diferencias aprobados. La prueba manual con lector de pantalla sigue pendiente. Se mantienen separadas las valoraciones históricas y las relaciones del documento actual; no cambia el cálculo, API ni permisos. Confirmación y activación EIPD permanecen bloqueadas.

Commit y push autorizados en `feature/riesgos-medidas-evidencias`; sin merge ni despliegue. Se excluyen `frontend/next-env.d.ts` y `outputs/` preexistentes. Las notas inferiores sobre aceptación o autorización pendiente quedan superadas para este alcance.

Rama `feature/riesgos-medidas-evidencias`, base `15239c6` (Paso 2 publicado). Implementación local de consulta por riesgo en Documentos guardados → Consultar valoración y anexos: niveles residuales previsto/actual, fundamentos, medidas asociadas, estado/eficacia y referencias de verificación, evidencias declaradas y anexos explícitamente vinculados. Los accesos a anexos llevan a su ficha/versionado y colocan el foco; la descarga mantiene su comprobación existente.

Usa valoración y documento guardados; no incorpora ediciones pendientes. Ante valoración histórica muestra sus niveles/fundamentos sin unir medidas ni anexos del documento actual. Sin valoración guardada conserva el aviso existente. No cambia cálculo, API, permisos, persistencia ni activación EIPD. Un vínculo no acredita eficacia ni aprobación.

Evidencia local: tipos, ESLint y Prettier aprobados; 22 pruebas Chromium del panel aprobadas con respuestas controladas. Los tres casos nuevos comprueban relaciones explícitas, exclusión de anexos ajenos, versión/destino/foco, teclado, ancho 320/1280, lectura de valoración histórica, ausencia de escrituras y conservación/separación del control pendiente. No acredita todavía una prueba asistida con relaciones reales del servidor ni lector de pantalla.

Validación asistida pendiente: en `/dashboard/trabajo`, elegir una evaluación ficticia con valoración guardada y medidas/anexos relacionados; abrir Documentos guardados → Consultar valoración y anexos. Localizar «Medidas y respaldos del riesgo residual», desplegar un riesgo y contrastar sus medidas/referencias con el documento guardado. Pulsar Consultar anexo y comprobar referencia/versión/foco. Comprobar texto pendiente conservado al volver al editor, teclado y ventana estrecha. Si falta valoración o vínculos, registrar ese estado sin inventar relaciones ni crear registros solo para comprobar el diseño.

Sin commit/push nuevo, merge ni despliegue. Excluir `frontend/next-env.d.ts` y `outputs/` preexistentes. LIC-UX-013 queda pendiente de aceptación asistida, no cerrado por la prueba automatizada.

## Paso 2 — aceptación asistida y publicación autorizada

El usuario confirmó los recorridos principales y complementarios del alcance mixto y autorizó commit/push. Quedan aceptados: acceso y retorno a la misma evaluación desde RAT; etiquetas coherentes y orden común en comparación; adopción explícita con motivo; revisión independiente de EIPD/infancia; conservación de borradores, antecedentes y alcance guardado; ventana estrecha, cierre/foco; retirada/restauración de aplicabilidad; cambio del RAT posterior a comparar; error de conexión y recuperación; consulta desde otra pestaña con pendientes independientes. Evidencia asistida reportada por el usuario en este chat; no equivale a auditoría completa ni prueba manual con lector de pantalla.

Rama `feature/alcance-mixto-guiado`, base `8d2cc88`. Publicación del Paso 2 autorizada; sin merge ni despliegue. Confirmación y activación EIPD siguen bloqueadas. Se excluyen los cambios preexistentes de `frontend/next-env.d.ts` y `outputs/`. Contrato y límites: [alcance mixto guiado](alcance-mixto-guiado.md). Las notas inferiores sobre validación o autorización pendiente quedan superadas para el alcance aceptado.

## Paso 2 — alcance mixto guiado: implementación local, 30/10/2026

NAV-UX-005 implementado localmente en `feature/alcance-mixto-guiado`; aceptación asistida pendiente. Permite revisar RAT, regresar a la misma evaluación, comparar y adoptar el alcance con motivo y trazabilidad, conservando borradores y antecedentes. Las determinaciones anteriores requieren revisión para el nuevo alcance; EIPD e infancia siguen independientes.

Evidencia: suite aislada EIPD 1.148 aprobadas; ampliación focalizada alcance/anexos 9 aprobadas (con solapamiento); navegador conectado 135 aprobadas con respuestas controladas. Migración `a84f6e2c9103` aplicada en base aislada y desarrollo local verificado. Sin commit/push de este paso, merge ni despliegue; EIPD bloqueada. Contrato, límites y checklist: [alcance mixto guiado](alcance-mixto-guiado.md).

## Paso 1 — anexos y acciones: implementación local, 29/10/2026

## Paso 1 — validación asistida y publicación autorizada, 30/10/2026

El usuario confirmó «recorrido OK» tras el ajuste de Espacio en «Vínculos opcionales con riesgos y medidas» y autorizó commit/push. Quedan aceptados el recorrido de archivo inválido → archivo válido con conservación de campos y la apertura/cierre del bloque con teclado. Las notas anteriores de aceptación/autorización pendiente quedan superadas en este alcance.

Verificación técnica: 42 pruebas Chromium aprobadas en assessment-support y licitud-workspace con respuestas controladas y estilos de la aplicación; tipos y ESLint aprobados. LIC-UX-014 queda resuelto en este alcance. LIC-UX-015 conserva pendientes fuera de los dos desplegables del panel. La validación manual con lector de pantalla continúa pendiente; no se atribuye una subida real nueva de anexo a estas pruebas.

Se publica en `feature/anexos-estado-acciones`. Sin merge ni despliegue; confirmación/activación EIPD bloqueadas. Se excluyen los cambios preexistentes de `frontend/next-env.d.ts` y `outputs/`.

Usuario autoriza continuar Paso 1 tras el cierre 13. Rama `feature/anexos-estado-acciones`, base `205f4c9b92ae700bc99efed1447f44d74624ef58`.

LIC-UX-014 implementado localmente: Guardar anexo se deshabilita ante formato no admitido, archivo vacío o mayor de 2 MiB. El motivo queda una sola vez junto al selector, asociado mediante descripción accesible y aviso; junto a Guardar se explica qué corregir sin duplicar el error. Sustituir o quitar el archivo actualiza el estado y conserva los demás campos y la declaración ficticia. La validación del cliente API y del servidor se mantiene; un rechazo de envío conserva foco/aviso y no anuncia éxito.

LIC-UX-015 parcial y acotado al panel de valoración/anexos: metodología y vínculos opcionales usan el patrón compartido de desplegable reconocible con fondo suave, borde y foco. Se corrigió el ancho mínimo del formulario de anexos tras detectar desborde a 320 px. No se declara una auditoría transversal de todos los accesos.

Validación local: 42 pruebas Chromium aprobadas en assessment-support y licitud-workspace, con respuestas controladas; incluye CSV, vacío, sobredimensionado, corrección, conservación de referencia/descripción/sección/vínculos/declaración, retiro de archivo, rechazo de servidor, teclado y anchos 1280/390/320. Inspección visual de captura a 320 px aprobada. No acredita una nueva prueba contra API real ni lector de pantalla manual. Tipos, ESLint, Prettier y diferencias verificados. Una primera ejecución detectó desborde a 320 px; corregido antes de la ejecución final aprobada.

Pendiente: recorrido asistido en `/dashboard/trabajo` → Preparar → Anexos de respaldo: (1) completar metadatos ficticios y elegir CSV, comprobar único error y Guardar bloqueado; (2) reemplazar por TXT válido y confirmar conservación/habilitación según declaración; (3) quitar selección o probar vacío/mayor de 2 MiB, comprobar motivo; (4) abrir/cerrar vínculos con teclado y revisar ventana estrecha. No guardar un anexo nuevo solo para probar presentación. LIC-UX-014 pendiente aceptación asistida; LIC-UX-015 sigue abierto fuera de este panel.

Sin cambios de API, límites, persistencia ni permisos; EIPD bloqueada. No se ejecuta commit/push de este Paso 1 sin autorización específica. Se preservan `frontend/next-env.d.ts` y `outputs/` preexistentes.

## 13 — cierre y publicación autorizados, 29/10/2026

El usuario autoriza commit y push de la documentación del bloque 13 tras los recorridos asistidos aprobados en el alcance del checklist. Se publican guía de tareas, glosario, ciclo documental y resultados con sus límites. La autorización no acredita lectura completa de las guías ni una nueva ejecución de toda la batería.

Se conservan el backlog funcional y la prueba manual con lector de pantalla pendiente. Sesión real conserva evidencia de 12B. Sin cambios de interfaz, merge ni despliegue. Las notas anteriores de autorización pendiente son antecedentes históricos superados por esta autorización.

## 13 — recorridos asistidos consolidados, 29/10/2026

Rama `feature/navegacion-13-guia-cierre`, base funcional publicada `41c561b`.
Guía, glosario G01–G30, ciclo documental e identidades y checklist único preparados.
Usuario aprueba los recorridos realizados: conservación y retorno EIPD, vista
previa/consulta/guardado, aplicabilidad y disponibilidad, consulta de infancia,
revisión frente a decisión con facultad revocada, copia/previsualización sin
registro y cancelación de reemplazo, paneles/teclado/zoom 200 %, recuperación de
red y ámbitos de módulos con localización del formulario de anexos.

Límites: sesión real conserva aceptación anterior de 12B, sin repetirla en 13;
no se registraron nuevas actuaciones de infancia ni se cargaron anexos en este
cierre. Lector manual pendiente; backlog funcional preservado. La lectura final
de las guías y autorización específica de commit/push de 13 quedan pendientes.
No se modifica interfaz ni contratos en 13. Excluir `frontend/next-env.d.ts` y
`outputs/` preexistentes; sin merge ni despliegue. Las entradas anteriores de
13 pendiente de recorridos describen el avance histórico, superado por esta nota.

## 13 — guía y cierre documental preparados, 29/10/2026

Rama `feature/navegacion-13-guia-cierre`, base publicada y verificada
`41c561b78e7b4d96994d927b86422d7d9efed5d1` (12B).
Se incorporan guía de tareas, glosario G01–G30, mapa de identidades y actualización
del ciclo documental, con checklist único de ocho recorridos y remanentes.
El bloque 13 modifica documentación; no cambia formularios ni contratos.

La validación asistida integral de 13 sigue **No probado**; comenzar con 13-01/13-02.
No repetir guardados por localizar un editor que ya está habilitado. La evidencia
anterior conserva sus límites: 185 pruebas aprobadas y una omitida en regresión
12B, más dos comprobaciones dirigidas del ajuste posterior, sin sumarlas como
escenarios únicos. Sesión real y recuperación aceptadas por el usuario en 12B.
Lector de pantalla manual, formularios completos consentimiento/LIA y circuito
formal EIPD general continúan pendientes. Confirmación/activación EIPD bloqueadas.

Guía: [guia-navegacion-trabajo.md](guia-navegacion-trabajo.md).
Aceptación/remanentes: [cierre-navegacion-checklist.md](cierre-navegacion-checklist.md).
Las notas anteriores de no inicio de 13 o publicación pendiente de 12B son
históricas: 12B ya está publicado en `41c561b`. Este bloque 13 aún no tiene
commit/push autorizado. Excluir `frontend/next-env.d.ts` y `outputs/` preexistentes.
Sin merge, despliegue ni cierre implícito de los pendientes funcionales.

## 12B — cierre y publicación autorizados, 29/10/2026

El usuario autoriza commit y push del bloque 12B validado en
`feature/navegacion-12b-recuperacion`. Se publica la clasificación de errores,
recuperación de consultas/contextos y sesión, corrección del aviso vacío,
pruebas y aceptación asistida. Se conserva la evidencia de comprobaciones ya
aprobadas; no se repite la batería para el cierre documental.
Las menciones anteriores a publicación pendiente son antecedentes históricos.
Excluir `frontend/next-env.d.ts` generado y `outputs/`. Sin inicio de lote 13,
merge ni despliegue. Verificar el commit publicado contra la rama remota.

## 12B — validación asistida completada, 29/10/2026

El usuario confirma recorrido OK de recuperación de aplicabilidad tras desconexión,
del selector de contextos tras restablecer la red y de autenticación real.
La captura de sesión ausente muestra el mensaje específico y el acceso a iniciar
sesión en otra pestaña, conservando `[FICTICIA] Prueba recuperación 12B` en el
formulario original. El usuario confirma que, tras iniciar sesión con la misma
cuenta y reintentar en la pestaña original sin recargar, la consulta se recupera
y el texto pendiente permanece sin guardar. Se completa la aceptación asistida de 12B.

Durante la prueba del selector se corrigió el aviso contradictorio de lista vacía:
no se anuncia ausencia de evaluaciones cuando falla la consulta. Dos pruebas
dirigidas adicionales aprobadas después del ajuste; la regresión previa obtuvo
185 aprobadas y una captura visual opcional omitida. Controles estáticos aprobados.
Las menciones anteriores a autenticación real o validación asistida pendientes
son antecedentes históricos. La prueba manual con lector de pantalla sigue pendiente.

Implementación y validación de 12B completadas; pendiente commit y push, sin
autorización nueva para publicarlos. No se inicia lote 13, merge ni despliegue.
Excluir `frontend/next-env.d.ts` generado y `outputs/` de una eventual publicación.

## 12B — recuperación de consultas y sesión, 29/10/2026

Rama `feature/navegacion-12b-recuperacion`, base publicada `ff85ec7`.
Implementación terminada; validación asistida pendiente. Sin commit ni push de 12B.
Las entradas anteriores «Sin inicio de 12B» describen el cierre histórico de 12A.

Se confirmó que el acceso compartido de licitud confundía cualquier error del
proveedor de sesión con una sesión expirada. Ahora distingue sesión ausente o
respuesta 401, fallo de conexión, servicio de acceso no disponible y otros errores
HTTP, incluidos 403 y 503. Un error no habilita el editor condicionado.
La recuperación se ofrece en las consultas de aplicabilidad, apertura de destinos
y selector de contexto. El reintento de apertura vuelve a consultar aplicabilidad.
El selector conserva su selección y permite reintentar su lectura sin aplicar contexto.

Solo cuando falta una sesión válida se ofrece «Iniciar sesión en otra pestaña».
La ayuda pide conservar la pestaña original y regresar a reintentar: la nueva
pestaña no recupera sus notas sin guardar. Consultar y reintentar no guardan datos,
no cambian permisos ni confirman o activan EIPD. Los borradores siguen siendo
memoria de la pestaña; recargar puede perderlos.

Verificación dirigida: ocho escenarios automatizados aprobados, con ausencia de
sesión, fallo de red, fallo del proveedor y HTTP 401/403/503; incluye recuperación
del selector de contexto. Comprueban conservación de notas, ausencia de escrituras
HTTP y de mensajes falsos de guardado. TypeScript, ESLint y formato aprobados.
Regresión final: 185 pruebas aprobadas y una omitida (captura visual opcional),
en navegación conectada, maqueta y espacio de licitud.
Inspección visual de recuperación en ventana de 390 px sin desbordamiento horizontal.
La restauración de sesión fue simulada: queda pendiente comprobar conjuntamente
el proveedor real tras iniciar sesión. No se ejecutó un inicio de sesión real ni
se almacenaron o imprimieron credenciales. Lector de pantalla manual sigue pendiente.

### Recorrido asistido para reanudar 12B

1. En `/dashboard/trabajo`, abrir Bases de licitud → Determinar aplicabilidad.
2. Añadir `[FICTICIA] Prueba recuperación 12B` al fundamento, sin guardar.
3. En Red del navegador seleccionar Offline; no recargar la página.
4. Pulsar Consultar última determinación guardada. Debe explicar un fallo de conexión,
   conservar el texto y no indicar sesión expirada ni guardado correcto.
5. Restablecer No throttling y repetir la consulta: debe recuperar la lectura y
   conservar el fundamento sin guardarlo.
6. Después validar por separado sesión ausente/401 y recuperación tras autenticación,
   conservando la pestaña original; registrar el resultado real, sin confundirlo
   con las pruebas simuladas. Comprobar también el reintento del selector de contexto.

Excluir `frontend/next-env.d.ts` generado y `outputs/` de una eventual publicación.
No se inicia lote 13, merge ni despliegue.

## 12A — cierre y publicación autorizados, 29/10/2026

El usuario autoriza commit y push del bloque 12A validado, en
`feature/navegacion-12a-recorridos`. Se incluyen las correcciones de progreso,
avisos locales e historial, sus pruebas y la aceptación asistida registrada.
Se conserva la evidencia de pruebas existente; no se repite la batería por este
cierre documental. Excluir `frontend/next-env.d.ts` generado y `outputs/`.
Sin inicio de 12B, merge ni despliegue. Las notas anteriores de publicación
pendiente son antecedentes; el resultado del push se verifica contra la rama remota.

## 12A — validación asistida completada, 29/10/2026

El usuario confirma recorrido OK del avance del autodiagnóstico, los avisos locales
de Próximamente y el retorno mediante Atrás/Adelante entre pasos EIPD, conservando
la nota sin guardar al volver a Describir riesgos. Se completa la validación asistida
del bloque 12A; se conserva la evidencia automatizada registrada en la entrada anterior.

Aclaración comprobada durante el recorrido: N/A es una respuesta válida y aumenta
el avance. Siguiente permanece deshabilitado mientras queden preguntas pendientes
en la sección; para visitar otra sección sin completarla se utiliza Cuestionario.
No se atribuye el bloqueo a N/A ni se cambia esta regla de navegación.

Implementación y validación de 12A completadas, pendiente de commit y push.
Sin inicio de 12B, merge ni despliegue. La comprobación manual con lector de pantalla
continúa pendiente. Excluir `frontend/next-env.d.ts` generado y `outputs/`.
Las menciones anteriores a validación asistida pendiente son antecedentes históricos.

## 12A — implementación y pruebas automáticas, 29/10/2026

Rama `feature/navegacion-12a-recorridos`, base publicada `22f8c74`.
Se corrigieron dos fallos reproducidos: respuestas ajenas al catálogo o con opciones
inválidas podían incrementar el avance; Atrás/Adelante disparaba dos consultas del
mismo tratamiento al recibir popstate y hashchange para un destino.
El avance cuenta solo respuestas válidas del catálogo activo, incluidas N/A;
visitar secciones no aumenta el avance ni demuestra guardado o cumplimiento.
Se conserva el historial por pasos y los borradores. Cambiar pasos EIPD no consulta
ni escribe; restaurar un destino realiza una validación por contexto.
Los avisos de Próximamente se muestran junto al control o tarjeta activados.
En el menú reducido a iconos el aviso dispone de ancho propio para ser legible.
Describir riesgos y Valorar riesgos se conservan: corresponden a tareas y campos distintos.

Evidencia: 152 pruebas de regresión aprobadas y una captura opcional omitida;
siete casos dirigidos 12A aprobados, incluidos los diez apartados y las 50 preguntas
del catálogo JSON de referencia del repositorio, mediante respuestas simuladas.
Esto no acredita el contenido de la base de datos de la sesión del usuario.
TypeScript, ESLint, formato y diff comprobados. Capturas revisadas a 390 y 865 px;
los casos automatizados también cubren 1280 px. Sin cambios de API, puntuación,
permisos ni habilitación de confirmación/activación EIPD.

Pendiente validación asistida: avance sin responder y con N/A; aviso local de
Próximamente en escritorio/ventana estrecha; Atrás/Adelante conservando notas.
No se declara cerrado 12A. Sin commit/push de este bloque ni inicio de 12B.
Excluir `frontend/next-env.d.ts` generado y `outputs/`. La prueba manual con lector
de pantalla sigue pendiente. Las entradas anteriores son antecedentes históricos.

## 11B — cierre y publicación autorizados, 29/10/2026

El usuario autoriza commit y push del bloque 11B y de la corrección RAT pendiente.
RAT quedó separado en `a25d20f91c06b00bb897dd33d60f1257adfa6b07`, rama
`fix/rat-aviso-guardado`. 11B se publica desde
`feature/navegacion-11b-seleccion-creacion`, que incluye ese commit como antecedente.
Recorrido asistido completado en escritorio y ventana estrecha; 141 pruebas automáticas,
TypeScript, ESLint, Prettier y diff aprobados. No se repite la batería por este cierre
documental. Las notas inferiores de publicación pendiente son antecedentes.
Sin inicio de 12A, merge ni despliegue. El lector de pantalla manual continúa pendiente.
Se excluyen `frontend/next-env.d.ts` generado y `outputs/`.

## Corrección RAT — publicación autorizada, 29/10/2026

El usuario autoriza commit y push de la corrección pendiente del aviso RAT. Se publica
por separado de 11B en `fix/rat-aviso-guardado`. Recorrido asistido confirmado OK;
TypeScript, ESLint, formato y diff aprobados. Sin cambios de guardado, API ni permisos.
Las menciones anteriores a autorización pendiente son antecedentes.

## 11B — validación asistida completada, 29/10/2026

El usuario confirma «recorrido OK» también en ventana estrecha: Cancelar creación y
Volver a preparar evaluación se leen y pueden activarse; se conservan el fundamento
y el contexto al cancelar y retomar la preparación, sin recargar ni crear otro borrador.
Con las comprobaciones anteriores, queda completado el recorrido asistido de 11B.
Se mantiene la evidencia automatizada de 141 pruebas aprobadas, TypeScript, ESLint,
Prettier y revisión del diff. No se afirma validación con lector de pantalla ni creación
real de una evaluación en estas pruebas asistidas.

Bloque 11B validado, pendiente de commit/push. Sin inicio de 12A. La corrección del
aviso RAT validada se mantiene como cambio separado pendiente de publicación.
Las entradas anteriores sobre validación pendiente son antecedentes. Excluir
`frontend/next-env.d.ts` generado y `outputs/`.

## 11B — selección y cancelación validadas por el usuario, 29/10/2026

El usuario confirma «recorrido OK» al distinguir el contexto de «Trabajando en…»
del formulario de creación, comprobar el tratamiento propuesto y la elección explícita
de finalidad/categorías/titulares. Confirma que Cancelar creación y Volver a preparar
conservan el fundamento de prueba y el contexto del programa con menores. La captura
del selector muestra «Elegir trabajo existente» y que aplicar contexto no crea una
evaluación; tras cancelar ese panel, el usuario confirma conservación del fundamento
y del contexto. Estas comprobaciones no registraron una evaluación nueva.

Pendiente: recorrido asistido equivalente en ventana estrecha. Se mantiene la evidencia
automatizada de 141 pruebas aprobadas y comprobaciones estáticas anteriores. Sin
commit/push de 11B ni inicio de 12A. La corrección RAT permanece como cambio separado.

## 11B — selección y creación diferenciadas; validación asistida pendiente, 29/10/2026

Rama `feature/navegacion-11b-seleccion-creacion`, base publicada 11A
`022d15c35e1a4028c9487108dedc860e0f9ee099`. El selector explica que abre trabajo
existente. Evaluaciones y creación de borrador distingue «Trabajando en…» del
tratamiento para crear un registro nuevo. Solo se propone el ID del tratamiento si
figura en el inventario autorizado; no se copian finalidad ni alcance de una evaluación,
pues pueden conservar un alcance anterior al RAT actual. Se comprueba la identidad
del tratamiento consultado. Cancelar creación oculta la preparación conservando sus
campos durante esta visita; volver a preparar los recupera. Cancelar no escribe ni cambia
el contexto. Crear conserva su acción explícita y explica dónde abrir el resultado.

Verificación: TypeScript, ESLint y Prettier aprobados. 141 pruebas aprobadas: 118 de
navegación conectada y 23 del workspace, incluidas dos nuevas sobre precarga por ID
autorizado y cancelación sin escritura con conservación de campos. La batería cubre
permisos, conflictos y pendientes entre contextos. Falta validación asistida del usuario;
no se certifica lector de pantalla. Sin cambios de API, permisos ni metodología;
confirmación y activación EIPD bloqueadas. Sin commit/push de 11B ni inicio de 12A.

La corrección RAT validada permanece en el árbol de trabajo como cambio separado,
pendiente de publicación; las entradas anteriores que indican «Sin inicio de 11B» son
antecedentes. Excluir `frontend/next-env.d.ts` generado y `outputs/`.

## Corrección RAT — recorrido asistido confirmado OK, 29/10/2026

El usuario confirma «recorrido OK» tras probar la reubicación de «Cambios guardados»
encima de «Guardar cambios» en Información general del RAT y el retiro del aviso al
volver a editar. Se conserva la evidencia estática registrada anteriormente (formato,
ESLint, TypeScript y diff). Rama `fix/rat-aviso-guardado`; corrección validada,
pendiente de commit y autorización de push. Sin inicio de 11B. Las notas anteriores
de validación pendiente son antecedentes.

## Corrección RAT — confirmación junto a Guardar cambios, 29/10/2026

Observación del usuario posterior al cierre de 11A: Información general del RAT mostraba
«Cambios guardados» antes del formulario, lejos de su acción. En
`fix/rat-aviso-guardado`, base publicada `022d15c35e1a4028c9487108dedc860e0f9ee099`,
se mueve el aviso inmediatamente encima del botón, dentro del bloque de Información
general. Se añade role=status. Se conserva el retiro del aviso al editar mediante update;
no se cambia guardado, permisos ni API. TypeScript, ESLint y formato aprobados;
diff revisado. Validación visual asistida pendiente: guardar una modificación ficticia,
comprobar proximidad y volver a editar para retirar la confirmación. No se crean pruebas
que reproduzcan este cambio de presentación. Sin commit/push de esta corrección ni
inicio de 11B. Excluir next-env.d.ts generado y outputs/.

## 11A — validación asistida completada y publicación autorizada, 29/10/2026

Usuario confirma diferencias entre referencia, nombre de edición y versión, vista previa
con ediciones pendientes y conservación del texto al navegar. Confirma recorrido final
de valoración, fundamentos y lectura en ventana estrecha. La captura actualizada muestra
las ayudas de horizonte temporal y antecedentes de frecuencia/exposición; la captura
anterior no mostraba esas ayudas y no se atribuye a ella su validación.

11A listo para commit/push expresamente autorizado por el usuario. Rama
`feature/navegacion-11a-ayudas`, base 10B `741f0423bd37db46cec1912e47a1a13ed68ac22b`.
Se conserva la evidencia automatizada anterior: 33 casos de soporte/editor de infancia y
21 del workspace aprobados tras el ajuste de proximidad del aviso; TypeScript, ESLint y
Prettier aprobados. Esta actualización es documental y no requiere repetir la batería.
Sin certificación con lector de pantalla (7B pendiente), cambios de servidor, merge,
despliegue ni inicio de 11B. Excluir `frontend/next-env.d.ts` generado y `outputs/`.
Las menciones inferiores a validación o autorización pendiente son antecedentes.

## 11A — ayudas localizadas implementadas; validación asistida pendiente, 29/10/2026

Rama `feature/navegacion-11a-ayudas`, base publicada 10B
`741f0423bd37db46cec1912e47a1a13ed68ac22b`. Se incorporan ayudas breves junto a
finalidad, operaciones, contexto, tecnologías, códigos del alcance y descripción/análisis
de riesgos; referencia manual y nombre de edición se distinguen de identidad/secuencia
del servidor. Valoración explica horizonte temporal, fundamentos y riesgo previo a
controles; sus ayudas se asocian mediante aria-describedby. Vista previa declara si
incluye ediciones pendientes y que no escribe. Guardar explica su objeto; el aviso
permanece junto a la acción y se retira al editar. Sin cambios a validaciones, contratos,
metodología ni permisos; confirmación/activación EIPD bloqueadas.

Pruebas: 33 escenarios de valoración/anexos y editor de infancia aprobados; tras corregir
la distancia entre ayuda y botón en móvil, los 21 escenarios del workspace aprobados.
Dos casos nuevos comprueban ayudas accesibles, vista previa sin escritura y retiro del
éxito al editar. TypeScript, ESLint y Prettier aprobados. No equivale a prueba con lector
de pantalla ni a validación asistida del usuario; lector manual de 7B pendiente.
Sin commit/push de 11A ni inicio de 11B. Excluir `frontend/next-env.d.ts` generado y `outputs/`.

## Publicación autorizada de 10B — 28/10/2026

Usuario solicita commit y autoriza push de feature/navegacion-10b-historial,
base 10A publicada e3dd155c4a454801efc2c36245afe4cd0b225d43. Incluye accesos internos,
identidad e historial por versión, origen de copia temporal, estilos de consultas y
preparación solicitados por el usuario, pruebas y guion asistido con límites documentados.
174 escenarios Chromium previos y ejecuciones dirigidas posteriores aprobadas según el
registro detallado; checks estáticos y capturas revisados. La última actualización es
documental: no se repite batería ni se atribuye CI remota. Excluir next-env.d.ts generado
y outputs/. Verificar identidad remota tras push. Sin merge, despliegue ni inicio de 11A.
Lector manual de 7B pendiente. Menciones anteriores a autorización pendiente son antecedentes.

## 10B — guion asistido completado, 28/10/2026

Usuario confirma recorrido final con teclado/ventana estrecha, sumado a revisión,
versiones, decisiones y estilos aceptados. Copia manual observada con protección de
preparación existente; origen de copia nueva y escenarios excepcionales mantienen
cobertura automatizada, sin atribuir prueba manual. Ver límites y evidencia en
navegacion-servidor.md. 10B listo para commit/push cuando se autorice; sin publicación
ni inicio de 11A. Lector manual de 7B pendiente. Entradas inferiores son antecedentes.

## 10B — preparar copia destacado, 28/10/2026

Usuario confirma recorrido y muestra confirmación para conservar/reemplazar preparación
existente. No se atribuye copia nueva ni aviso de origen visto en esa captura.
Preparar nueva versión a partir de esta recibe estilo azul suave aprobado; cuatro
pruebas dirigidas y checks estáticos correctos. Pendiente validación visual y recorrido
estrecho/teclado. Sin commit/push de 10B ni inicio de 11A; lector manual de 7B pendiente.
Ver navegacion-servidor.md. Entradas inferiores son antecedentes.

## 10B — decisiones e historial confirmados, 28/10/2026

Usuario confirma recorrido de decisión, historial y retorno. Capturas identifican versión
1 SIMULADA-PILOTO-INFANCIA-RES-001, sin decisiones registradas y facultad otorgada/revocada
en historial. Eventos de facultades no se presentan como decisiones del documento.
Pendiente copia temporal/origen y teclado/ventana estrecha. Sin commit/push de 10B
ni inicio de 11A; lector manual de 7B pendiente. Ver navegacion-servidor.md.
Entradas inferiores son antecedentes.

## 10B — diseño ampliado aceptado, 28/10/2026

Usuario confirma «OK nuevo diseño» de los accesos de consulta y actualización.
Recorrido de revisión y alternancia de versiones ya confirmados. Pendiente decisiones,
origen de preparación y teclado/ventana estrecha. Sin commit/push de 10B ni inicio de 11A.
Lector manual de 7B pendiente. Ver navegacion-servidor.md; entradas inferiores son antecedentes.

## 10B — versiones confirmadas y estilo de consultas ampliado, 28/10/2026

Usuario confirma alternancia de versiones y retorno. Solicita destacar consulta de
versiones, actualización de historial, valoración/anexos y equivalentes. Aplicado estilo
azul suave con borde, foco y estados deshabilitados; desplegables conservan marcador.
Cuatro pruebas dirigidas más 52 de componentes afectados aprobadas en ejecuciones
separadas; checks estáticos y capturas 320/1280 correctos. Pendiente validación visual
ampliada y restantes recorridos de 10B. Sin commit/push ni inicio de 11A.
Lector manual de 7B pendiente. Ver navegacion-servidor.md; entradas inferiores son antecedentes.

## 10B — diseño de accesos aceptado, 28/10/2026

Usuario confirma «Ok el nuevo diseño». Ajuste visual aceptado; primer recorrido de
revisión/historial y retorno ya confirmado. Pendiente alternar versiones y restantes
recorridos asistidos. Sin commit/push de 10B ni inicio de 11A. Lector manual de 7B pendiente.
Ver evidencia en navegacion-servidor.md. Entradas inferiores son antecedentes.

## 10B — primer recorrido OK y mejora visual aplicada, 28/10/2026

Usuario confirma acceso a revisión/historial y retorno; pide distinguir los botones.
Se destacan seis accesos internos con fondo azul suave, texto oscuro, borde y foco.
Cuatro pruebas dirigidas posteriores y checks estáticos aprobados; capturas 320/1280
inspeccionadas. Pendiente confirmación visual y restantes recorridos asistidos.
Sin commit/push de 10B ni inicio de 11A. Ver detalle en navegacion-servidor.md.
Lector manual de 7B pendiente. Entradas inferiores son antecedentes.

## Bloque 10B implementado localmente — 28/10/2026

Rama feature/navegacion-10b-historial, base 10A publicada e3dd155. Accesos internos
con foco bajo cabecera a revisión, decisiones e historial; número/referencia/fecha
y conceptos de cada antecedente. Origen de copia temporal explícito; selección,
formularios y contratos existentes conservados. Sin rutas nuevas ni habilitación EIPD.
174 escenarios Chromium aprobados; ajuste final de identidad validado con 18 dirigidos
y un integrado de tres anchos. Tipos/lint/formato y capturas 320/1280 aprobados.
Guion asistido pendiente en docs/project/navegacion-servidor.md. Sin commit/push
autorizado de 10B ni inicio de 11A. Lector manual de 7B pendiente. Excluir next-env.d.ts
generado y outputs/. Entradas inferiores son antecedentes.

## Publicación autorizada de 10A — 28/10/2026

Usuario solicita commit y autoriza push de feature/navegacion-10a-capacidades,
base 1429f1d. Incluye resumen de acciones y requisitos por documento, sus pruebas
y el guion asistido completado documentado. Evidencia previa: 223 escenarios Chromium,
17 dirigidos tras precisar facultad, dos de capturas y checks estáticos aprobados.
No se repiten pruebas por las últimas entradas documentales ni se atribuye CI remota.
Excluir frontend/next-env.d.ts generado y outputs/. Verificar identidad remota tras push.
Sin merge, despliegue ni inicio de 10B. Lector manual de 7B pendiente.
Las menciones anteriores a autorización pendiente son antecedentes.

## 10A — guion asistido completado, 28/10/2026

Usuario confirma «recorrido OK» al repetir con nota ficticia nueva el retorno desde
Documentos guardados al borrador EIPD tras haber recargado antes. No se recuperaron
los pendientes anteriores: se comprobó conservación durante la nueva navegación.
Consulta de EIPD general guardada también comprobada en otra evaluación.
Guion asistido acordado completado; escenarios excepcionales mantienen evidencia
automatizada y lector manual de 7B pendiente. Listo para commit/push al autorizarse;
sin publicación de 10A ni inicio de 10B. Entradas inferiores son antecedentes.

## 10A — consulta de EIPD general existente comprobada, 28/10/2026

Captura de otra evaluación muestra EIPD PRUEBA-EIPD-LECTURA-20261010, edición PRUEBA-2,
y las capacidades de consulta esperadas. Se cubre el caso antes pendiente por ausencia
de documento. Ver evidencia y límites en navegacion-servidor.md. Falta confirmar el
retorno a la nota pendiente del borrador EIPD original; preparación de infancia ya comprobada.
Sin commit/push de 10A ni inicio de 10B. Lector manual de 7B pendiente.
Entradas inferiores son antecedentes.

## 10A — recorridos asistidos disponibles comprobados, 28/10/2026

Capturas muestran capacidades de EIPD general, versión histórica de infancia,
facultad revocada, requisitos de preparación y conservación del nombre de edición
al volver en ventana estrecha. Ver registro detallado en navegacion-servidor.md.
Pendiente consulta asistida de EIPD general guardada: no existe en el contexto probado;
no crear un documento solo para comprobar el rótulo. Cobertura automatizada previa
conservada. Sin declaración de aceptación integral, commit/push de 10A ni inicio de 10B.
Lector manual de 7B pendiente. Entradas inferiores son antecedentes.

## Bloque 10A — acciones y requisitos por documento, 28/10/2026

Implementado localmente en `feature/navegacion-10a-capacidades`, base 9B publicada
`1429f1d4bc311a707cf48a5b3a6601b4b2842748`. Resume capacidades del borrador EIPD
general, consulta guardada, versión histórica de infancia, preparación temporal y
decisión organizacional. Los requisitos reflejan los controles y contratos existentes;
facultad explícita separada del rol administrador. Datos sin consultar/error no se
presentan como permisos comprobados. Material histórico cambiado conserva consulta
y no implica invalidez general. Sin ampliar revisión favorable, confirmación o activación.
223 escenarios Chromium con fixtures aprobados; ajuste final de facultad validado
con 17 escenarios dirigidos, tipos/lint/formato y capturas 320/1280 inspeccionadas.
Pendiente validación asistida de 10A; sin commit/push autorizado ni inicio de 10B.
Lector manual de 7B pendiente. Entradas inferiores son antecedentes.
Ver el checklist y evidencia de 10A en `docs/project/navegacion-servidor.md`.
Excluir `frontend/next-env.d.ts` generado y `outputs/`.

## Publicación autorizada de 9B — 28/10/2026

Usuario solicita commit y autoriza push de `feature/navegacion-9b-destinos`, base
`650c766`. Incluye destinos validados desde Pendientes, confirmación del cambio de
contexto, consulta de disponibilidad y conservación de borradores, pruebas y aceptación
asistida acordada. 200 escenarios Chromium con fixtures y checks estáticos aprobados;
los últimos cambios documentan los recorridos y esta autorización. No atribuir nueva
CI remota ni integración backend real. Sin merge/despliegue, lote 10 no iniciado y lector
manual de 7B pendiente. Excluir `frontend/next-env.d.ts` generado y `outputs/`.
Las menciones anteriores de autorización pendiente son antecedentes. Verificar identidad
remota después del push.

## 9B — recorridos asistidos acordados completados, 28/10/2026

Usuario confirma «recorrido OK» al solicitar recarga con cambios pendientes y cancelarla:
se conservan las dos unidades y la nota EIPD. Se completa el guion asistido acordado,
sumado al retorno a formularios, cambio de contexto con cancelación/confirmación y
panel estrecho con cierre y foco ya confirmados. Los casos adicionales de acceso
condicionado, preparación temporal y errores mantienen cobertura automatizada;
no se atribuyen como ejecución asistida del usuario. 200 escenarios Chromium con
fixtures y comprobaciones estáticas previamente aprobados. Sin nueva ejecución de
pruebas por este registro documental, CI remota ni certificación de accesibilidad.
9B listo para commit/push cuando el usuario lo autorice; todavía sin publicación.
Lote 10 no iniciado; lector manual de 7B pendiente. Las entradas anteriores de
validación pendiente son antecedentes.

## 9B — tres recorridos asistidos confirmados, 28/10/2026

Usuario confirma retorno desde Pendientes a cada formulario con texto conservado,
cancelación/confirmación entre trabajadores y clientes, y lectura/cierre/foco del panel
estrecho mediante Escape y fondo exterior. Ver el registro en navegacion-servidor.md.
Pendiente comprobar advertencia de salida/recarga y cancelarla conservando borradores.
200 escenarios automatizados previamente aprobados. Sin commit/push nuevo autorizado
ni inicio de lote 10. Lector manual de 7B pendiente. Entradas inferiores son antecedentes.

## Bloque 9B — destinos de pendientes, 28/10/2026

Implementado localmente en `feature/navegacion-9b-destinos`, sobre 9A publicado
`650c766a28912f37120a22d7c2c47913e21cdd58`. Ver pendientes permite ir al formulario
con su contexto validado; anticipa y permite cancelar el cambio de contexto.
La disponibilidad condicionada se vuelve a consultar antes de mostrar el editor;
una reubicación conserva el borrador y la preparación temporal. Cambiar contexto
explica el destino y conserva pendientes de la visita, sin guardar ni sincronizar pestañas.
[Alcance y checklist asistido](navegacion-servidor.md#bloque-9b--destinos-de-pendientes-28102026).
200 escenarios Chromium con fixtures y tipos/lint aprobados; confirmación visual inspeccionada.
Pendiente validación conjunta de 9B; sin commit/push autorizado, merge ni despliegue.
Lote 10 no iniciado. Lector manual de 7B pendiente. Las entradas inferiores son antecedentes.
Excluir `frontend/next-env.d.ts` generado y `outputs/`.


## 9A — recorridos asistidos acordados completados, 28/10/2026

Usuario confirma recuperación tras Offline con dos pendientes conservados y sin falso
guardado; capturas distinguen error de conexión de consulta completada. Se suma al
conteo/contexto, guardado parcial y panel estrecho ya confirmados.
[Resultado y límites](navegacion-servidor.md#9a--recuperación-confirmada-y-recorridos-acordados-completados-28102026).
190 escenarios automatizados aprobados en el alcance documentado. Listo para commit/push
cuando se autorice; sin publicación de 9A ni inicio de 9B. Lector manual de 7B pendiente.
Las entradas inferiores de aceptación pendiente son antecedentes.


## 9A implementado localmente — 28/10/2026

Rama `feature/navegacion-9a-pendientes`, base 8B `a1c93c1`. Ver pendientes (N)
identifica formularios y preparación temporal con contexto; siete pasos EIPD cuentan
una sola unidad. Estados UI distinguen lectura y escritura; guardado parcial y error
conservan los demás pendientes. Sin autosave/almacenamiento nuevo, navegación de 9B,
cambios API ni habilitación EIPD. 190 Chromium con fixtures y checks estáticos aprobados.
[Alcance, evidencia y checklist asistido](navegacion-servidor.md#bloque-9a--pendientes-identificables-28102026).
Pendiente aceptación asistida; sin commit/push autorizado de 9A, merge o despliegue.
Lector manual de 7B pendiente. Excluir next-env.d.ts generado y outputs/.
Las entradas inferiores describen antecedentes; lote 9 ahora sí está iniciado.

## Bloque vigente — valoración de riesgos y anexos

Método interno CUMPLEIA-CUALITATIVA-1: daño a titulares, probabilidad/gravedad,
inherente, mitigación cualitativa y residual previsto/actual con evidencias.
Historial independiente; anexos ficticios versionados PDF/TXT; RLS y descarga
comprobada. Revisión unificada RAT/licitud-LIA/EIPD, infancia según alcance y
consulta de autoridad condicional. Migración e67a4b829c10 aplicada localmente,
38 tablas previas con conteos/checksums conservados. Validación dirigida e
integrada aprobada; CI nueva por HEAD. [Contrato y evidencia](m3-t1-riesgos-anexos.md).
Pendiente revisión asistida ampliada y contratos de adopción/revisión formal.
EIPD/datos reales bloqueados; sin merge/despliegue.

## Cierre vigente 18/10 — recorrido manual ficticio de Bases de licitud

Recorrido asistido completado en frontend con sesion del usuario: clientes,
trabajadores e infancia, ediciones/reapertura y dossier. Infancia conserva dos
resoluciones y revisiones negativas; decision documental requiere_cambios de
resolucion 2 persiste tras recarga. Grant revision 1, revocacion revision 2,
selector de nueva decision bloqueado; exportacion con un evento conservado y
faculty_current=false. EIPD/datos reales bloqueados, expediente borrador.
Permiso temporal de escritura local deshabilitado y override privado retirado.
CI de base funcional 33039d3 success (39040075836); Handoff aprobado.
Sin pruebas pendientes de este recorrido ficticio; hallazgos de UX/validacion
registrados en backlog. No acredita operacion real ni validacion juridica.
[Registro y limites](m3-t1-recorrido-frontend.md#cierre-de-prueba-manual-asistida--18102026).
Sin cambios funcionales, migraciones, merge ni despliegue en este cierre.

## Bloque vigente 16/10 — piloto ficticio con historial poblado

Recorrido local fijo aprobado: RAT/licitud-LIA en borrador para clientes y
trabajadores, infancia con dos resoluciones, dos revisiones negativas, dos
eventos documentales y grant/revocacion (ocho registros). Acta V2 marcada,
revision juridica pendiente, datos reales/EIPD bloqueados. Restauracion PostgreSQL
real de 39 tablas: conteos/checksums/politicas coinciden, lectura API como app_user,
aislamiento entre organizaciones y restricciones conservadas; origen intacto,
copia retirada y fixtures limpiadas. No cambia producto, migraciones ni entorno.
41 pruebas enfocadas aprobadas y ensayo poblado local aprobado. CI previa 8a8903f
success; CI nueva se verifica por HEAD. [Contrato y limites](m3-t1-piloto-preparacion.md#piloto-poblado--recorrido-local-reproducible).
Pendiente: organizacion/evidencia autenticas, revision humana y validacion
operativa externa (backup cifrado, restauracion fuera del servidor, RPO/RTO).

## Estado operativo M3-T1 — sucesores EIPD con infancia

Rama: `feature/m3-t1-licitud-persistencia`. Base funcional publicada: `1b158cb`; formato: `507aa74`.
CI de `507aa74` aprobada: 4451 backend, 1 omitida, 76 frontend y 1 integrada.

- API `/licitud/treatments/{treatment_id}/assessments/{assessment_id}/eipd-child/v4`:
  crear/listar/leer resoluciones y revisiones negativas; consultar politica.
  Resoluciones numeradas bajo lock de serie, con documento y contexto V4 completos.
  Tablas separadas, sin reserializar resoluciones ni eventos V1-V3.
- Revisiones `requiere_cambios` / `no_continuar` asociadas a la resolucion exacta,
  hashes del contexto/infancia y politica seleccionada. Material cambiado, retirado,
  RAT obsoleto o asociacion infancia no vigente impiden escribir una revision.
  Leer un evento historico no acredita vigencia ni habilita acciones.
- Politica infancia V1 tecnica y negativa: fuentes/aceptacion pendientes,
  activacion deshabilitada y seleccion global explicita sin fallback. Escrituras
  solo en desarrollo/pruebas, con declaracion obligatoria `data_kind=ficticios`;
  esta declaracion no verifica por si misma que el contenido sea ficticio.
- Migracion `b84e9f1a5c32` aplicada a base aislada y desarrollo local; cinco
  historiales previos conservan checksum. RLS desde origen, actor/rol/suscripcion,
  FK de material exacto, UPDATE/DELETE/TRUNCATE denegados a app_user y trigger de
  inmutabilidad. Downgrade rechaza historial no vacio.
- Validacion local: 105 pruebas enfocadas, lint/formato backend y recorrido
  Chromium/API/PostgreSQL real con sucesor V4 y rechazo de decision positiva.
  Estado de publicacion y CI completa se verifica contra Git/Actions.

Revision H1-H4 (15/10): migracion append-only `c95f0a2b6d43` cambia ambas FK
sucesoras a RESTRICT; elimina la perdida indirecta por cascada. Prueba SQL como
app_user antes fallaba y ahora pasa; tambien se bloquea borrar una resolucion
con revisiones y downgrade inseguro con historial. Aplicada en base aislada y
local de desarrollo, siete historiales con checksum intacto. 78 pruebas enfocadas
y recorrido Chromium/API/DB aprobados; CI final se verifica contra Git/Actions.

Escrituras de infancia requieren ademas `EIPD_CHILD_TEST_WRITES_ENABLED=true`
y entorno development/test; valor por defecto y ejemplo false. El ejecutor
habilita solo su proceso de pruebas en la base aislada fija. No editar `.env`
operativo ni inferir habilitacion por no definir ENVIRONMENT. Esta autorizacion
tecnica no habilita EIPD ni acepta datos reales. Panel: MVP en desarrollo.

Interfaz sucesora (16/10): editor completo del contrato documental V1: descripcion
del tratamiento, alcance, necesidad/proporcionalidad/minimizacion, declaraciones
con fundamento, riesgos, medidas y sus referencias, riesgo residual, fuentes,
consulta a la autoridad y evidencias en cada nivel. Se admiten faltantes; tener
campos completos no acredita validez ni completitud juridica. Identificar una
fuente en el documento no la verifica ni acepta la politica.
Puede copiarse una resolucion historica para preparar un sucesor: guardar crea
otra version vinculada al ultimo material infancia guardado, sin actualizar el
original. El historial muestra el contenido completo del documento seleccionado.
Cliente valida forma editable recursivamente, excluye metadata y comprueba que
la respuesta conserve los campos enviados. Solo datos ficticios y decisiones
negativas; permiso/material/politica siguen revalidandose en servidor.
Validacion local de este bloque: 30 pruebas UI/cliente (11 nuevas), tipos/lint y
formato; recorrido Chromium/API/PostgreSQL aislado aprobado, incluido contraste
de campos, tipos y enums del editor con Pydantic real. Sin migraciones ni cambios
de habilitacion operativa. CI del nuevo commit se consulta tras publicar.

Revision juridica/MVP: [modelo corregido V2](m3-t1-politica-juridica-mvp-v2.md),
consulta oficial 16/10, copia DO/checksum y registro estructurado pendientes de
revision humana. No se declaran fuentes globalmente verificadas ni politica
aceptada. Gates G1-G7 propuestos, datos reales y activacion separados.
Responsabilidad resuelta por el usuario: organizacion responsable mediante persona
facultada. No hay bloqueo por exigir revisor externo/acta real para desarrollo.
Aceptacion tenant implementada para resoluciones sucesoras EIPD con infancia,
separada del control global; acta real y suficiencia de fuentes siguen pendientes
para la salida a MVP. Ver [contrato operativo](m3-t1-aceptacion-organizacion.md).
Runtime y politica infancia V1 intactos.

Aceptacion por organizacion (16/10): facultad explicita, tres decisiones documentales,
version/hash exactos, revocacion e historial inmutable con RLS. 65 backend enfocadas,
41 UI/cliente y una integrada real aprobadas. Migracion d16a3b7c8e52 en base aislada
y desarrollo local; nueve tablas previas con conteo/checksum intacto, nuevas vacias
en desarrollo. Opt-in operativo sigue false; EIPD bloqueada.

Expediente MVP documental (16/10): alcance confirmado por usuario e implementado
como consulta/descarga de RAT asociado, evaluacion de licitud/LIA y EIPD existente.
Versiones y hashes, fuentes oficiales consultadas con checksum DO, eventos exactos
EIPD y gates orientativos. Sin acta real/cierre juridico ni liberacion; G1 definido,
G2-G5 pendientes, G6/G7 bloqueados. Sin migracion/cambio de politica u opt-in.
78 backend dirigidas, ocho nuevas UI y una integrada real aprobadas.
[Contrato y recorrido](m3-t1-mvp-alcance-propuesto.md). Verificar CI por HEAD.

Preparacion ficticia de piloto (16/10): usuario confirma que no hay empresa piloto.
Formulario/API valida referencias de revision y operacion con facultad/hashes
vigentes; faltantes visibles, simulacion sin registrar decisiones ni cerrar gates.
87 API/DB dirigidas, cuatro barreras de restaurador, 11 UI y una integrada real
aprobadas. Restauracion aislada de 39 tablas con RLS/privilegios intactos; origen
intacto, copia retirada, historiales vacios. No valida produccion ni reemplaza
revision humana. Sin migraciones/opt-in. CI previa 01d1576 aprobada.
[Contrato y pendientes reales](m3-t1-piloto-preparacion.md). CI por HEAD exacto.

Actas de prueba V2 (16/10): escenario ficticio Andes/Persona Facultada indicado por
usuario, sin modificar identidades del tenant. HTML/JSON con marca obligatoria y
referencias SIMULADA-, fecha simulada y revision pendiente por defecto. Las demas
decisiones siguen siendo simuladas; no se registran aceptaciones reales ni gates.
20 backend/guardas, 13 UI y una integrada real aprobadas; contrato V1 conservado,
sin migraciones/opt-in. Docker/WSL restablecido; CI previa b229fb3 aprobada.
[Contrato vigente](m3-t1-piloto-preparacion.md). CI nueva por HEAD exacto.

Pendientes fuera del bloque: revision juridica real, otras politicas/documentos, alcance y evidencia MVP,
demas rutas M3-T1. La composicion V5 y consulta actuales no promueven el
historial anterior a cobertura infancia. Confirmacion/activacion EIPD bloqueadas. Migracion para datos reales requiere
criterios MVP, contratos/politica revisados y pruebas previas; no se elimina
`data_kind=ficticios` ni sus CHECK durante desarrollo.
Detalles: [plan infancia/adolescencia](m3-t1-infancia-adolescencia.md).
Las entradas siguientes son antecedentes, no el estado operativo vigente.

## 2026-10-14 — M3-T1 §279: contratos futuros y matriz transaccional infancia

Create/Update/Out futuros separados de rutas activas; documento crudo nullable de
entrada y envelope solo salida. Omision/null/reaporte diferenciados; campos de
servidor/hash/permiso y envelopes rechazados. Test verifica OpenAPI publicado sin
campo nuevo. No cambios ORM/API ni entrada aceptada sin guardar. Matriz concreta
creacion/PATCH/relectura/concurrencia/tenant/migracion/historia en plan infancia;
columna futura nullableJSONB y gate conservador antes de conectar CRUD.

88 pruebas infancia aprobadas en0.56s;17 nuevas de contratos. Roundtrip PATCH usa
exclude_unset para preservar intencion: primer intento serializaba scope omitido
como null y rechazo correctamente. Ruff/Black correctos. Runner ampliado. Siguiente
implementar almacenamiento/migracion y CRUD/gates como conjunto en base aislada.
M3-T1 EN PROGRESO; datos ficticios y confirmacion/activacion EIPD bloqueadas.

## 2026-10-14 — M3-T1 §278: coherencia documental relacionada de infancia

Nuevo evaluador puro contrasta documento con consentimiento declarado y proyeccion
especial: ausencia/otorgante pendiente, discrepancia de otorgante, tres declaraciones
edad/cruce y su fundamento, scope comparable, condicion infancia y ruta consentimiento.
Padre/madre o cuidado personal no se equiparan automaticamente a los tres valores
del contrato consentimiento actual; relacion no comparable pide revision. Material
sensible exige presencia del consentimiento sensible relacionado, sin afirmar que
esa presencia satisfaga sus reglas propias. Declaracion especial no crea un cruce
sensible menor16 sin flags/scope correspondientes. Sin inferir edad ni facultades.

Composicion agrega estos motivos aunque documento completo y asociacionvigente;
identidad no encubre incoherencia. 71 pruebas infancia aprobadas en0.31s;11 nuevas.
Fixtures del compositor ahora aportan relaciones coherentes explicitas para aislar
los casos previos. Ruff global y Black271 archivos correctos. Sin API/CRUD/migracion
ni datos operativos nuevos; conserva fallback y gates. Siguiente contratos de
persistencia y matriz transaccional antes de integrar almacenamiento como conjunto.
M3-T1 EN PROGRESO; confirmacion/activacion EIPD bloqueadas.

## 2026-10-14 — M3-T1 §277: diagnostico de infancia con identidad

build_child_adolescent_readiness_v1 compone evaluador documental y asociacion sin
rebind ni mutacion. Expone resultado documental separado de association_status;
contenido completo con hash/contexto obsoleto requiere revision, identidad vigente
no completa contenido faltante, ausencia y noaplicabilidad quedan diferenciadas.
Salida interna cerrada/versionada exige coherencia de motivos/resultado, asociacion
vigente para completo y flags authorizes_action/can_confirm false. No interpreta
identidad como facultades ni habilita operaciones positivas.

60 pruebas focalizadas de infancia aprobadas en0.30s;14 nuevas: separacion identidad/
completitud, documento/contexto/padre cambiados, ausencia/noaplicable, roundtrip,
inmutabilidad, contexto invalido y salidas incoherentes/autoridad inyectada. Ruff/
Black correctos. Sin API/migracion/CRUD ni datos operativos nuevos. Pendiente contraste
semantico con declaraciones especiales/consentimientos relacionados antes de conectar
persistencia; la identidad cubre esos materiales pero no prueba su coherencia legal.
M3-T1 EN PROGRESO; confirmacion/activacion EIPD bloqueadas.

## 2026-10-14 — M3-T1 §276: identidad propia de infancia/adolescencia

BoundChildAdolescentAssessmentV1 y contexto interno cerrado con UUID servidor de
org/tratamiento/evaluacion, RAT/base/consentimientos, documento de declaraciones
especiales y representacion asociada. Campos nullable requeridos explicitamente.
Dominios SHA256 propios de documento/contexto; helper valida y canoniza sin mutar.
Especiales usa proyeccion documental explicita sin binding para evitar ciclo; un
envelope accidental se rechaza, no se ignora silenciosamente. No se alteran hashes
historicos ni contexto EIPD V3. Asociacion ausente/documento cambiado/contexto
cambiado requieren revision; vigente no acredita facultades ni permite confirmar.

75 pruebas focalizadas aprobadas en0.31s;17 nuevas de identidad. Cubren parent/tenant,
RAT/base/consentimientos/especiales/representacion, cambio de documento, roundtrip,
reaporte explicito, contratos/version/hash/extra/nullables y contexto invalido sin
documento. Ruff/Black correctos. Sin API/migracion/persistencia nuevas, sin datos
operativos ni cambios a gates. Siguiente componer asociacion con diagnostico antes
de contratos CRUD/almacenamiento. M3-T1 EN PROGRESO; EIPD bloqueada.

## 2026-10-14 — M3-T1 §275: evaluador puro de infancia/adolescencia

evaluate_child_adolescent_v1 valida contrato/snapshot sin mutarlos, compara grupos y
categorias del scope, detecta codigos ajenos, material residual y resumen RAT
contradictorio. Exige analisis/referencias/evidencia para completitud documental.
Cruce sensible menor16 separado: adolescencia+sensibilidad no lo deduce; pendiente,
subgrupo incoherente o afirmacion sin contexto producen motivos. Rutas legales
expresas y grupos mixtos conservan revision; titular en infancia/cruce menor16 pide
revision. No acredita edad/facultades ni interpreta prosa como prueba. Resultado
completo solo documental; authorizes_action/can_confirm siemprefalse.

104 pruebas focalizadas infancia/contratos/investigacion/representacion aprobadas
en0.31s;19 nuevas del evaluador. Casos incluyen whitespace, determinismo/inmutabilidad,
RAT ausente/resumen incoherente, ausencia/noaplicable, scope, declaracion residual,
grupo mixto, ruta legal, otorgante y cruce no inferido. Ruff/Black correctos. Sin
API/almacenamiento/binding nuevo, sin cambiar fallback ni gates actuales. Solo
fixtures ficticios. Siguiente asociacion versionada propia antes de persistencia.
M3-T1 EN PROGRESO; confirmacion/activacion EIPD bloqueadas.

## 2026-10-14 — M3-T1 §274: contrato documental inicial de infancia

Ruta residual delimitada con diseño local y texto oficial BCN articulo16quater,
Ley21.719/reformaLey19.628. Contrato interno cerrado ChildAdolescentAssessmentV1:
scope RAT, grupos declarados, cruce sensible menor16 separado, analisis de interes
superior/autonomia, propuesta autorizacion y sujeto del consentimiento, evidencia.
Parcial no implica preparado; no deduce edad/representacion desde nombres. No fechas
de nacimiento, hashes/actor/flags de permiso editables. No campo API ni persistencia.
Fallback especial y gates EIPD intactos. Plan de evaluador/binding/CRUD/integracion
versionada y matriz en m3-t1-infancia-adolescencia.md. No reglas positivas nuevas.

49 pruebas de contratos aprobadas en0.23s,10 nuevas; Ruff/Black correctos. Runner
focal ampliado. Solo datos ficticios. Siguiente evaluador documental conservador,
sin autorizar confirmacion por completar campos. M3-T1 EN PROGRESO.

## 2026-10-14 — M3-T1 §273: CI integral aprobado e inventario residual

CI38652738904 sobre dbe1080 termino success en tres trabajos: backend4277 passed,
1 skipped en387.51s,frontend y EIPD integrada ficticia success. La omision de suite
backend corresponde al recorrido opt-in, ejecutado en su trabajo dedicado; no
atribuir al nuevo commit documental una corrida aun no finalizada.

Inventario de seis SpecialRegimeIdV1 contra dispatch especial y evaluadores de
salud/sensible/composicion EIPD: consentimiento/excepciones de derechos tienen
ramas diferenciadas; infancia e investigacion mantienen fallback general, salud
restringe contextos distintos de otro, representacion no confirma. Deteccion o
composicion separada no se declara preparacion global. Tabla detallada en matriz
de aceptacion y backlog actualizado: vista V4/lectura/negativas ya implementadas;
rutas residuales, sesion personal y revision integral siguen pendientes. No se
definen reglas legales nuevas ni se retira bloqueo para cerrar por conteo.

Validacion de este bloque documental: contraste de codigo/catalogo/CI y diffcheck;
sin logica nueva ni datos operativos modificados. Siguiente delimitar proxima ruta
residual con diseno/fuentes y criterios antes de implementarla. M3-T1 EN PROGRESO;
confirmacion/activacion EIPD bloqueadas; sin merge/despliegue.

## 2026-10-14 — M3-T1 §272: auditoria vigente y CI integrado aislado

Matriz de aceptacion actualizada contra codigo: representacion ya tiene persistencia,
CRUD/diagnostico/gates y registro negativo V3; no equivale a facultades reales ni
confirmacion. Se mantienen pendientes alcance integral, rutas especiales con
validador_no_implementado, fuentes/aceptacion y validacion de sesion personal.
No se reclasifican silenciosamente como diferidas ni se declara DONE.

Nuevo trabajo CI separado eipd-integration instala Python/Node/Chromium, inicia
PostgreSQL exclusivo cumpleia_eipd_tests_20261009, aplica migraciones y ejecuta
runner fijo integrado. Environmentdevelopment solo para esa DB ficticia/efimera;
roles separados y secretos dummy. No comparte servicio con pruebas generales ni
usa tokens personales. YAML parseado y comprobados nombreDB/env/runner; diffcheck
correcto. Recorrido local real ya validado§271; primera ejecucion remota del nuevo
job pendiente tras push. CIec5679b frontend success/backend en ejecucion al consultar;
no se afirma suite integral actual aprobada. Sin cambio de logica del producto.
Siguiente inventario de rutas especiales residuales contra catalogo/diseno y
resolucion de fallos CI si aparecen. M3-T1 EN PROGRESO; EIPD bloqueada.

## 2026-10-14 — M3-T1 §271: recorrido integrado Chromium/cliente/API/DB aislada

Nuevo ejecutor fijo python -m scripts.run_eipd_browser_test usa build_environment
+ verify_destination de suite EIPD, exige Node/npm local y lanza solo test integrado.
Pytest crea expediente ficticio y servidor HTTP127.0.0.1 de puerto aleatorio con
sesion sintetica de fixtures; Chromium390x749 renderiza componente y usa cliente/API
reales para consultar, registrar negativa y leer evento. Verificacion DB exige un
solo evento metadata2, actor servidor esperado y statusborrador. Cleanup de fixture
elimina solo eventos del assessment de prueba, cierra servidor/proceso y shell temporal.
Shell/servidor comparten origen: primer intento con shell interceptado localhost
fue bloqueado por proteccion loopback; corregido sin desactivar seguridad del browser
ni modificar CORS operativo. Ningun dato o sesion personal utilizado.

Recorrido integrado opt-in aprobado en3.09s mediante ejecutor final. 66 pruebas
frontend habituales aprobadas en6.4s; integrado se omite explicitamente sin servidor
inyectado. Tipos/lint/Prettier y Ruff/Black global262 archivos correctos. Prueba real
de componentes/cliente/transporte/API/PostgreSQL, con autenticacion sintetica; no
prueba de login Supabase ni navegador personal. No funcion nueva del producto.
M3-T1 EN PROGRESO; auditoria integral y validacion de sesion pendientes. Confirmacion
y activacion EIPD bloqueadas; sin merge/despliegue.

## 2026-10-14 — M3-T1 §270: formulario negativo V3 de desarrollo

Panel interno conecta recordNegativeV3 mediante sesion actual. Tras consultar
borrador V4 con politica deshabilitada ofrece formulario separado solo para
requiere_cambios/no_continuar, fundamento/referencia y casilla de datos ficticios.
Servidor conserva autorizacion e identidad; diagnostico no se presenta como permiso.
Mensajes de preparacion distinguen formulario negativo de acciones positivas.
Ref sincrona impide solicitudes simultaneas; inputs bloqueados durante escritura.
Exito muestra evento guardado, limpia solicitud y bloquea otro envio en ese alcance.
Resultado desconocido bloquea repeticion incluso tras nueva consulta; requiere
verificar historial antes de repetir. Rechazo409 retira formulario hasta reconsulta.
Cambio de expediente limpia solicitud/resultado/estado, sin arrastrar datos ajenos.

66 pruebas cliente/Chromium aprobadas en6.6s, cinco nuevas de formulario: exito,
espera/envio unico, resultado incierto,403/limpieza y409/reconsulta en390x749.
Tipos/lint/Prettier correctos. Pruebas de pantalla usan adaptadores sinteticos;
conexion de pagina tipada a cliente real, sin escritura en sesion personal ni datos
operativos. CI331fc83 success. No botones positivos, confirmacion o activacion.
M3-T1 EN PROGRESO; siguiente validar recorrido integrado aislado/auditar alcance.
Sin merge ni despliegue; EIPD bloqueada.

## 2026-10-14 — M3-T1 §269: cliente explicito de registro negativo V3

recordNegativeV3 envia solo decision/fundamento/referencia a POST reviews/v3 con
sesion/tenant y sin cache. Validador compartido rechaza positivos, campos de servidor,
entradas vacias/null. Escritura exige respuesta3/metadata2/politica registrada,
identidad tenant/evaluacion y concordancia exacta de solicitud humana. No convierte
respuesta historica legacy/null en exito de escritura sucesora ni reintenta una
respuesta incompatible que podria corresponder a evento ya guardado. Metodo V2
conservado. Sin botones nuevos ni cambio de permisos/confirmacion/activacion.

61 pruebas cliente/Chromium aprobadas en5.1s, incluidas15 nuevas: dos negativas,
ocho respuestas incompatibles, entradas invalidas y401/402/403/409 sin reintento.
Type-check, lint y Prettier correctos. Tests sinteticos del cliente, no escritura
en sesion operativa. Siguiente interfaz de registro negativo con alcance explicito,
limpieza al cambiar expediente y tratamiento de resultado incierto sin duplicados.
M3-T1 EN PROGRESO; EIPD bloqueada, sin merge/despliegue.

## 2026-10-14 — M3-T1 §268: registro negativo V3 asociado sin activacion

POST eipd-resolution/reviews/v3 admite solo requiere_cambios/no_continuar mediante
entrada cerrada; fundamento/referencia no vacios. Reutiliza permisos edit_content,
suscripcion activa, aislamiento tenant y locks global/selector/serie. Relee borrador,
RAT/material/politica y exige identidad documental vigente binding3/metadata2.
Guarda hashes/actor/politica derivados de servidor con politica deshabilitada.
Registro negativo no confirma expediente ni habilita continuar o activar EIPD.
Rutas anteriores conservan rechazo representado. GET V3 devuelve evento identico;
readiness sigue bloqueando acciones positivas. Frontend no ofrece registro aun.

942 pruebas del catalogo EIPD aislado aprobadas en276.61s; 15 nuevas HTTP/concurrencia.
Cubren dos negativas, rechazo positivo/inyeccion/tenant/padre/material obsoleto,
viewer/suscripcion, y seis commit/rollback de cambio/reaporte/retiro con espera
PostgreSQL real, relectura y rollback sin eventos. Pruebas usan datos ficticios y
limpieza administrativa de eventos del propio assessment en finally. Ningun evento
operativo creado ni migracion/politica activada. Ruff global/Black260 archivos
correctos. Dos primeras assertions buscaron can_confirm en root incorrecto y se
corrigieron al campo V4; lint detecto fixture faltante antes de suite amplia.
M3-T1 EN PROGRESO; siguiente cliente/interfaz negativa y auditoria integral pendiente.
Sin merge ni despliegue; activacion EIPD bloqueada.

## 2026-10-14 — M3-T1 §267: contrato estricto del rechazo representado

EipdRepresentedReviewRejectionV4Out cierra campos, fija version/codigo y flagsfalse,
exige motivos operativos y coherencia entre resultado documental y sus motivos.
Servicio valida la respuesta409 con este contrato; no puede incluir metadata,
hashes o actor como contexto de accion. Fallback de contexto invalido informa
motivos documentales y operativos coherentes, sin escritura ni error interno.

69 pruebas focalizadas aprobadas en16.87s (12 nuevas): contrato cerrado, inyeccion
de autoridad/identidad, booleano estricto, version equivocada, motivos vacios,
contradiccion y fallo de contexto HTTP con expediente identico. Compatibilidad de
negativas V2 y barreras representadas conservada. Ruff/Black correctos. Solo datos
ficticios aislados; no POST V3 ni permiso nuevo. CI37e477b success; CI4e64d19 aun
backend en ejecucion al consultar (frontend success), sin afirmar resultado final.
M3-T1 EN PROGRESO; activacion bloqueada, sin merge/despliegue.

## 2026-10-14 — M3-T1 §266: diagnostico de rechazo transaccional V4

Las rutas de revision existentes conservan409 y codigo compatible cuando hay
representacion/binding3. Tras locks globales/selector/serie y relectura de borrador,
reconstruyen bundle/contexto actual y ejecutan evaluador documental V4. Respuesta
separa documentary_prerequisites_met/documentary_issues_v4 de issues_v4 operativos;
prerequisites_met/authorizes_action/can_confirm false. No expone metadata como
contexto de accion, no agrega evento ni publica POST V3. Contrato documental
invalido rechaza conservadoramente con motivo, nunca promociona a permiso.

57 pruebas API representacion/evaluador/negativas V2 aprobadas en16.37s. Matriz
seis rutas/decisiones comprueba diagnostico bloqueado y cero eventos; caso binding3
tras retirar documento confirma identidad documental actual pero accionfalse y
barrera politica presente. Compatibilidad V2 previa conservada. Ruff/Black correctos.
Solo datos ficticios aislados. Pendiente escritor negativo sucesor y sus contratos,
autorizacion y concurrencia antes de habilitarlo; esta entrega solo diagnostica.
M3-T1 EN PROGRESO; activacion EIPD bloqueada, sin merge/despliegue.

## 2026-10-14 — M3-T1 §265: requisitos documentales negativos sucesores puros

Nuevo evaluador interno V4 separa documentary_prerequisites_met de la accion:
prerequisites_met/authorizes_action/can_confirm siempre false. Negativas requieren
borrador/versiones/RAT actual, binding3, metadata2 disponible y asociacion de
representacion coherente; no exigen completar el contenido que motiva el rechazo.
Continuar incorpora todos los bloqueos transversales. Metadata actual es diagnostico,
no contexto de accion. Solicitud humana cerrada rechaza actor/hashes/metadata.
No API nueva, escritura, permiso ni cambio del contrato readiness V4.

51 pruebas focalizadas aprobadas (14 nuevas), con decisiones negativas/positiva,
RAT/contexto ausente, otro tenant/tratamiento/evaluacion, historico e inyeccion de
campos de servidor. Caso de padre distinto detecto necesidad de comprobar tambien
asociacion del material representado: corregido antes de validar. Runner ampliado.
Ruff/Black correctos. Solo fixtures ficticios; sin datos operativos modificados.
Proximo: definir adaptador transaccional y contrato de accion negativo sucesor antes
de publicar POST V3; mantener barrera positiva y de activacion. M3-T1 EN PROGRESO.

## 2026-10-14 — M3-T1 §264: auditoria de barreras antes de escritura sucesora

Matriz HTTP ampliada a seis combinaciones: ruta historica sin sufijo y V2,
por continuar/requiere_cambios/no_continuar, con material ficticio representado.
Cada caso comprueba rechazo409 con motivo explicito, expediente identico antes y
despues y cero eventos persistidos. Prerrequisitos V4 mantienen las tres decisiones
bloqueadas. No POST V3 ni habilitacion nueva. Plan tecnico actualizado para separar
capacidad actual de pasos historicos y pendiente de registro negativo sucesor.

901 pruebas del catalogo EIPD ampliado aprobadas en 270.21 s, base fija aislada
verificada. Ruff global y Black (257 archivos) correctos. CI de 418ddbc completo:
frontend y backend success (run38644483434). No se afirma CI del commit nuevo aun.
Primer intento de matriz uso sufijo /v1 inexistente; corregido a ruta real. Tras
interrupcion se retiro una publicacion temporal identificada por actor/referencias
exactas de fixture, solo en base aislada con nombre/head verificados; runner
revalido registro vacio antes de repetir. Ningun dato operativo modificado.
M3-T1 EN PROGRESO; pruebas ficticias hasta MVP; activacion EIPD bloqueada.

## 2026-10-14 — M3-T1 §263: consulta historica sucesora integrada

Cliente y vista consultan GET reviews/{id}/v3 y conservan metadata1/2/null sin
reconstruir historia ni inferir vigencia actual. Metadata2 valida versiones,
coberturas, campos cerrados y hashes del evento; muestra identidad documental
registrada de investigacion/representacion sin habilitar decisiones. Escritura
negativa existente V2 sin cambios. Lector de ultima revision admite metadata2;
proyeccion antigua no la convierte a metadata1. Readiness V4 conserva bloqueos.

46 pruebas frontend aprobadas; tipos/lint correctos. 13 pruebas backend de lectura
V3/V2/readiness aprobadas, incluyendo evento sintetico metadata2 y lectura repetida.
Fixture elimina exclusivamente su evento en finally antes de limpiar el padre;
sin alterar permisos append-only de ejecucion. Ruff/Black correctos. Solo datos
ficticios en base aislada; sin eventos operativos nuevos, merge ni despliegue.
M3-T1 EN PROGRESO; activacion EIPD bloqueada. Proximo: revisar prerrequisitos y
alcance pendiente del registro negativo V3 antes de ampliar escritura.

## 2026-10-14 — M3-T1 §262: lectura HTTP de revisiones V3

GET reviews/{review_id}/v3 serializa metadata1/2/null guardada con salida version3,
sin reconstruir binding, consultar vigencia actual o atribuir autoridad. Consulta
comparte filtro autenticado de org/tratamiento/evaluacion/evento y permiso view_content;
suscripcion activa conservada. GET V2 mantiene contrato para historia V1/null y
rechaza metadata2 con 409 revision_eipd_metadata_v2_requiere_salida_v3, sin convertirla
a identidad V1 ni provocar error interno. No endpoint nuevo de escritura.

Tres casos parametrizados nuevos con eventos ficticios aislados metadata1/2/null;
lectura repetida, cero INSERT/UPDATE/DELETE, org no autorizada403, padre inexistente404,
evento ajeno bajo padre propio404 y compatibilidad V2. 28 pruebas lectura V3/V2 y
metadata aprobadas en 4.10 s; Ruff/Black correctos. Fixture app_user dependiente
registrada tras primer intento sin esa fixture; sin cambiar permisos. Runner incluye
suite. No datos/eventos operativos creados, politica o accion habilitada.
Proximo: cliente/vista historica compatible y lectura de ultima metadata sucesora
antes de integrar cualquier registro negativo V3. M3-T1 EN PROGRESO; EIPD bloqueada.

## 2026-10-14 — M3-T1 §261: motivos V4 visibles y requisitos separados

Cliente valida motivos actuales de preparacion/revision/confirmacion y conserva
prerrequisitos V4 con version propia; no los convierte a V3. Vista muestra conjunto
completo de motivos agrupados y las tres decisiones bloqueadas, con etiquetas de
representacion/politica en español. Aviso actual distingue diagnostico integrado
de vigencia de eventos guardados; identidad documental no se presenta como contexto
de accion. Vistas V3 anteriores conservadas. Consulta historica limpia motivos V4,
sin añadir botones de escritura, confirmacion o activacion.

39 pruebas cliente/Chromium aprobadas en 4.6 s; tipos/lint correctos. Caso V4
revalidado explicitamente a 390x749: 1 aprobado en 1.5 s. Prettier correcto en cinco
archivos modificados. Nuevos casos: motivos malformados rechazados y recorrido UI
V4 con grupos/traducciones/decisiones bloqueadas/limpieza al leer historia. Selector
ambiguo y traducciones duplicadas detectados por checks se corrigieron antes de
validacion final. No prueba de sesion personal real ni cambio de fixture operativo.
M3-T1 EN PROGRESO; datos ficticios hasta MVP; activacion EIPD bloqueada.

## 2026-10-14 — M3-T1 §260: API V3/V4 conectada

POST/PATCH de resolucion eligen ContextV3 servidor cuando hay representacion o
binding3 previo, despues de recomponer RAT/consentimientos/aportes. API usa salida
OutV2 capaz de leer binding3. Readiness conecta campo separado eipd_controls_v4,
compone identidades/motivos/politica y conserva caminos V1/V2/V3 anteriores donde
corresponden. Tres decisiones V4 bloqueadas; confirmacion/revision HTTP releen y
rechazan tambien binding3 tras retirar material, sin degradar cobertura ni crear
eventos. Campos/contratos de entrada no ampliados a envelopes editables.

Dos recorridos HTTP nuevos: crear todo junto, o aportar/modificar/reaportar/retirar;
verifican lectura estable, obsolescencia, metadata2, V3 conservado y cero eventos
tras acciones 409. 49 HTTP focalizadas aprobadas en 18.29 s. Suite runner aislado:
892 aprobadas en 259.36 s; no equivale a suite completa de producto. Ruff global y
Black (255 archivos) correctos. OpenAPI test resuelve root publicado; assertions V3
historicas conservadas, caso representacion ahora comprueba decisiones V4.

Cliente conserva politica V4 sin presentarla como requisitos V3 o vigencia historica;
valida flags/decision bloqueada/contexto accion null y rechaza mezcla V3/V4. Seis
casos nuevos; 37 frontend aprobados en 4.1 s, tipos/lint y formato correctos. Todavia
no presenta lista completa de motivos V4 ni identidad actual como vista nueva.

Migracion f52d6c9b3e10 aplicada a cumpleia local solo despues de suite aislada y
comprobacion explicita host/base/head/roles. Conteos y huellas de contenido iguales
en legal_assessments, reviews, publicaciones/selecciones/selector de politica.
Sin backfill ni material de usuario nuevo. Script inicial aviso de cierre de pool
por ciclos async separados; migracion/comparacion correctas, lectura final en un
solo ciclo confirmo head/constraint/rol sin aviso. Backend health 200. EIPD sigue
bloqueada, sin merge/despliegue; ficticios hasta MVP. Proximo: vista completa V4 y
lectura/revision versionada compatible con metadata2 antes de cualquier nueva accion.

## 2026-10-14 — M3-T1 §259: salida y requisitos V4 bloqueados

Contrato cerrado EipdControlCompositionV4Out conserva controles ordinarios,
representacion, deteccion version2/3 segun ruta, resolucion binding1/2/3, revision y
politica. Proyeccion explicita de propiedades/flags; context_metadata identifica
material actual, no evento humano ni permiso. Requisitos de tres decisiones V4
exigen prerequisites_met=false/context_metadata=null y flags false aun cuando haya
identidad actual. Root ReadinessOutV2 prepara campo separado opcional; root V1 intacto.

Nueve casos nuevos; 56 pruebas salida/composicion/contratos aprobadas en 0.54 s,
base fija aislada verificada. Roundtrip JSON, rutas ordinaria/investigacion/contexto
no disponible, flags positivos y uso de metadata documental como contexto de accion
rechazados. Ruff/Black correctos; runner incorpora suite. Sin cambio de endpoints,
eventos o politica. Proximo: conectar builder/writer/CRUD/readiness y validar HTTP
antes de aplicar migracion a base operativa local. M3-T1 EN PROGRESO; EIPD bloqueada.

## 2026-10-14 — M3-T1 §258: composicion transversal V4

Composicion pura V4 recibe IDs de servidor/contexto3 y combina representacion,
resolucion, controles ordinarios, deteccion/frontera, revision y politica. Reutiliza
nucleos historicos mediante parametros internos con defaults anteriores; contexto
normativo proyectado explicitamente para deteccion, identidad documental V3 no se
proyecta. Ruta investigacion solo cuando existe/declarada; no agrega barrera de
investigacion a ruta ordinaria. Barrera politica_representacion_no_implementada en
preparacion/revision/confirmacion y flags false aun con revision/politica vigentes.
No rutas normativas nuevas o habilitacion implicita por metadatos.

Diez casos nuevos. 166 pruebas composicion V4, nucleos previos y readiness HTTP
V1/V2/V3 aprobadas en 11.51 s, base fija aislada verificada; Ruff/Black correctos.
Runner incorpora suite. Validacion anterior interrumpida por limite temporal del
reviewer, ahora resuelta por canal normal. Sin API/builder operativo nuevo todavia;
siguiente conjunto: salida/prerrequisitos V4 y conexion CRUD/readiness coherentes.
M3-T1 EN PROGRESO; datos ficticios hasta MVP; activacion EIPD bloqueada.

## 2026-10-14 — M3-T1 §257: composicion documental representacion/EIPD

Nuevo adaptador puro recibe IDs org/tratamiento/evaluacion de servidor y ContextV3
cerrado. Evalua asociacion propia de representacion separada de binding EIPD; integra
motivos reales y sustituye solo el placeholder de evaluacion pendiente. Conserva
motivo de falta de cobertura V1/V2. Metadata V2 solo para binding3/contexto actual;
identidad puede describir documento incompleto, nunca acredita facultad/preparacion.
Cambio de ID puede dejar binding EIPD vigente pero representacion obsoleta: no
confundir ambas relaciones. Resultado siempre authorizes_action/can_confirm false.

Once casos nuevos, incluidos completo documental sin autoridad, retiro, cambio
corporal, IDs y version antigua. 66 pruebas composicion/evaluadores/metadata aprobadas
en 0.40 s en base fija aislada verificada; Ruff/Black correctos. Una asercion inicial
se alineo con codigo existente asociacion_documento_obsoleta, sin cambiar reglas.
Runner incorpora suite. No accion/API/builder operativo conectado aun; composicion
transversal, politica y prerrequisitos mantienen barreras propias. Proximo: integrar
adaptador en readiness/salida de servidor como conjunto con writer y lectura V3.
M3-T1 EN PROGRESO; datos ficticios hasta MVP; activacion EIPD bloqueada.

## 2026-10-14 — M3-T1 §256: salidas preparadas de binding V3

LegalAssessmentRepresentationOutV2 admite resoluciones StoredV1/V2/V3 sin convertir
identidad; contrato activo OutV1 conservado. EipdResolutionDocumentVersionedOutV2
admite binding1/2/3/null estricto y can_confirm literal false; contrato anterior
no acepta binding3. Entradas Create/PATCH siguen documentos sin context_binding,
no envelopes ni version elegida por cliente. Catorce casos nuevos prueban union
exacta del campo, rechazo de binding de entrada y versiones/flags invalidos.

47 pruebas contratos nuevos/representacion e investigacion HTTP aprobadas en
4.30 s, base fija aislada verificada; Ruff/Black correctos. Runner incorpora suite.
No import API nuevo todavia: composicion actual V3 solo admite contexto2 y metadata1.
Proximo conjunto coherente: composicion sucesora con contexto3/diagnostico propio,
metadatos/prerrequisitos conservadores y salida; despues builder/writer/API/localDB.
M3-T1 EN PROGRESO; ficticios hasta MVP; EIPD bloqueada.

## 2026-10-14 — M3-T1 §255: dispatch/readiness documental V3

Adaptador versionado admite binding/context3, selecciona hash/documento/modelo
correspondiente y conserva proyeccion V1/V2 para reglas historicas. Contexto V3
cerrado se valida antes de proyectar. Material representacion con binding1/2 añade
asociacion_representacion_no_cubierta, invalida contexto y revision previa; V3
reconoce identidad pero conserva motivo representacion_evaluacion_integracion_pendiente
hasta conectar evaluacion conjunta. Nunca can_confirm=true. Contexto V2 no acepta
binding3; cambios/retiro invalidan asociacion sin reparar documentos.

Seis casos nuevos; 47 pruebas adaptador/historicas/metadata/writer/HTTP V3 anteriores
aprobaron en 6.47 s, con base fija aislada verificada. Caso historico reforzado despues:
revision realmente vigente con hashes de su version pasa obsoleta al añadir material;
seis casos nuevos revalidados en 0.20 s. Ruff/Black correctos; runner incorpora suite.
No builder operativo/contexto API cambiado aun, nuevos eventos o politica. Proximo:
composicion y contratos de salida antes de activar writer V3 en endpoints.
M3-T1 EN PROGRESO; datos ficticios hasta MVP; EIPD bloqueada.

## 2026-10-14 — M3-T1 §254: seleccion de binding V3 desde servidor

Writer compartido valida contexto V3 cerrado antes de cualquier proyeccion y elige
binding3 cuando hay material de representacion. Reaporte tras retiro conserva V3
previo; contexto V2 no puede degradar esa cobertura. Sin representacion ni V3 previo,
seleccion V1/V2 historica conservada. Previous es documento validado de servidor,
no version propuesta por cliente. Omision/null siguen responsabilidad del caller.

Ocho casos nuevos; 30 pruebas writer/binding y HTTP V2 historico aprobadas en 3.51 s,
base fija aislada verificada. Runner incorpora suite. Ruff/Black correctos. Builder
operativo sigue proporcionando V2: falta dispatch/readiness compatible V3, metadata
proyectada y contratos API antes de conectar su uso. Sin nuevos eventos, cambio de
politica o datos operativos. M3-T1 EN PROGRESO; EIPD bloqueada; datos ficticios.

## 2026-10-14 — M3-T1 §253: almacenamiento compatible de metadata V2

Migracion append-only f52d6c9b3e10 tras e41c5b8a2d90 amplía constraint existente:
conserva contrato metadata1 completo y admite metadata2 cerrado con binding/context3,
cobertura research/representacion contexto_v3, hashes de evento concordantes y
hashes de material explicitos nullable. ORM alineado. Sin backfill ni cambios de
filas, privilegios/RLS o canales operativos. Downgrade rechaza si hay eventos V2;
no los borra/convierte para restaurar contrato viejo. Downgrade no ensayado.

Upgrade aplicado solo en base fija aislada despues de verificar head/destino previo;
runner EXPECTED_HEAD actualizado tras exito e incluye suite almacenamiento sucesora.
17 casos nuevos: roundtrip, append-only, identidad null historica, forma/version/
cobertura/hash incompatibles, campo faltante, tenant/actor/padre/no_auth. 38 pruebas
nuevas/historicas/guardas aprobadas en 4.32 s; alembic check sin drift, Ruff/Black
correctos. Base operativa local sigue en e41 hasta integrar lectores/writer coherentes.
M3-T1 EN PROGRESO; ficticios hasta MVP; activacion EIPD bloqueada.

## 2026-10-14 — M3-T1 §252: lectura compatible de metadata sucesora

Lector interno V2 conserva null historico y distingue estrictamente metadata1/2;
rechaza versiones desconocidas/bool/texto y hashes discordantes con evento. Contrato
OutV3 preparado admite identidad V1/V2 sin convertirla, mantiene campos originales
y valida hashes. Ningun endpoint cambia aun; schema SQL actual solo admite metadata1.
Proximo bloque necesario: migracion append-only/constraint para metadata2, pruebas
RLS/append-only y actualizacion de entorno aislado antes de conectar escritura.

Siete casos nuevos; 64 pruebas lector nuevo/historico, contratos representacion y
API investigacion aprobadas en 4.54 s con base fija aislada verificada. Ruff/Black
correctos. Sin migracion, alteracion de historia, politica ni datos operativos.
Objetivo autonomo activo por solicitud explicita del usuario, con commit/push de
bloques validados; sin merge/despliegue ni activar EIPD. M3-T1 EN PROGRESO.

## 2026-10-14 — M3-T1 §251: metadata V2 para contexto EIPD V3

Nuevo contrato interno cerrado exige versiones metadata2/binding3/context3,
cobertura research/representacion contexto_v3 y hashes de material nullable
explicitos. Builder puro solo acepta resolucion V3 asociada al contexto vigente;
rechaza contexto obsoleto, no convierte historia ni atribuye facultades. Metadatos
V1 y lectores/eventos actuales intactos. Integracion writer/lectores/UI aun pendiente;
representacion operativa sigue con cobertura pendiente y gates bloqueados.

12 pruebas nuevas; 47 de metadata/bindings nuevos e historicos aprobadas en 0.36 s;
cuatro guardas de runner aprobadas en 0.02 s. Runner aislado incluye suites nuevas.
Ruff/Black correctos. Sin migracion, nuevas rutas o datos operativos. M3-T1 EN
PROGRESO; pruebas ficticias hasta MVP. Autorizacion permanente de usuario para
implementar/validar/commit/push en rama actual; sin merge/despliegue/activar EIPD.

## 2026-10-14 — M3-T1 §250: binding EIPD V3 de representacion

Contexto V3 extiende V2 con envelope representacion requerido incluso si null;
contrato interno cerrado, binding/documento StoredV3 separados, dominios de hash
nuevos. Cambios de cuerpo, hashes de asociacion, retiro, investigacion, RAT o
consentimiento invalidan identidad sin repararla. V1/V2 no aceptan documentos V3;
null explicito no comparte hash V2. Funciones puras, sin dispatch/API/metadata/eventos
nuevos ni cambio de gates; cobertura operativa de representacion sigue pendiente.

10 casos nuevos y regresiones de bindings/evaluador historicos: 206 aprobadas en
0.61 s con entorno aislado verificado; Ruff/Black correctos. Sin migracion o datos
operativos. Proximo: contrato sucesor de metadata y composicion compatible antes
de conectar writer/API. M3-T1 EN PROGRESO; datos ficticios hasta MVP; EIPD bloqueada.

## 2026-10-14 — M3-T1 §249: regresion OpenAPI detectada por CI

CI de d5a1986 (run 38611120420) fallo en test_openapi_research_contracts por
KeyError LegalAssessmentDraftCreate: el endpoint ya publica el contrato sucesor de
representacion. Prueba corregida para resolver el ref real de requestBody POST/PATCH,
sin depender del nombre interno de clase. Conserva checks de ResearchAssessmentV1,
extras rechazados y binding solo de salida; no cambia contrato ni servicio.

33 pruebas API investigacion/contratos representacion aprobadas en 4.05 s en base
fija aislada verificada; Ruff/Black correctos. Validacion integral remota del nuevo
commit pendiente, no se declara CI completa aprobada. M3-T1 EN PROGRESO; datos
ficticios hasta MVP; confirmacion/activacion EIPD bloqueadas.

## 2026-10-14 — M3-T1 §248: concurrencia representacion/confirmacion

Cuatro casos con PostgreSQL real y app_user prueban ambos ordenes: aporte de
representacion primero o confirmacion ordinaria primero, con commit/rollback del
holder. Espera comprobada por pg_blocking_pids, no por retraso supuesto. Tras commit
el waiter relee y rechaza 409; tras rollback prosigue la otra operacion. Estado
final exclusivo: borrador con material o confirmado sin material. No se permite
confirmado con representacion. Confirmacion ordinaria ficticia no activa EIPD.

28 pruebas API/representacion aprobadas en 8.65 s en base fija aislada verificada;
Ruff/Black correctos. Primera corrida detecto fixture transversal obsoleto al
cambiar consentimiento; reaporte de controles ficticios corrigio preparacion sin
relajar gates. Sin cambios de servicio, migraciones, politica ni datos operativos.
M3-T1 EN PROGRESO; pruebas ficticias hasta MVP; confirmacion EIPD bloqueada.

## 2026-10-14 — M3-T1 §247: documento completo y alcances en API

Tres casos HTTP ficticios comprueban documento completo compatible, alcance RAT
incompatible y alcance de consentimiento sensible incompatible. Completo conserva
can_confirm/authorizes_action false y cobertura pendiente; los alcances incompatibles
informan requiere_revision y motivo especifico. En los tres casos confirmacion y
nueva revision EIPD devuelven 409 con codigo explicito, sin modificar expediente.
24 pruebas API de representacion aprobadas en 7.47 s, base fija aislada verificada;
Ruff/Black correctos. No reglas nuevas, migracion, cambios operativos ni habilitacion.
M3-T1 EN PROGRESO; pruebas ficticias hasta MVP.

## 2026-10-14 — M3-T1 §246: contexto RAT ausente no descarta representacion

Corregido readiness: con consentimiento de representante legal/mandatario y RAT
actual no disponible, el bloque indica requiere_revision/cobertura pendiente aunque
no exista documento. No inferir no_aplica de un contexto que no puede recomponerse.
Cuatro regresiones HTTP ficticias con/sin material y ambos otorgantes; dos casos
sin documento reprodujeron el fallo antes del cambio. Consulta conserva expediente
persistido, flags false y confirmacion bloqueada.

198 pruebas de API representacion, licitud previa y controles V3 aprobadas en
205.51 s con base fija aislada verificada. Ruff/Black y diff-check correctos.
Sin migracion, cambio de politica o datos operativos. M3-T1 EN PROGRESO; pruebas
ficticias hasta MVP; cobertura EIPD de representacion sigue pendiente.

## 2026-10-14 — M3-T1 §245: representacion ausente y RAT actual en API

Cuatro casos HTTP ficticios adicionales: representante legal/mandatario, con RAT
sensible antes de crear o cambiado despues. Readiness detecta documento ausente,
conserva flags false y cobertura pendiente; el cambio posterior informa tambien
contexto RAT desactualizado. Consulta no modifica snapshot/envelope persistidos y
confirmacion no resulta exitosa. 17 pruebas API de representacion aprobadas en
5.29 s con base fija aislada verificada; Ruff/Black correctos. Sin cambio de reglas,
fixture operativo ni politica. M3-T1 EN PROGRESO; pruebas ficticias hasta MVP.

## 2026-10-14 — M3-T1 §244: diagnostico de representacion en readiness/interfaz

Contrato de salida versionado con result/motivos, flags false y cobertura pendiente
cuando hay diagnostico. Backend evalua contra RAT actual; motivos de obsolescencia,
material/alcance/fechas y contexto no disponible. Exige representacion ausente para
consentimiento representado sensible; documento completo solo comprueba datos.
Gate de confirmacion conservado. Readiness vuelve a 200 con bloque propio en vez
de 409 temporal. Sin documento/representacion sensible, salida null/no_aplica.

Con diagnostico pendiente, proyeccion V3 marca las tres decisiones no preparadas,
metadata de accion null y motivo de asociacion pendiente. No toca eventos, hashes
historicos ni habilita nuevas revisiones. Estado de metadata interno anterior
sigue referido al contexto de su version; campo cobertura explicito lo delimita.
Cliente valida diagnostico/coherencia/flags y suprime vigencia global/prerrequisitos
que no cubren representacion. Pantalla muestra bloque, motivos españoles y aviso
sin facultad/autenticidad; consulta historica retira el bloque actual. Sin botones
nuevos de escritura o confirmacion. Compatible con respuesta legacy sin bloque.

132 pruebas backend focalizadas aprobadas (5.45 s), entorno aislado verificado;
20 cliente y 11 interacciones Chromium frontend aprobadas (31, 4.5 s), tipos/lint
correctos. Incluye actualizacion test OpenAPI al contrato sucesor sin retirar V3,
rechazo de flags/resultados incoherentes, contexto obsoleto/retiro, tres decisiones
pendientes y UI/historia. Ruff/Black/Prettier correctos. No suite integral nueva,
prueba visual con sesion real del bloque nuevo ni cambio de fixture operativo.
M3-T1 EN PROGRESO; pruebas ficticias hasta MVP; confirmacion/activacion bloqueadas.

## 2026-10-14 — M3-T1 §243: CRUD persistente de representacion y gates

API licitud usa subcontratos versionados Create/Update/Out con documento editable
y envelope solo salida. Crear asigna UUID servidor antes de bind; editar detecta
model_fields_set, extrae el campo antes de setattr y bind tras relectura/bundle/cambios.
Omitido conserva envelope viejo, cambio de consentimiento lo deja obsoleto, reaporte
renueva identidad, null retira solo de borrador. Lectura respeta tenant/tratamiento;
confirmados no admiten edicion, material previo no se reconstruye.

Guardas tras lock/relectura: confirmacion con representacion 409, nueva revision
EIPD con representacion 409 de asociacion pendiente. Readiness con material presente
409 representacion_readiness_integracion_pendiente: no presentar metadata antigua
como cobertura del nuevo documento. Esta entrega CRUD no integra aun diagnostico
readiness; limites explicitos y politica sin cambios. Sin frontend de aporte nuevo.

11 pruebas HTTP nuevas; bloque completo representacion/storage/runner 127 aprobadas
en 3.79 s, entorno aislado verificado. Casos: guardar/leer SQL, UUID derivado,
omision/obsolescencia/reaporte/null, inyeccion y cambios parciales no aplicados,
tenant ajeno/padre incorrecto, gates y confirmado historico intacto. Regresion
API licitud previa: 174 casos aprobaron en primera corrida; tres casos nuevos
fallaron por fixtures (selector/consentimiento ausentes y app compartida), corregidos
sin relajar guardas. No se afirma suite completa del producto en esta etapa.
Runner incorpora CRUD. Ruff/Black correctos; sin migracion adicional.
Proximo: diagnostico versionado readiness de representacion y cobertura EIPD
conservadora, manteniendo can_confirm=false. M3-T1 EN PROGRESO, pruebas ficticias
hasta MVP; confirmacion/activacion bloqueadas.

## 2026-10-14 — M3-T1 §242: storage interno de representacion

Migracion nueva e41c5b8a2d90 tras d39e2b0f841c: columna JSONB nullable sin backfill,
constraint de objeto y prohibicion de status confirmado cuando material no sea NULL.
Modelo ORM alineado con SQL NULL real. RLS/privilegios previos conservados; SQL solo
exige objeto y barrera de status, no valida el contrato completo del envelope.
API del nuevo campo todavia no conectada.

Upgrade aplicado primero en base fija aislada tras verificar head anterior/roles;
runner EXPECTED_HEAD actualizado solo despues del exito e incorpora cinco suites
de representacion. 116 pruebas relacionadas aprobadas en 1.00 s: almacenamiento,
roundtrip/null, rechazo de JSON no objeto, barrera real SQL de confirmacion,
lectura/escritura propia y rechazo de tenant ajeno, contratos/binding/evaluador y
guardas runner. Dos aserciones iniciales de nombre fijo corregidas para constraints
generadas por convencion SQLAlchemy; comparacion del constraint_name real.
Alembic check aislado sin drift; Ruff/Black correctos.

Upgrade local de desarrollo aplicado despues de pruebas, con host/base/head
verificados: conteos de expedientes y registros de politica conservados, columna
nueva NULL en todos los expedientes previos. Backend health 200. No datos/documentos
operativos aportados ni politica habilitada. Downgrade definido, no ensayado.
Proximo: CRUD del documento/binding con nuevos contratos y gates, cobertura EIPD
pendiente conservada. M3-T1 EN PROGRESO; pruebas ficticias hasta MVP;
confirmacion/activacion bloqueadas.

## 2026-10-14 — M3-T1 §241: contratos futuros sin ciclo de imports

Tipos de representacion centralizados en schemas/licitud con facade compatible en
sensitive_representation. Preparados subcontratos Create/Update/Out separados para
futura persistencia: entrada documento sin binding, salida envelope servidor, root
cerrado. API activa sigue usando clases anteriores, sin nuevo campo aceptado.
Model_fields_set distingue omitido/null/aporte; validator scope null conservado.

Comparacion antes/despues: JSON schemas de tres modelos API activos y tres modelos
de representacion identicos; hash de documento ficticio identico. No reescritura
de datos/hashes historicos. 19 pruebas nuevas de contratos futuros, mas 88 anteriores:
107 aprobadas en 0.32 s con entorno aislado verificado; Ruff/Black correctos.
No migracion, ORM/CRUD o conexion API nueva. Proximo: implementar conjunto coherente
de persistencia y gates antes de cambiar tipos usados por endpoints.
M3-T1 EN PROGRESO; pruebas ficticias hasta MVP; confirmacion/activacion bloqueadas.

## 2026-10-14 — M3-T1 §240: plan persistente coherente de representacion

Revisados puntos concretos ORM, contratos, CRUD/locks y patron migracion research.
Plan nuevo define columna nullable sin backfill, envelope de servidor, semantica
PATCH omitido/null/reaporte, contexto tras relectura y pruebas tenant/historicas.
Evita ciclo de imports y campo API aceptado sin persistencia. Propone barrera SQL
no confirmado para nueva columna y gates conservadores, aun con material completo.

Limite EIPD explicitado: metadatos antiguos no cubren nuevo documento; requiere
contexto sucesor antes de nueva revision, sin reinterpretar hashes historicos.
Readiness debe informar cobertura pendiente, no vigencia global indebida. Plan
solamente; sin migracion/CRUD/API implementados o tests nuevos. Proximo: integrar
contratos/modelo/migracion/CRUD como conjunto probado en base aislada. M3-T1 EN
PROGRESO; pruebas ficticias hasta MVP; confirmacion/activacion bloqueadas.

## 2026-10-14 — M3-T1 §239: evaluador documental de representacion

Evaluador puro separado: no_aplicable/incompleto/requiere_revision/completo y motivos
por campo/categoria. Exige referencias/analisis, clase concordante con given_by,
alcance completo RAT y concordancia sensible, evidencia referenciada y asociacion
vigente. Fechas documentadas futuras o intervalo finalizado exigen revision; fecha
final igual al dia no se marca vencida, sin plazo/caducidad inventados. evaluated_on
explicito, sin reloj interno. Flags de infancia/adolescencia/vulnerabilidad agregados
o por sujeto mantienen revision pendiente. can_confirm siempre false.

No interpretar texto libre (facultades/limitaciones/revocacion) como hecho juridico:
completo solo presencia/coherencia documental; no verifica autenticidad, contenido,
consentimiento efectivo o facultad valida. Regimenes salud/biometria/investigacion y
EIPD conservan evaluadores propios, no se sustituyen por este diagnostico. Sin API,
persistencia, politica o migracion nueva; no habilitacion de representantes.

30 pruebas nuevas y 88 relacionadas aprobadas en 0.29 s con entorno aislado verificado;
Ruff/Black correctos. Siguiente: plan de integracion persistente con binding sucesor,
alcance de evaluador y restricciones de diagnostico explicitamente conservados.
M3-T1 EN PROGRESO; pruebas ficticias hasta MVP; confirmacion/activacion bloqueadas.

## 2026-10-14 — M3-T1 §238: asociacion independiente de representacion

Nuevo contexto/binding V1 separado: UUID organizacion/tratamiento/evaluacion,
RAT canonico, base ordinaria, consentimiento ordinario y sensible. Documento/hash
con dominio propio sensitive_representation, version 1; no reemplazo ni despacho
a bindings historicos. Envelope interno cerrado, hashes hex/version; no entrada
editable de API. Helpers canonicos existentes reused sin modificarlos.

Evaluador puro de asociacion: vigente/requiere_revision, motivos de ausencia,
contexto obsoleto y documento obsoleto; ambos cambios se informan juntos. Contexto
invalido no se oculta por documento ausente. Reaporte explicito produce nuevo
binding sin mutar anterior; can_confirm siempre false. Identidad vigente no
acredita facultades, aplicabilidad o autenticidad del material proporcionado.

19 pruebas nuevas de binding; conjunto con 39 de schema y 11 de research_binding:
69 aprobadas en 0.28 s con entorno aislado verificado. Ruff/Black correctos. Sin
persistencia, endpoints, migracion o cambio de politica. Siguiente: definir el
evaluador documental conservador y su matriz antes de integrar persistencia/gates.
M3-T1 EN PROGRESO; pruebas ficticias hasta MVP; confirmacion/activacion bloqueadas.

## 2026-10-14 — M3-T1 §237: contrato documental de representacion sensible

Nuevo SensitiveRepresentationAssessmentV1 separado en schemas/sensitive_representation,
sin importar/conectar en API o modelo persistente. Contrato version 1 cerrado,
clases representante_legal/mandatario, referencias/analisis, alcance SpecialScopeV1,
fechas documentadas y evidencia ContractEvidenceV1. Borrador incompleto admite None;
texto aportado vacio, extras, clases/version desconocidas y intervalo invertido
rechazados. Sin caducidad inferida, binding/actor/hashes editables ni flags de permiso.

39 pruebas ficticias aprobadas en 0.22 s: parcialidad, inyeccion, alcance ambiguo,
intervalos, roundtrip y listas independientes. Ejecutadas con entorno de base fija
verificado por helper seguro por fixtures globales; no datos operativos. Ruff/Black
correctos. No evaluador de facultad/readiness, persistencia o API nueva. Schema forma
valida no autoriza ni acredita aplicabilidad. Proximo: binding sucesor separado y
matriz de integracion antes de persistencia. M3-T1 EN PROGRESO; pruebas ficticias
hasta MVP; confirmacion/activacion bloqueadas.

## 2026-10-14 — M3-T1 §236: siguiente bloque funcional de representacion

Contrastado backlog integral con codigo: given_by distingue titular/representante/
mandatario; acreditacion sensible completa sigue pendiente. Preparado diseño
preliminar separado con campos candidatos, matriz, limites y secuencia schema ->
binding -> persistencia -> readiness. Requisitos del producto, no criterio juridico
ni ruta habilitada. Primera etapa solo forma/documentacion, can_confirm=false.

Backlog corrige contador historico global a CI 3977 en commit 7f94bbf, sin extender
aprobacion a commits posteriores. CI 865c6f9 en curso al consultar; no resultado
remoto de concurrencia afirmado. Solo diseño/docs, no tests nuevos ni cambios de
codigo/datos/politica. Proximo concreto: revisar/fijar schema V1 y pruebas puras
ficticias. M3-T1 EN PROGRESO; pruebas ficticias hasta MVP, empresa real posterior;
confirmacion/activacion bloqueadas.

## 2026-10-14 — M3-T1 §235: priorizar CI del ultimo commit de PR

Workflow CI agrupa ejecuciones por workflow/ref; cancel-in-progress solo en evento
pull_request. Nuevo commit del mismo PR cancela runs anteriores del mismo grupo;
main/master no cancelan run activo mediante esta condicion. Jobs, tests, permisos
y triggers conservados. YAML parseado y expresiones comprobadas; sintaxis basada
en documentacion oficial GitHub Actions de control de concurrencia.

Observacion previa: runs de dd30556 y 1d53ceb simultaneos; 35cb46f y 7f94bbf ya
aprobados. Configuracion nueva todavia no publicada ni observada en GitHub; no
cancelacion manual. Runs antiguos sin grupo no se presumen cancelados al primer
push. No repetir tests de producto para configuracion de scheduler. No merge,
despliegue o cambios de politica/datos; PR #30 draft y M3-T1 EN PROGRESO.
Pruebas ficticias hasta MVP; confirmacion/activacion bloqueadas.

## 2026-10-14 — M3-T1 §234: revision de politica global y limite SQL

Inspeccion servicios eipd_policy_store y migraciones global audit/personal authority:
entradas personales derivan actor bloqueado, primitivas exigen rol administrativo,
publicacion/seleccion rechazan activation distinta de deshabilitada; seleccion
con advisory exclusivo y selector FOR UPDATE, lectura transaccional con locks
compartidos y READ COMMITTED. SQL limita privilegios, integridad y autoridad.

Precision: payload_identity SQL no exige activation deshabilitada. No afirmar
bloqueo SQL equivalente al servicio ni proteccion ante escritura SQL de canal
privilegiado fuera de API. Este limite de confianza no habilita endpoint; no se
introduce migracion o cambio operativo. Revision focal, no cierre de seguridad.

Corregido docstring obsoleto Sin API administrativa en eipd_policy_store: API
conectada via entradas personales y gestion transaccional de dependencia; distingue
primitivas internas y barrera de activation del servicio. Solo comentario/docs,
funcionalidad sin cambios. Ruff/Black del archivo correctos; sin repeticion de tests.
M3-T1 EN PROGRESO; pruebas ficticias hasta MVP; confirmacion/activacion bloqueadas.

## 2026-10-14 — M3-T1 §233: revision focal de rutas sensibles

Inspeccion manual de api/licitud.py, api/eipd_admin.py, db/eipd_admin.py y caminos
de revision/historia/politica seleccionada en services/licitud.py; contexto
services/eipd_confirmation.py. Lecturas view_content y escrituras edit_content,
suscripcion requerida y header tenant UUID. Historia valida padre y filtra evento
por assessment/organization; escritura revalida serie/borrador con filtros tenant
bajo locks y rechaza continuar con contexto V2. Politica habilitada no admitida en
canal operativo revisado. Dependencia admin verifica JWT, canal limitado y actor
personal antes de operar, con commit/rollback transaccional.

No hallazgo accionable nuevo en estos caminos. Revision focal, NO revision completa
de 198 archivos del PR ni aprobacion independiente/humana/seguridad global. No
nuevos tests para lectura de codigo; evidencia automatizada §232 referida al commit
7f94bbf. CI del ultimo commit documental 35cb46f en curso al iniciar esta revision;
no se presume aprobado por el resultado anterior.

PR #30 draft; sin merge/despliegue/cambio de permisos o politica. M3-T1 EN PROGRESO;
pruebas ficticias hasta MVP; confirmacion/activacion operativas bloqueadas.

## 2026-10-14 — M3-T1 §232: CI remoto aprobado en PR borrador

PR #30 creado en borrador sobre main y adjunto al chat:
https://github.com/alejriq-are/CumpleIA/pull/30
CI success para commit 7f94bbf1924792a7a11b1a4b6d314d1bdcc35f5d:
https://github.com/alejriq-are/CumpleIA/actions/runs/38593979233
Backend: pytest tests/ completo, 3977 passed en 624.62 s; job 11m21s. Lint, Black,
preparacion DB, migraciones y seed cuestionario correctos en runner GitHub aislado.
Frontend Node 22: instalacion lockfile, ESLint, tipos, instalacion Chromium,
23 pruebas ficticias EIPD y Prettier aprobados; job 59 s.

Resultado ligado a ese commit, no garantia de futuros commits. PR sigue draft,
sin reviewDecision registrado; mergeStateStatus CLEAN no equivale a revision o
permiso para merge. No fusion ni despliegue. Suite completa backend aprobada en
CI no prueba login real/frontend RAT autenticado ni valida externamente fuentes.

Pendientes de esta entrega: revision tecnica del alcance/migraciones; desarrollo
y validacion restantes del MVP. Fuentes/aceptacion operativas pendientes, politica
deshabilitada; empresa/revision autentica diferidas hasta MVP por acuerdo usuario.
Pruebas ficticias hasta MVP, M3-T1 EN PROGRESO y confirmacion/activacion bloqueadas.
Solo registro documental; codigo/politica/datos locales sin cambios.

## 2026-10-14 — M3-T1 §231: controles globales backend aprobados

Preflight CI detecto imports seed_e2e y migracion historica, mas formato de seed,
servicio RAT y test activacion. Ruff ordena imports seed; Black normaliza los tres
archivos. Comparacion AST confirma codigo identico en servicio/test y cuerpo seed
identico excluyendo imports ordenados. Seed no ejecutado, ningun dato creado.

Migracion aplicada 5997a757f17b intacta por regla append-only AGENTS.md. Excepcion
Ruff por archivo exacto limitada a I001 (orden imports); sin exclusion de otras
reglas o migraciones. Ruff global aprobado; Black global 230 archivos correctos.
No cambio funcional, tests de regresion §230 no repetidos para formato. No suite
integral del producto ni CI remoto. Politica/datos/permisos sin cambios; M3-T1 EN
PROGRESO, pruebas ficticias hasta MVP; confirmacion/activacion bloqueadas.

## 2026-10-13 — M3-T1 §230: regresion EIPD backend consolidada

Runner seguro scripts.run_eipd_tests ejecutado en commit 321a64c: 642 pruebas
aprobadas en 234.27 s, 26 suites focalizadas del catalogo TARGETS. Base fija aislada,
head y app_user sin bypass/superuser verificados antes; misma verificacion posterior
correcta, registro de politica de pruebas vacio. No creacion/borrado de DB ni uso
de expediente operativo. Credenciales no copiadas a documentacion.

Cubre investigacion/bindings, frontera/screening/controles, metadatos/requisitos,
escritura negativa, almacenamiento/lectura, APIs y concurrencia del catalogo.
No suite completa del backend: otros modulos y servicios fuera de TARGETS no se
presentan como probados; no nueva validacion externa de fuentes o aceptacion.
Solo registro documental, codigo/politica/datos operativos sin cambios. M3-T1 EN
PROGRESO; pruebas ficticias hasta MVP; confirmacion/activacion bloqueadas.

## 2026-10-13 — M3-T1 §229: control de formato frontend aprobado

Preflight de formato exigido por CI detecto seis archivos de codigo y un artefacto
generado. Aplicado Prettier solo a esos seis archivos: layouts admin/dashboard,
consulta EIPD, cliente y dos suites EIPD. .prettierignore excluye test-results y
playwright-report. Sin cambio de comportamiento, reglas de negocio o dependencias.

Controles completos del job frontend ejecutados localmente con Node 22.23.3 y
CI=true: Prettier global correcto, ESLint y tipos aprobados, 23 pruebas ficticias
EIPD aprobadas (4.2 s). No GitHub remoto ni ejecucion RAT autenticado, build no
repetido para formato. Politica/datos/permisos sin cambios. M3-T1 EN PROGRESO;
pruebas ficticias hasta MVP; confirmacion/activacion bloqueadas.

## 2026-10-13 — M3-T1 §228: pruebas ficticias EIPD en CI

Job frontend CI instala Chromium con dependencias y ejecuta explicitamente solo
las suites eipd-api-client y eipd-consultation. Sin rat.spec.ts, servicios reales,
secrets o fixture autenticado. Nombre job corregido Node.js 22; reglas de disparo
main/master/PR sin cambios. Verificacion local del comando exacto con CI=true,
Node 22.23.3 y Next 15.5.27: 23 aprobadas en 3.9 s. YAML parseado y paso verificado.

No corrida remota de GitHub ni nueva instalacion Chromium en runner limpio;
instalacion Linux a cargo de Playwright en CI. No nueva capacidad operativa.
Politica/datos/servidor sin cambios; M3-T1 EN PROGRESO y pruebas ficticias hasta MVP;
confirmacion/activacion siguen bloqueadas.

## 2026-10-13 — M3-T1 §227: aviso ficticio comprobado en movil

Captura usuario Edge Responsive 390 x 749 en consulta interna local: aviso superior
completo y legible indica uso exclusivo de datos ficticios hasta version MVP,
M3-T1 en progreso y confirmacion/activacion EIPD bloqueadas. Titulo y explicacion
solo consulta visibles. Completa evidencia visual pendiente del aviso §218, fuera
de encuadre en §225. No se copian email ni identificadores de la captura.

Sin medicion instrumental de overflow, comprobacion HTTP nueva o prueba de 401.
Errores visibles de extensiones y mensajes Fast Refresh no acreditan fallo API.
Solo documentacion; codigo/datos/permisos/politica sin cambios, tests no repetidos.
M3-T1 EN PROGRESO; pruebas ficticias hasta MVP; bloqueos operativos preservados.

## 2026-10-13 — M3-T1 §226: ESLint directo en frontend

npm run lint usa ESLint CLI en archivos js/jsx/ts/tsx de todo frontend; excluye
.next/test-results/playwright-report, node_modules ignorado por ESLint. Conserva
next/core-web-vitals y reglas Hooks; incluye e2e/config/middleware ademas del codigo
habitual. Sin paquetes nuevos ni cambio de reglas. CI consume el mismo script.

Callback Playwright use renombrado provideFixture para evitar falso positivo Hooks;
misma llamada/ciclo/limpieza del fixture RAT. ESLint sin errores/avisos y tipos
aprobados. Playwright --list descubre 25 pruebas en 3 archivos: solo descubrimiento,
no ejecucion de RAT ni nuevas pruebas de login. Regresion §223 no repetida para
renombre local y comando lint. El aviso de next lint desaparece en npm run lint;
el chequeo interno del build sigue administrado por Next.

Servidor/politica/datos sin cambios. M3-T1 EN PROGRESO; pruebas ficticias hasta MVP;
confirmacion/activacion bloqueadas.

## 2026-10-13 — M3-T1 §225: comprobacion visual tras actualizar Next

Dos capturas del usuario en Edge Responsive 390 x 749, consulta interna local tras
reinicio §224. Primera: Requisitos de revision, expediente borrador y politica con
fuentes pendientes, aceptacion pendiente, habilitacion deshabilitada. Segunda:
Revision guardada muestra Requiere cambios, fundamento expresamente ficticio,
referencia/fecha originales, politica registrada deshabilitada y metadatos contexto
version 2/cobertura investigacion. Aviso historico visible: no acredita vigencia
actual. Bloques de requisitos/politica actual no aparecen entre formulario y evento.

Texto legible en area capturada; sin medicion instrumental de overflow. Consola
muestra errores de extensiones, no un fallo API visible. No status HTTP de fetch
expuesto en estas capturas; no se declara prueba Network 200 ni ausencia de errores
ocultos. Aviso superior de datos ficticios fuera de encuadre, no verificado aqui.
No nueva escritura ni prueba de login/recuperacion 401. Solo registro documental;
tests previos no repetidos. M3-T1 EN PROGRESO; pruebas ficticias hasta MVP;
confirmacion/activacion siguen bloqueadas.

## 2026-10-13 — M3-T1 §224: actualizacion aplicada al frontend local

Identificados y detenidos solo procesos Next/npm del frontend en puerto 3000,
version anterior 15.0.0. npm ci desde lockfile instala 386 paquetes; version instalada
Next 15.5.27 comprobada. Reiniciado npm run dev con Node 22.23.3: Next 15.5.27 listo
en 1056 ms en localhost:3000. No cambios de .env, credenciales ni backend.

Comprobacion HTTP sin sesion: /login 200; /admin/licitud-validation 307 Location
/login; backend /health 200. No se atribuye prueba de acceso autenticado ni CSS
visual; regresion/build aislados aprobados en §223, sin repetir. Dependencias
locales ya actualizadas; no despliegue externo ni cambios de politica/datos.
M3-T1 EN PROGRESO; pruebas ficticias hasta MVP; confirmacion/activacion bloqueadas.

## 2026-10-13 — M3-T1 §223: actualizacion Next.js corregida

Next y eslint-config-next fijados de 15.0.0 a 15.5.27; package-lock actualizado y
coherencia de versiones raiz/resueltas comprobada. React 18 conservado. Release
publicada consultada en npm; aviso oficial mayo 2026 requiere >=15.5.18 en Next 15:
https://vercel.com/changelog/next-js-may-2026-security-release
No basta antiguo parche 15.0.x para los avisos posteriores.

Instalacion y validacion en copia temporal sin .env ni node_modules previos, con
Node 22.23.3 y configuracion ficticia: 13 pruebas cliente (436 ms), 10 interacciones
Chromium (3.8 s), tipos/lint y build completo aprobados. Manifiestos copiados tras
exito; copia eliminada. Servidor activo/node_modules originales NO actualizados:
requiere npm ci y reinicio local antes de afirmar aplicacion efectiva de la correccion.
No despliegue, login integrado o CI remoto. No afirmacion de ausencia global de CVE.

Avisos existentes de tooling/cache y deprecacion next lint permanecen; migracion
ESLint CLI diferida. Politica/datos/permisos sin cambios. M3-T1 EN PROGRESO;
pruebas ficticias hasta MVP; confirmacion/activacion bloqueadas.

## 2026-10-13 — M3-T1 §222: instalacion limpia y reproducible

Node 22.23.3: npm ci instala 387 paquetes desde lockfile en copia temporal sin .env
ni node_modules enlazados. Tipos/lint, 13 pruebas cliente (457 ms), 10 interacciones
Chromium (3.8 s) y build completo aprobados con configuracion ficticia. Copia
retirada al finalizar; servidor/datos/permisos/politica sin cambios. CI cambia npm
install por npm ci y cache usa package-lock.json. Paquetes/lockfile sin cambios.

GitHub no registra runs ni PR abierto para esta rama: workflow solo push main/master
y pull_request a esas ramas. No se declara CI remoto aprobado. No login integrado
ni despliegue. M3-T1 EN PROGRESO; pruebas ficticias hasta MVP; activacion bloqueada.

Instalacion informa deprecaciones existentes de tooling y aviso de seguridad de
Next.js 15.0.0. Aviso oficial contrastado: https://nextjs.org/blog/CVE-2025-66478
Actualizacion a release corregida y validacion de compatibilidad quedan pendientes
prioritarios; compilacion exitosa no elimina ese aviso ni acredita seguridad global.

## 2026-10-13 — M3-T1 §221: runtime frontend Node 22

Node 22 instalado en paralelo y validado (22.23.3, npm 10.9.9). Frontend .nvmrc fija
major 22; CI setup-node usa ese archivo como unica referencia. No cambios de
paquetes/lockfiles, servidor activo ni backend. Para nuevos procesos locales usar
nvm install/use desde frontend; no se modifica el alias global de Node.

13 pruebas cliente (371 ms), 10 interacciones Chromium (3.9 s), tipos/lint y build
completo correctos con Node 22. Compilacion en copia temporal sin .env, con valores
ficticios y dependencias instaladas enlazadas. Aviso Supabase Node 20 ausente;
avisos webpack de cache permanecen sin fallo. No corrida remota de CI ni prueba
instalacion limpia de dependencias; no login integrado o despliegue. M3-T1 EN
PROGRESO, pruebas ficticias hasta MVP; confirmacion/activacion bloqueadas.

## 2026-10-13 — M3-T1 §220: compilacion de produccion y regresion frontend

Comprobado commit d300a6c: 13 pruebas cliente (427 ms) y 10 interacciones Chromium
(3.9 s), todas aprobadas. next build completo: compilacion, tipos/lint, paginas y
trazas correctos; incluye /admin/licitud-validation y /login. Copia temporal de
fuentes sin .env ni artefactos previos, dependencias instaladas enlazadas y valores
publicos ficticios; copia retirada al finalizar. No alteracion de .next del servidor
de desarrollo, politica, datos o permisos; no despliegue ni prueba de login real.

Build informa aviso de Supabase sobre Node 20 y recomendacion de Node 22 o superior;
pendiente validar actualizacion del runtime, sin cambiar dependencias en esta etapa.
Avisos de cache webpack sin fallo de compilacion. La compilacion no acredita MVP
completo ni aceptacion juridica. Pruebas ficticias hasta MVP; M3-T1 EN PROGRESO y
confirmacion/activacion bloqueadas.

## 2026-10-13 — M3-T1 §219: recuperacion visible de sesion

Consulta interna muestra enlace Volver a iniciar sesion a /login ante ApiError 401.
Se limpian resultados anteriores y el enlace al cambiar identificadores o iniciar
otra consulta. Otros errores no ofrecen este enlace. No redireccion automatica,
renovacion de token ni persistencia de identificadores/credenciales. Permisos y
politica operativos sin cambios; pruebas ficticias hasta MVP.

10 interacciones Chromium aprobadas (4.1 s), tipos/lint correctos. Nueva prueba
simula 401 tras resultado, comprueba enlace y retirada/recuperacion; prueba 403
existente confirma ausencia del enlace. Mock del componente, no login integrado.
Confirmacion y activacion siguen bloqueadas; M3-T1 EN PROGRESO.

## 2026-10-13 — M3-T1 §218: aviso visible de pruebas ficticias

La consulta interna recuerda utilizar unicamente datos ficticios hasta disponer de
la version MVP, conforme al acuerdo de desarrollo del usuario. Mantiene el aviso
M3-T1 en progreso y confirmacion/activacion bloqueadas. Es una instruccion visible,
no un detector automatico de datos reales ni una nueva barrera de servidor.
Sin cambios de politica, permisos, datos o endpoints. Comprobacion de visibilidad
incluida en la interaccion existente de consulta; 9 interacciones Chromium aprobadas
(3.9 s), tipos y lint correctos. No comprobacion de CSS real ni sesion integrada.

## 2026-10-13 — M3-T1 §217: estados ficticios de politica en interfaz

Nueva interaccion con tres combinaciones sinteticas: fuentes verificadas/aceptacion
pendiente/deshabilitada; verificadas/aceptada/deshabilitada; verificadas/aceptada/
habilitada. Labels segun registro, aviso sin autoridad, requisitos pendientes y
sin botones de confirmar/activar/aprobar en todos los casos. Mock del componente;
no politica publicada ni cambio de registro operativo. 9 interacciones Chromium
aprobadas (3.7 s), tipos/lint correctos. Cliente/backend sin cambios; tests/docs solo.
No captura CSS real ni aceptacion juridica. M3-T1 EN PROGRESO;
revisiones ficticias hasta MVP; confirmacion/activacion operativas bloqueadas.

## 2026-10-13 — M3-T1 §216: estado actual separado de historia

Captura usuario Edge Responsive 390 x 749 tras Consultar revision: evento historico
Requiere cambios, referencia/fundamento/fecha originales y aviso historico visibles.
Entre formulario y evento no aparecen Estado de politica ni Vinculo ultima revision.
Network /v2 tipo fetch 200 visible. Politica registrada del evento conserva su
referencia; no se interpreta como estado actual. Textos ajustados en area capturada.

Completa alternancia manual del bloque nuevo §§214-215. No estados habilitados reales
ni nueva medicion de overflow. Solo registro documental; tests previos no repetidos;
codigo/datos/permisos sin cambios. M3-T1 EN PROGRESO;
revisiones ficticias hasta MVP; confirmacion/activacion bloqueadas.

## 2026-10-13 — M3-T1 §215: comprobacion visual de estado de politica

Captura usuario Edge Responsive 480 x 749: Estado de la politica EIPD muestra fuentes
pendientes de verificacion, aceptacion pendiente y habilitacion deshabilitada, con
aviso sin autoridad. Vinculo ultima revision vigente separado; Continuar mantiene
requisitos pendientes (252 motivos). Network readiness 200 visible; no headers
inspeccionados. Textos ajustados en area capturada, sin medicion nueva de overflow.

Comprobacion manual con expediente ficticio; no pruebas de otros estados reales ni
alternancia historica del bloque nuevo en esta captura. Sin cambios de codigo/datos;
tests previos no repetidos. M3-T1 EN PROGRESO; revisiones ficticias hasta MVP;
confirmacion/activacion bloqueadas.

## 2026-10-13 — M3-T1 §214: estado actual de politica visible en consulta

Cliente readiness V3 proyecta sources_status/acceptance_status/activation existentes
como policy_status, null fuera de V3. Enum cerrado y coherencia de habilitada con
fuentes verificadas/aceptacion aceptada; no inferencia ni escritura. Vista Estado de
la politica EIPD con etiquetas españolas y aviso sin autoridad; separada de historia.
Consulta de evento limpia bloque. Estado registrado no verifica externamente fuentes.

13 pruebas cliente (510 ms), 8 interacciones Chromium (3.4 s), tipos/lint aprobados.
Casos nuevos: estados pendientes/habilitados sinteticos, valores desconocidos,
incoherencia y null; bloque visible y retirada al consultar historia. Fixtures
mockeados, no sesion real/CSS completa. Inspeccion manual pendiente. Backend,
politica/datos/permisos sin cambios. M3-T1 EN PROGRESO;
confirmacion/activacion bloqueadas; revisiones ficticias hasta MVP.

## 2026-10-13 — M3-T1 §213: simulacion ficticia de revision de desarrollo

Incorporada aclaracion del usuario: revisiones/pruebas ficticias hasta MVP; empresa
real posterior, sin revisor real requerido ahora. Expediente pasa a simulacion, campos
de aceptacion autentica diferidos. Cuatro casos nuevos para dos decisiones negativas
con politica pendiente/deshabilitada e identidad vigente: barreras preservadas e
inputs inmutables. Modulo politica 125 aprobadas (0.74 s), base aislada verificada;
Black/Ruff correctos. Solo tests/docs; politica/expediente operativos sin cambios.
M3-T1 EN PROGRESO; confirmacion/activacion bloqueadas.

## 2026-10-13 — M3-T1 §212: expediente de revision de aceptacion

Preparado [expediente revisable](m3-t1-expediente-revision.md) con commit tecnico
verificado, referencias de balance/fuentes/trazabilidad y registro pendiente de
responsable/decision/evidencia. No UUID o aceptaciones inventadas. Define condiciones
previas a propuesta de habilitacion; no modifica politica/expediente/permisos.
Solo documentacion; tests no repetidos. M3-T1 EN PROGRESO;
fuentes/aceptacion pendientes; confirmacion/activacion bloqueadas.

## 2026-10-13 — M3-T1 §211: regresion conjunta tras ampliacion de cobertura

545 pruebas aprobadas en 8.39 s, una misma corrida de servicios biometrico, documento
EIPD y politica ampliados, mas API controls v3 readiness, response v2 y negativas v2.
Base aislada/head/registro vacio/runtime restringido verificados antes de pytest.
No suite completa del repositorio ni nuevas pruebas de fuentes externas.

Comprobacion conjunta de cambios §§206-210 con controles/lecturas/escritura negativa.
Codigo operativo, politica y expedientes sin cambios. No nuevos tests en esta etapa;
solo registro de regresion. Proximo avance: preparar expediente de revision de
aceptacion con referencias, campos pendientes y responsable por designar; no seguir
ampliando combinaciones sin brecha concreta. M3-T1 EN PROGRESO;
fuentes/aceptacion pendientes; confirmacion/activacion bloqueadas.

## 2026-10-13 — M3-T1 §210: registros individuales de fuentes de politica

Matriz SourceRecordV1 documentada; nueve casos nuevos de campos omitidos en segundo
registro. Primera fuente completa no compensa, errores de indice/campo precisos e
input inmutable. Modulo politica 121 aprobadas (0.69 s), base aislada verificada;
Black/Ruff correctos. No verificacion externa por pasar schema. Solo tests/docs;
politica/expediente sin cambios. M3-T1 EN PROGRESO;
aceptacion pendiente; confirmacion/activacion bloqueadas.

## 2026-10-13 — M3-T1 §209: evidencia obligatoria de aceptacion de politica

Ocho casos nuevos: cuatro registros de aceptacion omitidos individualmente con
activation habilitada/deshabilitada. Contrato rechaza etiqueta aceptada incompleta
sin mutar input. Modulo de politica 112 aprobadas (0.68 s), base aislada verificada;
Black/Ruff correctos. Solo tests/documentacion; politica/expediente operativos sin
cambios. M3-T1 EN PROGRESO; aceptacion pendiente; confirmacion/activacion bloqueadas.

## 2026-10-13 — M3-T1 §208: segunda fuente documental EIPD

Revisada trazabilidad del bloque de fuentes y añadidos cinco casos para segunda fuente
incompleta. Diagnostico indice/campo correcto, documento no preparado e inmutabilidad.
Modulo EIPD completo 164 aprobadas en 0.39 s, base aislada verificada; Black/Ruff
correctos. Solo tests/documentacion; fuentes reales/politica/expediente sin cambios.
M3-T1 EN PROGRESO; aceptacion pendiente; confirmacion/activacion bloqueadas.

## 2026-10-13 — M3-T1 §207: respuestas y evidencia parcial multisistema

14 casos nuevos sobre segundo sistema: negativas/pendientes, fundamento vacio y
evidencia parcial. Diagnostico y categoria precisos, bloqueo e inmutabilidad.
Modulo completo 243 aprobadas en base aislada verificada; Black/Ruff correctos.
Solo tests/documentacion; evaluador/politica/expediente sin cambios.
M3-T1 EN PROGRESO; aceptacion pendiente; confirmacion/activacion bloqueadas.

## 2026-10-13 — M3-T1 §206: omisiones en segundo sistema biometrico

15 casos nuevos parametrizados: textos, respuestas y evidencia del segundo sistema
no aprovechan completitud del primero. Aserciones de indice/campo/categoria,
can_confirm falso e inmutabilidad. Modulo completo 229 aprobadas (0.59 s), base
aislada verificada antes de pytest; Black/Ruff aprobados. [Trazabilidad](m3-t1-evidencias-rutas-eipd.md)
actualizada con limites. Solo tests/documentacion; evaluador/politica/expediente sin
cambios. M3-T1 EN PROGRESO; aceptacion pendiente; confirmacion/activacion bloqueadas.

## 2026-10-13 — M3-T1 §205: trazabilidad estatica de campos de excepciones

[Lista de evidencias](m3-t1-evidencias-rutas-eipd.md) ampliada con campos y pruebas
especificas localizadas. Revision de codigo de tests, no ejecucion nueva ni cobertura
integral medida. Caso multisistema localizado omite solo canal de derechos del segundo
sistema: pendiente verificar/ampliar omision individual de otros campos posteriores.
Documento/fuentes/politica requieren trazabilidad propia. Solo documentacion;
M3-T1 EN PROGRESO; aceptacion pendiente; confirmacion/activacion bloqueadas.

## 2026-10-13 — M3-T1 §204: ensayo sintetico de frontera y requisitos

60 pruebas existentes aprobadas en 9.23 s: prepared frontier HTTP, frontier v2 y
requisitos de revision. Base aislada/head/registro vacio/runtime verificados antes de
pytest. Ensayo sensible/biometrico, material parcial/obsoleto y barreras globales;
fixture investigacion completo conserva bloqueo. [Lista de evidencia](m3-t1-evidencias-rutas-eipd.md)
ampliada con trazabilidad por grupo y limites. No acredita cada campo ni aceptacion
juridica. Expediente/politica operativos sin cambios. M3-T1 EN PROGRESO;
fuentes/aceptacion pendientes; confirmacion/activacion bloqueadas.

## 2026-10-13 — M3-T1 §203: lista revisable de evidencias por ruta

Creada [lista de evidencias](m3-t1-evidencias-rutas-eipd.md), basada en schemas reales:
contexto/derecho/foro/necesidad/resguardos, sensible, biometrica/sistemas, documento
EIPD y politica. Todas las filas pendientes; evidencia candidata no acredita hechos
ni aceptacion. No inventar revisores o documentos. Proximo ensayo en fixture dedicado
admitido de base aislada; expediente de investigacion operativo sin cambios.
Solo documentacion, tests no repetidos. M3-T1 EN PROGRESO;
fuentes/aceptacion pendientes; confirmacion/activacion bloqueadas.

## 2026-10-13 — M3-T1 §202: contraste normativo por ruta excepcional

Ampliado [inventario EIPD](m3-t1-fuentes-eipd.md): sensible_derechos relacionado con
16 d; biometrica con cadena 16 ter / 16 bis inciso segundo d; impacto con 15 ter.
Separadas condiciones legales y fronteras tecnicas de eipd_frontier.py. Lectura
inicial, no aceptacion juridica ni fuente declarada verificada. Fixture de investigacion
no se fuerza a frontera excepcional. Solo documentacion; politica/expediente sin cambios.
M3-T1 EN PROGRESO; fuentes/aceptacion pendientes; confirmacion/activacion bloqueadas.

## 2026-10-13 — M3-T1 §201: inventario inicial de fuentes EIPD

[Inventario y brechas](m3-t1-fuentes-eipd.md): fuente BCN/PDF articulo 15 ter localizada,
version y fechas identificadas; contraste con campos documentales y politica interna.
Lista/orientaciones especificas de Agencia no identificadas en busqueda limitada;
no se afirma inexistencia ni se marca fuentes verificadas. Aceptacion juridica y por
ruta pendientes. Baseline reformado fijo; politica/expediente sin cambios.
Solo documentacion, sin nuevos tests. M3-T1 EN PROGRESO;
confirmacion/activacion bloqueadas.

## 2026-10-13 — M3-T1 §200: balance de evidencia y siguientes criterios

Consolidado [balance de validacion](m3-t1-balance-validacion.md) con evidencias de
vista movil, sesiones, lecturas, historia y corridas aisladas §§197-199. No suma
conteos como cobertura integral. Explicita pendientes de fuentes/aceptacion, politica
operativa deshabilitada, escritura/reciprocidad y alcance de regimenes.
Proximo: inventario de referencias oficiales y brechas para habilitacion excepcional,
sin activar politica ni expediente. Solo documentacion; tests no repetidos.
M3-T1 EN PROGRESO; confirmacion/activacion bloqueadas.

## 2026-10-13 — M3-T1 §199: regresion focalizada de concurrencia

Suites existentes test_eipd_negative_review_v2_concurrency y
test_api_eipd_admin_concurrency: 26 aprobadas en 8.18 s. build_environment y
verify_destination comprueban base aislada/head/registro vacio y runtime restringido
antes de pytest; no cambios de politica o expedientes operativos.

Casos de espera y recarga de material/politica, commit/rollback, revisiones negativas
simultaneas sin eventos parciales/perdidos, cancelacion y reintento; revocacion de
facultades administrativas y conflictos de seleccion/publicacion. Fixtures sinteticas,
no ensayo de usuarios concurrentes reales ni suite completa. Registro documental;
codigo y permisos sin cambios. M3-T1 EN PROGRESO; fuentes/aceptacion pendientes;
confirmacion/activacion bloqueadas.

## 2026-10-13 — M3-T1 §198: regresion focalizada de permisos y confirmacion

Ejecutadas suites existentes test_api_eipd_resolution_reviews,
test_api_eipd_review_response_v2, test_api_eipd_review_prerequisites_v3 y
test_api_eipd_confirmation_v2: 45 aprobadas en 18.24 s. build_environment y
verify_destination verifican base aislada fija/head/registro vacio y runtime
app_user restringido antes de pytest. Expedientes operativos sin cambios.

Casos incluyen rechazo de organizacion ajena, permiso de escritura, lectura y
respuesta historica v2, diagnosticos por decision y barreras/identidad de confirmacion.
Fixtures sinteticas de politicas y autenticacion: resultados no habilitan politica
operativa, confirmacion o activacion del expediente real de prueba. No suite completa
ni nueva prueba manual de escritura/reciprocidad entre cuentas. Codigo y permisos
sin cambios; registro documental. M3-T1 EN PROGRESO; fuentes/aceptacion pendientes;
confirmacion/activacion bloqueadas.

## 2026-10-13 — M3-T1 §197: regresion focalizada de escritura EIPD

Ejecutadas suites existentes test_api_eipd_negative_review_v2 y
test_api_eipd_resolution_writer_v2: 14 aprobadas en 6.91 s. Antes de pytest se aplican
build_environment y verify_destination del ejecutor: base aislada fija, head previsto,
registro global vacio y runtime app_user sin bypass/superuser verificados. No pytest
sobre base operativa. Fixtures sinteticas y autenticacion de tests; no sesiones reales.

Cobertura focal: persistencia negativa/metadata y barreras, material rechazado sin
evento, rollback tras fallo, vinculo final/omision/reaporte, rechazo de vinculacion
inyectada por cliente y bloqueo de patch de confirmado. No suite completa ni nueva
prueba manual de escritura entre cuentas. Expediente operativo sin cambios.
Registro documental; codigo y permisos sin cambios. M3-T1 EN PROGRESO;
fuentes/aceptacion pendientes; confirmacion/activacion bloqueadas.

## 2026-10-13 — M3-T1 §196: lectura historica recuperada en sesion original

Dos capturas Edge Responsive 390 x 749 tras consulta con sesion original del ensayo:
General muestra URL historica v2 exacta, GET y 200 OK; Response muestra decision
requiere_cambios y response_schema_version 2, metadata historica. UI conserva
fundamento y referencia PRUEBA-REVISION-LECTURA-20261010 originales. Headers de
solicitud contraidos; no credenciales registradas. Identidad fuera de area capturada,
cuenta por secuencia del ensayo. Contrasta con GET historico 404 de segunda sesion
§193 y complementa contraste readiness §194-§195. No cobertura integral entre tenants.

Sin cambios de codigo, datos o permisos; registro documental, tests no repetidos.
M3-T1 EN PROGRESO; fuentes/aceptacion y cobertura restante pendientes;
confirmacion/activacion bloqueadas.

## 2026-10-13 — M3-T1 §195: requisitos recuperados en sesion original

Tras instruccion de cerrar segunda cuenta y reingresar con cuenta original, captura
Edge Responsive 390 x 749 muestra borrador, vinculo documental vigente, aviso sin
autoridad y Continuar pendiente con 252 motivos. Network muestra readiness tipo
fetch 200 (distinto de preflight tambien 200). Identidad y campos fuera del area
capturada: secuencia de cuenta por contexto del ensayo, sin inspeccion de headers.
Contrasta con rechazo 404 de segunda sesion §194; no demuestra reciprocidad completa
ni acceso a todos los endpoints. No aprobacion, confirmacion o activacion.

Sin cambios de codigo, datos o permisos; registro documental, tests no repetidos.
M3-T1 EN PROGRESO; fuentes/aceptacion y cobertura restante pendientes.

## 2026-10-13 — M3-T1 §194: requisitos EIPD rechazados con segunda sesion

Capturas del usuario con segunda cuenta visible muestran URL readiness correcta,
metodo GET, estado 404 Not Found y respuesta detail Evaluacion juridica no encontrada.
No requisitos del expediente original expuestos. Usuario reutiliza peticion RAT
reciente mediante Edit and Resend y cambia solo URL; cabeceras contraidas, sin copiar
credenciales al registro. Comprobacion manual directa del endpoint de requisitos.

Intento previo con copia antigua devolvio 401 Token expirado: acredita rechazo de
credencial vencida, no aislamiento entre organizaciones. Repeticion posterior retorna
404 descrito arriba. No inspeccion de headers, prueba de escritura, reciprocidad ni
cobertura integral RLS. Complementa lectura historica §193 y rechazo RAT §192.
Sin cambios de codigo, datos o permisos; tests no repetidos por evidencia manual.
M3-T1 EN PROGRESO; fuentes/aceptacion y cobertura restante pendientes;
confirmacion/activacion bloqueadas.

## 2026-10-12 — M3-T1 §193: lectura historica EIPD con segunda sesion

Usuario reutiliza peticion GET RAT capturada con segunda cuenta personal mediante
Edge Network Console, cambia solo URL a endpoint de lectura historica EIPD v2 del
expediente original y envia. Captura muestra URL calculada correcta, GET, estado
404 Not Found y cuerpo detail Evaluacion juridica no encontrada; sin datos del evento.
Identidad de segunda cuenta visible en pagina. Headers/auth conservados por instruccion,
no expuestos ni inspeccionados en captura. No contrasenas ni tokens copiados al registro.

Prueba manual directa de ese endpoint de lectura desde segunda sesion, complementa
rechazo RAT y redireccion UI. No acredita todos los endpoints, escritura, reciprocidad,
contenido exacto de headers ni cobertura integral RLS. No se modifican permisos ni
expediente. Tests no repetidos: registro de evidencia manual. M3-T1 EN PROGRESO;
fuentes/aceptacion y cobertura restante pendientes; confirmacion/activacion bloqueadas.

## 2026-10-12 — M3-T1 §192: segunda cuenta consulta tratamiento ajeno

Captura Edge Responsive 390 x 749 muestra segunda cuenta personal y URL del
tratamiento original con organizacion original. Mensaje Actividad de tratamiento
no encontrada; nombre y descripcion visibles vacios. Consola muestra GET RAT al
tratamiento con 404. No contenido del tratamiento original visible. Comprobacion
manual de rechazo de lectura RAT desde segunda sesion, sin inspeccion de headers,
respuesta completa o evidencia de cobertura integral RLS. API EIPD aun pendiente.

Sin cambios de codigo, permisos o datos; no completar ni guardar formulario vacio.
Registro documental; tests no repetidos. M3-T1 EN PROGRESO; fuentes/aceptacion
pendientes; confirmacion/activacion bloqueadas.

## 2026-10-12 — M3-T1 §191: segunda cuenta redirigida desde consulta interna

Usuario informa redireccion al panel al abrir consulta interna con segunda cuenta
personal. Captura Edge Responsive 390 x 749 muestra /dashboard, identidad de segunda
cuenta y panel general; consulta interna y expediente no visibles. Comprobacion
manual de barrera de navegacion administrativa, complementando §190.
No acredita rechazo de endpoints EIPD con token de segunda cuenta ni aislamiento
integral RLS/API. Sin cambios de permisos, sesiones, codigo o datos.

Registro documental; tests no repetidos. M3-T1 EN PROGRESO; fuentes/aceptacion y
prueba directa API entre cuentas pendientes; confirmacion/activacion bloqueadas.

## 2026-10-12 — M3-T1 §190: cabecera y textos del panel general

Captura de segunda cuenta muestra /dashboard, cabecera comprimida a 390 pixeles.
Se apilan marca, enlace Mi organizacion, correo y cierre bajo sm; correo ajustable,
fila con wrap en ancho mayor. Inventario (RAT) pasa a Inventario de tratamientos (RAT).
Scoring se reemplaza por evaluacion; sprint por proceso. Saludo admite correo largo.
Sin cambios de autorizacion, sesiones, rutas ni habilitacion de modulos.

Tipos y lint aprobados; ajuste visual/textual sin nuevas pruebas automatizadas.
Captura demuestra cuenta y panel general, no secuencia de redireccion por si sola.
Captura posterior Edge Responsive 390 x 749 confirma marca, enlace, correo y cierre
apilados; Panel de adecuacion, Inventario de tratamientos (RAT), proceso y evaluacion
legibles sin recortes aparentes en area visible. Sin medicion nueva de overflow ni
prueba de acciones de enlaces. M3-T1 EN PROGRESO; fuentes/aceptacion y API entre
cuentas pendientes; confirmacion/activacion bloqueadas.

## 2026-10-12 — M3-T1 §189: recuperacion tras consulta en organizacion distinta

Tras instruccion de restaurar organizacion original y reingresar Revision, captura
Edge Responsive 390 x 749 muestra evento original Requiere cambios, referencia
PRUEBA-REVISION-LECTURA-20261010, fundamento/fecha originales y aviso historico.
Mensaje no encontrado ausente en pagina; 404 anterior sigue visible en consola.
Campo Organizacion fuera de captura: imagen acredita resultado recuperado, no valor
actual del campo ni headers. No nueva medicion de overflow ni prueba de segunda cuenta.

Sin cambios de codigo, datos o permisos; registro documental, tests no repetidos.
M3-T1 EN PROGRESO; fuentes/aceptacion y API entre cuentas pendientes;
confirmacion/activacion bloqueadas.

## 2026-10-12 — M3-T1 §188: consulta historica con organizacion distinta

Captura Edge Responsive 390 x 749 con organizacion de prueba distinta y mismos
identificadores del expediente/evento original: mensaje No se encontro el expediente
o la revision en esta organizacion. No datos historicos visibles. Consola muestra
GET local con 404, URL truncada; sin inspeccion de headers o respuesta completa.
Comprobacion manual de rechazo en sesion actual al cambiar alcance, no login con
segunda cuenta ni cobertura integral de aislamiento RLS/API entre cuentas.

Sin cambios de codigo, datos o permisos; registro documental, tests no repetidos.
M3-T1 EN PROGRESO; fuentes/aceptacion y API entre cuentas pendientes;
confirmacion/activacion bloqueadas.

## 2026-10-12 — M3-T1 §187: limpieza de consulta al cambiar organizacion

Captura del usuario Edge Responsive 390 x 749 despues de cambiar solo Organizacion
por organizacion de prueba distinta: Tratamiento y Evaluacion conservados, Revision
vacia y resultado historico anterior ausente. Comprobacion visual de limpieza de
estado frontend al cambiar alcance. Sin nueva consulta demostrada en esta captura;
no acredita acceso autorizado, rechazo API o aislamiento backend entre cuentas.

Sin cambios de codigo, datos o permisos; registro documental, tests no repetidos.
M3-T1 EN PROGRESO; fuentes/aceptacion y API entre cuentas pendientes;
confirmacion/activacion bloqueadas.

## 2026-10-12 — M3-T1 §186: recuperacion tras formato invalido

Tras reemplazar Revision prueba por identificador valido y consultar, captura del
usuario Edge Responsive 390 x 749 muestra Requiere cambios y referencia
PRUEBA-REVISION-LECTURA-20261010, fundamento/fecha originales, politica y metadata
historica. Aviso de formato ausente; aviso de identidad historica conservado.
Recuperacion manual de consulta tras §185 comprobada visualmente, sin trazas de red.

Sin cambios de codigo, datos o permisos; registro documental, tests no repetidos.
M3-T1 EN PROGRESO; fuentes/aceptacion y API entre cuentas pendientes;
confirmacion/activacion bloqueadas.

## 2026-10-12 — M3-T1 §185: formato de revision invalido en movil

Captura Edge Responsive 390 x 749 con Revision prueba y expediente identificado:
aviso nativo Busque la coincidencia con el formato solicitado, foco en Revision y
sin revision guardada visible. Evidencia de restriccion de formato HTML, no captura
de red. Error 404 permanece en consola desde consulta anterior; no acredita nueva
peticion con formato invalido. Captura previa con identificador de Evaluacion usado
como Revision mostro no encontrado: formato valido no equivale a evento existente.

Sin cambios de codigo, datos o permisos; registro documental, tests no repetidos.
M3-T1 EN PROGRESO; fuentes/aceptacion y API entre cuentas pendientes;
confirmacion/activacion bloqueadas.

## 2026-10-12 — M3-T1 §184: revision obligatoria en vista movil

Captura Edge Responsive 390 x 749 con tres identificadores de expediente completos
y Revision vacia, tras instruccion de pulsar Consultar revision: foco en Revision y
aviso nativo Rellene este campo. No resultado historico visible. Completa secuencia
visual de campos requeridos §182-§184. Evidencia HTML nativa; no captura de red ni
prueba directa backend. No implica confirmacion, activacion o decision nueva.

Sin cambios de codigo, datos o permisos; registro documental, tests no repetidos.
M3-T1 EN PROGRESO; fuentes/aceptacion y API entre cuentas pendientes;
confirmacion/activacion bloqueadas.

## 2026-10-12 — M3-T1 §183: tratamiento y evaluacion obligatorios en movil

Dos capturas Edge Responsive 390 x 749: con Organizacion completa y Tratamiento
vacio, foco y aviso nativo Rellene este campo en Tratamiento. Con Organizacion y
Tratamiento completos y Evaluacion vacia, mismo aviso en Evaluacion. No resultados
visibles bajo formularios. Complementa §182 para los tres campos de expediente.
Evidencia de validacion HTML nativa, sin captura de red ni prueba directa backend.

Sin cambios de codigo, datos o permisos; registro documental, tests no repetidos.
M3-T1 EN PROGRESO; fuentes/aceptacion y API entre cuentas pendientes;
confirmacion/activacion bloqueadas.

## 2026-10-12 — M3-T1 §182: organizacion obligatoria en vista movil

Captura del usuario Edge Responsive 390 x 749 tras pulsar Consultar requisitos con
campos vacios: foco en Organizacion y aviso nativo Rellene este campo. No resultados
visibles debajo de formularios. Comprobacion visual de restriccion HTML requerida;
no captura de red ni prueba directa de validacion backend. Otros campos obligatorios
no comprobados por esta imagen.

Sin cambios de codigo, datos o permisos; registro documental, tests no repetidos.
M3-T1 EN PROGRESO; fuentes/aceptacion y API entre cuentas pendientes;
confirmacion/activacion bloqueadas.

## 2026-10-12 — M3-T1 §181: reingreso en vista movil emulada

Tras instruccion de reingresar con cuenta personal, captura Edge Responsive
390 x 749 muestra consulta interna y cabecera con cuenta autenticada. Campos
Organizacion, Tratamiento y Evaluacion visibles vacios. Cabecera adaptable conservada.
Segunda captura del final muestra Revision tambien vacia y espacio posterior sin
resultados de requisitos ni evento historico. Reingreso con formulario limpio
comprobado visualmente en ambas capturas. No se registran credenciales.

Sin cambios de codigo, datos o permisos; registro documental, tests no repetidos.
M3-T1 EN PROGRESO; fuentes/aceptacion y API entre cuentas pendientes;
confirmacion/activacion bloqueadas.

## 2026-10-12 — M3-T1 §180: cierre de sesion y acceso protegido en movil

Secuencia manual del usuario en Edge Responsive 390 x 749: tras cerrar sesion,
captura muestra /login y formulario de ingreso. Luego usuario informa que introducir
la URL de consulta interna y pulsar Enter redirige al login. Captura adicional muestra
formulario de ingreso y URL administrativa aun escrita en barra, por lo que la
redireccion final se acredita por su reporte, no por esa barra de direcciones.
Panel interno y expediente no visibles en las capturas de ingreso.

Comprobacion de navegacion frontend sin sesion; no acredita revocacion de tokens,
prueba directa de API ni aislamiento entre cuentas. Sin cambios de codigo, permisos
o datos; registro documental, tests no repetidos. M3-T1 EN PROGRESO;
fuentes/aceptacion y API entre cuentas pendientes; confirmacion/activacion bloqueadas.

## 2026-10-12 — M3-T1 §179: consulta historica en vista movil emulada

Captura del usuario Edge Responsive 390 x 749 tras consultar evento anterior:
Requiere cambios, fundamento original, referencia PRUEBA-REVISION-LECTURA-20261010,
fecha original, politica registrada y metadata contexto version 2 visibles.
Aviso historico conservado; bloque de vinculo documental actual ausente entre
formulario y resultado. Textos ajustados dentro de tarjeta, sin recortes aparentes.
Complementa §178: alternancia requisitos/historia comprobada manualmente a 390.

Sin cambios de codigo, datos o permisos; registro documental, tests no repetidos.
No medicion nueva de overflow ni dispositivo fisico. Cierre de sesion movil pendiente.
M3-T1 EN PROGRESO; fuentes/aceptacion y API entre cuentas pendientes;
confirmacion/activacion bloqueadas.

## 2026-10-12 — M3-T1 §178: consulta de requisitos en vista movil emulada

Tras instruccion de completar identificadores y pulsar Consultar requisitos, captura
del usuario Edge Responsive 390 x 749 muestra borrador, vinculo documental vigente,
aviso sin autoridad y Continuar con requisitos pendientes (252 motivos). Resultado
visible ajustado al ancho. Comprobacion manual del flujo de consulta con sesion
personal y expediente ficticio; captura no incluye trazas de red ni medicion nueva
de overflow. No implica aprobacion, confirmacion o activacion.

Sin cambios de codigo, datos o permisos. Registro documental; tests no repetidos.
Consulta historica y cierre de sesion en vista movil aun no comprobados.
M3-T1 EN PROGRESO; fuentes/aceptacion y API entre cuentas pendientes.

## 2026-10-12 — M3-T1 §177: cabecera administrativa adaptable

Capturas del formulario a 390 pixeles muestran campos y botones dentro del ancho;
no verifican accion de botones. Cabecera anterior comprime titulo en tres lineas.
Se apilan titulo, correo y cierre de sesion bajo breakpoint sm; a mayor ancho se
conserva fila. Correo largo puede partirse sin ensanchar contenido. Autorizacion,
sesion y componente de cierre sin cambios. Tipos y lint aprobados; ajuste de clases
visual sin nuevas pruebas automatizadas. Captura posterior Edge Responsive 390 x 749
confirma titulo en una linea, correo debajo y cierre separado, sin recortes visibles
en cabecera. Accion de cierre y otros anchos no comprobados por esta captura.
M3-T1 EN PROGRESO; confirmacion/activacion bloqueadas.

## 2026-10-12 — M3-T1 §176: medicion de desbordamiento a 390 pixeles

Captura del usuario en Edge Responsive 390 x 749, Investigacion y detalle abiertos:
expresion document.documentElement.scrollWidth > document.documentElement.clientWidth
retorna false. El elemento raiz no presenta ancho de contenido superior al visible
en ese estado. Complementa comprobacion visual de §175; no acredita otros estados,
anchuras, overflow interno de cada elemento o dispositivo fisico.

Sin cambios de codigo, datos ni permisos. Registro documental; tests no repetidos.
M3-T1 EN PROGRESO; fuentes/aceptacion y API entre cuentas pendientes;
confirmacion/activacion bloqueadas.

## 2026-10-12 — M3-T1 §175: vista emulada de 390 pixeles

Captura del usuario en Edge DevTools, Responsive 390 x 749: Investigacion abierta
con detalle de confirmacion bloqueada. Motivo, Campo, Categoria y Etapa se apilan;
textos visibles ajustan lineas dentro de las tarjetas, sin recortes aparentes.
Tambien visible el motivo de evidencia ausente y su control de detalle cerrado.

Validacion visual del area capturada en emulacion, no dispositivo fisico ni medicion
de scrollWidth/clientWidth. No acredita ausencia de overflow en toda la pagina ni
cobertura de formularios, otros temas o anchuras. Contadores de DevTools visibles
sin mensajes de consola: no permiten determinar causa o impacto de errores.
Sin cambios de codigo, datos o permisos; no se repiten tests por registro documental.
M3-T1 EN PROGRESO; fuentes/aceptacion, API entre cuentas y cobertura restante
pendientes; confirmacion/activacion bloqueadas.

## 2026-10-12 — M3-T1 §174: comprobacion visual a ancho reducido

Dos capturas del usuario sobre el expediente ficticio: vista general y tema
Investigacion con primer detalle abierto. En el ancho mostrado, tarjetas y textos
visibles permanecen dentro del contenido; etiquetas y valores del detalle se apilan
en una columna. Motivo, Campo, Categoria y Etapa legibles; texto largo del campo de
uso exclusivo ajusta lineas. Sin recortes aparentes en el area capturada.

Evidencia visual parcial de escritorio a ancho reducido, no ensayo en dispositivo
movil ni medicion automatizada de overflow. Otros temas, anchuras y estados reales
siguen pendientes. Sin cambios de codigo, datos, permisos o decisiones; no se repiten
pruebas automatizadas porque solo se registra evidencia. M3-T1 EN PROGRESO;
fuentes/aceptacion y API entre cuentas pendientes; confirmacion/activacion bloqueadas.

## 2026-10-10 — M3-T1 §173: estado documental de ultima revision visible

Cliente de preparacion proyecta review_context_metadata_status existente del servidor
como latest_review_context_status: sin_revision/sin_metadatos/vigente/obsoleta, null
fuera de V3. Valida enum cerrado; no infiere estado ni calcula identidad en frontend.
Pantalla de requisitos muestra Vínculo de la última revisión con el material actual,
separado de requisitos por decision. Explica que identidad vigente no aprueba ni
autoriza continuar/confirmar/activar; estado siempre de ultima revision, no del evento
historico seleccionado. Consulta historica limpia este bloque y conserva su aviso.

Validacion: 12 pruebas cliente aprobadas (543 ms), 7 interacciones Chromium (3.2 s),
tipos/lint aprobados. Casos nuevos cubren cuatro estados, null fuera de V3, enum
invalido rechazado y alternancia requisitos/historia sin mezclar estado. Fetch/callbacks
sinteticos. Captura del usuario confirma vinculo vigente, aviso sin autoridad y Continuar
con requisitos pendientes (252 motivos); el campo de evento anterior permanece visible,
sin atribuirle el estado de ultima revision. Segunda captura confirma consulta del evento
anterior: Requiere cambios, referencia PRUEBA-REVISION-LECTURA-20261010, fundamento
y fecha originales; conserva aviso historico y no muestra bloque de vinculo actual.
Backend, contratos persistidos,
permisos y datos sin cambios. M3-T1 EN PROGRESO; fuentes/aceptacion y API entre cuentas
pendientes; confirmacion/activacion bloqueadas. Alternancia manual requisitos/historia comprobada en escritorio; otros estados solo
cubiertos por pruebas sinteticas. Prueba directa API entre cuentas sigue pendiente.

## 2026-10-10 — M3-T1 §172: segunda revision negativa independiente

Ensayo sobre expediente ficticio PRUEBA-2: servicio de dominio/runtime restringido
registro no_continuar con fundamento y referencia de prueba distintos. Comprobacion
transaccional: conteo aumento exactamente en uno; salida completa del evento anterior
permanece identica. Metadata de ultima revision vigente en readiness; representa
identidad documental, no aprobacion ni permiso. No confirmacion ni activacion.

Capturas del usuario: consulta del evento nuevo muestra No continuar, referencia
PRUEBA-REVISION-PRUEBA2-20261010 y fundamento sobre PRUEBA-2. Al consultar el evento
anterior reaparecen Requiere cambios, referencia original, fundamento y fecha intactos.
Ambos eventos se consultan por separado; no hay sobrescritura historica.
Datos ficticios solo en base local; sin codigo, migraciones o nuevos tests automatizados.
Validacion de servicio y sesion personal; checks previos no repetidos.
M3-T1 EN PROGRESO; fuentes/aceptacion pendientes; confirmacion/activacion bloqueadas.
API EIPD entre cuentas sigue pendiente. Proximo: hacer visible el estado de vigencia
documental de la ultima revision en consulta de requisitos, separado de historia y
preparacion para nuevas decisiones, sin inferir autoridad ni actualizar eventos.

## 2026-10-10 — M3-T1 §171: revinculacion documental explicita de prueba

Tras el cambio ficticio de conservacion de §170, se reviso/reaporto el documento EIPD
como PRUEBA-2 mediante servicio de dominio y rol runtime restringido. El servidor
vinculo el documento al contexto V2 actual; no se edito metadata manualmente.
Comparacion del evento historico antes/despues confirma igualdad completa. Su
asociacion al contexto anterior permanece obsoleta en readiness; no se transforma
una revision antigua en aprobacion del material nuevo. No se registro nuevo evento.

Servicio comprobo requisitos_met true y metadata disponible para ambas decisiones
negativas, y false para continuar. Captura del usuario confirma identidad del material
actual disponible, requisitos documentales cumplidos para requiere_cambios/no_continuar,
y continuar pendiente con 252 ocurrencias. No acredita expediente completo ni permiso.
Cambios ficticios solo en base local; sin codigo, migraciones ni nuevas pruebas
automatizadas. Validacion de servicio y pantalla; checks previos no repetidos.
M3-T1 EN PROGRESO; confirmacion/activacion bloqueadas y fuentes/aceptacion pendientes.
API EIPD entre cuentas sigue pendiente. Proximo: comprobar registro de otra revision
negativa sobre el material nuevo, conservando la anterior y su orden historico.

## 2026-10-10 — M3-T1 §170: historia preservada tras cambio documental

Ensayo autorizado sobre datos ficticios locales: se cambio el analisis de conservacion
del material de investigacion mediante servicio de dominio/runtime restringido.
Comparacion de salida del evento antes/despues confirma igualdad completa, sin nuevas
revisiones. RAT vigente; readiness indica review_context_metadata_status obsoleta.
El usuario verifico por captura el mismo evento con decision, fundamento, referencia,
fecha y politica historicos. Consulta de requisitos muestra identidad auditable no
disponible para nueva revision: se conserva la vinculacion previa del documento EIPD,
no se repara silenciosamente al cambiar investigacion. Pantalla actual no expone
estado de vigencia del evento; ese estado se comprobo en servicio, no por captura.

Capturas adicionales confirman detalle amplio y ruta de Controles de uso exclusivo
en español. Se corrigio etiqueta faltante context_metadata por Identidad auditable
del material de revision; contrato y motivo sin cambios. Datos ficticios no se versionan.
M3-T1 EN PROGRESO; confirmacion/activacion bloqueadas, fuentes/aceptacion y prueba
API entre cuentas pendientes. Proximo: revincular explicitamente el documento ficticio
tras su revision, conservando el evento anterior, y verificar diagnostico actualizado.

## 2026-10-10 — M3-T1 §169: amplitud y jerarquia del detalle

A solicitud del usuario tras captura con columnas estrechas, decisiones se muestran
apiladas a ancho completo, eliminando el estiramiento de tarjetas sin motivos.
Temas con fondo diferenciado; motivos individuales en bloques con espacio y borde.
Detalle muestra etiquetas destacadas y valores en dos columnas desde sm; en ancho
pequeño se apilan. min-width y ruptura de palabras permiten rutas largas. Mantiene
desplegables por tema de §168, conteos, contenido, español y navegacion por teclado.

Validacion: tipos/lint aprobados y 6 interacciones Chromium aprobadas en 2.8 s.
Interacciones usan callbacks sinteticos, no validan pixeles ni CSS real de la pagina;
inspeccion visual final del nuevo diseño en sesion personal pendiente. Captura previa
confirma que los desplegables de §168 abren tema/detalle, pero motivo de esta mejora
fue el ancho insuficiente. Sin contratos, backend, reglas, autoridad ni escrituras.
M3-T1 EN PROGRESO; confirmacion/activacion bloqueadas y fuentes/aceptacion pendientes.
Prueba directa API EIPD entre cuentas pendiente. Proximo: inspeccionar ancho y detalle
del expediente ficticio en pantalla antes de cerrar validacion visual.

Inspeccion manual posterior: captura del usuario confirma ancho ampliado, bloques
separados y alineacion etiqueta/valor en detalles abiertos de justificacion e
investigacion; motivos, categoria y etapa visibles en español. Captura muestra
conteos por tema (Estado: 1, Investigacion: 65 motivos distintos) y total de 256
ocurrencias. Valida estos bloques en escritorio; vista movil y otros temas no
inspeccionados exhaustivamente. Confirmacion de investigacion sigue bloqueada.

## 2026-10-10 — M3-T1 §168: navegacion por temas de motivos

Etapas de motivos se muestran en desplegables nativos details/summary, cerrados
inicialmente, con cantidad de motivos distintos por tema. Total de ocurrencias
informadas permanece visible; deduplicacion exacta y cantidades no se modifican.
Textos e identificacion de campos/detalles en español conservados. Todos los motivos
siguen disponibles al abrir el tema, sin paginacion, truncamiento o nuevas consultas.

Seis interacciones Chromium aprobadas en 2.5 s, incluyendo abrir/cerrar/reabrir por
teclado sin otra peticion y grupos con duplicados/campos distintos. Tipos/lint
aprobados. Callbacks sinteticos; inspeccion manual de temas en expediente pendiente.
Sin reglas, contratos, permisos, escrituras, backend ni migraciones. M3-T1 EN PROGRESO;
confirmacion/activacion bloqueadas y fuentes/aceptacion pendientes. Prueba directa
API EIPD entre cuentas pendiente. Proximo: revisar desplegables en expediente ficticio.

## 2026-10-10 — M3-T1 §167: comprobacion visual del detalle en español

Captura del usuario con sesion autorizada y expediente ficticio confirma que el
motivo de justificacion muestra Motivo, Campo Justificacion, Categoria Incompleto
y Etapa Estado de la evaluacion en español. No aparecen identificadores ingleses
en ese detalle. Tarjetas negativas mantienen requisitos documentales cumplidos;
Continuar muestra pendientes y la confirmacion de investigacion permanece bloqueada.
La captura valida ese detalle y las etiquetas visibles, no todos los motivos de
otros expedientes ni una localizacion exhaustiva de todas las rutas.

Solo documentacion; sin codigo, migraciones ni datos nuevos. Tipos/lint y cinco
interacciones aprobados en §166 no repetidos. M3-T1 EN PROGRESO; fuentes/aceptacion
pendientes y confirmacion/activacion bloqueadas. Prueba directa API entre cuentas
permanece pendiente; pruebas de pagina y RAT no la sustituyen.
Proximo: revisar presentacion del volumen de motivos y pendientes funcionales del
expediente, manteniendo explicita la prueba de API entre cuentas aun no ejecutada.

## 2026-10-10 — M3-T1 §166: diagnostico visible en español

Por solicitud explicita del usuario, el detalle presenta campo, categoria, etapa,
pregunta y motivo en español. Reemplaza identificadores crudos visibles por etiquetas;
Codigo pasa a Motivo. Datos originales del contrato y agrupacion siguen intactos
internamente; la pantalla ya no ofrece el detalle de identificadores tecnicos crudos.
Campos/preguntas desconocidos muestran etiquetas neutrales en español; no se infiere
traduccion ni requisitos legales. Indices numericos se muestran como elementos.
Se revisaron segmentos de los motivos del expediente ficticio mediante consulta
solo lectura y se agregaron etiquetas faltantes de fuentes, habilitacion, politicas,
condiciones y preguntas de deteccion. No se modifican datos ni contratos backend.

Tipos/lint frontend aprobados, 5 interacciones Chromium aprobadas en 2.3 s tras
actualizar expectativas de detalle; callbacks sinteticos. Inspeccion manual final
pendiente. La interfaz no habilita nuevas decisiones, confirmacion o activacion.
M3-T1 EN PROGRESO; fuentes/aceptacion y API entre cuentas siguen pendientes.
Proximo: comprobar detalle de diagnostico en español con expediente ficticio local.

## 2026-10-10 — M3-T1 §165: etiquetas de interes legitimo

Catalogo visual ampliado para las secciones y campos de LIA v1: finalidad/interes,
necesidad, naturaleza/alcance, expectativas, impacto, salvaguardas, transparencia/
oposicion y conclusion. Rutas observadas conclusion/balancing_summary/decision
muestran Conclusion/Resumen de ponderacion/Decision en español. Respuestas y
comentarios tambien etiquetados. Detalle conserva identificadores originales.
Sin cambios de contratos, reglas, permisos, API ni datos. Campos desconocidos
mantienen fallback; no se declara localizacion completa de todos los regimenes.
Tipos y lint frontend aprobados. Sin pruebas nuevas que repliquen traducciones;
interacciones §163 sin cambios y no repetidas. Inspeccion visual pendiente.
M3-T1 EN PROGRESO; fuentes/aceptacion pendientes, confirmacion/activacion bloqueadas.
Proximo: revisar rutas LIA en expediente ficticio. Prueba directa API entre cuentas
permanece pendiente; rechazos de pagina/RAT no sustituyen ese control EIPD.

## 2026-10-10 — M3-T1 §164: etiquetas de campos en español

Ampliado el catalogo visual para campos de investigacion, documento EIPD, contexto,
base ordinaria y regimenes especiales. Uso exclusivo, controles, calidad, medidas,
publicacion, anonimizacion, conservacion y analisis documentales muestran etiquetas
en español. Identificadores originales conservados en detalle; campos desconocidos
mantienen fallback existente. No se declara localizacion completa de todo contrato.
Sin cambios de reglas, API, agrupacion, conteo, autoridad ni datos persistidos.
Tipos y lint frontend aprobados; no nuevas pruebas que reproduzcan traducciones.
Pruebas de interaccion §163 sin cambios y no repetidas. Inspeccion manual de nuevas
etiquetas pendiente. M3-T1 EN PROGRESO; fuentes/aceptacion, confirmacion/activacion
siguen pendientes/bloqueadas. Prueba directa de API EIPD entre cuentas pendiente.
Proximo: verificar etiquetas de investigacion en expediente ficticio local.

Inspeccion manual posterior mediante captura del usuario: Uso exclusivo para la
finalidad de investigacion y Controles de uso exclusivo visibles en español;
detalle conserva codigo, campo, categoria y etapa originales. Permanecen etiquetas
sin traducir en rutas de interes legitimo: conclusion, balancing_summary, decision.
Pendiente completar esas etiquetas y otras rutas; no se afirma localizacion total.

## 2026-10-10 — M3-T1 §163: motivos documentales legibles

Consulta interna V3 agrupa motivos por etapa con titulos en español, explica codigos
frecuentes e identifica campo/pregunta. Deduplicacion solo visual por etapa, campo,
codigo, categoria y pregunta; conserva cantidad de ocurrencias y total informado.
Motivos con campos o preguntas distintos permanecen separados. Detalle desplegable
conserva codigo/campo/categoria/etapa/pregunta exactos para trazabilidad. Codigos
no reconocidos muestran aviso neutral y detalle, sin inventar requisitos legales.

Sin cambios de API, reglas, autoridad, metadata, permisos, escrituras ni migraciones.
Nuevas etiquetas no resuelven pendientes ni habilitan confirmacion/activacion.
Validacion: 5 interacciones Chromium aprobadas (2.6 s), tipos y lint frontend aprobados.
Caso agregado verifica campos distintos, duplicados con cantidad, preguntas y codigo
desconocido conservado. Callbacks sinteticos; presentacion en expediente local con
sesion personal pendiente de inspeccion manual. Backend y cliente sin cambios;
regresiones anteriores no repetidas. M3-T1 EN PROGRESO; fuentes/aceptacion pendientes.
Proximo: inspeccion visual de motivos en el expediente de prueba, manteniendo pendiente
la prueba directa de API EIPD entre cuentas/organizaciones.

Inspeccion manual posterior con sesion autorizada y expediente ficticio: usuario
confirmo mediante capturas las etapas, campos y tres tarjetas; el desplegable de
justificacion mostro codigo justificacion_ausente, campo justification, categoria
incompleto y etapa state. Continuar mantuvo pendientes; las decisiones negativas
mostraron requisitos documentales cumplidos sin conceder autoridad ni confirmar.
Pendiente ampliar traducciones de campos que conservan etiquetas inglesas como
exclusive_use; no se considera completada toda la localizacion.

## 2026-10-10 — M3-T1 §162: segunda sesion y acceso administrativo

Validacion manual con una segunda cuenta personal autenticada, propietaria de una
organizacion de prueba distinta y sin permiso global superadmin. Las membresias y
la separacion de organizaciones se comprobaron mediante consulta local solo lectura.
Abrir el tratamiento de la primera organizacion desde la segunda sesion mostro
Actividad de tratamiento no encontrada, sin cargar datos. Su inventario propio
mostro ausencia de actividades y no incluyo las de la primera organizacion.
La pagina /admin/licitud-validation redirigio a /dashboard por falta de superadmin.
No se ampliaron roles ni membresias para realizar la prueba.

Tras cerrar la segunda sesion y recuperar la cuenta original autorizada, se consulto
la revision ficticia existente: requiere_cambios, fundamento, referencia, fecha UTC,
politica deshabilitada y metadata de contexto V2 conservaron los valores registrados.
Resultados observados y comunicados por el usuario mediante capturas de pantalla.

Alcance: tratamiento RAT ajeno, listado propio, restriccion de pagina administrativa
y recuperacion de acceso autorizado. No constituye consulta reciproca de la API EIPD
con token de la segunda cuenta ni cobertura exhaustiva de aislamiento/RLS.
La cuenta automatizada de pruebas no se utilizo: no se verifico acceso utilizable.
Sin codigo ni migraciones; datos ficticios y organizacion nueva solo en base local.
Sin correos, identificadores personales, credenciales ni tokens en el repositorio.
Checks automatizados anteriores no repetidos por tratarse de documentacion.
M3-T1 EN PROGRESO; fuentes/aceptacion pendientes; confirmacion y activacion bloqueadas.
Proximo: mejorar presentacion de los motivos pendientes de la consulta V3 y mantener
como pendiente explicito la prueba directa de API EIPD entre cuentas/organizaciones.

## 2026-10-10 — M3-T1 §161: validacion manual de revision guardada

Con sesion personal en la pantalla interna y datos ficticios locales, se preparo
un documento EIPD incompleto vinculado al contexto V2 de investigacion y se registro
una decision sintetica requiere_cambios mediante servicios de dominio y rol runtime.
La consulta mostro decision, fundamento de prueba, referencia, fecha UTC, politica
deshabilitada registrada y metadata de contexto V2/cobertura de investigacion.
Un identificador de revision inexistente produjo ausencia; restaurar el correcto
recupero el mismo evento. Cambiar organizacion limpia Revision y resultados:
se reingreso expresamente el identificador antes de comprobar el rechazo.

Se verifico en la base que las dos organizaciones de prueba existen y pertenecen
a cuentas distintas. Con la sesion original, consultar el evento de la primera bajo
la segunda devolvio ausencia sin mostrarlo; restaurar la organizacion propietaria
recupero el evento y sus mismos datos historicos. Este resultado acredita ese caso
manual, no una prueba reciproca con la segunda cuenta ni cobertura exhaustiva de RLS.
No se otorgaron membresias ni permisos adicionales para la prueba.

Escrituras ficticias solo en base local; ningun registro, correo, UUID personal,
credencial o token se incorpora al repositorio. Sin cambio de codigo ni migracion.
Validacion: resultados de pantalla comunicados por el usuario; checks automatizados
§160 (4 interacciones, 11 cliente, tipos/lint) y §158 (621 backend) no repetidos.
M3-T1 EN PROGRESO; fuentes/aceptacion pendientes; continuar/confirmar/activar bloqueados.
Proximo: prueba reciproca con la segunda cuenta en su expediente autorizado, sin
ampliar permisos, y mejorar presentacion de motivos si corresponde.

## 2026-10-09 — M3-T1 §160: pantalla interna solo lectura

Nueva ruta frontend /admin/licitud-validation bajo layout superadmin existente.
Usa sesion actual por consulta y cliente tipado; exige organizacion/tratamiento/
evaluacion explicitos por UUID, sin persistir tokens o inferir tenant. Consultas
separadas de requisitos y evento por identificador. No ofrece registrar decisiones,
confirmar o activar ni cambia tarjeta/navegacion del modulo publico incompleto.

Componente muestra requisitos por decision como diagnostico sin autoridad y eventos
como identidad historica; null no se reconstruye. Estados de carga/error accesibles,
campos/botones bloqueados durante espera, datos anteriores borrados antes de consulta
y al cambiar alcance; mensajes diferenciados para sesion/suscripcion/permisos/ausencia.
Eventos exhiben fundamento/referencia/fecha/politica registrada sin acreditar vigencia.

Cuatro pruebas de interaccion Chromium sobre componente real compilado temporalmente,
callbacks sinteticos sin red/base/sesion personal: consulta/contexto, carga sin duplicados,
error sin datos anteriores y evento historico sin metadata. 4 aprobadas en 2.2 s;
11 regresiones del cliente aprobadas en 386 ms. Type-check/lint frontend aprobados.
Pruebas no verifican autenticacion del layout ni conectividad con backend real;
validacion manual posterior descrita abajo. Backend sin cambios,
ultima regresion §158 621 aprobadas no repetida. Sin migracion; datos ficticios locales.


Validacion manual posterior con sesion personal y datos ficticios locales: consulta
V3 muestra las tres decisiones; identificadores inexistentes de evaluacion, tratamiento,
revision y organizacion devuelven ausencia sin conservar resultados; restaurar alcance
recupera las tarjetas. Se comprobo la validacion de campo obligatorio en Revision.
Se preparo un borrador de investigacion estadistica para una finalidad de prueba en
el tratamiento existente mediante servicios de dominio y rol runtime restringido.
Se actualizo explicitamente su contexto RAT y se revinculo investigacion: aviso de
contexto desactualizado desaparecio en servicio y pantalla. Estas escrituras locales
no son parte del repositorio. No se registro revision ni se confirmo o activo EIPD.
Pendientes: lectura de un evento existente y aislamiento entre dos organizaciones
existentes de prueba; organizacion inexistente no acredita ese aislamiento completo.

Proximo: consultar un evento existente y probar aislamiento entre organizaciones;
ajustar presentacion de motivos si corresponde. Ley fija; M3-T1 EN PROGRESO, fuentes/aceptacion
pendientes; positivos/confirmacion/activacion bloqueados.

## 2026-10-09 — M3-T1 §159: consumidor frontend tipado

Nuevo lib/api/eipd-review.ts define contratos de metadata V1, requisitos por decision
V3 y evento/identidad de politica V2. Cliente usa apiFetch compartido con token y
X-Organization-Id, valida alcance UUID y consultas sin cache. preparation retorna
proyeccion de requisitos (null fuera de V3); event lee identidad persistida; recordNegative
solo admite requiere_cambios/no_continuar, fundamento y referencia, sin campos auditados.
No ofrece continuar/confirmar/activar ni habilita navegacion del modulo.

Comprueba versiones, flags false, motivos estructurados, cobertura/hashes, identidad
de tenant/expediente/evento y politica nullable coherente. Historia null permanece null.
Rechaza datos incompatibles e inyeccion antes de envio; no reintenta mutaciones.
ApiError conserva detail estructurado y mensaje de errores textuales existente;
apiFetch exportado agrega cache opcional sin cambiar cache de consumidores previos.

Once pruebas frontend sin navegador/servicios/red real, fetch simulado: headers/paths,
cache, proyeccion sin autoridad, identidad historica, motivos malformados, POST minimo,
positivos/inyeccion/identificadores invalidos sin peticion, errores 401/402/403/409 y
compatibilidad de mensaje textual. npm run test:eipd-client: 11 aprobadas en 464 ms.
Type-check y lint completos frontend aprobados; Prettier archivos nuevos y diff check.
Backend sin cambios: ultima regresion §158 621 aprobadas; no repetida en este paso.
Sin migracion, datos operacionales ni prueba de sesion personal en navegador.

Proximo: integrar consulta solo lectura en pantalla interna de validacion de licitud,
con seleccion explicita de organizacion/expediente y estados de carga/error claros.
Ley fija; M3-T1 EN PROGRESO, fuentes/aceptacion pendientes; confirmacion/activacion
bloqueadas. Sin commit/push.

## 2026-10-09 — M3-T1 §158: respuesta versionada de eventos

EipdResolutionReviewOutV2 extiende lectura historica con response_schema_version 2,
identidad de politica nullable y review_context_metadata nullable obligatoria.
Contrato cerrado valida hashes de metadata contra evento; version de respuesta
no es version de binding. Serializador lee exclusivamente identidad persistida,
sin derivarla del expediente ni del selector actuales; historicos null siguen null.

POST .../eipd-resolution/reviews/v2 reutiliza escritor autentico/transaccional y
respuesta auditada. POST historico conserva response_model/campos originales.
GET .../eipd-resolution/reviews/{review_id}/v2 valida tratamiento/evaluacion/tenant
antes de leer evento; admite evaluaciones confirmadas/reemplazadas, sin exigir borrador.
Lectura requiere view_content, escritura edit_content y ambas suscripcion activa.
Positivos V2, confirmacion y activacion permanecen bloqueados.

Seis casos nuevos HTTP/OpenAPI: ambas negativas respuesta/lectura identicas, metadata
historia intacta tras cambio documental, contrato cerrado/hashes, tenant ajeno y evento/
padre ausentes, GET sin escrituras, salida historica preservada, historia sin identidad
ni fallback con padre confirmado, viewer lector/no escritor y suscripcion suspendida.
621 pruebas aisladas aprobadas en 56.05 s; Black/Ruff/diff check aprobados.
Suite HTTP general licitud no repetida; ultima completa §147: 570 aprobadas.
Sin migracion ni datos operacionales modificados. Interfaz no ampliada en este paso.

Proximo: preparar consumidor frontend tipado de requisitos y eventos versionados,
conservando bloqueos y sin habilitar modulo incompleto. Ley fija; M3-T1 EN PROGRESO,
fuentes/aceptacion pendientes. Sin commit/push.

## 2026-10-09 — M3-T1 §157: prerequisitos por decision en readiness

Salida cerrada V3 agrega review_prerequisites_v3 con claves continuar/requiere_cambios/
no_continuar, evaluation_version 3 y evaluation_scope requisitos_documentales.
Cada decision muestra prerequisites_met, identidad de material actual y motivos.
authorizes_action/can_confirm constantes false: diagnostico no valida permisos,
locks ni disponibilidad de accion. Metadata prospectiva se distingue de metadata
del ultimo evento historico; no crea ni simula una revision humana.

Evaluador puro extrae kernel de decision validada sin rationale/referencia ficticios;
escritor mantiene validacion humana EipdResolutionReviewIn y delega al mismo kernel.
Negativas pueden cumplir requisitos documentales aun sin politica seleccionada;
registro real conserva rechazo de politica ausente y controles transaccionales.
Continuar mantiene motivos comunes sin exigir evento anterior. Contratos V1/V2 intactos.

Cinco casos HTTP/OpenAPI nuevos: material vigente/obsoleto/ausente/historico, salida
cerrada y exclusiva de lectura; una SELECT de historial, sin escrituras ni eventos,
expediente intacto, tenant ajeno rechazado y parametros de autoridad ignorados.
Tres casos puros comprueban equivalencia diagnostico/solicitud humana por decision.
615 pruebas aisladas aprobadas en 53.47 s, Black/Ruff/diff check aprobados.
Suite HTTP general licitud no repetida; ultima completa §147: 570 aprobadas.
Sin migracion ni datos operacionales modificados. Capacidad expuesta por API,
interfaz de usuario no ampliada en este incremento.

Proximo: contrato de salida versionada de eventos V2 con metadata auditable, conservando
historia sin identidad inferida. M3-T1 EN PROGRESO; Ley fija, fuentes/aceptacion pendientes,
positivos/confirmacion/activacion bloqueados. Sin commit/push.

## 2026-10-09 — M3-T1 §156: negativas simultaneas y cancelacion

Cuatro casos nuevos de PostgreSQL real amplian concurrencia V2. Dos negativas sobre
la misma serie esperan bloqueo observable y conservan eventos independientes con
igual identidad vigente: commit de primera conserva ambas; rollback conserva solo
segunda. Lectura del ultimo evento retorna segunda negativa y su metadata exacta.

Cancelacion de tarea durante espera de serie o politica usa cierre de sesion/transaccion
real. No persiste evento parcial. En espera de serie se prueba que administrador puede
adquirir bloqueo global exclusivo antes de liberar serie: shared lock de tarea cancelada
ya fue liberado. Reintento en sesion nueva usa documento/politica actuales y publica
exactamente un evento con metadata V2. No se cambian escritor, permisos ni contratos.

14 pruebas de concurrencia V2 aprobadas en 4.89 s; regresion ampliada: 607 pruebas
aisladas aprobadas en 51.50 s, incluidos registro HTTP historico y locks compartidos.
Black/Ruff y diff check aprobados. Suite HTTP general licitud no repetida;
ultima completa §147: 570 aprobadas. Sin migracion ni datos operacionales modificados.

Proximo: lectura de prerequisitos V3 de revision en readiness para explicar preparacion
por decision sin atribuir permiso ni habilitar positivos. M3-T1 EN PROGRESO; Ley fija,
fuentes/aceptacion pendientes, confirmacion/activacion bloqueadas. Sin commit/push.

## 2026-10-09 — M3-T1 §155: concurrencia de negativas V2

Diez casos PostgreSQL reales con sesiones app_user independientes prueban espera
observable mediante pg_blocking_pids, sin temporizadores como evidencia de bloqueo.
PATCH de research sin reaporte, reaporte con documento nuevo y retirada se prueban
con commit/rollback: revision espera serie, relee material y genera identidad actual,
o rechaza obsolescencia/ausencia sin evento. Rollback conserva material anterior.

Cambio de selector previo bloquea revision hasta terminar y usa identidad real nueva
si commit o anterior si rollback. Cambio administrativo posterior espera hasta commit/
rollback de revision: evento solo visible tras commit; rollback no publica nada.
Historia conserva hashes/metadatos y politica original aunque selector cambie.
No se habilitan positivos ni confirmacion/activacion; no fue necesario cambiar escritor.
Limpieza de fixtures solo sobre datos sinteticos de la base aislada.

603 pruebas aisladas aprobadas en 46.31 s, incluidos locks compartidos y regresiones
HTTP/prerequisitos historicos. Black/Ruff y diff check aprobados. Suite HTTP general
licitud no repetida; ultima completa §147: 570 aprobadas. Sin migracion, cambio de
permisos ni datos operacionales. M3-T1 EN PROGRESO, Ley fija, fuentes/aceptacion pendientes.

Proximo: verificar negativas simultaneas sobre la misma serie y cancelacion durante
espera antes de ampliar consumidores. Sin commit/push.

## 2026-10-09 — M3-T1 §154: registro HTTP de negativas V2

Accion autenticada de revision permite requiere_cambios/no_continuar para resolucion
binding V2. Tras locks globales de politica/selector y serie, relee borrador/versiones,
reconstruye RAT/ContextV2 actuales y aplica prerequisitos V3. No repara asociaciones.
Evento persiste hashes, review_context_metadata generada por servidor, actor autenticado
e identidad de politica seleccionada deshabilitada en la misma transaccion.
Decision continuar V2 conserva 409 resolucion_eipd_v2_revision_pendiente; confirmacion
y activacion permanecen bloqueadas. Escritor V1 y contratos HTTP historicos intactos.

Ocho casos nuevos aislados: ambas negativas con research presente/null explicito,
dos eventos append-only independientes, metadata/hashes/cobertura/actor/politica,
readiness vigente con negativa bloqueante, tenant ajeno y metadata inyectada rechazados;
material research obsoleto, RAT desactualizado y estado confirmado sin evento;
fallo despues de flush revierte evento y metadata. Expediente permanece inalterado.
Fixture ordinaria incompleta rechaza confirmacion por 400 antes del guard EIPD;
regresiones documentales conservan comprobacion 409 para expedientes aplicables.

578 pruebas aisladas aprobadas en 41.89 s, incluyendo prerequisitos y registro HTTP
historicos V2; Black/Ruff aprobados. Suite HTTP general licitud no repetida;
ultima completa §147: 570 aprobadas. Sin migracion ni inserciones operacionales.

Proximo: comprobar concurrencia/relectura de negativas V2 frente a cambios del
expediente y de politica antes de ampliar consumidores. Positivos/confirmacion
siguen bloqueados; fuentes/aceptacion pendientes. Ley fija; M3-T1 EN PROGRESO.
Sin commit/push.

## 2026-10-09 — M3-T1 §153: prerequisitos puros de revision V3

Nuevo eipd_review_v3 evalua decisiones sobre resolucion con binding V2 y ContextV2.
Negativas requiere_cambios/no_continuar exigen borrador, versiones admitidas,
RAT vigente y asociacion actual; no exigen completitud documental ni un evento
anterior. Metadata se genera desde material de servidor con cobertura contexto_v2,
research presente o null explicito; nunca se acepta en la solicitud humana.
Ausencia, binding historico y obsolescencia producen motivos separados y no identidad.

Continuar agrega review_blockers de composicion V3 sin exigir revision anterior.
Conserva barreras de investigacion, fuentes, politica y activacion. prerequisites_met
solo describe requisitos puros; can_confirm siempre false y no reemplaza permisos,
validacion de tenant/actor, politica real ni relectura bajo lock. No conecta acciones
HTTP ni inserta eventos; guardia V2 existente permanece bloqueada.

Doce casos nuevos: negativas parciales sin mutacion, positivo bloqueado sin circularidad,
seis cambios de estado/identidad, research null cubierto y entradas humanas cerradas.
560 pruebas aisladas aprobadas en 34.80 s, incluyendo prerequisitos V2 y revisiones
HTTP historicas; Black/Ruff aprobados. Suite HTTP general licitud no repetida;
ultima completa §147: 570 aprobadas. Sin migracion ni cambios de datos operacionales.

Proximo: integrar prerequisitos/metadata de servidor en registro controlado de
negativas V2, con locks, aislamiento y persistencia atomica; positivos, confirmacion
y activacion siguen bloqueados. Ley fija; M3-T1 EN PROGRESO. Sin commit/push.

## 2026-10-09 — M3-T1 §152: lectura API de metadata de revision

Composicion V3 expone latest_review_context_metadata y estado separado sin_revision,
sin_metadatos, vigente u obsoleta. La consulta del ultimo evento retorna metadata
validada junto a evento/identidad de politica; wrapper historico conserva contrato
de dos valores. Una sola SELECT de historial; no busca identidad de eventos anteriores.
Metadata solo de salida, no agregada a entradas HTTP de decision humana.

Vigencia compara hashes del evento, documento y ContextV2 actuales, incluido research.
Historia sin metadata conserva null; evento reciente sin identidad no hereda metadata
anterior. Revision documental, politica y metadata son estados independientes. Ausencia
u obsolescencia agrega bloqueo explicito de confirmacion en V3; metadata vigente
no elimina bloques documentales, de fuentes, politica ni investigacion.

Seis casos HTTP/OpenAPI nuevos: sin evento, historico sin metadata, identidad vigente,
material cambiado con metadata obsoleta, ultima negativa sin fallback y contrato de
salida cerrado. Verifican una consulta de historial, ausencia de escrituras, expediente
y conteo de eventos intactos, frontera de tenant y revision V2 aun rechazada.
465 pruebas aisladas aprobadas en 39.62 s: focalizadas mas readiness V2/revisiones
historicas; Black/Ruff aprobados. Suite HTTP general de licitud no repetida; ultima
completa §147: 570 aprobadas. Sin migracion ni cambio operacional en este paso.

Proximo: prerequisitos puros de revision V2 con metadatos/cobertura explicitos antes
de conectar registro de decisiones; confirmacion y activacion permanecen bloqueadas.
Ley fija; M3-T1 EN PROGRESO. Sin commit/push.

## 2026-10-09 — M3-T1 §151: almacenamiento de metadatos de revision

Migracion aditiva d39e2b0f841c sobre c28f1a9d730b agrega review_context_metadata JSONB
nullable a eipd_resolution_reviews, sin default/backfill. CHECK cerrado exige campos,
versiones/cobertura coherentes y hashes identicos a los del evento; research hash es
null o hash valido solo en V2. JSON null/arrays, contratos parciales/extras y versiones
o hashes discordantes se rechazan. ORM mapea SQL NULL mediante none_as_null=True.

Lector puro read_eipd_review_context_metadata_v1 revalida metadata y correspondencia
con hashes del evento; historicos null retornan None sin inferir identidad. No cambia
salidas ni escritor de eventos HTTP: visibilidad API y prerequisitos siguen pendientes.
Mantiene RLS, FK de tenant y permisos runtime INSERT/SELECT; UPDATE/DELETE rechazados.
Ninguna revision V2 ni confirmacion/activacion habilitada.

Diecisiete casos PostgreSQL nuevos cubren nullabilidad/grants/RLS, roundtrip y
historia intacta, rechazo de modificaciones/borrado, once contratos invalidos y
cuatro intentos de saltar aislamiento (tenant/actor/padre/sin autenticacion).
445 pruebas aisladas aprobadas en 25.03 s, incluyendo regresiones de politica de
revision; Black/Ruff aprobados. Ejecutor protegido fija nuevo head d39e2b0f841c.
Suite HTTP general de licitud no repetida; ultima completa §147: 570 aprobadas.

Migracion validada/aplicada en base aislada y luego en base local cumpleia; destinos
local/development comprobados. Comparacion de registros antes/despues confirma
politica/publicaciones/selecciones/selector/eventos existentes identicos, sin metadata
sintetica. No se ejecuta downgrade ni se modifica migracion historica.
Proximo: exponer lectura API versionada de metadata y evaluar prerequisitos V2,
antes de permitir eventos. Ley fija; M3-T1 EN PROGRESO. Activacion bloqueada.
Sin commit/push.

## 2026-10-09 — M3-T1 §150: contrato puro de metadatos de revision

Nuevo schemas/eipd_review_metadata.py define EipdReviewContextMetadataV1 cerrado:
metadata_schema_version 1, versiones enteras estrictas de binding/contexto 1/2,
cobertura no_cubierta/contexto_v2 coherente, hashes de documento/contexto y hash
opcional del material research completo (incluido su binding). V2 cubre research
null explicitamente; null en hash de research no declara documento presente.

Nuevo services/eipd_review_metadata.py genera identidad desde material de servidor
validado y asociado vigente. No proyecta ContextV2 sobre binding V1 ni genera identidad
vigente para contexto obsoleto/ausente/resolucion no asociada. Usa hashes historicos
V1 o sucesores V2 y dominio separado del hash research. Comparador verifica identidad
contra hashes de evento y material actual; metadatos ausentes permanecen ausentes.
Vigencia no acredita autoridad, tenant, completitud, politica ni decision positiva:
esas validaciones corresponden a los prerequisitos/locks/actor autentico del caller.

Doce casos prueban V1/V2 sin mutacion/determinismo, correspondencia con evento,
historia sin metadata, hashes distintos, proyeccion rechazada, contexto obsoleto o
material ausente, V2 con research null y contratos/versiones estrictos incoherentes.
393 pruebas focalizadas aisladas aprobadas en 18.58 s, con doce casos nuevos;
Black/Ruff aprobados. No se repitio suite HTTP ampliada: helpers puros sin conexion
API. Ultimas regresiones API ampliadas §149: 485 aprobadas.

Sin conexion API/eventos ni migracion en este paso. Proxima persistencia: nueva columna
JSONB nullable sin backfill/default sintetico, preservando RLS/tenant/append-only y
FK historicas. Validar contrato/pares/hash del evento al insertar; salida de lectura
versionada debe mantener null historico y no reinterpretar evidencias V1. Prerequisitos
V2 y aceptacion siguen pendientes; todas las revisiones V2 siguen rechazadas.
Ley fija, M3-T1 EN PROGRESO; activacion EIPD bloqueada. Sin commit/push.

## 2026-10-09 — M3-T1 §149: escritor V2 conectado a API

POST/PATCH de resolucion usan bind_eipd_resolution_for_context sobre ContextV2
con material final research/especiales/screening/base/LIA/RAT. PATCH aporta antecedente
persistido para impedir downgrade V2. Omision conserva JSON anterior; null elimina;
reaporte explicito asocia nuevamente. Out admite StoredV1 y StoredV2 sin ampliar
el documento de entrada: binding del cliente sigue rechazado. Ordinario mantiene V1.

Readiness despacha documento y vigencia de revision por version cuando hay research
presente/declarado o resolucion V2. Conserva forma documental superior y expone
binding_version en composicion V3. Composiciones V1/V2 quedan null en este ambito;
no se proyecta una resolucion V2 sobre lectores historicos. V3 sigue disponible al
retirar research si persiste resolucion V2. Registro real de politica o ausencia
explicita; sin bootstrap, rebind de lectura ni eventos sinteticos.

Confirmacion y registro de cualquier decision de revision V2 rechazan 409
resolucion_eipd_v2_revision_pendiente tras relectura/locks existentes. Metadatos
versionados de eventos aun pendientes; no se escribe historia V2 sin cobertura
auditable. Acciones historicas V1 conservan comportamiento. No migracion ni cambio
operacional; ley fija y activacion EIPD bloqueada.

Seis casos HTTP nuevos cubren create/PATCH y contexto final, omision/obsolescencia/
reaporte/null, retirada sin downgrade, V1 preservada hasta reaporte, aislamiento,
binding cliente rechazado, declaracion sin documento, lectura sin mutacion, revision
positiva/negativa bloqueada sin eventos e inmutabilidad de expediente confirmado.
485 pruebas aisladas aprobadas en 68.19 s: suite focalizada mas regresiones
HTTP de resolucion, revision, readiness V2 y confirmacion V2/seleccionada.
Incluye seis casos nuevos. Black/Ruff aprobados. No se repitieron las 174
pruebas generales HTTP de licitud; ultima suite completa §147: 570 aprobadas.
Proximo: contrato/metadatos auditables por version para eventos, conservando historia
V1 y bloqueo hasta integrar prerequisitos y aceptacion. M3-T1 EN PROGRESO.
Sin commit/push.

## 2026-10-09 — M3-T1 §148: escritor puro de resolucion versionada

Nuevo eipd_resolution_writer.py selecciona binding con material de servidor:
ContextV2 cerrado y resolucion previa persistida opcional. Research presente o
investigacion declarada exige V2 aun sin documento research; una resolucion V2
previa conserva V2 despues de retirar documento/declaracion. Ordinario sin research
ni antecedente V2 mantiene binding V1 exacto. Reaporte explicito genera asociacion
sobre contexto final; no muta ni repara documentos anteriores. Version desconocida
y binding aportado dentro del documento de cliente se rechazan.

Funcion pura aun no conectada a POST/PATCH. Omision conserva y null retira deben
seguir resueltos por el caller, bajo locks existentes. Revision/confirmacion y lector
historico esperan V1: integrar esos consumidores antes de habilitar persistencia V2,
sin convertir eventos antiguos ni permitir decisiones positivas. Metadatos auditables
requieren documentar version de binding y cobertura del contexto de cada evento.

Cinco pruebas nuevas: research vigente sin mutacion/determinista, research declarado
sin documento, retirada sin downgrade, ordinario identico V1, contratos rechazados.
375 pruebas focalizadas aisladas aprobadas en 28.97 s; Black/Ruff aprobados.
Suite HTTP ampliada no repetida: helper puro sin conexion API. Ultima suite
completa mas readiness V2: 570 aprobadas en §147.
Proximo: conectar escritor/lectores mediante dispatch y bloqueo explicito de revision
V2 hasta incorporar metadatos auditables. No migracion ni cambio operacional.
Ley fija; M3-T1 EN PROGRESO. Activacion EIPD bloqueada. Sin commit/push.

## 2026-10-09 — M3-T1 §147: lectura API de composicion V3

Readiness incorpora eipd_controls_v3 opcional cuando hay expediente research o
regimen investigacion detectado. ContextV2 se construye con RAT actual y documentos
persistidos sin rebind/reparacion. Se agrega salida cerrada V3, frontera V2 y
resolucion versionada; banderas can_confirm/can_continue/is_frontier_prepared false
son explicitas. Contratos V1/V2 y sus acciones no se reinterpretan.

La lectura comparte el ultimo evento/identidad obtenidos por consulta unica de
historial; consulta el registro real de politica. Selector ausente produce politica
null y bloqueo politica_no_disponible, sin bootstrap ni fallback sintetico. Registro
invalido conserva rechazo conservador. Politica V1 no acredita ruta investigacion.
No cambia confirmacion/revision, escritor de resolucion, eventos ni base operacional.
La resolucion StoredV2 sigue pendiente de integracion de escritura y metadatos.

Pruebas HTTP nuevas verifican lectura sin INSERT/UPDATE/DELETE, historial consultado
una vez, sin eventos sinteticos, query parameters sin autoridad, limites entre tenants,
asociacion vigente/obsoleta, ordinario sin research con V3 null y OpenAPI cerrado.
Regresion pura adicional corrige propagacion de issues research sin question_id:
el campo es opcional en el agregador, sin perder los motivos de incompletitud.
Suite protegida completa mas readiness V2: 570 pruebas aprobadas en 455.49 s.
Incluye 174 pruebas HTTP de licitud, tres casos HTTP/OpenAPI nuevos y una
regresion pura de expediente research incompleto. Black/Ruff aprobados.
Proximo: integracion versionada del escritor de resolucion y metadatos auditables
sin activar EIPD ni confirmar investigacion; aceptacion revisada pendiente.
Ley fija; M3-T1 EN PROGRESO. Activacion EIPD bloqueada. Sin commit/push.

## 2026-10-09 — M3-T1 §146: composicion V3 de investigacion

Nuevo eipd_controls_v3.py mantiene contratos separados: entrada cerrada con ContextV2,
resolucion StoredV1/V2 explicita, evento humano y politica/identidad reales de servidor.
Composicion pura sin DB ni escritura. STAGES_V3 incorpora research sin modificar
las etapas ni contratos historicos. Conserva deteccion V3 completa, evaluacion
ordinaria, motivos de frontera, asociacion/documento research y dispatch de resolucion.
Preparacion, revision documental y vigencia de politica se muestran por separado.
Revision de otro tenant/expediente se conserva visible como obsoleta; evento V1 no
acredita cobertura research. Identidad sin evento humano y versiones desconocidas
se rechazan. Fecha de evaluacion explicita; resultado determinista sin mutacion.

Politica V1 solo representa rutas sensibles historicas: se evalúan barreras generales
con sin_resolver y se agrega politica_investigacion_no_implementada sin ampliar V1.
Incluso una identidad coincidente y evento continuar vigente conservan el bloqueo
investigacion_confirmacion_bloqueada. can_confirm fijo false; no promocion automatica
por preparacion documental ni fuentes declaradas. API/eventos/politica operativa y
registro local permanecen sin cambios. Integracion API y metadatos de eventos siguen
pendientes; no se declara terminada la etapa ni habilitada la ruta.

Dieciocho casos nuevos cubren contratos, estado conservador, diagnosticos completos,
resolucion V1/V2, revision positiva/negativa/obsoleta/otro expediente, politica e identidad.
550 pruebas aprobadas en 30.93 s en base aislada protegida: 366 focalizadas
y 184 regresiones historicas de composicion/politica. Black/Ruff aprobados.
Suite HTTP ampliada no repetida: modulo puro aun no conectado a API.
Proximo: delimitar e integrar lectura API versionada de composicion/resolucion antes
de ampliar el escritor y los metadatos auditables de eventos. Aceptacion pendiente.
Ley fija; M3-T1 EN PROGRESO, investigacion y activacion EIPD bloqueadas. Sin commit/push.

## 2026-10-09 — M3-T1 §145: screening V3 conservador

Nuevo eipd_screening_v3.py consume frontera V2, que revalida ContextV2 cerrado.
Preserva sin reclasificar resultado, vigencia, issues y observaciones del screening
original. evaluation_version=3 es independiente de schema_version=12 del binding.
can_continue exige frontera preparada y ausencia de supuestos declarados;
can_confirm permanece false. La frontera actual nunca declara preparacion, por lo
que investigacion sigue bloqueada aunque el expediente este completo y vigente.
Contexto ausente conserva screening pendiente; version desconocida, campos extra
y research omitido se rechazan. Screening V2 historico no acepta ContextV2.

Once casos nuevos cubren conservacion/determinismo/sin mutacion, obsolescencia,
retiro, sensible/menores, contexto ausente y contrato cerrado. Modulo puro sin
conexion API, eventos, politica ni migracion. 348 pruebas focalizadas aisladas aprobadas en 27.49 s; Ruff y Black aprobados.
La suite HTTP ampliada no se repitio porque este modulo aun no se conecta a API.
Proximo: composicion V3 con diagnosticos de investigacion y bloqueo conservador;
luego integracion API/metadatos de eventos y aceptacion revisada.
Ley fija; M3-T1 EN PROGRESO. Activacion EIPD bloqueada. Sin commit/push.

## 2026-10-09 — M3-T1 §144: frontera V2 pura de investigacion

Nuevo eipd_frontier_v2.py revalida ContextV2 cerrado y evalua research documental y
asociacion, rol responsable, especiales/screening con research y base finales.
Conserva motivos completos de evaluadores; detecta discordancia de declaracion y
alcance del expediente especial. Ruta investigacion_no_sensible_adultos identifica
candidato de alcance, no permiso ni preparacion; sensible/menores/null/base/rol fuera
de alcance mantienen sin_resolver. Contexto ausente produce incompleto.

Resultado mantiene can_confirm e is_frontier_prepared fijos false, y agrega bloqueo
investigacion_confirmacion_bloqueada aun con documento completo/asociaciones vigentes.
validador_no_implementado historico permanece visible. Ningun cambio al FrontierV1,
screening/composicion anteriores, API, eventos, politica o datos operacionales.

Diez casos nuevos: completo pero bloqueado/determinista/sin mutacion, cambios de
cuerpo o binding obsoletos, null, sensible, menores, declaracion negativa discordante,
alcance discordante, contexto ausente/version desconocida/extra/campo omitido y
asociaciones historicas especiales/screening con falta de cobertura acumulada.
Suite final focalizada aislada 337 aprobadas en 30.43 s. Black/Ruff/diff check aprobados.
No nueva suite HTTP ampliada porque modulo puro aun no conectado a API; ultimas
regresiones adicionales 272 §142. No migracion ni reparacion de hashes.

Proximo: screening V3 sobre frontera/contexto V2 y composicion V3 conservadora,
antes de integrar lectura/escritura API/metadatos de eventos y aceptacion revisada.
Ley fija, M3-T1 EN PROGRESO; confirmacion investigacion y activacion EIPD bloqueadas.
Sin commit/push.

## 2026-10-09 — M3-T1 §143: frontera/composicion de investigacion delimitadas

Plan en m3-t1-investigacion-frontera-composicion.md tras revisar contratos: sucesores
FrontierV2, ScreeningV3 y CompositionV3 reciben ContextV2/research explicitos, sin
ampliar contratos V1/V2 ni proyectar material para simular cobertura. Diferenciar
version de evaluacion de version de binding. Mantener motivos de deteccion completos,
validador_no_implementado y bloqueo conservador hasta integracion/aceptacion revisadas.

Primer incremento previsto frontera V2 pura no declara preparada la ruta mientras
el validador especial este pendiente. Posterior screening/composicion y luego lectura/
escritura API/metadatos de eventos. Paso documental sin suite nueva: ultima 327
focalizadas y 272 regresiones §142. Ley fija, M3-T1 EN PROGRESO; confirmacion de
investigacion/activacion EIPD bloqueadas. Sin commit/push.

## 2026-10-09 — M3-T1 §142: evaluacion y vigencia por version

Nuevo eipd_resolution_readiness_v2.py agrega funciones puras de dispatch documental
y vigencia de revision. Valida Stored/contexto segun binding_version 1/2; version
no admitida rechazada. V2 compara hashes sucesores; V1 conserva comparador/hashes.
Reglas documentales comunes extraidas a helper parametrizado por modelos/comparador;
wrapper V1 conserva comportamiento y regresiones. No cambios en hashes V1.

Research en contexto V2 con resolucion V1 agrega asociacion_investigacion_no_cubierta
y context_current false. Proyeccion de campos V1 solo aplica reglas historicas con
falta de cobertura explicita, sin conversion/reasociacion del documento. V2 conserva
comparacion completa; readiness agrega completitud y vigencia research independientes,
sin reparar metadatos. can_confirm permanece false incluso con hashes coincidentes.
Revision anterior sigue visible; V1 con research resulta obsoleta aunque sus hashes
historicos coincidan. Estado vigente V2 describe coincidencia de hashes, no aprobacion
ni completitud juridica. Cambios research invalidan vigencia sin modificar evento.

Cuatro casos nuevos verifican dispatch V1/V2 y evento conservado/obsoleto, ausencia de
contexto, version desconocida y compatibilidad V1 sin research. Suite focalizada
327 aprobadas en 30.33 s, con 159 regresiones documentales V1. Ademas 272 regresiones
frontera/screening/prerequisitos de revision V2 aprobadas en 2.92 s. Black/Ruff/diff
check aprobados. No repetida suite HTTP ampliada: funciones nuevas no estan conectadas
a API, tipos de salida ni escritores; wrapper historico mantiene resultados verificados.

Proximo: definir/integrar cobertura research en frontera y composicion versionadas,
y luego lectura/escritura API V2 y metadatos de eventos. No migracion/backfill,
revision/evento/politica nueva ni cambios de credenciales. Ley fija, M3-T1 EN PROGRESO;
confirmacion investigacion y activacion EIPD bloqueadas. Sin commit/push.

## 2026-10-09 — M3-T1 §141: contexto y asociacion puros de resolucion V2

Contratos nuevos EipdResolutionContextBindingV2 y StoredV2 separados de V1; StoredV2
exige binding V2 no nullable. Nuevo modulo eipd_resolution_binding_v2.py define
ContextV2 cerrado con context_schema_version 2 y research_assessment obligatorio,
aunque null. Hash de contexto y documental usan dominios/version explicitos; bind
revalida entrada documental sin hashes de cliente y compara sin reparar asociaciones.
V1 y su modulo historico permanecen intactos; ninguna salida/API admite V2 aun.

Nueve casos nuevos: determinismo modelo/dict y no mutacion; cambios de cuerpo/binding
research, retiro, base, RAT y LIA invalidan contexto; campos extras/version desconocida
rechazados, research omitido rechazado/null admitido, V2 rechazado por contratos V1
cerrados, documento ya asociado no aceptado como entrada editable. Fixtures de hashes
V1 de contexto/documento preservadas; V2 null tiene identidad distinta a V1.
Runner incorpora nuevas pruebas y regresiones documentales V1. Resultado final
focalizado aislado 323 aprobadas en 31.40 s (9 nuevas, 159 documentales V1 y 155 previas).
Black/Ruff/diff check aprobados. No nueva suite HTTP ampliada: API/escritores y
comparadores existentes no se cambian; ultima ampliada 329 y 162 regresiones §139.

Proximo: dispatch documental/readiness y revision con diagnostico explicito de
cobertura research; posterior frontera/composicion, metadatos y escritor API V2.
No migracion/backfill, eventos/revisiones nuevas ni cambios de politica/credenciales.
Ley fija, M3-T1 EN PROGRESO; confirmacion investigacion y activacion EIPD bloqueadas.
Sin commit/push.

## 2026-10-09 — M3-T1 §140: contexto y revision EIPD de investigacion delimitados

Revision del codigo confirma que ContextV1 no incluye research; vigencia documental
y evento historico no acreditan investigacion. Plan concreto en
m3-t1-investigacion-resolucion-eipd.md: contexto/binding/Stored V2 separados, hashes
con dominio/version nuevo, dispatch historico y seleccion de version sin reparacion
ni degradacion automatica. Reaportes documentales no crean decisiones humanas.

Se delimita revision de frontera/screening/composicion y metadatos de eventos antes
de escritor V2; no asumir migracion ni cobertura de politica existente. Proximo:
contratos y funciones puras V2 con regresiones V1 intactas. Paso documental, sin
suite nueva; ultima 329 ampliadas y 162 regresiones §139. Ley fija, M3-T1 EN PROGRESO,
confirmacion investigacion y activacion EIPD bloqueadas. Sin commit/push.

## 2026-10-09 — M3-T1 §139: asociaciones sucesoras en escritura API

Create/PATCH generan especiales V11 y screening V12 cuando sus respectivos documentos
se aportan. Orden existente conservado: RAT/base/LIA y documentos finales, research
vinculado explicitamente, especiales con research final, screening con especiales y
research finales/base explicita. Omision conserva el binding previo y null retira,
sin renovacion indirecta ni promocion de historicos. Sin backfill ni migracion.

Consumidores de screening en frontera V1 y screening V2 propagan ctx.legal_basis para
comparar V12, incluyendo casos ordinarios sin research. Contexto de resolucion V1 no
se amplia con investigacion: su cobertura sigue pendiente y el gate §135 permanece
bloqueado. No se atribuye aceptacion de investigacion a revisiones antiguas.

Dos casos HTTP parametrizados aportan/retiran research sin especiales/screening,
verifican conservacion y obsolescencia, luego aporte conjunto recupera asociaciones
vigentes usando valores finales. Reaportar solo especiales no renueva screening;
actualizacion invalida conserva expediente previo. GET no muta y el bloqueo permanece.
Pruebas HTTP existentes actualizan expectativas de versiones/hashes de documentos
nuevos a V11/V12, sin alterar fixtures historicas de funciones puras.

Suite focalizada 155 aprobadas en 17.34 s. Validacion ampliada aislada: 329 aprobadas en 219.37 s. Ademas 162 regresiones
de frontera EIPD/screening V2 aprobadas en 0.75 s. Black/Ruff/diff check aprobados.
Sin suite operacional ni cambio de migracion/registro/politica. Proximo: revisar cobertura versionada del contexto
resolucion/revision EIPD para investigacion, sin ampliar contratos historicos ni
habilitar confirmacion antes de aceptacion revisada. Ley fija, M3-T1 EN PROGRESO,
confirmacion investigacion y activacion EIPD bloqueadas. Sin commit/push.

## 2026-10-09 — M3-T1 §138: dispatch y cobertura de investigacion

Evaluadores especiales/screening aceptan research por argumento keyword opcional;
screening recibe tambien legal_basis. Control transversal M3 propaga documentos
persistidos y base final, sin cambiar funciones de escritura create/PATCH ni sus
versiones generadas (especiales V10/screening V11 hasta siguiente incremento).
Version especial 11 y screening 12 comparan contra sus nuevos hashes; las versiones
anteriores conservan algoritmos historicos. Version desconocida sigue rechazada por
contratos cerrados, sin promocion ni fallback a sucesores.

Research presente con version anterior emite asociacion_investigacion_no_cubierta
(requiere_revision especial/pendiente_revision screening) y context_current false.
Chequeo independiente de las ramas de falta de cobertura previa: otros motivos no
se ocultan. Revalida estructura BoundResearchAssessmentV1; no repara sus hashes ni
sustituye su evaluador de completitud/vigencia. Nueva asociacion transversal vigente
no garantiza vigencia research ni autoridad; gate §135 permanece bloqueado.

Ocho casos nuevos: evaluacion antigua/nueva para ambos documentos, cambio de cuerpo
con metadatos conservados produce obsolescencia, antiguos sin research compatibles
y falta de cobertura investigacion coexistiendo con cobertura contractual pendiente.
Suite focalizada 153 aprobadas en 21.35 s. Suite ampliada aislada final: 327 aprobadas en 389.91 s, incluidos 174 casos HTTP
existentes. Black/Ruff/diff check aprobados. Sin ejecucion contra base operacional,
cambios de tablas/datos operacionales ni politicas.

Proximo: generar especiales V11/screening V12 desde API respetando orden final
RAT/base/LIA, research, especiales, screening y omision/null/reaporte. Mantener los
bloqueos hasta revisar frontera de resolucion/revision/aceptacion. Ley fija, M3-T1
EN PROGRESO; confirmacion investigacion y activacion EIPD bloqueadas. Sin commit/push.

## 2026-10-09 — M3-T1 §137: contratos y funciones puras de asociacion

SpecialContextBindingV11 y EipdContextBindingV12 agregados como sucesores cerrados;
versiones anteriores conservadas. Nuevas funciones hash/bind especiales V11 y
screening V12 envuelven el hash anterior intacto con dominio/version explicitos y
BoundResearchAssessmentV1 completo o null. Screening agrega legal_basis validada
explicitamente. Helper research_transversal_binding serializa sin mutacion y no
repara/recalcula los hashes de investigacion recibidos. Binding obsoleto puede ser
serializado estructuralmente: su vigencia sigue siendo un control independiente.

16 casos nuevos: determinismo modelo/dict, null vs documento, cambios de cuerpo,
binding, RAT y LIA, base explicita screening, version research desconocida, contratos
cerrados sucesores y fixtures de hashes historicos. Comparacion estructural de todas
las funciones anteriores contra ed0f669 aprobada como verificacion del cambio; fuera
de pytest para no exigir historial Git en clones superficiales. Fixtures de hashes
quedan como regresion automatica. Suite final aislada: 145 aprobadas en 13.00 s;
Black/Ruff/diff check aprobados. No repetida suite HTTP ampliada de 303 §135, pues
servicios/API siguen generando las versiones anteriores y su dispatch no se modifica.

No dispatch evaluador nuevo ni generacion API de versiones sucesoras aun: funciones
nuevas son primitives aisladas; no afirmar cobertura operacional de investigacion.
No migracion/backfill, cambios de datos/politicas/credenciales, despliegue ni gates.
Proximo: dispatch por version y diagnostico de falta de cobertura; luego escritura
API ordenada research/especiales/screening con pruebas de compatibilidad ampliadas.
Ley fija, M3-T1 EN PROGRESO; confirmacion investigacion y activacion EIPD bloqueadas.
Sin commit/push.

## 2026-10-09 — M3-T1 §136: asociaciones de investigacion delimitadas

Plan concreto en docs/project/m3-t1-investigacion-asociaciones.md. Sucesores previstos:
SpecialContextBindingV11 y EipdContextBindingV12, envelope de dominio/version nuevo
con hash anterior intacto y expediente BoundResearchAssessmentV1 completo o null;
screening incluye base explicita. No regenerar binding research ni hashes historicos.
Dispatch por version; asociaciones antiguas con research requieren revision por falta
de cobertura. PATCH respeta orden RAT/base/LIA, research, especiales, screening y
solo renueva los documentos reaportados. GET sin escrituras e historicos inmutables.

Se delimita tambien la deuda de contexto de resolucion/revision EIPD para no atribuir
aceptacion historica a investigacion antes de ampliar esa frontera explicitamente.
Proximo: contratos y funciones puras nuevos, luego dispatch/API. Sin implementacion,
migracion ni suite nueva; ultima validacion 303 §135. Ley fija, M3-T1 EN PROGRESO,
confirmacion investigacion y activacion EIPD bloqueadas. Sin commit/push.

## 2026-10-09 — M3-T1 §135: readiness de investigacion y bloqueo conservador

Readiness agrega research nullable con result/issues/applicability documentales,
association_result/association_issues independientes y can_confirm fijo false.
Evalua sobre RAT actual recomponible, base y LIA; compara binding persistido sin
renovarlo. Si RAT no disponible informa contexto_rat_no_disponible; si investigacion
es declarada y no hay expediente informa expediente/asociacion ausentes. Historicos
sin expediente ni regimen detectado conservan research null, sin hash sintetico.

Control transversal compartido por readiness y confirmacion agrega bloqueo 409
investigacion_confirmacion_bloqueada si hay expediente o regimen detectado, incluso
si se declararon respuestas negativas o el documento esta completo/vigente.
No se cambia validador especial ni versiones/hashes especiales/EIPD anteriores.
Completitud documental no implica autoridad ni activa una ruta excepcional.

Nuevos casos HTTP verifican completo+vigente+bloqueado, confirmacion 409 sin mutar
expediente, lectura reiterada sin escrituras, LIA cambiada sin reaporte produce
obsolescencia aun con documento completo, reaporte recupera vigencia, falta evidencia
produce incompleto y retiro deja null para ruta no declarada. Otro caso verifica
investigacion declarada sin documento, con bloqueos y sin asociacion sintetica.
Validacion final ampliada en base aislada: 303 pruebas aprobadas en 248.17 s
(incluye 174 HTTP existentes de licitud y 129 focalizadas). Black/Ruff aprobados.
Sin ejecucion de suite contra base operacional ni nueva migracion.

Proximo: delimitar nuevas versiones de asociaciones especiales/EIPD que cubran el
expediente de investigacion sin reinterpretar material historico. Mantener el gate
bloqueado hasta integracion completa y aceptacion revisada. Ley fija, M3-T1 EN
PROGRESO, activacion EIPD bloqueada. Sin migracion/despliegue ni commit/push.

## 2026-10-09 — M3-T1 §134: expediente de investigacion en API de borrador

Create/PATCH aceptan ResearchAssessmentV1 nullable; salida GET/POST/PATCH expone
BoundResearchAssessmentV1 nullable. Servidor genera hashes con RAT/base/LIA finales.
PATCH model_fields_set distingue omision (preserva objeto/binding), null (retira)
y reaporte (revalida/vincula). Base/LIA cambiadas sin reaporte conservan asociacion
anterior, detectable como obsoleta sin renovacion en GET. No cambios a contratos,
hashes ni gates historicos especiales/EIPD. No nueva migracion.

Seis casos HTTP/OpenAPI nuevos contra PostgreSQL aislado: crear/consultar, cambio
simultaneo LIA/base/reaporte, obsolescencia sin reaporte, retiro, rechazo de binding
cliente en create/PATCH, acceso con organizacion ajena rechazado y PATCH bloqueado
en confirmado/reemplazado con expediente conservado. Estados historicos preparados
por fixture con metadatos validos; no equivale a habilitar confirmacion investigacion.
La prueba de acceso usa identidad A con cabecera B (403); no afirma por si sola una
prueba SQL directa de RLS. Las pruebas HTTP existentes verifican compatibilidad.

Primera suite ampliada: 297 aprobadas y tres fallos de preparacion de pruebas nuevas
(dict LIA y overrides de identidad). Corregidos; segundo intento detecto metadatos
obligatorios de ciclo de vida en fixtures, corregidos sin cambiar restricciones.
Resultado final: 127 pruebas focalizadas aprobadas en 11.78 s; los 174 casos HTTP
existentes de licitud ya aprobaron en la ejecucion ampliada. Black/Ruff aprobados.
Runner incluye ambas suites para siguientes ejecuciones. Sin pruebas en base
operacional, cambios de politica/credenciales ni despliegue remoto.

Proximo: integrar readiness documental y estado de asociacion de investigacion,
con bloqueo conservador e inmutabilidad; luego versiones especiales/EIPD nuevas.
Ley fija, M3-T1 EN PROGRESO, confirmacion de investigacion y activacion EIPD
bloqueadas. Sin commit/push en este paso.

## 2026-10-09 — M3-T1 §133: almacenamiento nullable de investigacion

Migracion append-only c28f1a9d730b sobre b17d95c0286f agrega research_assessment
JSONB nullable a legal_assessments, CHECK SQL NULL u objeto, sin backfill. ORM
agrega campo/constraint; ninguno de los expedientes historicos se reinterpreta.
Contratos nuevos movidos antes de DraftCreate en licitud.py y reexportados por
schemas/research.py para evitar ciclos de importacion; no se agrega input/output
API aun, evitando aceptar datos sin servicio de guardado. Hashes historicos intactos.

Primero upgrade/head y alembic check en base aislada aprobados. Dos pruebas nuevas
verifican columna/nullable/RLS/permisos runtime y borrador HTTP real con SQL NULL,
rechazo arrays/texto/numero/bool/JSON null y almacenamiento objeto. CHECK SQL no
valida todo el contrato; servicio/API posterior lo hara. La primera comprobacion
por nombre de constraint fallo por convencion de nombres; ajustada a tabla/definicion.
Suite final aislada: 121 aprobadas en 10.03 s. Black/Ruff aprobados; runner exige
nuevo head c28f1a9d730b, base aislada y registro EIPD vacio como antes.

Luego migracion aplicada al desarrollo local, alembic check aprobado y snapshot
EIPD completo exactamente igual antes/despues: selector revision 1. Sin cambios de
password/perfil/politicas; no suite contra base operacional ni despliegue remoto.
Nuevo head de ambas bases c28f1a9d730b; procedimientos antiguos con head previo son
historicos, requieren ese sucesor para la version actual del codigo.

Proximo: crear/leer/PATCH de expediente con binding de servidor, omision/null/reaporte
y aislamiento tenant, manteniendo investigacion bloqueada hasta integrar readiness.
Ley fija, M3-T1 EN PROGRESO y activacion EIPD bloqueada. Sin commit/push.

## 2026-10-09 — M3-T1 §132: persistencia/API de investigacion delimitadas

Plan concreto en docs/project/m3-t1-investigacion-integracion.md: columna JSONB
nullable sin backfill, input documental/output con binding de servidor, contratos
sin ciclos de importacion y semantica PATCH omision/null/reaporte. Contexto cambiado
sin reaporte conserva binding y debe marcar obsolescencia. Historicos no reciben
hash nuevo automaticamente; protecciones tenant/inmutabilidad y gates preservados.

Orden: schema/modelo/migracion, luego servicios/API, readiness y finalmente nuevas
versiones especiales/EIPD con aceptacion. Sin cambios de codigo ni migracion aplicada,
no nueva suite; ultima focalizada 119 §131. Siguiente implementar primer incremento
persistente de schema/modelo/migracion en base aislada. Ley fija, M3-T1 EN PROGRESO,
confirmacion de investigacion y activacion EIPD bloqueadas. Sin commit/push.

## 2026-10-09 — M3-T1 §131: asociacion nueva de investigacion

ResearchContextBindingV1 y BoundResearchAssessmentV1 son contratos cerrados nuevos,
independientes de SpecialContextBinding historico. research_binding.py calcula
SHA-256 con dominio/version explicitos: contexto incluye RAT completo/base/LIA;
documento incluye expediente completo. JSON ordenado por claves; orden de listas y
textos conservado deliberadamente (comparacion conservadora, sin prometer equivalencia
semantica). Bind revalida y devuelve copia; chequeo no actualiza hashes automaticamente.

Cambios RAT/finalidad/base/LIA producen asociacion_contexto_obsoleta; cambios de
expediente producen asociacion_documento_obsoleta. Ausencia requiere revision;
contrato historico/version desconocida no se convierte silenciosamente. Asociacion
vigente no acredita completitud/autoridad; can_confirm sigue false. Sin migracion,
API, persistencia ni cambios de bindings/hashes historicos.

La primera ejecucion detecto error previo de catalogo: evaluador research usaba
interes_legitimo abreviado. Corregido a interes_legitimo_art13d, igual que LegalBasis;
pruebas actualizadas y regresion rechaza el alias. Suite final aislada: 119 aprobadas
en 10.04 s (11 asociacion, 45 evaluador investigacion y 63 previas). Black/Ruff
aprobados. Sin escrituras operacionales ni cambio de selector EIPD.

Proximo: diseñar persistencia/API y versiones de asociacion especiales/EIPD para
incorporar investigacion sin reinterpretar historicos. Ley fija, M3-T1 EN PROGRESO,
confirmacion de investigacion y activacion EIPD bloqueadas. Sin commit/push.

## 2026-10-09 — M3-T1 §130: limites y aplicabilidad de investigacion probados

20 casos nuevos en test_services_research.py: difusion ausente/pendiente mantiene
anonimizacion sin resolver, evidencia con referencia/tipo vacios no acredita
preparacion, cada componente de anonimizacion requerido si se publica, RAT parcial
y selectores semanticamente duplicados requieren revision, adolescentes/vulnerables/
sensibilidad declarada no evaden limites iniciales, expediente/snapshot ausentes y
respuestas sin razonamiento impiden completo. No fue necesario cambiar evaluador.

Suite via ejecutor aislado: 107 aprobadas en 13.05 s (44 investigacion, 63 previas).
Black/Ruff aprobados. Sin escritura operacional, cambios legales ni politicas;
can_confirm sigue false, sin persistencia/API/binding ni integracion especial.

Proximo: implementar identidad/binding documental nuevo y probar cambios de
finalidad, RAT, LIA y expediente; conservar schemas y hashes historicos. No inferir
asociacion vigente a partir de completitud. Ley fija, M3-T1 EN PROGRESO y activacion
EIPD bloqueada. Sin commit/push.

## 2026-10-09 — M3-T1 §129: contrato/evaluador puro de investigacion

Se agregan app/schemas/research.py (ResearchAssessmentV1 cerrado, borrador opcional,
revalidacion de instancias) y app/services/research.py. Evaluador puro reutiliza LIA,
canonizacion de finalidad y RAT; exige base interes_legitimo y cobertura completa
conservadora, deriva sensibles/menores/vulnerabilidad a revision. Completa finalidad,
interes publico, exclusividad, medidas/evidencia y conservacion. Difusion si exige
documentacion de anonimizacion; no la hace no aplicable y material residual requiere
revision; pendiente deja aplicabilidad sin resolver. No verifica eficacia material.

Resultado completo solo describe preparacion documental; can_confirm siempre false.
No integra persistencia/API/binding ni levanta validador_no_implementado especial.
Snapshots y hashes historicos intactos; sin migracion ni escrituras operacionales.
Pruebas nuevas: ausencia de campos, si/no/pendiente, difusion/material residual,
alcance, finalidad/base/LIA incompatible, sensibles/menores, schema cerrado,
revalidacion, determinismo y entradas sin cambios. Runner aislado ampliado para
incluir pruebas de investigacion; Black/Ruff aprobados. Suite aislada: 87 pruebas
aprobadas en 13.20 s (24 nuevas de investigacion y 63 previas). No nueva suite completa.

Proximo: ampliar casos de aplicabilidad y limites antes de diseñar binding nuevo e
integracion persistente. Ley fija, M3-T1 EN PROGRESO y activacion EIPD bloqueada.
Sin commit/push.

## 2026-10-09 — M3-T1 §128: siguiente brecha funcional delimitada

Tras cerrar ciclo local del canal, se revisa codigo actual: salud/biometria por
consentimiento ya tienen evaluadores; investigacion_art16quinquies aun deriva a
validador_no_implementado. Se elige preparacion documental inicial para datos no
sensibles/adultos con LIA vigente, decision de producto sin atribuirla como limite
juridico universal. Fuente primaria BCN Ley 21.719/art16quinquies consultada.

Diseno, completitud/aplicabilidad, integracion por pasos y criterios de aceptacion
en docs/project/m3-t1-investigacion-diseno.md. Proximo: schema y evaluador puro,
sin persistir ni levantar bloqueos hasta integrar/aceptar. Sin cambios de codigo,
politicas ni secretos; sin nueva suite. Ley fija, M3-T1 EN PROGRESO y activacion
EIPD bloqueada. Sin commit/push.

## 2026-10-09 — M3-T1 §127: acceso personal recuperado confirmado

El usuario aporta captura con mensaje «Acceso administrativo confirmado. La
activacion EIPD permanece bloqueada» posterior al reinicio de recuperacion.
Se registra como evidencia visual del usuario, sin inspeccion independiente de
JWT/solicitud original ni almacenamiento de imagen, datos personales o tokens.
La captura no muestra el registro; su coherencia y revision 1 fueron comprobadas
tecnicamente antes/despues del ensayo y no se deducen de esta imagen.

Ensayo reversible real y acceso posterior confirmados. Canal activo restaurado;
no retiro definitivo, nuevas credenciales ni cambios de politica. No nueva suite.
Fuentes/aceptacion y alcance integral pendientes; ley fija, M3-T1 EN PROGRESO,
activacion EIPD bloqueada. Sin commit/push.

## 2026-10-09 — M3-T1 §127: retiro reversible del canal real y recuperacion

Proceso propio 8001 detenido y ausencia de sesiones dedicadas comprobada tras
snapshot previo validado. Login local eipd_backend_local cambiado temporalmente
a NOLOGIN: conexion NUEVA con credencial actual rechazada, SQLSTATE 28000.
LOGIN restaurado en finally; nueva conexion y preflight ok. Snapshot completo
posterior exactamente igual al previo, selector revision 1. No cambio de password,
archivo privado, membresias, perfiles, publicaciones, eventos ni selector.

Proceso 8001 reiniciado con credencial privada actual, DEBUG=false y sin access log;
GET /status sin token -> 401. Backend 8000 fuera del ensayo. Comprobacion personal
posterior al reinicio pendiente. No constituye retiro definitivo del canal ni
revocacion instantanea de transacciones ya autorizadas; se dreno antes del cambio.
No nueva suite; ultima 63 §124. Ley fija, fuentes/aceptacion y alcance integral
pendientes; M3-T1 EN PROGRESO y activacion EIPD bloqueada. Sin commit/push.

## 2026-10-09 — M3-T1 §126: comprobacion personal posterior y retirada de copia

El usuario aporta captura posterior al reinicio con mensaje de acceso administrativo
confirmado y activacion EIPD bloqueada; pantalla conserva revision 1, 1 publicacion,
1 seleccion y politica deshabilitada/seleccionada. Evidencia visual del usuario,
sin inspeccion independiente del JWT ni captura de credenciales.

Tras esta confirmacion se retira exclusivamente la copia privada anterior creada
para recuperacion §126, comprobando ruta/tipo/modo 0600 y ausencia posterior.
Archivo actual privado 0600 conservado. No se elimina historial, roles ni perfil;
no nuevas publicaciones/selecciones. La retirada es eliminacion del archivo de
recuperacion, sin afirmar borrado forense del almacenamiento.

Rotacion local y acceso posterior confirmados; recuperacion temporal cerrada.
Retiro definitivo del canal no ejecutado. Fuentes/aceptacion y alcance integral
siguen pendientes; ley fija, M3-T1 EN PROGRESO y activacion bloqueada.
Sin commit/push.

## 2026-10-09 — M3-T1 §126: rotacion real local ejecutada

Se detuvo el proceso propio de validacion 8001 y se comprobo ausencia de conexiones
del login dedicado antes de alterar password. Destino development/loopback, login
esperado, archivo privado 0600 y head b17d95c0286f verificados. Snapshot previo
validado: 1 publicacion deshabilitada, 1 seleccion, revision 1.

Nueva clave aleatoria en memoria, copia privada de recuperacion 0600 externa al
repo y reemplazo privado preparado; cambio password de eipd_backend_local y
sustitucion atomica de admin.env. Conexion NUEVA con credencial anterior rechazada;
nueva credencial: preflight ok. Snapshot completo posterior exactamente igual al
previo; no cambios de perfiles, permisos, publicaciones, eventos ni selector.

Proceso propio 8001 reiniciado con nuevo secreto en memoria, DEBUG=false y sin
access log. GET /admin/eipd/status sin token -> 401. Backend previo 8000 fuera del
cambio. No secretos ni PII en documentos/logs/repositorio. Copia privada de
recuperacion conservada hasta confirmar sesion personal; retirada aun pendiente.
No se afirma validacion personal tras reinicio a partir del diagnostico tecnico.

Proximo: usuario Comprobar acceso y Consultar registro en pantalla con sesion real,
confirmar revision 1/politica deshabilitada y luego retirar copia privada anterior.
No suite nueva (ultima 63 §124). Fuentes/aceptacion y alcance integral pendientes;
ley fija, M3-T1 EN PROGRESO y activacion EIPD bloqueada. Sin commit/push.

## 2026-10-09 — M3-T1 §125: rotacion real local preparada

Plan concreto en docs/project/m3-t1-eipd-plan-rotacion-local.md. Lectura previa:
archivo externo 0600, destino development/loopback y login dedicado esperado;
preflight ok, revision 1, head b17d95c0286f. Dos conexiones idle durante diagnostico
(incluida la propia); pool del diagnostico dispuesto al terminar. Requerir nueva
comprobacion de drenaje antes de ejecutar. No se cambia clave/archivo/rol/proceso.

Secuencia preparada: snapshot previo, detener solo validacion 8001 y drenar,
reemplazo privado/recuperacion 0600, cambio de clave y sustitucion atomica con
recuperacion ante fallo, conexiones nuevas antigua rechazada/nueva aceptada,
comparacion exacta de auditoria, reinicio y comprobacion personal. Backend 8000 y
perfil permanecen fuera del cambio. Rotacion REAL pendiente, no acreditada por
ensayo aislado §124 ni por este plan. Sin nueva suite; ultima focalizada 63 §124.
Fuentes/aceptacion y alcance integral pendientes; ley fija, M3-T1 EN PROGRESO y
activacion bloqueada. Sin commit/push.

## 2026-10-09 — M3-T1 §124: ensayo aislado de rotacion/retiro y recuperacion

Se agregan tres pruebas PostgreSQL de ciclo de vida al ejecutor fijo, sobre login
aleatorio temporal de fixture y base aislada. Rotacion: clave antigua rechazada en
conexiones nuevas (28P01), conexion previa sobrevive, pool se dispone y clave nueva
permite recuperar el canal; rol local e identidad se limpian tras rollback. NOLOGIN:
conexion nueva rechazada (28000), conexion previa sigue viva pero _prepare_channel
rechaza con 503; restaurar LOGIN y renovar pool recupera. Retiro de membresia:
conexion caliente rechazada por guarda 503, restauracion recupera el canal.

63 pruebas focalizadas aprobadas en 13.03 s; Black/Ruff aprobados. El snapshot de
pruebas permanece igual antes/despues de cada ensayo (registro inicialmente vacio
por guarda del runner); no se extrapola a prueba de historial no vacio. Fixtures
restauran flags/membresia cuando procede, disponen pools y eliminan solo su rol
aleatorio. No cambian login/secreto/pool operacional ni perfil personal.
Preflight readonly posterior del canal original: ok, auditoria coherente, selector
revision 1 y activation_authorized false. No rotacion/retiro real del canal de usuario
ni actualizacion de su archivo privado en este checkpoint.

Pendiente operacional: ensayo coordinado sobre canal provisionado, renovacion de
procesos/conexiones y referencia de recuperacion segura con historial real. Ensayo
tecnico aislado no acredita ese cambio. Fuentes/aceptacion y alcance integral siguen
pendientes; ley fija, M3-T1 EN PROGRESO y activacion EIPD bloqueada. Sin commit/push.

## 2026-10-09 — M3-T1 §123: ejecutor focalizado de pruebas aisladas

backend/scripts/run_eipd_tests.py proporciona python -m scripts.run_eipd_tests.
Deriva ambas URLs solo en entorno hijo hacia cumpleia_eipd_tests_20261009, mantiene
roles separados y exige development, hosts loopback iguales, sin parametros URL,
runtime app_user. Antes de pytest consulta readonly current_database/head y registro
EIPD vacio, confirma runtime sin superuser/BYPASSRLS. Rechaza destino/head/roles/estado
incompatibles con salida logica 2 y mensaje sin secretos. No crea/borra DB ni copia
datos; no imprime URLs. Elimina overrides heredados de pytest y credenciales Supabase/
canal administrativo; usa emisor sintetico de pruebas y targets fijos sin argumentos.

Guardas probadas: URLs a base fija y roles intactos, entorno padre sin cambios,
rechazo remoto/query/produccion, runtime owner/destinos distintos, DB/head/registro
no vacio y privilegios runtime incompatibles. Ejecucion por el runner: 60 aprobadas
en 9.45 s (56 API/concurrencia + 4 guardas); Black/Ruff aprobados. Invocacion con
argumento extra bloqueada antes de pytest. Sin nuevas escrituras operacionales ni
cambios de perfil/secretos/backend. No suite completa nueva.

Alcance: protege las invocaciones mediante este ejecutor; pytest directo sigue
resolviendo DATABASE_URL habitual y no queda protegido por este wrapper. Usar este
punto de entrada para la suite EIPD focalizada, sin ejecutar pytest directo contra
la base operacional. Cambios de head requieren revision explicita de la guarda.
Siguiente: preparar ensayo de rotacion/retiro y recuperacion local preservando
historial. Fuentes/aceptacion y alcance integral pendientes; ley fija, M3-T1 EN
PROGRESO y activacion bloqueada. Sin commit/push.

## 2026-10-09 — M3-T1 §122: cierre delimitado de validacion local

La secuencia acceso personal -> consulta -> publicacion -> seleccion deshabilitada
queda documentada por capturas aportadas por el usuario (§118–121), y snapshot
tecnico posterior readonly coherente. Este cierre solo cubre esa secuencia local;
no marca DONE del modulo ni aceptacion juridica ni puesta en produccion.

Nuevo preflight readonly real: status ok, salida 0, channel_verified y
permissions_verified true, audit_coherent true, selector_present true y revision 1;
activation_authorized false. Las banderas de identidad del entorno/head/autenticacion
personal del CLI permanecen false por alcance limitado de esa herramienta, sin
sustituir la evidencia personal previa. Head comprobado separadamente por lectura
de alembic_version: b17d95c0286f. Sin escrituras ni nueva suite en este checkpoint;
ultima focalizada: 56 aprobadas en base aislada §121, ultima completa: 3654 §106.

Pendientes separados: (1) asegurar ejecucion de futuras suites solo en base aislada,
(2) probar rotacion/retiro del canal y recuperacion local preservando auditoria,
(3) verificar fuentes complementarias y registrar aceptacion real con responsables,
(4) resolver regimenes especiales/representacion y criterios del alcance integral.
No se identifica una fuente nueva ni se cambia una regla legal en esta revision.
Ley 21.719/19.628 reformada fija. M3-T1 EN PROGRESO; activacion EIPD bloqueada.
Sin commit/push.

## 2026-10-09 — M3-T1 §121: seleccion personal y registro confirmados

El usuario aporta dos capturas: revision 1, publicaciones 1, selecciones 1,
referencia m3-t1-eipd-deshabilitada-v1 deshabilitada y seleccionada. La segunda
muestra rechazo preventivo de reseleccion: publicacion ya seleccionada, sin
ofrecer otra seleccion. Se registra como evidencia visual del usuario; no como
inspeccion independiente del JWT o de la solicitud HTTP original.

Comprobacion tecnica readonly posterior mediante canal dedicado: snapshot validado,
1 publicacion, 1 evento y selector revision 1; identidades publicacion/evento/selector
y hash coinciden, actor de publicacion/seleccion consistente, fuentes/aceptacion
pendientes y activacion deshabilitada. Sin nuevas escrituras ni datos personales,
claves, tokens o capturas incorporados al repositorio.

Queda confirmada la seleccion operacional deshabilitada y su persistencia coherente.
No constituye aceptacion juridica ni habilitacion. Proximo: revisar el cierre de la
validacion operacional y pendientes de provision/rotacion/retiro y aceptacion,
manteniendo la ley fija. M3-T1 EN PROGRESO; activacion EIPD bloqueada.
Sin commit/push.

## 2026-10-09 — M3-T1 §121: seleccion local deshabilitada preparada

La pantalla prepara la seleccion tras consultar GET /audit, toma publication_id,
hash y revision vigentes y muestra referencia/revision antes del boton explicito.
Solo admite la publicacion fija deshabilitada y no ofrece reseleccion de una
publicacion ya presente en eventos. POST /selections existente mantiene autoridad,
control optimista de revision y rechazo de politica habilitada. Tras 201 se consulta
el snapshot y se contrastan evento, hash, revision y selector, conservando estado
deshabilitado. No hay reintentos automaticos ante 409 o respuesta incierta.
La seleccion operacional personal sigue pendiente; no se ejecuta por este paso.

Type-check/lint frontend y formato aprobados. La primera suite en base operacional
produjo 52 aprobadas/4 fallidas porque los casos esperan registro vacio y ya existe
la publicacion personal. Se creo cumpleia_eipd_tests_20261009 vacia, solo esquema
migrado a head, funciones auth y permisos app_user equivalentes; sin copiar datos
personales ni cambiar URLs persistentes. Suite focalizada API/concurrencia en esa
base: 56 aprobadas en 12.15 s. Usar esa base aislada en siguientes suites; no ejecutar
pruebas de escritura contra el registro operacional. La base de pruebas queda local.

Comprobacion readonly posterior del snapshot operacional: 1 publicacion deshabilitada,
0 selecciones y sin selector (revision 0); registro personal preservado. No infiere
solicitud HTTP personal de esta consulta tecnica. Fuentes complementarias y aceptacion
integral pendientes; ley fija, M3-T1 EN PROGRESO y activacion bloqueada.
Sin commit/push.

## 2026-10-09 — M3-T1 §120: publicacion personal confirmada por captura

El usuario aporta captura posterior a Publicar politica deshabilitada. Muestra
revision actual 0, publicaciones 1, selecciones 0, ninguna politica seleccionada,
referencia m3-t1-eipd-deshabilitada-v1 en estado deshabilitada y mensaje de
publicacion confirmada en el registro; activacion EIPD bloqueada.
Se registra como evidencia visual aportada por el usuario de la publicacion con
su sesion personal y comprobacion posterior de la pantalla, sin afirmar una
inspeccion independiente de la solicitud HTTP o de los campos de auditoria.
No se incorporan imagenes, PII, claves ni tokens al repositorio.

La publicacion operacional queda confirmada por esta evidencia. No acredita
seleccion ni aceptacion juridica. Proximo: preparar seleccion explicita de la
publicacion deshabilitada con revision vigente y comprobar evento/selector en
la auditoria. Fuentes complementarias y aceptacion integral siguen pendientes;
ley fija, M3-T1 EN PROGRESO y activacion bloqueada. Sin commit/push.

## 2026-10-09 — M3-T1 §120: publicacion local deshabilitada preparada

GET /admin/eipd/publication-draft protegido por AdminDb devuelve la propuesta fija
resolve_eipd_gate_policy_v1, sin escrituras ni aceptacion: fuentes pendientes,
aceptacion pendiente, sin responsables/evidencia de aceptacion inventados y
activacion deshabilitada. Motivo operacional y referencia documental explicitos.

La pantalla de desarrollo prepara la propuesta tras consultar el snapshot actual,
evita ofrecer publicacion si su referencia ya existe y muestra que el registro
local es permanente. Solo Publicar politica deshabilitada solicita POST existente
con JWT personal. Tras 201 consulta nuevamente la auditoria y contrasta ID/hash y
estado deshabilitado. No selecciona ni activa; no hay reintentos automaticos.
Ante resultado incierto requiere consultar el registro, sin repetir a ciegas.

56 pruebas API/concurrencia aprobadas en 13.27 s; casos nuevos cubren propuesta
readonly, JWT/autoridad, publicacion seguida de auditoria, selector ausente y
rechazo de duplicados sin cambios. Black/Ruff y type-check/lint frontend aprobados.
Proceso local 8001 actualizado; GET propuesta sin token devuelve 401. La publicacion
operacional con sesion personal sigue pendiente: no se ejecuta ni se acredita por
estas pruebas. No se cambian credenciales, perfiles ni el backend previo 8000.

Proximo: usuario prepara/revisa/publica politica deshabilitada en pantalla y aporta
resultado; luego verificar auditoria y preparar seleccion con revision vigente.
Ley 21.719 / 19.628 reformada fija; fuentes complementarias/aceptacion pendientes.
M3-T1 EN PROGRESO; activacion EIPD bloqueada. Sin commit/push.

## 2026-10-09 — M3-T1 §119: consulta del registro confirmada por el usuario

El usuario aporta dos capturas de la pantalla local: entrada y resultado de
Consultar registro. La segunda muestra revision actual 0, publicaciones 0,
selecciones 0, ninguna politica seleccionada y activacion EIPD bloqueada.
Se registra como evidencia visual aportada por el usuario de la consulta con su
sesion personal; no como inspeccion independiente de la solicitud HTTP.
No se incorporan imagenes, datos personales, claves ni tokens al repositorio.

La consulta personal del registro queda confirmada. No hubo publicaciones ni
selecciones operacionales en este paso. Proximo: preparar la publicacion de una
politica deshabilitada y verificar su persistencia/auditoria; posteriormente,
seleccionarla con revision vigente. Ley fija, fuentes complementarias y aceptacion
integral pendientes. M3-T1 EN PROGRESO; activacion bloqueada. Sin commit/push.

## 2026-10-09 — M3-T1 §119: consulta personal del registro operativo

Se incorpora GET /admin/eipd/audit con AdminDb y el contrato cerrado de snapshot
validado. La lectura conserva la comprobacion JWT, autoridad global y canal
restringido; errores de coherencia devuelven 409. No crea ni modifica politicas.
La pantalla local incorpora Consultar registro y muestra revision vigente,
numero de publicaciones/selecciones y referencias/estado de las politicas.
Sin selector la revision mostrada es cero; no se inventa una seleccion inicial.

Pruebas API y concurrencia: 54 aprobadas en 12.91 s. Nuevos casos cubren lectura
sin escrituras antes/despues de publicar y seleccionar, rechazo sin JWT y rechazo
tenant. Black/Ruff y type-check/lint frontend aprobados. Backend de validacion
reiniciado; GET real /audit sin token devuelve 401. No se acredita consulta real
con sesion personal hasta el resultado aportado por el usuario. La comprobacion
de acceso personal §118 ya fue confirmada mediante captura.

Proximo: consultar el registro con la sesion personal; luego preparar publicacion
y seleccion deshabilitadas con revision vigente y evidencia operacional.
No hubo publicaciones/selecciones operacionales en este paso. Ley fija, fuentes
complementarias/aceptacion pendientes; M3-T1 EN PROGRESO y activacion bloqueada.
Sin commit/push.

## 2026-10-09 — M3-T1 §118: comprobacion personal confirmada por el usuario

El usuario aporta captura de /admin/eipd-validation con el resultado:
«Acceso administrativo confirmado. La activacion EIPD permanece bloqueada».
Se registra como evidencia visual aportada por el usuario de la comprobacion con
su sesion real, posterior al cierre y nuevo inicio de sesion. No se capturan ni
persisten tokens, credenciales o datos personales; no se incorpora la imagen al
repositorio. No se afirma una inspeccion independiente de la solicitud HTTP.

La comprobacion de acceso queda satisfecha con esta evidencia. No publica ni
selecciona politicas y no habilita activacion. Proximo paso: preparar la validacion
operacional de publicacion/seleccion de politica deshabilitada y auditoria con
sesion personal. Fuentes complementarias y aceptacion integral siguen pendientes.
M3-T1 EN PROGRESO. Sin commit/push.

## 2026-10-09 — M3-T1 §118: comprobacion local de acceso personal preparada

Se incorpora GET /admin/eipd/status, protegido por el canal administrativo y la
autoridad personal existentes. Devuelve solo un resumen de acceso y presencia de
selector; activation_authorized permanece false. No publica, selecciona ni crea
politicas. La pantalla de desarrollo /admin/eipd-validation utiliza la sesion
Supabase del navegador sin mostrar ni persistir el token y consulta el backend
local 127.0.0.1:8001.

Validacion: 40 pruebas focalizadas de API aprobadas; Black/Ruff, type-check y lint
del frontend aprobados. HTTP real sin sesion: pantalla redirige al login (307),
GET de estado rechaza sin token (401). Esto no acredita JWT personal real: queda
pendiente iniciar sesion, abrir la pantalla y pulsar Comprobar acceso. Los procesos
locales son efimeros; backend anterior 8000 permanece. No cambios de credenciales,
perfil ni politicas. Ultima suite completa: 3654 pruebas (§106).

La Ley 21.719 / 19.628 reformada permanece como base fija. Fuentes complementarias,
aceptacion y validacion operacional integral pendientes. M3-T1 EN PROGRESO;
activacion excepcional bloqueada. Sin commit/push en este paso.

## 2026-10-09 — M3-T1: backend local configurado y Supabase verificado

§117 proceso separado 127.0.0.1:8001, secreto externo en memoria/logs limitados,
health 200 y ambas rutas 401 sin token. DNS/JWKS 200 y consulta admin Supabase 200:
vinculo/correo/confirmacion coinciden con staff local autorizado. No acredita JWT
personal. CUA navegador no inicia (helper/setup refresh); sesion real pendiente.
Sin politicas nuevas ni .env habitual cambiado. EN PROGRESO, activacion bloqueada.
Sin nueva suite ni commit/push.

## 2026-10-09 — M3-T1: UID contrastado y HTTP anonimo probado

§116 UID aportado coincide con perfil local unico/superadmin=true. Backend local
health/OpenAPI 200, ambas rutas EIPD registradas y 401 sin token. No acredita JWT
personal ni carga de secreto/SHA del proceso. Proximo configurar proceso y validar
solicitud autenticada sin compartir tokens por chat; consulta Supabase previa
ConnectError aun no resuelta. Sin nuevas escrituras/politicas/suite. EN PROGRESO,
activacion bloqueada. Sin commit/push.

## 2026-10-09 — M3-T1: autoridad global local autorizada

§115 usuario autoriza; perfil local unico/vinculado, is_superadmin=true confirmado
tras commit de mantenimiento. Sin usuario nuevo ni cambios Supabase/politicas.
Identidad externa/JWT/HTTP siguen pendientes; User UID solicitado. Canal tecnico
§113 permanece, sin selector. Sin nueva suite, EN PROGRESO, activacion bloqueada.
Sin commit/push.

## 2026-10-09 — M3-T1: perfil staff local sin autoridad global

§114 correo staff indicado coincide con un perfil local vinculado, superadmin=false.
Consulta externa readonly Supabase falla ConnectError; no verifica identidad externa.
Perfil sin cambios. Pendientes ID Supabase/contraste y autorizacion concreta de
superadmin global local; luego JWT/HTTP configurado. Canal tecnico §113 listo sin
selector. Sin nueva suite; EN PROGRESO, activacion bloqueada. Sin commit/push.

## 2026-10-09 — M3-T1: canal tecnico local provisionado

§113 autorizacion explicita; eipd_backend_local creado limitado y credencial nueva
externa privada 0600. Preflight local: canal/permisos/auditoria validos, pending_selector
codigo 2, sin selector/bootstrap. Solo diagnostico carga secreto; .env/backend HTTP
no cambiados. Identidad staff pendiente; proximo vincular staff y validar HTTP
configurado con politica deshabilitada. Sin nueva suite. Fuentes/aceptacion pendientes,
ley fija, EN PROGRESO; activacion bloqueada. Sin commit/push.

## 2026-10-09 — M3-T1: destino local elegido, provision pendiente

§112 usuario selecciona desarrollo local; canal/login dedicados ausentes, head
b17d95c0286f. Identidad staff solicitada, pendiente. Revision automatica bloquea
creacion persistente de login/membresia/credencial; se solicita aprobacion concreta.
No ejecucion ni secretos/roles/archivos nuevos. Expediente actualizado; ultima suite
3654 §106/focalizadas 31 §110. EN PROGRESO, activacion bloqueada. Sin commit/push.

## 2026-10-09 — M3-T1: expediente inicial de entorno

§111 configuracion observada development/hosts loopback; canal EIPD no configurado.
CLI preflight ejecutado: exit 1/failed, sin conexion dedicada; head local b17d95c0286f
readonly. Expediente con resultados y campos pendientes; destino solicitado al usuario.
Sin provision/secreto/actor/politica real, sin nueva suite. Proximo depende de destino
acreditado para provision deshabilitada y humo JWT/HTTP. Fuentes/aceptacion pendientes;
ley fija, EN PROGRESO integral, activacion bloqueada. Sin commit/push.

## 2026-10-09 — M3-T1: permisos efectivos de preflight

§110 grupo/login/RLS/privilegios de tres tablas y acceso fuera de alcance public,
columnas/PUBLIC incluidos. Informe v1 con limites de identidad/head/JWT/activacion.
Ocho nuevas con objetos/grants temporales; 31 focalizadas aprobadas en 3.26 s.
Sin nueva suite completa, ultima 3654 §106; sin ejecucion operativa acreditada.
Proximo expediente de entorno/destino/identidad/responsable y resultados preflight/
HTTP acordados. Fuentes/aceptacion pendientes, ley fija, EN PROGRESO, activacion
bloqueada. Sin commit/push.

## 2026-10-09 — M3-T1: preflight administrativo readonly

§109 script de diagnostico limitado READ ONLY/rollback, login/rol/perfiles y snapshot
validados, sin sub/JWT/barrera personal ni escrituras. JSON ok/pending_selector/failed
sin secretos; no acredita activacion/provision integral. Seis nuevas y 23 focalizadas
aprobadas en 1.84 s; ultima completa 3654 §106. Sin ejecucion operativa real. Proximo
ampliar diagnostico de permisos/evidencia de entorno. Fuentes/aceptacion pendientes;
ley fija, EN PROGRESO, activacion bloqueada. Sin commit/push.

## 2026-10-09 — M3-T1: procedimiento de provision deshabilitada

§108 runbook operativo preparado con expediente, login/pool/staff separados,
verificacion local de roles, JWT/HTTP/auditoria, retirada/rotacion y revocacion.
Solo documentacion; JSON ejemplo validado, sin ejecucion/provision real ni nueva
suite; ultima 3654 §106. Fuentes/aceptacion/provision real pendientes. Proximo
preflight verificable de solo lectura del canal. Ley fija, EN PROGRESO integral;
activacion bloqueada. Sin commit/push.

## 2026-10-08 — M3-T1: fuentes y trazabilidad de aceptacion

§107 revision documental sobre HEAD 97d4fd29920e98a7b0a94714b04ae43e7cb5d010 limpio.
BCN/Diario Oficial reabiertos; instrumento complementario Agencia no verificado en
busqueda acotada (sin afirmar inexistencia). Matriz actualizada con commits §§103–106,
head local b17d95c0286f y ultima suite 3654 §106; sin nueva suite ni cambio de gates.
Aceptacion real/fuentes complementarias/provision operativa pendientes. Proximo:
procedimiento verificable de provision con politica deshabilitada. Ley fija,
EN PROGRESO integral; activacion bloqueada. Sin commit/push.

## 2026-10-08 — M3-T1: concurrencia administrativa HTTP

§106 doce pruebas reales de revocacion previa/posterior, commit/rollback/cancelacion,
selecciones competidoras y referencia duplicada concurrente. Sin cambios productivos;
locks observados en PostgreSQL, JWT ES256/JWKS sintetico, pools limitados reales.
97 focalizadas aprobadas en 11.73 s. Suite completa: 3654 passed en 369.30 s; Black/Ruff/Alembic check/diff correctos.
Proximo fuentes oficiales/trazabilidad de aceptacion y provision operativa separada;
Ley fija, EN PROGRESO, activacion bloqueada. Sin commit/push.

## 2026-10-08 — M3-T1: API administrativa EIPD autenticada

§105 POST /admin/eipd/publications y /selections conectados a JWT verificado/pool
separado/barrera personal; actor derivado, esquemas cerrados, errores controlados,
solo politicas deshabilitadas. 38 HTTP nuevas con ES256/JWKS sintetico y PostgreSQL
real, 85 focalizadas aprobadas en 9.03 s. Suite completa: 3642 passed en 355.96 s; Black/Ruff/Alembic check/diff correctos.
Proximo matriz concurrente HTTP/revocacion y fallos, luego fuentes/aceptacion y
provision operativa. Ley fija, EN PROGRESO; activacion bloqueada. Sin commit/push.

## 2026-10-08 — M3-T1: pool administrativo y dependencia autenticada

§104 configuracion EIPD separada opcional/secreta, sin fallback owner/runtime;
JWT antes del pool, login dedicado limitado, rol/sub locales y barrera personal
hasta commit/rollback. Sin rutas ni provision de credenciales reales. 17 nuevas,
47 focalizadas aprobadas en 3.18 s. Suite completa: 3604 passed en 352.09 s; Black/Ruff/Alembic check/diff correctos.
Proximo: endpoints administrativos y matriz HTTP/JWT/revocacion; luego fuentes/
aceptacion. Ley fija, EN PROGRESO; activacion bloqueada. Sin commit/push.

## 2026-10-08 — M3-T1: escritores con autoridad personal

§103 entradas personales de publicacion/seleccion derivan actor, rechazan actor_id
cliente y requieren perfil superadmin/canal separado antes de escribir. Orden
perfil -> advisory -> selector, sin serie; guardia de habilitadas conservada.
Primitivas privadas solo setup/caller interno confiable; fixtures existentes explicitas.
11 PostgreSQL nuevas, 44 focalizadas aprobadas. Suite completa: 3587 passed en 348.04 s; Black/Ruff/Alembic check/diff correctos.
Transporte autenticado/pool aun pendiente; proximo conectar canal verificado/local,
fuentes/aceptacion antes de activar. Ley fija; EN PROGRESO. Sin commit/push.

## 2026-10-08 — M3-T1: barrera personal transaccional limitada

§102 funcion de autoridad personal, migracion b17d95c0286f aplicada: UUID derivado
sub/perfil superadmin, FOR SHARE hasta commit/rollback, EXECUTE solo canal admin;
helper exige rol y READ COMMITTED. Nueve PostgreSQL nuevas (cuatro concurrencias),
45 focalizadas aprobadas; formato/esquema correctos. Ultima suite completa 3567 §101.
NO conectada a escritores ni transporte/pool autenticado. Proximo integrar en
publish/select con actor derivado y rechazo de suplantacion; luego canal/pool y
fuentes/aceptacion. Ley fija; EN PROGRESO integral. Sin commit ni push.

## 2026-10-07 — M3-T1: identidad/autoridad de perfiles protegidas

§101 auditoria local confirma permisos amplios; migracion a06c84bf175e aplicada.
app_user INSERT/UPDATE limitados por columnas; identidad/autoridad/DELETE/TRUNCATE
protegidos, trigger exige identidad propia autenticada. SELECT anterior conservado,
JIT idempotente sin promocion y update basico propio funcionando; owner mantenimiento
separado. 12 PostgreSQL nuevas, 22 focalizadas con auth aprobadas.
Suite completa: 3567 passed en 431.30 s; Black/Ruff/Alembic check/diff correctos.
Proximo: autorizacion personal transaccional EIPD/revocacion/pool, luego fuentes y
aceptacion. Canal personal aun pendiente; ley fija, EN PROGRESO. Sin commit/push.

## 2026-10-07 — M3-T1: contrato de autoridad personal administrativa

§100 fija identidad JWT verificada + superadmin global + canal DB separado;
actor auditado derivado de perfil, sin permisos tenant ni identidad de payload.
Hallazgo de codigo: grants amplios de profiles requieren auditoria de privilegios
reales/proteccion de identidad y bandera antes de usarla en canal EIPD. No se afirma
explotacion ni estado efectivo de despliegues. Proximo: endurecimiento append-only,
JIT conservado y pruebas; luego revalidacion/locks personales y canal autenticado.
Solo documentacion; autoridad personal aun no implementada. Ultima suite 3555 §99,
no evidencia del contrato nuevo. Ley fija; EN PROGRESO integral. Sin commit/push.

## 2026-10-07 — M3-T1: series/tenants independientes y PATCH

§99 agrega 12 PostgreSQL reales: series de misma/diferente org confirman sin espera
mutua, evidencia/actor aislados por RLS y lectura cruzada denegada; PATCH de A bloquea
solo serie A, B confirma mientras A espera con selector compartido; commit/rollback
del PATCH invalida/permite confirmacion A despues de releer, ambas rutas.
12 aprobadas en 6.64 s. Suite completa: 3555 passed en 345.51 s; Black/Ruff/Alembic check/diff correctos.
Exitos exclusivamente sinteticos/override pytest; guardia productiva conservada.
Proximo: autoridad personal administrativa separada de tenant; fuentes/aceptacion
antes de activar. Ley fija; EN PROGRESO integral. Sin commit ni push.

## 2026-10-07 — M3-T1: concurrencia exitosa y revocacion con evidencia

§98 agrega 12 PostgreSQL reales (ambas rutas, pg_blocking_pids): confirmaciones de
misma serie commit/rollback dejan una evidencia; revocacion espera fin de transaccion,
conserva evidencia exacta tras commit y bloquea accion futura; confirmacion que espera
revocacion relee nueva politica tras commit o anterior tras rollback.
Exitos solo sinteticos con override pytest §97; guardia productiva conservada.
12 aprobadas en 5.78 s. Suite completa: 3543 passed en 343.50 s; Black/Ruff/Alembic check/diff correctos.
Proximo: series/tenants independientes y PATCH concurrentes; autoridad personal,
fuentes/aceptacion antes de activar. Ley fija; EN PROGRESO integral. Sin commit/push.

## 2026-10-07 — M3-T1: evidencia atomica de confirmacion conectada

§97 inserta evidencia solo tras controles v2 y antes de reemplazar confirmado;
relectura auditada/recomposicion pura, UUID/fecha servidor, FK/RLS y misma transaccion.
Guardia de habilitadas conservada; exitos exclusivamente sinteticos en pytest con
override local de guardia, sin bypass/configuracion/endpoint de produccion.
12 PostgreSQL nuevas aprobadas: ambas rutas, reemplazo, cuatro fallos/rollback,
identidad exacta y ausencia de evidencia ante guardia/controles fallidos.
Suite completa: 3531 passed en 334.47 s; Black/Ruff/Alembic check/diff correctos.
Proximo: concurrencia de exitos/revocacion/tenants; autoridad personal, fuentes y
aceptacion antes de activar. Ley fija; EN PROGRESO integral. Sin commit ni push.

## 2026-10-07 — M3-T1: preparacion/confirmacion con selector auditado

§96 unifica politica de revision, readiness y confirmacion. Consulta orientativa sin
locks; accion advisory compartido -> selector compartido -> serie, relectura M2 y
politica auditada. Ausencia/incoherencia bloquea EIPD sin fallback. Ordinario sin
EIPD no exige selector ni crea bootstrap; historia sola conserva ambito §88.
Solo politicas deshabilitadas admitidas; evidencia atomica aun no conectada.
13 PostgreSQL nuevas aprobadas, cuatro concurrencias reales; 221 focalizadas.
Suite completa: 3519 passed en 329.62 s; Black/Ruff/Alembic check/diff correctos.
Proximo: evidencia atomica/fallos/exitos sinteticos, autoridad personal/fuentes/
aceptacion antes de habilitar. Ley fija; EN PROGRESO integral. Sin commit ni push.

## 2026-10-07 — M3-T1: revision humana con selector auditado

§95 conecta POST revision EIPD: advisory compartido -> selector FOR SHARE -> serie,
relectura de contexto y politica tras locks. Negativas guardan identidad seleccionada;
selector ausente/incoherente falla 409 sin escrituras/fallback/bootstrap. Habilitadas
rechazadas; permisos tenant/suscripcion y diagnostico v1 conservados.
Nueve PostgreSQL nuevas, cuatro concurrencias reales; 33 HTTP previas aprobadas.
Suite completa: 3506 passed en 313.64 s; Black/Ruff/Alembic check/diff correctos.
Confirmacion/readiness aun fijas deshabilitadas: siguiente integrar mismo selector
preservando ordinario sin EIPD; luego evidencia atomica/exitos/autoridad personal.
Fuentes/aceptacion pendientes, ley fija; EN PROGRESO integral. Sin commit ni push.

## 2026-10-07 — M3-T1: resolver transaccional de politica con lock compartido

§94 agrega funcion limitada de bloqueo, migracion f95b73aed064 aplicada localmente.
JWT/perfil, search_path seguro, advisory compartido -> selector FOR SHARE sin
UPDATE/BYPASSRLS runtime. Helper READ COMMITTED y snapshot revalidado tras espera;
locks hasta commit/rollback, sin fallback/bootstrap ni conexion a acciones actuales.
15 PostgreSQL nuevas (seis concurrencias reales), 39 focalizadas aprobadas;
suite completa 3497 passed en 309.60 s; Alembic check/Black/Ruff/diff correctos.
Proximo: integrar orden selector -> serie y snapshot auditado en revision/confirmacion,
con selector deshabilitado explicito; luego evidencia atomica/concurrencia/exitos.
Autoridad personal/fuentes/aceptacion pendientes. Resolver fijo de acciones conservado.
Ley fija; M3-T1 EN PROGRESO integral. Sin commit ni push.

## 2026-10-07 — M3-T1: servicios internos de politica auditada

§93 implementa publicacion/seleccion deshabilitada y lectura coherente validada.
Canal DB separado; ids/fecha/hash servidor, advisory -> selector exclusivo,
bootstrap serializado y relectura tras espera. Sin commit interno ni endpoint.
24 PostgreSQL nuevas (cuatro concurrencias reales); suite completa 3482 passed
en 315.74 s; Black/Ruff/diff correctos. Resolver actual fijo conservado.
Proximo: resolver transaccional con bloqueo compartido compatible con runtime
SELECT y orden selector -> serie; luego evidencia atomica/concurrencia/exitos.
Autoridad personal administrativa, fuentes/aceptacion y activacion real pendientes.
Ley fija; M3-T1 EN PROGRESO integral. Sin migracion, commit ni push.

## 2026-10-07 — M3-T1: persistencia de evidencia de confirmacion tenant

§92 agrega evidencia append-only tenant, migracion e84a629dcf53 aplicada localmente.
FK compuestas vinculan assessment/revision positiva/politica/seleccion/hashes;
RLS limita lectura tenant e insercion actor JWT/borrador/ultima revision/selector
actual habilitado. Sin endpoint ni integracion de evidencia en confirmacion real.
29 PostgreSQL nuevas; 105 focalizadas previas y suite completa 3458 passed en 302.51 s.
Alembic check sin operaciones nuevas; Black/Ruff/diff correctos. Fixtures ajustadas
al orden FK y ciclo asíncrono, sin reescribir migraciones/eventos historicos.
Proximo: servicio administrativo de publicacion/seleccion y resolver validado;
luego locks/evidencia atomica/concurrencia antes de fuentes/aceptacion y habilitacion.
Resolver fijo deshabilitado. Ley fija; M3-T1 EN PROGRESO integral.
Sin commit ni push.

## 2026-10-07 — M3-T1: persistencia de auditoria global de politica

§91 agrega publicaciones/selecciones/selector globales, migracion d73f518cbe42
aplicada localmente; rol administrativo NOLOGIN separado, runtime lectura autenticada
sin escritura, RLS y constraints de cadena/selector. Consistencia diferida al commit.
44 PostgreSQL nuevas aprobadas; suite completa 3429 passed en 297.19 s.
Alembic check sin operaciones nuevas; Black/Ruff/diff correctos.
Proximo: persistencia append-only de evidencia tenant con FK compuestas/RLS;
luego servicios/resolver y locks. Sin bootstrap/activacion ni API administrativa.
Fuentes/aceptacion pendientes; resolver fijo deshabilitado. Ley fija;
M3-T1 EN PROGRESO integral. Sin commit ni push.

## 2026-10-07 — M3-T1: contratos/evaluadores puros de auditoria

§90 implementa publicacion, cadena/selector revisionados, plan de seleccion y
constructor de evidencia que recompone controles v2. Cerrados/revalidados, hashes,
StrictInt y fechas UTC; no DB, autorizacion, locks ni resolver activo.
65 pruebas nuevas, 169 focalizadas; suite completa 3385 passed en 293.55 s.
Black/Ruff/diff correctos. Proximo: migracion append-only de control global y
evidencia tenant, privilegios/RLS; luego resolver/servicios y orden de locks.
Fuentes/aceptacion y concurrencia/exitos reales pendientes; resolver deshabilitado.
Ley fija; M3-T1 EN PROGRESO integral. Sin migracion, commit ni push.

## 2026-10-07 — M3-T1: contrato de auditoria de politica real

§89 define publicacion inmutable, selector revisionado y auditoria atomica;
orden futuro selector compartido -> serie exclusiva, revocacion y evidencia tenant
de confirmacion. Contrato: m3-t1-eipd-politica-auditoria.md; aun sin implementacion.
Proximo: contratos/evaluadores puros de publicacion/seleccion/evidencia, luego
migraciones/RLS, resolver/locks y concurrencia/exitos antes de habilitar.
Fuentes/aceptacion pendientes; resolver fijo deshabilitado. Solo documentacion,
diff correcto; ultima suite §88: 3320 passed, no reejecutada.
Ley fija; M3-T1 EN PROGRESO integral. Sin migracion, commit ni push.

## 2026-10-07 — M3-T1: decision transversal de confirmacion v2

§88 integra confirmation_blockers v2 bajo lock para el ambito EIPD actual.
Validadores ordinarios/RAT previos y diagnosticos v1 conservados; politica fija
sigue deshabilitada. Una consulta de ultimo evento/identidad y fecha/contexto comunes.
Historia sola no amplia gate ordinario: seis regresiones detectadas/corregidas.
Once HTTP nuevos y concurrencia protegida ampliada; 54 focalizadas aprobadas.
Suite completa final 3320 passed en 287.70 s; Black/Ruff/diff correctos.
Proximo: contrato/auditoria y atomicidad de cambios de politica real; exitos de
frontera habilitada, concurrencia de politica y fuentes/aceptacion pendientes.
Ley fija; M3-T1 EN PROGRESO integral. Sin migracion, commit ni push.

## 2026-10-07 — M3-T1: revision autenticada con prerrequisitos v2

§87 integra decision v2 bajo lock de serie y relectura de contexto M2/documento.
Politica fija de servidor deshabilitada; negativos parciales guardan identidad de
politica sin activar confirmacion. Diagnosticos v1 conservados y error v2 agregado;
una consulta de ultimo evento/identidad, contratos publicos previos preservados.
Diez HTTP nuevos, 71 focalizados aprobados; suite completa 3309 passed en 290.08 s,
incluida concurrencia protegida con aserciones v2 ampliadas. Black/Ruff/diff correctos.
Proximo: decision transversal/confirmacion v2 bajo lock; auditoria/politica real,
exitos/concurrencia de politica y fuentes/aceptacion antes de habilitar.
Ley fija; M3-T1 EN PROGRESO integral. Sin nueva migracion, commit ni push.

## 2026-10-07 — M3-T1: prerrequisitos puros de revision v2

§86 comparte requisitos parciales con v1 y conserva su comportamiento.
Negativas admiten documentacion parcial con asociacion vigente; continuar exige
review_blockers de composicion/politica v2 sin requerir revision positiva previa.
110 pruebas nuevas; 148 focalizadas y suite completa 3299 passed en 281.10 s.
Black/Ruff/diff correctos. Acciones/gates reales siguen v1 bloqueados.
Proximo: revision autenticada v2 bajo lock con politica de servidor deshabilitada;
luego decision transversal, auditoria/politica real, concurrencia y fuentes/aceptacion.
Ley fija; M3-T1 EN PROGRESO integral. Sin nueva migracion, commit ni push.

## 2026-10-07 — M3-T1: readiness de politica/composicion v2

§85 agrega eipd_controls_v2 versionado/cerrado junto a v1. Resolver de servidor fijo
con fuentes/aceptacion pendientes y activacion deshabilitada; sin flags de cliente/env.
Una consulta obtiene ultimo evento/identidad del tenant, sin fallback a positivos
anteriores. GET conserva documentos/historial; vigencia documental/politica separadas.
26 pruebas nuevas; suite completa 3189 passed en 279.29 s, Black/Ruff/diff correctos.
Acciones/gates siguen v1/bloqueados. Proximo: prerequisitos puros de revision v2,
luego acciones/decision/auditoria/politica real y fuentes/aceptacion antes de habilitar.
Ley fija; M3-T1 EN PROGRESO integral. Sin nueva migracion, commit ni push.

## 2026-10-07 — M3-T1: identidad de politica en eventos

§84 agrega policy_version/reference/hash opcionales y CHECK todo NULL o identidad
completa valida; migracion append-only c62e407bad31 aplicada localmente.
Contratos/mapper historicos no promueven eventos sin politica; RLS/permisos intactos.
35 pruebas nuevas, 71 focalizadas y suite completa 3163 passed en 277.43 s.
Alembic check aprobado; Black/Ruff/diff correctos. Comparacion de migracion sobre
0 eventos locales previos, compatibilidad historica cubierta con fixtures.
Proximo: resolver deshabilitado y lectura v2 de composicion/identidad antes de
politica real/auditoria/acciones v2. API/gates siguen v1/bloqueados; fuentes/aceptacion
pendientes. Ley fija; M3-T1 EN PROGRESO integral. Sin nuevo commit ni push.

## 2026-10-07 — M3-T1: politica pura y composicion v2

§83 implementa politica interna cerrada/revalidada, fuentes/aceptacion/rutas,
hash canonico y metadatos de ultimo evento. Composicion v2 comparte nucleo v1,
separa vigencia documental/politica y conserva positivos/faltantes/decisiones.
104 pruebas nuevas; 184 puras aprobadas; suite completa 3128 passed en 276.34 s.
Black/Ruff/diff --check correctos. API/gates reales permanecen v1/bloqueados;
no resolver habilitado ni verificacion real de fuentes en estos evaluadores puros.
Proximo: contrato/persistencia append-only de identidad de politica en eventos,
historicos/RLS antes de resolver/auditoria/acciones v2. Fuentes/aceptacion pendientes.
Ley fija; M3-T1 EN PROGRESO integral. Sin migracion, nuevo commit ni push.

## 2026-10-07 — M3-T1: aceptacion y politica de habilitacion

§82 actualiza evidencia §§80-81: HTTP/concurrencia preparada cubiertos en dos rutas
con contrato ordinario; habilitacion final sigue pendiente. Define politica cerrada
exclusiva de servidor, fuentes/aceptacion trazables, rutas y hash; composicion/gate
v2 futuro sin filtrar codigos v1, identidad de politica en revision y atomicidad.
Proximo: schemas/evaluador puro de politica y composicion v2 sin activar resolver
ni gates. Fuentes complementarias, persistencia/versiones y exitos/concurrencia de
politica siguen pendientes. Ley fija; M3-T1 EN PROGRESO integral.
Paso documental; ultima suite 3012 passed (§78), 97 HTTP focalizadas (§81), no
reejecutadas. Diff correcto; sin codigo, migracion, nuevo commit ni push.

## 2026-10-07 — M3-T1: concurrencia protegida preparada

§81 cubre ambas rutas x revision positiva/confirmacion x commit/rollback: ocho
casos nuevos con dos conexiones app_user, RAT/servicios reales y pg_blocking_pids.
Commit relee dependencia incompleta y obsolescencia documental/humana; rollback
mantiene composicion preparada. Rechazos conservan borrador/resolucion/historial.
97 HTTP focalizadas aprobadas en 36.68 s; Black/Ruff/diff --check correctos.
Ultima suite completa 3012 passed (§78), no reejecutada en este paso de pruebas.
Proximo: actualizar aceptacion §§80-81 y contrato de habilitacion de servidor;
fuentes complementarias/aceptacion y alcance integral restante siguen pendientes.
Ley fija; M3-T1 EN PROGRESO integral. Sin logica nueva, migracion, commit ni push.

## 2026-10-07 — M3-T1: HTTP protegido documentalmente preparado

§80 verifica sensible de derechos y sensible+biometrica con contrato/resolucion
completos y RAT real; cuatro casos con/sin ultima negativa. Preparacion completa
no levanta fuentes/aceptacion ni diagnostico v1; continuar/confirmar 409 sin cambios.
Retirar dependencia invalida frontera/resolucion/revision; tenant ajeno 403.
89 HTTP focalizadas aprobadas en 34.89 s; Black/Ruff/diff --check correctos.
Ultima suite completa 3012 passed (§78), no reejecutada para este paso de pruebas.
Proximo: concurrencia real protegida preparada, commit/rollback y dependencia.
Ley fija; fuentes/aceptacion pendientes. M3-T1 EN PROGRESO integral;
sin logica productiva nueva, migracion, commit ni push.

## 2026-10-06 — M3-T1: aceptacion acotada y fuentes EIPD

§79 contrasta evidencia pura/HTTP/concurrencia y deja primera frontera no aceptada
para habilitacion. Pendientes: HTTP preparado y concurrencia de ambas rutas
protegidas, ademas de instrumento complementario de Agencia no verificado.
BCN art15ter y Diario Oficial Ley21.719 revalidados; busqueda acotada no demuestra
inexistencia de listas/orientaciones. Base normativa fija §70 y bloqueos intactos.
Proximo: HTTP de expediente protegido preparado con RAT real, sin abrir continuar.
Paso documental; ultima suite 3012 passed (§78), no reejecutada, diff correcto.
M3-T1 EN PROGRESO integral; sin codigo, migracion, nuevo commit ni push.

## 2026-10-06 — M3-T1: HTTP seis bases y concurrencia EIPD

§78 amplia seis bases ordinarias con/sin revision negativa y diagnosticos de
revision positiva/confirmacion iguales a readiness; borrador/historial/confirmado
anterior intactos. Dos conexiones app_user con RAT real verifican espera de lock
y relectura de documento/evento tras commit o rollback mediante pg_blocking_pids.
Ocho casos adicionales; 54 focalizadas y suite completa 3012 passed en 295.88 s.
Black/Ruff/diff --check correctos. Sin nueva logica productiva en este paso.
Proximo: matriz de aceptacion de primera frontera y fuentes complementarias
oficiales con evidencia; barreras permanecen. Ley fija sin dependencia temporal.
M3-T1 EN PROGRESO integral; sin migracion, nuevo commit ni push.

## 2026-10-06 — M3-T1: composicion EIPD bajo lock

§77 integra composicion comun en revision continuar y confirmacion antes de
insertar/reemplazar/flush; contexto actual y ultimo evento del tenant releidos.
Errores conservan diagnosticos previos y agregan composicion por etapa.
Negativas mantienen documentacion parcial; fuentes/aceptacion siguen bloqueando.
Seis casos nuevos HTTP/concurrencia real; 227 focalizadas y suite completa
3004 passed en 253.18 s. Black/Ruff/diff --check correctos.
Proximo: ampliar concurrencia de confirmacion y HTTP seis bases para composicion.
Ley fija sin dependencia temporal. M3-T1 EN PROGRESO integral;
sin habilitar frontera, migracion, nuevo commit ni push.

## 2026-10-06 — M3-T1: composicion EIPD en readiness

§76 publica eipd_controls version 1 y deteccion anidada version 2.
Preparacion documental, bloqueos de revision y confirmacion separados.
Contexto/fecha actuales e identidad del servidor; consultas sin escrituras,
historial conservado y aislamiento entre organizaciones verificado.
17 pruebas nuevas; suite completa 2998 passed en 248.05 s, incluyendo §75.
Black/Ruff/diff --check correctos. Proximo: composicion bajo lock en revision
positiva/confirmacion, manteniendo barreras de fuentes complementarias/aceptacion.
Ley fija sin dependencia temporal. M3-T1 EN PROGRESO integral;
continuar/confirmacion excepcional bloqueados, sin migracion, nuevo commit o push.

## 2026-10-06 — M3-T1: composicion pura EIPD implementada

§75 compone estado/RAT, seis bases ordinarias, frontera/v2 y resolucion.
Preparacion documental separada de fuentes/aceptacion y decision humana.
Revision positiva no exige otra previa; confirmacion exige ultimo evento continuar
vigente y del mismo tenant/expediente. Barreras globales conservadas en ambas.
80 pruebas nuevas; 468 focalizadas aprobadas; Black/Ruff/diff correctos.
Ultima suite completa 2901 passed (§73), no reejecutada para servicio aislado.
Proximo: readiness orientativo de composicion; despues lock/fuentes/aceptacion.
Ley fija sin dependencia temporal. M3-T1 EN PROGRESO integral;
sin nueva conexion API/gates, migracion, commit o push.

## 2026-10-06 — M3-T1: contrato de composicion compartida EIPD

§74 cierra entrada interna/matriz/salida de composicion pura. Seis bases ordinarias,
RAT/estado/version, frontera/v2, resolucion y fuentes se componen por etapa;
confirmacion agrega ultimo evento continuar del mismo tenant/expediente y vigente.
Revision positiva no exige evento positivo previo; negativas conservan parcialidad.
preparation_result documental separado de verificacion global/decision humana.
Proximo: implementacion pura y pruebas, sin gates nuevos. Ley como base fija;
fuentes/aceptacion pendientes. M3-T1 EN PROGRESO integral. Paso documental,
ultima suite 2901 passed (§73), diff correcto; sin commit/push ni migracion.

## 2026-10-06 — M3-T1: readiness de frontera y deteccion v2

§73 expone eipd_v2 versionado y cerrado, incluyendo frontera y diagnostico v1.
Contexto final desde RAT actual; no usa snapshot almacenado cuando no puede
reconstruirse finalidad/alcance. V1/bloqueos permanecen; GET no escribe ni reasocia.
14 pruebas nuevas; suite completa 2901 passed en 247.30 s; Black/Ruff/diff correctos.
Dos rutas preparadas conservan requiere_eipd y v1 pendiente; parciales/obsoletos
mantienen bloqueo. Proximo: contrato/matriz de composicion compartida de controles
para revision y gate, sin habilitar continuar mientras fuentes/aceptacion pendientes.
Ley como base fija sin dependencia temporal. M3-T1 EN PROGRESO integral;
sin migracion, nuevo commit ni push.

## 2026-10-06 — M3-T1: deteccion EIPD v2 implementada

§72 agrega deteccion pura v2 y nucleo compartido con v1 historico. Frontera
completa genera motivo de excepcion preparada conservando supuesto positivo y
requiere_eipd; diagnostico v1 entero permanece visible en resultado de frontera.
Fuera de frontera mantiene v1 integro, sin filtrar blockers. API/gates aun en v1.
56 pruebas nuevas; suite completa 2887 passed en 243.26 s; Black/Ruff/diff correctos.
Incluye las 106 pruebas de frontera §71. Proximo: readiness con v2/frontera
separados y versionados; despues composicion/fuentes/aceptacion antes de continuar.
Ley como base fija sin dependencia temporal. M3-T1 EN PROGRESO integral;
sin migracion, nuevo commit ni push.

## 2026-10-06 — M3-T1: evaluador de primera frontera EIPD

§71 implementa servicio puro de preparacion sensible de derechos, sola o con
biometria dependiente. Rol/rutas, especiales, residuos, asociaciones y cinco
respuestas fundadas; screening v1 entero conservado como diagnostico separado.
Preparado no confirma; ordinarios/documento/revision/fuentes siguen separados.
106 pruebas nuevas, 695 focalizadas aprobadas; Black/Ruff/diff correctos.
Ultima suite completa 2725 passed (§68), no reejecutada para servicio aislado.
Proximo: deteccion v2 explicita y despues composicion, manteniendo positivo EIPD.
Ley como base fija sin dependencia temporal. M3-T1 EN PROGRESO integral;
sin gates nuevos, migracion, commit o push.

## 2026-10-06 — M3-T1: base normativa fija y contrato de frontera

Decision explicita: ley adoptada como base fija del proyecto, sin condicionar
controles a fecha de vigencia o eventual postergacion. §70 define matriz/contrato
puro de primera ruta sensible de derechos, sola o con biometria dependiente.
Preparacion de frontera separada de ordinarios/documento/revision/fuentes/gate;
screening positivo preservado, v1 historico intacto y v2 pendiente.
Proximo: evaluador puro y pruebas de frontera. Fuentes complementarias pendientes
se mantienen separadas; continuar aun bloqueado. M3-T1 EN PROGRESO integral.
Paso documental; ultima suite 2725 passed (§68), sin nueva corrida ni commit/push.

## 2026-10-06 — M3-T1: registro de fuentes EIPD

§69 registra busqueda acotada y evidencias en m3-t1-eipd-fuentes.md.
Texto legal comprobado; listas/orientaciones concretas no verificadas, sin inferir
inexistencia. Anuncio ministerial de postergacion registrado como propuesta.
Verificacion global pendiente y barreras actuales conservadas. Proximo: matriz y
contrato versionado de primera frontera, sin habilitar continuar hasta resolver
fuentes/aceptacion. Ultima suite 2725 passed (§68); paso documental, diff correcto.
M3-T1 EN PROGRESO integral; sin commit/push, codigo ni migracion nuevos.

## 2026-10-06 — M3-T1: accion autenticada de revision EIPD

Alcance integral, EN PROGRESO. §68 agrega POST eipd-resolution/reviews con
edit_content/suscripcion, tenant validado, bloqueo de serie y relectura de borrador.
Reconstruye RAT/contexto y aplica prerequisitos; hashes/actor/fecha son de servidor.
Historial append-only; documento y assessment sin cambios. Decisiones negativas
admitidas sobre parcial vigente; continuar sigue bloqueado por frontera/fuentes.
15 pruebas nuevas, incluidas dos sesiones app_user con RAT real y commit/rollback;
suite completa 2725 passed en 242.75 s. Black/Ruff/diff --check correctos.
Proximo: frontera versionada y verificacion oficial de fuentes; gates, seis bases y
concurrencia ampliada antes de habilitar confirmaciones. Sin migracion, commit ni push.
Base actual 4095622, sincronizada con origin antes de este paso.

## 2026-10-06 — M3-T1: checkpoint EIPD autorizado para commit

Se registra avance §65–§67: evaluador documental, readiness y vigencia de ultima
revision, y prerequisitos puros de decision humana. No abre confirmaciones ni
agrega accion API de revision. M3-T1 EN PROGRESO, alcance integral.
Validacion previa al commit: suite completa 2710 passed en 238.18 s;
Black/Ruff sobre seis archivos Python y git diff --check correctos.
Commit local expresamente solicitado por el usuario. Proximo: accion autenticada
de revision, manteniendo continuar bloqueado hasta frontera/fuentes verificadas.

## 2026-10-06 — M3-T1: prerequisitos de revision humana EIPD

Alcance integral, EN PROGRESO. §67 agrega evaluador puro para registrar revision:
borrador, documento y asociacion vigentes exigidos para todas las decisiones.
Rechazos admiten documento parcial; continuar conserva motivos documentales y
barreras de frontera/fuentes no verificadas, sin bandera cliente de aprobacion.
38 pruebas nuevas; 215 focalizadas aprobadas; Black/Ruff correctos.
Ultima suite integral 2672 passed (§66), no reejecutada para servicio aislado.
Sin API/escritura ni cambio de confirmacion. Proximo: accion humana autenticada,
relectura bajo lock, campos de servidor e historial, manteniendo continuar bloqueado.
Checkpoint base 6d9bb76; sin migracion ni nuevo commit.

## 2026-10-06 — M3-T1: readiness documental y vigencia EIPD

Alcance integral, EN PROGRESO. §66 expone preparacion documental y vigencia de
ultima revision como resultados separados del screening y la confirmacion.
Contexto RAT actual; hashes documental/contextual; ultimo evento por fecha/id.
Cambios vuelven obsoleta la revision y reaportar no renueva el evento anterior.
Lecturas sin escritura, aislamiento tenant y barrera provisional conservados.
18 pruebas nuevas; suite completa 2672 passed en 237.06 s; Black/Ruff correctos.
Proximo: frontera de revision y accion humana autenticada, fuentes oficiales y
concurrencia antes de habilitar confirmaciones. Checkpoint base 6d9bb76;
sin migracion ni nuevo commit.

## 2026-10-06 — M3-T1: evaluador documental EIPD implementado

Alcance integral, EN PROGRESO. §65 agrega evaluador puro de completitud/aplicabilidad:
riesgos/medidas, evidencia, scope RAT, fuentes/consulta y binding vigente.
Fecha explicita, resultados inmutables, revision prevalece preservando faltantes.
159 pruebas nuevas; 455 focalizadas aprobadas, Black/Ruff/whitespace correctos.
Ultima suite integral 2495 passed (§64), no reejecutada para evaluador aislado.
Preparacion no aprueba frontera ni revision humana. Sin API/gates nuevos;
fuentes verificadas pendientes. Proximo: readiness documental y vigencia separadas.
Checkpoint base 6d9bb76; sin migracion ni nuevo commit.

## 2026-10-06 — M3-T1: checkpoint local autorizado

Se registra el avance acumulado de M3-T1: seis bases ordinarias, controles
especiales soportados, preparacion de excepciones de derechos y resolucion EIPD
documental con asociaciones, persistencia, historial protegido y API (§64).
68 archivos revisados; formato/lint correctos y sin patrones sensibles detectados.
Validacion: suite integral 2495 passed; 25 HTTP revalidados tras ajuste de mensaje.
El usuario autoriza expresamente este commit local. EN PROGRESO, alcance integral;
evaluador/revision/vigencia EIPD, fuentes y demas rutas pendientes, sin cierre DONE.

## 2026-10-06 — M3-T1: API documental de resolucion EIPD

Alcance integral, EN PROGRESO. §64 integra CREATE/PATCH/GET y binding al contexto
final tras especiales/screening. Omision conserva, null vacia, objeto reemplaza;
historial intacto y GET sin escritura. Metadata de servidor no editable.
Barrera provisional compartida mantiene confirmaciones bloqueadas con resolucion.
25 HTTP nuevos; 225 focalizadas aprobadas. Suite integral 2495 passed en 233.70 s;
25 HTTP revalidados tras ajuste de redaccion. Black/Ruff/whitespace correctos.
Proximo: evaluador puro de completitud/aplicabilidad; luego revision/vigencia/gates.
Fuentes oficiales pendientes; head b51d3f6a9c20, sin migracion nueva ni commit.

## 2026-10-06 — M3-T1: persistencia de resolucion e historial EIPD

Alcance integral, EN PROGRESO. §63 agrega JSONB de resolucion y eventos de revision,
FK tenant-aware sin borrado en cascada, RLS/identidad y permisos append-only runtime.
Migracion local b51d3f6a9c20 aplicada; Alembic check sin diferencias.
36 pruebas PostgreSQL nuevas; regresion integral 2470 passed en 221.64 s.
Black/Ruff/whitespace correctos. Sin API/revision funcional ni apertura de gates;
fuentes oficiales pendientes. Proximo: exposicion CREATE/PATCH/GET y binding final,
conservando historial; despues evaluador/revision. Sin commit.

## 2026-10-06 — M3-T1: asociacion/hash de resolucion EIPD implementados

Alcance integral, EN PROGRESO. §62 agrega servicio puro con contexto final completo,
base/consentimiento y todos los expedientes; hash documental separado incluye binding.
Comparacion sin escritura, revalidacion de modelos, entradas internas cerradas.
89 pruebas nuevas; 296 focalizadas aprobadas. Black/Ruff y whitespace correctos.
Ultima suite integral 2234 passed (§58), no reejecutada para funciones aisladas.
Sin API/DB/gates nuevos; fuentes pendientes. Proximo: persistencia JSONB y eventos
append-only/RLS; luego exposicion documental y revision. Sin migracion ni commit.

## 2026-10-06 — M3-T1: schemas de resolucion/revision EIPD implementados

Alcance integral, EN PROGRESO. §61 implementa documento editable parcial cerrado,
forma interna con binding y revision humana separada de campos de servidor.
111 pruebas nuevas aprobadas; 231 focalizadas y 419 de schemas. Black/Ruff y
whitespace correctos. Ultima suite integral 2234 passed (§58), no reejecutada.
Sin persistencia/API/evaluador ni apertura de gates; fuentes oficiales pendientes.
Proximo: asociacion/hash de resolucion v1; luego persistencia/eventos/RLS/API.
Sin migracion nueva ni commit.

## 2026-10-06 — M3-T1: contratos/matriz de resolucion EIPD definidos

Alcance integral, EN PROGRESO. §60 concreta documento parcial cerrado, riesgos,
medidas, fuentes/consulta condicionales y revision humana con metadata de servidor.
Matriz separa incompleto/revision y preparacion/decision/vigencia; hashes y eventos
no editables por cliente. Confirmaciones siguen bloqueadas; fuentes pendientes.
Proximo: schemas separados y pruebas de contrato. Solo documentacion; ultima
suite 2234 passed (§58), no reejecutada. Sin migracion nueva ni commit.

## 2026-10-06 — M3-T1: resolucion EIPD acotada disenada

Alcance integral, EN PROGRESO. §59 delimita registro de EIPD externa, analisis,
revision humana/eventos trazables y gate separado; positivo EIPD se conserva.
Primer soporte previsto: excepciones sensibles de derechos solas/con biometria,
sin otros positivos/rutas pendientes ni riesgo residual alto. Frontera de producto,
sin aprobacion regulatoria automatica; workflow completo sigue diferido.
Fuentes legales verificadas; orientaciones especificas no verificadas, tarea pendiente
antes de habilitar confirmaciones. Proximo: contratos/matriz de resolucion y eventos.
Solo documentacion, gates actuales bloqueados; ultima suite 2234 passed (§58),
no reejecutada aqui. Sin migracion nueva ni commit.

## 2026-10-06 — M3-T1: integracion biometrica de derechos

Alcance integral, EN PROGRESO. Readiness nullable, detector y barreras biometricas
integrados con dependencia sensible y residualidad en ambos sentidos (§58).
Ruta de excepcion no exige expediente de consentimiento; mezcla mantiene revision.
Doce casos nuevos, seis HTTP con RAT real; 251 verificaciones focalizadas aprobadas.
Regresion integral: 2234 passed en 218.12 s; formato/lint/whitespace correctos.
Completo documental no confirma excepcion: EIPD conserva bloqueo/positivo.
Proximo: definir resolucion EIPD antes de habilitar estas confirmaciones.
Sin migracion nueva ni commit.

## 2026-10-06 — M3-T1: evaluador puro biometrico de derechos

Alcance integral, EN PROGRESO. Preparacion biometrica, dependencia sensible,
vinculos de contexto/alcance e informacion por sistema implementados (§57).
208 pruebas nuevas aprobadas; formato/lint/whitespace correctos.
Evaluador aislado: todavia no expuesto ni integrado en detector/gates API.
Proximo: readiness e integracion biometrica con residualidad y EIPD conservado.
Ultima suite integral anterior 2014 passed (§56), no reejecutada en este paso.
Sin cambios de asociaciones/migracion ni commit.

## 2026-10-06 — M3-T1: readiness e integracion sensible de derechos

Alcance integral, EN PROGRESO. Evaluador sensible conectado a detector, readiness
nullable y barreras compartidas; residualidad explicita en ambos sentidos (§56).
Completo documental no confirma excepcion: EIPD conserva bloqueo/positivo y
rechaza falso negativo. Doce casos nuevos, incluidos seis HTTP con RAT real.
209 verificaciones focalizadas y seis HTTP ampliadas aprobadas; regresion
integral: 2014 passed en 199.23 s. Formato/lint/whitespace correctos.
Proximo: evaluador biometrico de derechos y vinculos; despues integracion.
Sin migracion nueva ni commit.

## 2026-10-06 — M3-T1: evaluador puro de excepcion sensible

Alcance integral, EN PROGRESO. Preparacion/aplicabilidad de derechos sensible
implementada segun §51/§55: contexto, etapa, foro, necesidad, evidencia y alcance.
172 pruebas nuevas aprobadas; formato/lint/whitespace correctos.
Evaluador aislado: todavia no expuesto ni integrado en detector/gates API.
Controles transversales y EIPD siguen bloqueando, incluso completo documental.
Proximo: integracion/readiness sensible con residualidad; despues biometrico.
Ultima suite integral anterior 1830 passed (§54), no reejecutada en este paso.
Sin migracion nueva ni commit.

## 2026-10-06 — M3-T1: asociaciones de excepciones implementadas

Alcance integral, EN PROGRESO. Especiales v10/EIPD v11 incluyen ambos expedientes;
comparadores historicos conservados. Presencia no cubierta tiene motivos propios;
mutaciones invalidan asociaciones y el reaporte es explicito (§54).
118 casos nuevos: 96 servicios y 22 HTTP. Regresion integral: 1830 passed en 184.29 s.
Confirmacion sigue bloqueada por excepcion_derechos_no_preparada y barreras EIPD.
Proximo: evaluador de excepcion sensible de derechos; despues biometrico/vinculos.
Sin migracion nueva ni commit.

## 2026-10-06 — M3-T1: persistencia/API de excepciones

Alcance integral, EN PROGRESO. Ambos expedientes almacenados y expuestos;
migracion local a40c2e5f8b19 aplicada, Alembic check sin diferencias.
Tres casos HTTP aprobados; regresion integral 1712 passed en 169.95 s (§53).
Presencia de expediente bloquea confirmacion y preserva borrador/vigente.
Proximo: asociaciones especiales v10/EIPD v11; despues evaluadores propios.
EIPD conserva bloqueo; sin commit.

## 2026-10-06 — M3-T1: schemas de excepciones implementados

Alcance integral, EN PROGRESO. RightsExceptionContextV1 y documentos sensible/
biométrico de derechos cerrados, parciales y separados de consentimiento.
102 casos nuevos; 252 pruebas seleccionadas de contratos aprobadas. Diseño §52.

Sin persistencia/API/asociaciones ni evaluador/gate; EIPD conserva bloqueo.
Próximo: persistencia/exposición de ambos expedientes y asociaciones compatibles.
Última suite integral anterior 1585 passed, no reejecutada aquí.
Formato/lint/whitespace correctos; sin migración nueva ni commit.

## 2026-10-06 — M3-T1: contratos de excepción de derechos diseñados

Alcance integral, EN PROGRESO. §51 fija RightsExceptionContextV1 y expedientes
sensible/biométrico independientes; foro administrativo, etapa/condicionales,
necesidad y evidencia, vínculos/scopes, información conservadora y residualidad.
Sin dependencia artificial de consentimiento. EIPD conserva positivo y bloqueo.

Próximo: implementar schemas y pruebas de contrato. Solo documentación;
última suite 1585 passed y 58 verificaciones posteriores, no reejecutadas aquí.
Sin migración ni commit; resolución EIPD/confirmación de excepción pendientes.

## 2026-10-06 — M3-T1: primera excepción biométrica delimitada

Alcance integral, EN PROGRESO. Se prioriza formulación/ejercicio/defensa de derechos
por remisión art16ter a art16bis(d); dependencia sensible art16d necesita validador
propio. Base ordinaria no aprueba excepción automáticamente. Diseño §50.

EIPD positivo conserva bloqueo: preparación documental no habilita confirmación
sin resolver esa dependencia. No alterar screening para eludirla. Próximo:
contratos/matriz de excepción sensible y biométrica, con scopes y foro específicos.

Solo documentación; última suite 1585 passed y 58 verificaciones posteriores.
Sin pruebas reejecutadas, migraciones ni commit.

## 2026-10-06 — M3-T1: evidencia biométrica ampliada

Alcance integral, EN PROGRESO. Seis casos HTTP de bases ordinarias y dieciséis
concurrentes nuevos con RAT real y cuatro regímenes preparados. Conservación
íntegra del vigente/documentos históricos ante rechazo. Diseño §49.

58 verificaciones focalizadas aprobadas: concurrencia 41, HTTP biométrico 17.
Concurrencia real biométrica cubre consentimiento_art12; no extrapolar otras bases.
Última suite integral anterior 1585 passed (§48), no reejecutada en este paso de
pruebas/documentación. Formato/lint/whitespace correctos; sin migración ni commit.
Próximo: delimitar primera excepción biométrica sin consentimiento dentro del
alcance integral, con contrato propio y remisión normativa revisada.

## 2026-10-06 — M3-T1: confirmación biométrica integrada

Alcance integral, EN PROGRESO. Primera ruta biométrica por consentimiento
preparado integrada con detector/gate y EIPD. Régimen conserva dependencias,
restricciones y asociaciones; excepciones siguen bloqueadas. Diseño §48.

Suite integral **1585 passed en 155.13s**; 19 casos transversales nuevos, 176
pruebas seleccionadas biometría/salud y once HTTP biométricos aprobados.
Black/Ruff/whitespace y Alembic check correctos. Sin migración nueva ni commit.
Próximo: HTTP biométrico de seis bases y concurrencia con constructor RAT real.

## 2026-10-06 — M3-T1: preparación biométrica implementada

Alcance integral, EN PROGRESO. Evaluador puro y biometric nullable en readiness;
motivos compartidos de preparación GET/POST. Completo sigue bloqueado por régimen
sin validador integrado. Diseño §47. Próximo: integración detector/gate y EIPD.

Suite integral **1566 passed en 154.38s**, incluidas 73 pruebas puras y un caso
HTTP nuevos. Black/Ruff/whitespace y Alembic check correctos.
Sin migración nueva ni commit; excepciones y regímenes restantes siguen pendientes.

## 2026-10-06 — M3-T1: persistencia biométrica implementada

Alcance integral, EN PROGRESO. Expediente biométrico en CREATE/PATCH/GET y JSONB
nullable; asociaciones especiales v9/EIPD v10 compatibles. Head f39b1d4e7a08
aplicado; Alembic check aprobado. Diseño §46. Régimen sigue bloqueado.

Suite integral 1492 passed en 150.93s; diez casos HTTP focalizados aprobados tras
ampliación final de protección del confirmado. Formato/lint/whitespace correctos.
Sin commit. Próximo: evaluador puro y readiness, antes de habilitar gate/EIPD.

## 2026-10-06 — M3-T1: schemas biométricos implementados

Alcance integral, EN PROGRESO. BiometricSystemV1/BiometricAssessmentV1 y 53 casos
nuevos; 150 pruebas seleccionadas de contratos aprobadas. Formato/lint correctos.
Sin persistencia/API/asociaciones ni evaluador/gate; biometría sigue bloqueada.
Diseño §45. Próximo: persistencia/exposición y asociaciones compatibles.

Última suite integral anterior: 1429 passed (§41), no reejecutada aquí.
Sin migración nueva ni commit.

## 2026-10-06 — M3-T1: contrato biométrico diseñado

Alcance integral, EN PROGRESO. §44 define BiometricAssessmentV1/BiometricSystemV1,
matriz por sistema, dependencias sensibles, scopes, asociaciones futuras y
aceptación. No habilita biometría ni sus excepciones. Próximo: schemas y pruebas.

Solo documentación; última suite 1429 passed y Alembic check aprobado (§41),
no reejecutados. Sin migración nueva ni commit.

## 2026-10-06 — M3-T1: alcance integral confirmado

El usuario decide continuar alcance integral; no se adopta entrega inicial para
cierre. M3-T1 EN PROGRESO. Siguiente régimen: biometría, diseño §43.
Próximo paso: contrato y matriz de completitud/aplicabilidad para primera ruta
por consentimiento expreso. Excepciones y otros regímenes siguen pendientes
funcionales dentro del alcance integral, sin habilitación automática.

Solo documentación. Última suite 1429 passed; Alembic check aprobado (§41).
Sin pruebas reejecutadas, migraciones ni commit.

## 2026-10-06 — M3-T1: propuesta de entrega preparada

M3-T1 EN PROGRESO. Propuesta revisable en m3-t1-propuesta-entrega.md:
backend de seis bases ordinarias, sensible titular, geolocalización y primer
alcance de salud. Pendientes funcionales explicitados; no diferidos automáticamente.
Decisión pendiente: entrega inicial o continuar alcance integral. Diseño §42.

Solo documentación. Última suite 1429 passed; Alembic check aprobado (§41).
Sin pruebas reejecutadas, migraciones ni commit; no se declara DONE.

## 2026-10-06 — M3-T1: drift global corregido

M3-T1 EN PROGRESO. Modelos alineados con índices históricos y nombre de unique:
29 índices declarados, sin eliminar índices ni modificar la base de datos.
Alembic check global aprobado, sin operaciones nuevas. Diseño §41.

Suite integral posterior: **1429 passed en 140.69s**. Black/Ruff/whitespace
correctos. Sin migración nueva ni commit. Próximo: propuesta explícita de alcance
de entrega y tratamiento de regímenes pendientes antes del cierre.

## 2026-10-06 — M3-T1: cadena de migraciones revisada

M3-T1 EN PROGRESO. Head único e28a0c3f6d97 aplicado localmente; cadena lineal.
Formato/lint aprobados para 46 archivos Python nuevos/modificados. Comparación
Alembic limitada a tablas M3 sin diferencias; última suite integral 1429 passed.

Hallazgo pendiente: alembic check global falla por índices/nombres de restricciones
fuera de M3. No se modificó la base ni se generó migración correctiva. Próximo:
inventariar procedencia del drift y definir corrección que conserve los índices.
Regímenes especiales restantes siguen pendientes de decisión explícita de alcance.
Diseño §40; revisión focalizada, sin commit.

## 2026-10-06 — M3-T1: representación HTTP verificada

M3-T1 EN PROGRESO. Cuatro casos HTTP aprobados para representante legal y
mandatario, con y sin salud: asociaciones, rechazo sin alterar el vigente,
reparación a titular, reemplazo y protección posterior. Representación sensible
sigue requiriendo revisión; mandato completo no evita ese límite de producto.

Suite completa: **1429 passed en 140.16s**. Black/Ruff/whitespace correctos.
Solo pruebas y documentación; sin migración nueva ni commit. Diseño §39.
Próximo: revisión final de diff/cadena Alembic y decisión explícita del alcance
de regímenes pendientes antes de declarar DONE.

## 2026-10-06 — M3-T1: representación y criterios de cierre revisados

M3-T1 EN PROGRESO. Diseño §38 consolida el límite actual de representación
sensible y los criterios de cierre. Representante legal/mandatario conservan
revisión; soporte específico y alcance granular siguen pendientes.

Próximo paso: comprobar por HTTP ambos valores, con y sin salud, conservación
del vigente ante rechazo y reparación a titular. Después: validación integral,
revisión final de cambios y delimitación explícita de regímenes pendientes.

Solo documentación; sin pruebas reejecutadas, migraciones ni commit.
Última suite completa: 1407 passed; después, 35 verificaciones focalizadas.

## 2026-10-06 — M3-T1: evidencia conjunta con RAT real

M3-T1 EN PROGRESO. Salud, consentimiento sensible y geolocalización preparados
juntos: seis casos HTTP nuevos y doce concurrentes con constructor RAT real,
PostgreSQL/app_user/RLS. Cambios durante bloqueo se revalidan; rechazo conserva
el vigente y reparación permite reemplazo. Se mantienen asociaciones y EIPD.

Validación focalizada: 25 pruebas de concurrencia y 10 HTTP conjuntas aprobadas.
Alcance nuevo: consentimiento_art12, salud en contexto otro. Otras cinco bases
conservan concurrencia de salud con RAT simulado. Última suite completa anterior:
1407 passed; no reejecutada en este paso de pruebas/documentación.

Sin cambios de implementación, migración nueva ni commit. Diseño §37.
Próximo: revisar representación sensible y criterios de cierre M3-T1.

## 2026-10-06 — M3-T1: integración de confirmación de salud preparada

M3-T1 EN PROGRESO. Detector admite salud_perfil_biologico_art16bis por
consentimiento preparado, junto al consentimiento sensible preparado. Contextos
restringidos siguen revisión; excepciones/rutas no soportadas y representación
no se habilitan. EIPD evalúa preparación de la propuesta de salud; pendiente
mantiene ruta_especial_pendiente. No interpreta la base art13 como excepción.

Gate GET/POST comparte salud_no_preparada; POST revalida tras bloqueo. Se conservan
regímenes detectados, asociaciones, bases ordinarias y screening EIPD negativo.
Preparación documental no verifica externamente normas o evidencia.

Validación: **1407 passed**. HTTP seis bases con contexto otro/laboral, preparación
pendiente, EIPD positivo, conservación del vigente, reemplazo y protección de
confirmado. Transversal: salud/sensible/geolocalización simultáneos, cada supuesto
EIPD y regímenes concurrentes bloqueados. PostgreSQL/app_user/RLS con RAT simulado:
rollback/fallo de flush y concurrencia de salud con seis bases, incluida relectura
del expediente cambiado a pendiente durante bloqueo. No afirmar RAT real en estos
nuevos casos transaccionales. Black/Ruff/whitespace correctos.

Sin migración nueva ni commit. Próximo paso: cubrir HTTP conjunto salud/sensible/
geolocalización y ampliar concurrencia de salud con constructor RAT real.

## 2026-10-06 — M3-T1: evaluador y readiness de salud

M3-T1 EN PROGRESO. Evaluador puro de salud revalida contratos y propaga motivos
checklist/sensible. Completitud de referencias sanitarias, evidencia, contexto,
finalidad/rol/alcance y condicionales de cesión/muestras. Contextos restringidos
mantienen revisión incluso con referencias y respuestas completas. No verifica
jurídicamente las normas ni consulta URLs. Orden determinista e inmutabilidad.

Readiness añade health nullable cuando hay documento o régimen detectado;
preparación pendiente agrega salud_no_preparada. Completo no habilita confirmación:
detector mantiene validador_no_implementado de salud. GET no cambia asociaciones.

Validación: suite completa **1354 passed**, incluidas 65 pruebas puras y dos HTTP
nuevas. Ajuste final del motivo de condición ausente verificado con las **65
pruebas puras** tras la ejecución general. Black/Ruff/whitespace correctos.
Sin migración ni commit; head local e28a0c3f6d97. Próximo paso: integrar gate de
salud exclusivamente para la ruta preparada del primer soporte, conservando
restricciones, regímenes concurrentes y EIPD.

## 2026-10-06 — M3-T1: persistencia y asociaciones de salud

M3-T1 EN PROGRESO. Health_assessment disponible en CREATE/PATCH/GET; JSONB
nullable con SQL NULL/check objeto. Migración aditiva e28a0c3f6d97 aplicada local
tras d17f9b2e5c86. Omisión conserva, objeto reemplaza y null borra borrador.

Guardados actuales usan especiales v8/EIPD v9 incluyendo documento final de
salud. Comparadores anteriores se conservan; documento no nulo con especiales
v1–v7/EIPD v1–v8 requiere asociacion_salud_no_cubierta. Cambio sin reaporte deja
asociaciones obsoletas. Residual de salud bloquea; régimen declarado sigue con
validador_no_implementado. No se añade evaluador/readiness específico ni gate.

Validación: **1287 passed** en suite completa. Nueve casos HTTP nuevos de salud:
versiones históricas con/sin documento, tenant, fechas/URL, omisión/borrado SQL,
check objeto, guardado conjunto, obsolescencia y rechazo sin mutación. Caso de
salud con sensible sin expediente rechaza 400 por precedencia de incompletitud.
Black/Ruff/whitespace correctos. Sin commit. Próximo paso: evaluador puro de salud
y preparación nullable en readiness, conservando bloqueo de confirmación.

## 2026-10-06 — M3-T1: schema del expediente de salud

M3-T1 EN PROGRESO. Implementados HealthAssessmentV1, HealthLegalReferenceV1 y
HealthCollectionContextV1 según §32. Contratos cerrados, borradores parciales,
route consentimiento_expreso, listas independientes y contextos duplicados
rechazados. Referencias usan HttpUrl (http/https) con serialización JSON textual;
no verifican fuente/contenido/vigencia externamente. Fechas factuales conservadas.

Validación focalizada **107 passed**, incluidas 49 pruebas nuevas y compatibilidad
con schemas previos. Black/Ruff/whitespace correctos. Última suite completa
anterior 1217 passed, no repetida para contrato aislado. Salud sigue bloqueada;
no exposición HTTP, persistencia ni evaluador añadidos. Sin migración ni commit.
Próximo paso: persistencia/exposición y asociaciones especiales v8/EIPD v9.

## 2026-10-06 — M3-T1: contrato y matriz documental de salud

M3-T1 EN PROGRESO. Definido diseño §32 HealthAssessmentV1, referencias sanitarias,
contextos de recolección, cesión/muestras, evidencia y condicionales. Ruta inicial
con consentimiento preparado; contextos restringidos conservan revisión incluso
con documentación, hasta validador propio. Alcance conservador coincide con
consentimiento sensible; no se infiere clasificación sanitaria desde flags M2.

Fuente oficial artículo 16 bis revisada completa. Solo documentación: salud sigue
bloqueada, sin schema/persistencia/gate nuevos ni commit. Próximo paso: schema y
pruebas de contrato. Última suite completa anterior 1217 passed; última ampliación
concurrencia 13 passed. No se repiten pruebas por diseño documental.

## 2026-10-06 — M3-T1: priorización de salud/perfil biológico

M3-T1 EN PROGRESO. Diseño §31 prioriza salud_perfil_biologico_art16bis con primer
alcance documental por consentimiento expreso. Prerrequisito sensible no sustituye
fundamento sanitario/contexto propios. Excepciones y regímenes concurrentes no se
habilitan. Fuente oficial referenciada; contrato físico/matriz quedan como próximo
paso. No se confunde delimitación con implementación.

Cambio exclusivamente documental, sin repetir pruebas. Última suite completa
anterior 1217 passed; última ampliación de concurrencia 13 passed (8 nuevos).
Sin código/migración ni commit. Régimen de salud continúa bloqueado.

## 2026-10-06 — M3-T1: concurrencia con constructor RAT real

M3-T1 EN PROGRESO. Ampliada evidencia con base consentimiento y coexistencia
sensible/geolocalización: dos conexiones PostgreSQL/app_user/RLS, filas M2 y
constructor reales, espera observada por pg_blocking_pids y borrador precargado
en segunda sesión. Commit/rollback de primera confirmación, cambios pendientes
de ambos documentos y cambio de sensibilidad M2 durante espera; rechazo conserva
confirmado y snapshots. No se extrapola RAT real a las otras cinco bases.

Validación: 8 casos nuevos aprobados; módulo test_concurrent_creation_licitud.py
completo **13 passed**. Black/Ruff/whitespace correctos. Última suite completa
anterior **1217 passed**, no repetida por ampliación focalizada de pruebas.
Matriz/backlog actualizados. Sin implementación/migración nueva ni commit.
Siguiente paso: priorizar y delimitar próximo régimen especial pendiente.

## 2026-10-06 — M3-T1: coexistencia HTTP sensible/geolocalización

M3-T1 EN PROGRESO. Cerrada brecha HTTP conjunta de la matriz de aceptación;
backlog actualizado. Cuatro casos contra PostgreSQL/app_user/RLS con RAT real:
confirmación preparada, no/pendiente de cualquiera, obsolescencia/reaporte,
coherencia GET/POST especial/EIPD, rechazo sin modificar confirmado ni borrador,
EIPD positivo, reparación/reemplazo y protección de confirmado.

Validación focalizada: **4 passed, 85 deselected**; Black/Ruff/whitespace correctos.
Última suite completa anterior: **1217 passed**, no repetida porque esta etapa
solo añade cobertura y documentación. Sin cambios de implementación, migración
ni commit. Próximo paso: revisar concurrencia con constructor RAT real.

## 2026-10-06 — M3-T1: revisión de aceptación, paso 1

M3-T1 EN PROGRESO. Contrastados diseño, código y pruebas; matriz en
m3-t1-revision-aceptacion.md y referencia añadida a docs/backlog.md, que carecía
de entrada M3-T1. Distingue implementación probada, funcionalidad pendiente,
límites de evidencia y diferidos explícitos. EIPD completo no es brecha de esta
etapa; frontend requiere delimitación de roadmap.

Siguiente recomendado: evidencia HTTP conjunta sensible/geolocalización, después
revisión del límite RAT simulado en concurrencia y priorización de régimen.
Última suite completa anterior 1217 passed; revisión solo documental, sin repetir
suite. Sin cambios de código/migración ni commit.

## 2026-10-06 — M3-T1: confirmación por consentimiento expreso sensible

M3-T1 permanece **EN PROGRESO**. Integrada exclusivamente la condición
sensibles_art16/consentimiento_expreso_art16 por consentimiento preparado.
Detector conserva todos los regímenes detectados; otras rutas sensibles y
regímenes sin validador siguen bloqueados. Coexistencia con geolocalización
preparada conserva las barreras concurrentes y el screening EIPD negativo.

Gate compartido GET/POST incluye consentimiento_sensible_no_preparado y vuelve
a evaluar checklist, alcance, evidencia, medio y representación. EIPD requiere
revisión de consentimiento sensible propuesto sin preparación; no lo convierte
en excepción ni omite respuestas. Bases art13 conservan sus propios requisitos.

Validación: **1217 passed** en suite completa. HTTP con seis bases/tres medios,
EIPD positivo, preparación pendiente, protegido confirmado, conservación del
vigente ante rechazo y reemplazo sensible/ordinario. PostgreSQL con app_user/RLS:
rollback, fallo de flush y concurrencia sensible con seis bases; relectura tras
bloqueo ante cambio de prueba a pendiente. RAT simulado en pruebas transaccionales,
RAT real en HTTP. Regímenes concurrentes y coexistencia sensible/geolocalización
cubiertos en evaluador transversal. Black/Ruff/whitespace correctos.

Sin commit ni migración nueva; head local d17f9b2e5c86. Siguiente paso: revisar
brechas de aceptación restantes de M3-T1 y priorizar el próximo régimen pendiente.

## 2026-10-06 — M3-T1: preparación del consentimiento expreso sensible

M3-T1 permanece **EN PROGRESO**. Implementado evaluador puro del expediente
sensible según §24: checklist general reutilizado, medios coherentes, evidencia,
finalidad/rol, representación pendiente y selectores independientes. Requiere
cobertura de categorías sensibles y todos los grupos del alcance RAT; no infiere
una matriz de pares. Tecnología tiene aplicabilidad condicional y residuales.
Fechas/versiones son apoyos opcionales; no deciden vigencia automáticamente.

Readiness añade sensitive_consent nullable al existir expediente o propuesta de
ruta sensible por consentimiento. Preparación pendiente agrega
consentimiento_sensible_no_preparado; contrato inválido conserva rechazo.
No se habilita el gate sensible: incluso preparado mantiene el validador especial
pendiente y POST confirm rechaza sin alterar el borrador.

Validación: **1159 passed** en suite completa, incluidas 74 pruebas del evaluador
más HTTP con tres medios, preparación completa, obsolescencia y borrado.
Black/Ruff/whitespace correctos. Sin commit ni migración nueva; head local sigue
d17f9b2e5c86. Siguiente paso: integración transversal de la ruta sensible preparada,
con controles concurrentes, EIPD y compatibilidad GET/POST.

## 2026-10-06 — M3-T1: persistencia y asociaciones del consentimiento sensible

M3-T1 permanece **EN PROGRESO**. Sensitive_consent_assessment disponible en
CREATE/PATCH/GET con JSONB nullable, SQL NULL y restricción de objeto.
Omisión conserva; objeto reemplaza; null borra únicamente borrador.
Migración aditiva d17f9b2e5c86 aplicada localmente después de c06e8a1d4b75.

Nuevos guardados usan asociaciones especiales v7/EIPD v8 incluyendo expediente
sensible final. Comparadores históricos se conservan: documento no nulo con
especiales v1–v6/EIPD v1–v7 requiere revisión por asociación no cubierta.
Cambios sin reaporte dejan asociaciones obsoletas; GET no las reescribe.
Expediente residual bloquea y sensibles declarados siguen con validador pendiente.

Validación: **1082 passed** en suite completa, Black/Ruff/whitespace correctos.
Cobertura HTTP: tenant, fechas, contratos inválidos, omisión/borrado SQL NULL,
check objeto, guardado conjunto, obsolescencia, versiones históricas con/sin
expediente y rechazo de confirmación sensible preservando borrador.
Sin commit. Siguiente paso: evaluador puro y preparación sensible en readiness;
la habilitación transversal permanece pendiente.

## 2026-10-06 — M3-T1: contrato del expediente de consentimiento sensible

M3-T1 permanece **EN PROGRESO**. Añadido SensitiveConsentAssessmentV1 según
§24: borradores parciales, tres medios expresos, fechas factuales, alcance,
respuestas y evidencia. Contrato cerrado; no admite aprobación del cliente.
Los contratos anteriores se conservan. Esta etapa todavía no expone el nuevo
expediente en CREATE/PATCH/GET ni añade persistencia o asociaciones.

Validación focalizada: **58 passed** (30 pruebas nuevas y esquemas existentes);
Black y Ruff correctos. Última suite completa anterior: **1044 passed**.
Sin commit ni nueva migración; ruta sensible continúa bloqueada.

Siguiente paso: persistencia y exposición del expediente junto con asociaciones
especiales v7/EIPD v8 y protección de expedientes residuales.

## 2026-10-06 — M3-T1: diseño de consentimiento expreso sensible

M3-T1 permanece **EN PROGRESO**. Definido §24 para sensibles_art16 por
consentimiento_expreso_art16: declaración/medios expresos, prueba y cobertura
sensible coherente con checklist/RAT. Expediente independiente y asociaciones
especiales v7/EIPD v8 propuestas preservan históricos. Primer soporte titular;
representación y otros regímenes requieren validadores propios. EIPD no se omite.

Paso documental; ruta sensible sigue bloqueada. Última suite **1044 passed**;
no se repite por cambios solo documentales. Whitespace correcto. Sin commit ni
migraciones nuevas. Fuente oficial citada en diseño.

Siguiente paso: schemas/persistencia/asociaciones de consentimiento sensible,
manteniendo bloqueo; después evaluador y gate transversal.

## 2026-10-06 — M3-T1: confirmación especial de geolocalización

M3-T1 permanece **EN PROGRESO**. Geolocalización preparada integra el detector
especial y la coherencia EIPD. Resultado regimenes_preparados conserva regímenes;
gate compartido admite geolocalización completa con asociación vigente, base
preparada y screening EIPD negativo. Otros regímenes/vulnerabilidad/EIPD positivos
siguen bloqueando. Pending_controls distingue validadores especiales restantes.

Validación: **1044 passed**. HTTP con seis bases, motivos GET/POST, rechazo con
conservación de vigente, EIPD positivo y reemplazo en ambas direcciones;
rollback/fallo de flush y concurrencia PostgreSQL con/sin geolocalización para
las seis bases, incluido cambio del aviso a pendiente tras espera de bloqueo.
Cada supuesto EIPD y régimen concurrente, residuales/contexto obsoleto y reglas
no implementadas siguen bloqueados. Formato/lint/whitespace correctos.
Sin commit ni nuevas migraciones.

Siguiente paso: definir documentalmente el validador de consentimiento expreso
para datos sensibles art16, preservando regímenes concurrentes y controles EIPD.
No cerrar M3-T1: otros validadores especiales y gestión EIPD pendientes.

## 2026-10-06 — M3-T1: preparación de geolocalización

M3-T1 permanece **EN PROGRESO**. Evaluador puro de geolocalización implementado:
aviso/entrega, respuestas fundadas, terceros condicionales, evidencia y scope
coherente con RAT/declaración/condición. Readiness expone geolocation cuando hay
expediente o régimen; null si ambos ausentes. Preparación completa no elimina
bloqueos especiales/EIPD; confirmación especial sigue pendiente.

Validación: **996 passed**. Faltantes/negativas/pendientes, ambas declaraciones
factuales, condicionales/residuales, alcance propio/externo, finalidad/rol,
referencias/evidencia, contratos inválidos, canonización, orden/inmutabilidad y
HTTP con tenant/contexto actual. Formato/lint/whitespace correctos.
Sin commit ni nuevas migraciones. No se certifica aviso/entrega desde fechas.

Siguiente paso: integrar resultado en detector especial y coherencia EIPD,
admitiendo solo geolocalización preparada y manteniendo bloqueos concurrentes;
probar gates compartidos, rollback/relectura/concurrencia y seis bases.

## 2026-10-06 — M3-T1: persistencia de geolocalización

M3-T1 permanece **EN PROGRESO**. GeolocationAssessmentV1 admite borradores
cerrados/parciales de aviso, entrega, scope, respuestas y evidencia factual.
Migración c06e8a1d4b75 aplicada localmente, check SQL NULL/objeto. Nuevas
asociaciones especiales v6/EIPD v7 incluyen expediente final; comparadores
históricos preservados, documento no nulo exige revisión en versiones anteriores.
Documento residual y régimen declarado siguen bloqueando confirmación.

Validación: **931 passed**. Fechas, campos/respuestas/versiones inválidos,
omisión/null SQL/check objeto, protección tenant, cambio sin reaporte, guardado
conjunto y todas las asociaciones históricas; prueba explícita de régimen
persistido sin habilitar confirmación. Bases anteriores/concurrencia preservadas.
Formato/lint/whitespace correctos. Sin commit.

Siguiente paso: evaluador de preparación de geolocalización y salida específica
en readiness; después integrar gate especial y coherencia EIPD.

## 2026-10-06 — M3-T1: cobertura ordinaria y diseño de geolocalización

M3-T1 permanece **EN PROGRESO**. Revisados gates y cobertura real de las seis
bases ordinarias. Definido §23: primer validador especial de geolocalización
art16sexies, información específica, scope, condicionales y contrato documental.
Columna independiente/asociaciones especiales v6/EIPD v7 propuestas preservan
históricos. Integración futura debe mantener bloqueos EIPD y otros regímenes.

Paso documental, ninguna confirmación especial habilitada. Última suite
**914 passed**; sin repetirla por cambios solo documentales. Whitespace correcto.
Sin commit ni migraciones nuevas. Fuente oficial citada en diseño.

Siguiente paso: schemas/persistencia/asociaciones de geolocalización, manteniendo
bloqueo especial; después evaluador y gate transversal.

## 2026-10-06 — M3-T1: confirmación ordinaria de obligaciones económicas

M3-T1 permanece **EN PROGRESO**. Art13a confirma con expediente económico
completo, RAT actual y controles especiales/EIPD negativos vigentes. Gate
compartido con readiness: incompleto400/revisión409 y mismos motivos.
Ambas rutas/cuatro tipos, sin exigir expedientes de otras bases. No certifica
admisibilidad de una deuda ni verifica fuentes externas.

Validación: **914 passed**. HTTP rechazo/conservación/reemplazo y protección del
confirmado; rollback/fallo de flush y concurrencia PostgreSQL para seis bases,
incluido cambio pendiente mientras otro confirmador espera el bloqueo.
Formato/lint/whitespace correctos. Sin nuevas migraciones ni commit.

Las seis bases ordinarias tienen gate; regímenes especiales positivos, gestión
EIPD y excepciones judiciales económicas siguen pendientes. No cerrar M3-T1.
Siguiente paso: revisar cobertura conjunta de las seis bases y definir el primer
validador especial pendiente con su alcance documental antes de habilitarlo.

## 2026-10-06 — M3-T1: preparación de obligaciones económicas

M3-T1 permanece **EN PROGRESO**. Evaluador económico puro implementado con
completitud/aplicabilidad, declaración factual coherente con ruta, referencias,
evidencia y motivos ordenados. Readiness expone economic_obligations contra RAT
actual; confirmación art13a permanece bloqueada aun con preparación completa.
No verifica fuentes externas ni calcula prescripción/exigibilidad.

Validación: **885 passed**. Ambas rutas/cuatro tipos, faltantes, respuestas y
precedencia, declaración factual, condicionales/residuales, referencias/evidencia,
finalidad/rol, canonización, orden/inmutabilidad y HTTP con tenant/contexto actual.
Formato/lint/whitespace correctos. Sin commit ni nuevas migraciones.

Siguiente paso: gate económico compartido en confirmación, con controles
transversales negativos vigentes; probar rechazo/reemplazo, rollback,
relectura tras lock y concurrencia PostgreSQL para seis bases.

## 2026-10-06 — M3-T1: persistencia de obligaciones económicas

M3-T1 permanece **EN PROGRESO**. EconomicObligationsAssessmentV1 permite
borradores cerrados/parciales, con rutas/tipos, referencias y evidencia factual.
Migración bf5d7f9c3a64 aplicada localmente, check SQL NULL/objeto. Nuevas
asociaciones especiales v5/EIPD v6 incluyen expediente final; históricos no se
reescriben y versiones anteriores requieren revisión con económico no nulo.
Evaluador/readiness específicos pendientes; confirmación art13a bloqueada.

Validación: **813 passed**. Dos rutas/cuatro tipos, campos/enums/respuestas
inválidos, fechas, omisión/null SQL/check objeto, protección tenant, cambios sin
reaporte, guardado conjunto y todas las versiones históricas. Formato/lint/
whitespace correctos. Bases anteriores y concurrencia conservadas. Sin commit.

Siguiente paso: evaluador económico de completitud/aplicabilidad y motivos en
readiness; después gate transaccional compartido.

## 2026-10-06 — M3-T1: contrato documental de obligaciones económicas

M3-T1 permanece **EN PROGRESO**. Definido §22 para art13a: obligación concreta,
revisión de Título III, rutas con/sin comunicación y requisitos condicionales.
Diseño de EconomicObligationsAssessmentV1, persistencia, asociaciones especiales
v5/EIPD v6, evaluador/readiness y gate posterior. Situación socioeconómica no
elimina controles sensibles; excepciones judiciales requieren revisión específica.
Fuente oficial art13a y versión diferida BCN referenciadas en diseño.

Paso documental: art13a sigue bloqueado en código. Última suite **793 passed**;
no se repite por cambios únicamente documentales. Whitespace verificado.
Sin commit ni nuevas migraciones.

Siguiente paso: implementar schemas/persistencia y asociaciones v5/v6
compatibles; luego evaluador y confirmación transaccional.

## 2026-10-06 — M3-T1: confirmación ordinaria de defensa de derechos

M3-T1 permanece **EN PROGRESO**. Art13e confirma con expediente de derechos
completo, contexto RAT actual y controles especiales/EIPD negativos vigentes.
Gate compartido con readiness: incompleto 400, revisión 409 y mismos motivos.
Tres rutas y dos tipos de foro; no valida competencia jurídica ni exige
expedientes de otras bases. Art13a y controles especiales positivos siguen
bloqueados; gestión EIPD pendiente.

Validación: **793 passed**. Flujo HTTP real con rechazo/conservación/reemplazo,
protección de confirmados; rollback, fallo de flush y concurrencia PostgreSQL
para cinco bases, con relectura de cambios después del bloqueo. Formato/lint/
whitespace correctos. Migración vigente ae4c6e8b2f53; sin nuevas migraciones ni
commit.

Siguiente paso: definir documentalmente el expediente de obligaciones económicas
art13a y su aplicabilidad antes de schemas, persistencia y confirmación.

## 2026-10-06 — M3-T1: preparación de defensa de derechos

M3-T1 permanece **EN PROGRESO**. Implementado evaluador puro de derechos con
completitud, aplicabilidad por etapa y motivos ordenados. Readiness expone
rights_defense contra RAT actual; preparación completa no habilita todavía
confirmación art13e. No se infieren competencia jurídica ni plazos.

Validación: **769 passed**. Tres rutas/dos foros, etapas y condicionales,
faltantes, negativas/pendientes/fundamentos, residuales, evidencia, precedencia,
canonización, orden/inmutabilidad y API con tenant/contexto actual. Formato,
lint y whitespace correctos. Sin commit ni migraciones nuevas.

Siguiente paso: integrar gate de derechos compartido en confirmación, con
controles transversales negativos vigentes; probar rechazo/reemplazo,
rollback, relectura tras lock y concurrencia PostgreSQL.

## 2026-10-06 — M3-T1: persistencia de defensa de derechos

M3-T1 permanece **EN PROGRESO**. RightsDefenseAssessmentV1 guarda borradores
cerrados/parciales con rutas, foros, etapas y metadata de evidencia.
Migración ae4c6e8b2f53 aplicada localmente, check SQL NULL/objeto.
Asociación especial v4/EIPD v5 incluye expediente final; históricos no se
reescriben y versiones anteriores requieren revisión con derechos no nulos.
Evaluador y readiness específicos pendientes; confirmación art13e bloqueada.

Validación: **727 passed**. Persistencia/fechas, campos/enums/respuestas inválidos,
omisión/null SQL, check objeto, protección tenant, cambios sin reaporte,
guardado conjunto y compatibilidad histórica. Formato/lint/whitespace correctos.
Sin commit. Bases ordinarias habilitadas y concurrencia siguen pasando.

Siguiente paso: evaluador de preparación de derechos con completitud,
aplicabilidad por etapa y motivos en readiness; después gate transaccional.

## 2026-10-06 — M3-T1: contrato documental de defensa de derechos

M3-T1 permanece **EN PROGRESO**. Definido §21 para defensa_derechos_art13e:
formulación/ejercicio/defensa ante tribunal u órgano público, derecho concreto,
conexión, necesidad, etapas y documentación condicional. Texto oficial art13(e)
verificado en Diario Oficial. Preparación para formular no exige causa iniciada.
Se fijan schemas, persistencia, asociaciones especiales v4/EIPD v5 compatibles,
evaluador/readiness y gate posterior; régimen sensible art16d sigue separado.

Paso documental: la base continúa bloqueada en código. Última suite **721 passed**;
no se repite por cambios solo de diseño. Whitespace correcto. Sin commit.

Siguiente paso: implementar schemas/persistencia y asociaciones nuevas,
manteniendo confirmación bloqueada; después evaluador y gate transaccional.

## 2026-10-06 — M3-T1: confirmación ordinaria de obligación legal

M3-T1 permanece **EN PROGRESO**. Obligación legal confirma con expediente
normativo completo y controles especiales/EIPD negativos vigentes. Gate
compartido con readiness, catálogo de bases habilitadas común y motivos
GET/POST compatibles. Incompleto 400, revisión 409. No exige expedientes de
otras bases ni verifica contenido/vigencia externa de fuentes normativas.

Validación: **721 passed**. Ambas rutas, rechazo/reemplazo HTTP, conservación
de anterior, cambio sin reaporte, controles positivos y rollback/fallo de flush/
concurrencia PostgreSQL para cuatro bases. Formato/lint/whitespace correctos.
Sin commit ni migraciones nuevas. Art13a/art13e y regímenes positivos siguen
bloqueados; gestión EIPD pendiente.

Siguiente paso: definir el expediente de defensa de derechos art13e, con
alcance/documentación y controles antes de habilitarlo.

## 2026-10-06 — M3-T1: preparación normativa en readiness

M3-T1 permanece **EN PROGRESO**. Implementado evaluador puro de obligación
legal con completitud/aplicabilidad, referencias, respuestas fundadas y motivos
ordenados; readiness expone legal_obligation contra RAT actual. No verifica
contenido, autenticidad o vigencia externa de fuentes. Confirmación sigue
bloqueada incluso con expediente preparado.

Validación: **705 passed**. Ambas rutas, faltantes, negativas/pendientes,
referencias/evidencias incompletas, residuales, precedencia, canonización,
orden/inmutabilidad y API con tenant/contexto actual. Formato/lint/whitespace
correctos. Sin commit ni nuevas migraciones.

Siguiente paso: integrar gate normativo compartido en confirmación, exigiendo
completo y controles transversales negativos vigentes; probar reemplazo,
rechazo, rollback, relectura tras lock y concurrencia PostgreSQL.

## 2026-10-05 — M3-T1: persistencia de obligación legal

M3-T1 permanece **EN PROGRESO**. LegalObligationAssessmentV1 guarda borradores
cerrados/parciales con referencias normativas, URLs sintácticas y fechas.
Migración 9e3b5d7f1a42 aplicada localmente con check SQL NULL/objeto.
Nuevo guardado vincula asociación especial v3/EIPD v4 al expediente final;
históricos no se reescriben y las versiones no cubiertas requieren revisión.
Obligación legal sigue bloqueada en confirmación; evaluador específico pendiente.

Validación: **670 passed**. Persistencia, campos/URL/respuestas inválidas,
SQL NULL/check objeto, protección tenant, cambio sin reaporte, asociaciones
finales y compatibilidad de versiones. Formato/lint/whitespace correctos.
Sin commit. No se accede a red desde las URLs del expediente.

Siguiente paso: evaluador puro de preparación normativa y salida específica
en readiness, manteniendo confirmación bloqueada hasta integrar su gate.

## 2026-10-05 — M3-T1: contrato documental de obligación legal

M3-T1 permanece **EN PROGRESO**. Definido §20 para obligacion_legal_art13b,
rutas obligación legal/tratamiento dispuesto por ley y referencias normativas
con versión, disposición, fuente y análisis. Verificado artículo 13(b) en
Diario Oficial. Se definen schemas cerrados, preparación/aplicabilidad,
asociaciones especiales v3/EIPD v4 y compatibilidad sin reescribir históricos.
No se afirma validación automática de autenticidad/vigencia de fuentes.

Paso documental; la base sigue bloqueada en el código. Última suite ejecutada:
**665 passed**; no se repite por cambios solo de diseño. Whitespace correcto.
Sin commit.

Siguiente paso: schemas/persistencia y nuevas asociaciones, manteniendo
confirmación bloqueada; después evaluador/readiness y gate transaccional.

## 2026-10-05 — M3-T1: confirmación contractual ordinaria

M3-T1 permanece **EN PROGRESO**. Contrato/precontractual confirma con expediente
completo y controles especiales/EIPD negativos vigentes. Gate compartido con
readiness, motivos GET/POST coherentes; incompleto 400 y revisión 409.
No exige consentimiento o LIA. Evalúa después de lock/refresco y antes de
reemplazar, sin modificar documentos/asociaciones. Otras bases/regímenes
positivos y continuación tras EIPD afirmativa siguen bloqueados.

Validación: **665 passed**. Tres rutas completas; rechazo/obsolescencia,
reemplazo API consentimiento -> precontractual -> consentimiento, conservación
de anterior, rollback/fallo de flush y concurrencia PostgreSQL para tres bases.
Formato/lint/whitespace correctos. Sin commit ni migraciones adicionales.

Siguiente paso: definir el expediente de obligación legal art13b y su referencia
normativa verificable, antes de implementar o habilitar esa base.

## 2026-10-05 — M3-T1: preparación contractual en readiness

M3-T1 permanece **EN PROGRESO**. Implementado evaluador contractual puro con
completitud, aplicabilidad y motivos ordenados/inmutables. Readiness expone
contract para la base contractual contra RAT actual. Distingue celebración,
ejecución y medidas solicitadas; precontractual no exige contrato firmado.
Referencias opcionales de apoyo se conservan; evidencia aportada incompleta y
respuestas residuales se señalan. Confirmación contractual sigue bloqueada.

Validación: **650 passed**; rutas completas, faltantes, negativas/pendientes,
fundamentos, residuales, evidencia, contexto, rol, canonización, orden y lectura
HTTP sin mutaciones/otro tenant. Formato/lint/whitespace correctos. Sin commit.
No se añaden migraciones en este paso.

Siguiente paso: integrar gate contractual compartido en confirmación ordinaria
cuando completo y con controles transversales negativos vigentes; verificar
reemplazo, rechazo, rollback, relectura tras lock y concurrencia.

## 2026-10-05 — M3-T1: persistencia contractual y asociaciones nuevas

M3-T1 permanece **EN PROGRESO**. ContractAssessmentV1 guarda borradores cerrados
y parciales en contract_assessment; CREATE/PATCH/GET admiten fechas, omisión y
null SQL. Migración 8d2f4a6c9e31 aplicada localmente con check NULL/objeto.
Nuevo guardado usa asociación especial v2/EIPD v3 con contrato final; conserva
históricos y señala asociaciones anteriores no cubiertas cuando hay contrato.
La confirmación contractual continúa bloqueada; evaluador sigue pendiente.

Validación: **616 passed**. Incluye persistencia, fechas, invalidaciones,
SQL NULL/check objeto, protección tenant, cambio sin reasociar, guardado conjunto
y versiones históricas. Flujos consentimiento/LIA y concurrencia siguen pasando.
Formato/lint/whitespace correctos. Sin commit.

Siguiente paso: evaluador contractual puro con completitud, aplicabilidad y
motivos según §19.3; integrarlo en readiness antes de habilitar confirmación.

## 2026-10-05 — M3-T1: contrato de la siguiente base ordinaria

M3-T1 permanece **EN PROGRESO**. Definido §19 para contrato_precontractual_art13c:
rutas celebración/ejecución/medidas solicitadas por titular, expediente cerrado,
completitud/aplicabilidad y matriz de aceptación. Referencia oficial BCN revisada.
Se propone columna contractual propia y evolución de asociaciones especiales
v2/EIPD v3, sin reescribir históricos. Implementación dividida en persistencia,
evaluador y confirmación.

Paso documental: la nueva base sigue bloqueada en el código. Última suite:
**612 passed**; no se repite por cambios solo documentales. Whitespace correcto.
Sin commit.

Siguiente paso: schemas/persistencia contractual y asociaciones nuevas con
compatibilidad histórica, manteniendo confirmación contractual bloqueada.

## 2026-10-05 — M3-T1: confirmación ordinaria de interés legítimo

M3-T1 permanece **EN PROGRESO**. Interés legítimo ya confirma con LIA completo
recalculado contra RAT actual y controles especiales/EIPD negativos completos
y vigentes. Barrera LIA compartida con readiness; incompleto 400, revisión 409.
Consentimiento preparado no se exige para esta base. Otras bases y regímenes
positivos siguen bloqueados; EIPD afirmativa no permite continuar.

Validación: **612 passed**. Flujo API real consentimiento -> LIA -> consentimiento,
motivos GET/POST, rechazo sin reemplazo y bloqueo EIPD con LIA completa.
Rollback/fallo de flush y concurrencia PostgreSQL parametrizados para ambas
bases, incluida relectura tras actualización LIA. Formato/lint/whitespace
correctos. Sin commit, sin nuevas migraciones ni permisos.

Siguiente paso: revisar cobertura residual de M3-T1 y definir el contrato de
la siguiente base jurídica ordinaria antes de habilitarla; validadores
especiales y expediente EIPD siguen pendientes.

## 2026-10-05 — M3-T1: contrato de habilitación LIA ordinaria

M3-T1 permanece **EN PROGRESO**. Revisada cobertura real y definido §18.29:
interés legítimo requerirá LIA completo con RAT actual, detección especial
negativa y EIPD negativo, ambos vigentes. Decisión favorable aislada no basta.
Se fijan rechazos, asociaciones, expediente residual de consentimiento,
coherencia readiness/POST y aceptación de reemplazo/concurrencia/rollback.

Paso documental: LIA sigue bloqueada en el código actual. No se habilitan otras
bases ni regímenes especiales. Última suite ejecutada: **600 passed**; no se
repite por cambios solo documentales. Whitespace correcto. Sin commit.

Siguiente paso: implementar selección de base y barrera LIA compartida, adaptar
readiness y verificar los casos de §18.29 con PostgreSQL/app_user.

## 2026-10-05 — M3-T1: confirmación ordinaria con controles transversales

M3-T1 permanece **EN PROGRESO**. Implementado gate compartido para readiness
y confirmación: exige detección especial y screening EIPD negativos completos
con asociaciones vigentes, además del consentimiento. Ausencia bloquea; rutas
especiales positivas, LIA y continuación tras EIPD afirmativa siguen pendientes.
Los controles se evalúan después del lock/refresco y antes de reemplazar la
confirmada anterior. Los motivos transversales GET/POST coinciden.

Validación: **600 passed**. Incluye rechazo por ausencia, asociación obsoleta
con hash RAT igual, EIPD afirmativa, v1 no cubierto, relectura tras lock,
rollback HTTP con anterior conservada, reemplazo y concurrencia PostgreSQL.
Fixtures ordinarias actualizadas con declaraciones negativas explícitas;
PATCH que cambia contexto debe reaportar controles para actualizar asociaciones.
Formato, lint y whitespace correctos. Sin commit.

Siguiente paso: revisar cobertura residual y definir el contrato para habilitar
interés legítimo; no se habilitará únicamente por una conclusión LIA favorable.

## 2026-10-05 — M3-T1: contrato de confirmación transversal ordinaria

M3-T1 permanece **EN PROGRESO**. §15.13 fija la próxima integración:
consentimiento preparado, detección especial y EIPD negativos completos y
vigentes. Ausencia no será una alternativa para confirmar borradores; históricos
confirmados no cambian. Se definen rechazos 400/409, evaluación compartida con
readiness, relectura tras lock, un bundle RAT y validación antes de reemplazo.

Paso documental: la confirmación actual mantiene sus bloqueos globales.
No se habilitan rutas especiales, LIA ni continuación tras EIPD afirmativa.
Última suite ejecutada: **590 passed**; no se repite por cambios solo de diseño.
Sin commit.

Siguiente paso: implementar el gate transversal compartido y adaptar pruebas
ordinarias/de concurrencia con expedientes negativos completos, además de los
casos de rechazo y rollback definidos en §15.13.

## 2026-10-05 — M3-T1: contraste EIPD/condiciones especiales

M3-T1 permanece **EN PROGRESO**. El evaluador EIPD contrasta la respuesta sobre
excepción al consentimiento con rutas especiales explícitas: excepciones no
validadas, rutas sin resolver y declaraciones discordantes/no documentadas.
Los motivos fuerzan pendiente_revision y conservan los supuestos afirmativos.
No se deducen excepciones desde legal_basis ni se habilitan autorizaciones.
Readiness expone los motivos; no hay cambios de persistencia o confirmación.

Validación: **590 passed**, incluidas matriz de rutas/respuestas, coexistencia,
contexto obsoleto, orden determinista y consulta API sin mutaciones. Formato,
lint y revisión de whitespace correctos. Sin commit.

Siguiente paso: definir la integración de preparación transversal en la
confirmación ordinaria, antes de sustituir los bloqueos globales existentes.
Validadores especiales positivos, LIA y expediente EIPD siguen pendientes.

## 2026-10-05 — M3-T1: evaluación de preparación especial

M3-T1 permanece **EN PROGRESO**. Implementado evaluador puro especial y salida
special en GET readiness: motivos, asociación vigente y regímenes coexistentes.
Compara declaraciones con RAT, exige nueve respuestas fundadas, revisa alcance,
expedientes faltantes/residuales y referencias a consentimiento. No infiere el
cruce sensible/adolescente ni habilita rutas positivas; todos sus validadores
jurídicos continúan pendientes. La confirmación conserva sus bloqueos.

Validación: **581 passed**; formato y lint correctos. Pruebas de precedencia,
coherencia RAT, contexto desactualizado, pluralidad de regímenes, ausencia,
alcance, referencias y exposición API. Sin commit.

Siguiente paso: contraste transversal EIPD/condiciones especiales, con motivos
sobre excepción al consentimiento, sin inferir autorización desde legal_basis.

## 2026-10-05 — M3-T1: persistencia especial y asociación EIPD v2

M3-T1 permanece **EN PROGRESO**. Implementados schemas cerrados de
special_conditions, guardado parcial, alcance validado contra RAT y asociación
calculada por servidor sobre snapshot/base/consentimiento/LIA finales.
CREATE/PATCH generan asociación EIPD v2 al recibir screening; omitir conserva
la asociación anterior y null elimina condiciones especiales como SQL NULL.

Los screenings v1 históricos se conservan; con condiciones especiales su
evaluación requiere revisión por asociacion_especial_no_cubierta. Las rutas
especiales siguen bloqueadas y no se acredita autorización al guardar.

Validación: **566 passed**, incluidas pruebas API de guardado, rechazo de
alcance, rollback, obsolescencia EIPD y borrado; contrato especial y
compatibilidad v1/v2. Sin commit.

Siguiente paso: evaluador de detección y preparación especial, con motivos de
completitud, aplicabilidad y contexto; después integración en readiness.

## 2026-10-05 — M3-T1: contrato de detección y condiciones especiales

M3-T1 permanece **EN PROGRESO**. §§15.6–15.9 definen declaraciones factuales,
regímenes, expedientes propuestos, motivos y asociación calculada por servidor
en special_conditions existente. Ninguna ruta jurídica positiva se habilita:
los validadores específicos permanecen no implementados.

Se fija la dependencia con EIPD: asociación v2 incluirá las condiciones
especiales finales, sin reescribir screenings v1 históricos. Un screening v1
con condiciones nuevas deberá revisarse, no reasociarse silenciosamente.

Revisión normativa contra texto oficial BCN, enlazado en el diseño. Paso solo
documental; whitespace pasa y no se repiten tests. Última suite: **558 passed**.
Sin commit. Interés legítimo y condiciones especiales continúan bloqueados.

Siguiente paso: implementar schemas y persistencia del contrato especial,
con asociación EIPD v2 y pruebas; después, evaluador de detección/preparación.

## 2026-10-05 — M3-T1: consulta API de preparación

M3-T1 permanece **EN PROGRESO**. GET /licitud/.../readiness expone resultados
consentimiento/LIA/EIPD, motivos, contexto actual, bloqueos del flujo existente
y controles transversales pendientes. Es de solo lectura con view_content,
suscripción y tenant validados. No confirma ni altera el expediente.

Los resultados se calculan con contexto RAT recompuesto. Se detecta screening
desactualizado incluso cuando el hash semántico RAT no cambia. No se presenta
la ausencia de bloqueos actuales como aprobación o cobertura completa.
Interés legítimo y screening no nulo mantienen sus barreras de confirmación.

Archivo API: **11 passed**; suite completa backend: **558 passed**. Pruebas
HTTP usan PostgreSQL/RLS y comprueban permisos, contexto, historial y ausencia
de modificaciones. Formato, lint y whitespace pasan. Sin migraciones nuevas,
sin cambios al lifecycle y sin commit.

Siguiente paso: definir detección y contrato de condiciones especiales antes
de integrar las barreras pendientes y habilitar confirmación LIA.

## 2026-10-05 — M3-T1: evaluador puro EIPD v1

M3-T1 permanece **EN PROGRESO**. evaluate_eipd_screening_v1 implementa los
tres resultados derivados, fundamentos, contexto desactualizado y revisión
de automatización declarada frente al indicador RAT. La salida es inmutable,
con motivos y observaciones LIA separados, sin persistir ni modificar entradas.

Validación: **36 casos nuevos**, archivo EIPD **47 passed**, suite completa
backend **555 passed**. Formato, lint y whitespace pasan. Sin cambios de
migraciones, API o confirmación en este bloque. Trabajo sin commit.

La API todavía no expone preparación; interés legítimo sigue bloqueado.
Siguiente paso: exponer resultados LIA/EIPD y motivos para preparar la evaluación,
manteniendo barreras de condiciones especiales antes de habilitar confirmación.

## 2026-10-05 — M3-T1: migración y persistencia screening EIPD

M3-T1 permanece **EN PROGRESO**. Migración append-only 7c9e1a3b5d20 aplicada
en desarrollo: columna nullable eipd_screening y restricción de objeto. Se
implementaron schemas, asociación documental calculada por servidor y
creación/edición/lectura API. Null elimina mediante SQL NULL; omisión conserva
la asociación anterior y permite identificar cambios de contexto posteriores.

El screening no nulo bloquea confirmación mientras falte el evaluador integrado,
para no ignorar declaraciones. Interés legítimo permanece bloqueado. No se
alteraron migraciones históricas ni el hash canónico RAT v1.

Upgrade/downgrade/re-upgrade probados en schema PostgreSQL transaccional
isolado; pruebas HTTP usan app_user con RLS. Suite específica: **49 passed**;
suite completa: **519 passed**. Formato, lint y whitespace pasan. Sin commit.
El drift global histórico de Alembic sigue fuera del alcance de este bloque.

Siguiente paso: implementar el evaluador EIPD y sus resultados/motivos,
incluyendo contexto desactualizado y contradicciones estructuradas.

## 2026-10-05 — M3-T1: contrato físico del screening EIPD

M3-T1 permanece **EN PROGRESO**. Se fija eipd_screening como JSONB nullable
independiente en legal_assessments, mediante futura migración append-only.
El contrato v1 admite declaraciones parciales en borrador y una asociación
documental calculada por servidor sobre snapshot RAT completo y LIA vigente.
No modifica el hash canónico RAT v1 ni reinterpreta versiones históricas.

Se definieron entrada/salida, reemplazo/omisión/null y detección de screening
desactualizado. La asociación no se actualiza silenciosamente al cambiar hechos.
La confirmación LIA sigue bloqueada. Columna, modelos y evaluador aún pendientes.

Paso solo documental; diff sin errores de whitespace. Última suite completa:
**506 passed**; no se repitió. Sin commit.

Siguiente paso: implementar migración, modelos y guardado del screening EIPD,
con pruebas de asociación y persistencia antes del evaluador/integración.

## 2026-10-05 — M3-T1: revisión EIPD y condiciones especiales

M3-T1 permanece **EN PROGRESO**. Se revisaron diseño, campos RAT/LIA y barreras
de confirmación. Los hechos actuales no resuelven todos los supuestos EIPD ni
los regímenes especiales; no se desbloquea interés legítimo.

Se documentaron las brechas, un screening EIPD propuesto con declaraciones
fundadas y resultados derivados, y la secuencia de integración con condiciones
especiales. La ubicación física del screening sigue pendiente de diseño.
La confirmación ordinaria de consentimiento conserva cobertura parcial y no
se presenta como verificación completa de EIPD/regímenes especiales.

Referencia normativa: texto oficial BCN de Ley 21.719, art. 15 ter del régimen
previsto para diciembre de 2026, enlazado en el diseño. No se afirma existencia
ni cobertura de orientaciones regulatorias futuras.

Paso únicamente documental, diff sin errores de whitespace; no se repitieron
pruebas de código. Última suite completa: **506 passed**. Sin commit.

Siguiente paso: fijar el contrato físico/persistencia del screening EIPD antes
de implementar sus modelos y evaluador.

## 2026-10-05 — M3-T1: evaluador puro LIA v1

M3-T1 permanece **EN PROGRESO**. evaluate_lia_assessment_v1 implementa
aplicabilidad, faltantes y motivos de revisión de LIA sobre el snapshot RAT,
con salida inmutable, orden determinista y sin persistir ni alterar entradas.
Revalida contratos, incluyendo instancias modificadas, antes de evaluar.

Validación: **129 casos nuevos** y **506 passed** en la suite completa backend;
formato, lint y whitespace pasan. No se modificaron API, lifecycle, migraciones
ni hash v1. La confirmación de interés legítimo permanece bloqueada. Sin commit.

Siguiente paso: revisar EIPD y condiciones especiales y definir la integración
transaccional de LIA manteniendo los controles aún no implementados.

## 2026-10-05 — M3-T1: reglas operativas de completitud LIA v1

M3-T1 permanece **EN PROGRESO**. Se definieron en §§18.15–18.18 del diseño
los campos mínimos, condiciones derivadas del snapshot RAT, disparadores de
documentación de mitigación, motivos de revisión y precedencia de resultados.
Las reglas no infieren suficiencia jurídica desde textos ni producen scoring.

La aplicabilidad de información directa/de terceros utiliza source_type; los
hechos de categorías y titulares provienen del snapshot. Una decisión favorable
no sustituye faltantes ni elimina motivos de revisión. Solo completo podrá
superar el control LIA cuando se implemente su integración.

Este paso modifica únicamente documentación; no se ejecutaron pruebas de código.
La última suite backend permanece en **377 passed**. La confirmación de interés
legítimo sigue bloqueada y el trabajo está sin commit.

Siguiente paso: implementar el evaluador puro LIA y sus casos de aceptación;
revisar controles EIPD/condiciones especiales antes de habilitar confirmación.

## 2026-10-05 — M3-T1: contrato documental LIA v1

M3-T1 permanece **EN PROGRESO**. Se implementaron las ocho secciones de
LiaAssessmentV1 con respuestas estructuradas, claves estables, textos
preservados y rechazo de campos/versiones/valores desconocidos. Las categorías
y los indicadores de datos/titulares se reutilizan desde el snapshot RAT.

La API admite LIA en creación/edición/lectura de borradores: omisión conserva,
objeto reemplaza íntegramente y null elimina. Interés legítimo sigue bloqueado
al confirmar; una decisión propuesta favorable no habilita la transición.

Suite completa backend: **377 passed**; formato, lint y whitespace pasan.
Pruebas HTTP usan PostgreSQL, RLS y contexto RAT real. Sin migraciones ni
cambios al hash v1. El trabajo permanece sin commit.

Siguiente paso: definir aplicabilidad, completitud y motivos derivados de LIA
antes de implementar el evaluador y conectarlo a la confirmación.

## 2026-10-05 — M3-T1: creación concurrente de series y versiones

M3-T1 permanece **EN PROGRESO**. Cinco pruebas con dos sesiones PostgreSQL,
RLS como app_user y contexto RAT real validan creación sobre serie nueva o
existente, commit/rollback de la primera solicitud y asignación de versiones.

Se reprodujo y corrigió una regresión del identity map: una sesión con la
serie previamente cargada podía reservar una versión ya usada por la sesión
concurrente. La lectura bajo FOR UPDATE ahora refresca la serie con
populate_existing=True antes de usar next_version.

Se comprueban una única serie, un único borrador, conflicto sin consumo de
versiones, reserva revertida sin salto y contador actualizado después del
bloqueo. Suite completa backend: **355 passed**; formato, lint y whitespace
pasan. No se modificaron migraciones ni hash v1. Sin commit.

Siguiente bloque: contratos y validaciones LIA/condiciones especiales,
manteniendo bloqueada su confirmación hasta completar esos controles.

## 2026-10-05 — M3-T1: API inicial y concurrencia de confirmación

M3-T1 permanece **EN PROGRESO**. La API `/licitud` expone creación, lectura,
edición de borradores y confirmación de consentimiento ordinario. Exige
suscripción activa/grace, tenant validado y permisos existentes de lectura o
edición; la confirmación utiliza `edit_content`. Las versiones históricas
pueden leerse y no pueden editarse.

Se verificaron con dos sesiones PostgreSQL la confirmación simultánea,
la confirmación tras rollback de la primera sesión y la revalidación de un
checklist modificado durante la espera del bloqueo. Se usa `app_user` con RLS;
la espera se comprueba mediante `pg_blocking_pids`.

Las pruebas HTTP usan contexto RAT real y cubren guardado, confirmación,
reemplazo, contexto desactualizado, permisos viewer/editor, suscripción y
acceso entre organizaciones. Suite completa: **350 passed**; formato, lint
y whitespace pasan. No se modificaron migraciones ni hash v1. Sin commit.

Pendiente: contratos LIA/condiciones especiales, validaciones de las demás
bases, concurrencia en creación de series/versiones e interfaz M3. Las bases
y regímenes especiales todavía no soportados siguen bloqueados al confirmar.

## 2026-10-05 — M3-T1: consentimiento v1 y confirmación inicial

M3-T1 permanece **EN PROGRESO**. Se incorporaron los contratos del checklist
de consentimiento v1, el evaluador puro de aplicabilidad/completitud y el
guardado del expediente en borradores. La confirmación inicial del service
layer bloquea la serie, relee el borrador, revalida consentimiento y contexto
RAT y reemplaza la versión anterior sin commits internos.

Alcance actual: consentimiento ordinario. Las demás bases y los regímenes
especiales permanecen bloqueados hasta implementar sus validaciones.
Todavía no hay endpoint M3 de confirmación; el caller debe validar permisos
y cerrar o revertir la transacción. No se modificaron migraciones ni hash v1.

Validación: **341 pruebas backend aprobadas**, formato y lint de los archivos
Python modificados, y revisión de whitespace sin errores. Incluye reemplazo
y rollback en PostgreSQL con app_user y rechazo cross-tenant con RLS.
El constructor RAT se simula en la prueba transaccional de reemplazo;
concurrencia entre sesiones y flujo API completo siguen pendientes.

El trabajo está sin commit. Continuar por concurrencia del lifecycle y por
las validaciones/contratos faltantes antes de exponer la confirmación por API.

## 2026-10-01 — M3-T1 Bases de Licitud: contexto RAT v1 canónico + snapshot documental

M3-T1 permanece **EN PROGRESO**. No debe considerarse cerrado.

Sobre la persistencia base previamente comprometida en `fde0b4f`, quedó
implementado y validado el siguiente bloque de aplicación:

- schemas Pydantic v1 para el contexto RAT canónico y el snapshot documental;
- canonización textual v1 y construcción determinista de `purpose_key`;
- serialización determinista y cálculo SHA-256 de `rat_context_hash`;
- composición tenant-aware del contexto M2→M3 para finalidad, categorías,
  titulares, fuentes, sistemas, terceros y transferencias internacionales;
- selección explícita de categorías y titulares para la finalidad evaluada;
- derivación estructurada de regímenes especiales, sin inferencias desde texto
  libre, nombres u otros campos fuera del alcance definido;
- objeto canónico de 11 bloques, manteniendo `systems = []` en hash v1;
- snapshot documental v1 con valores factuales de M2 y sin UUIDs operacionales,
  timestamps ni campos de auditoría;
- conservación documental de sistemas y de metadatos de trazabilidad de
  terceros y transferencias que no participan en el hash;
- resolución documental de `recipient_name` desde `Vendor.name` cuando la
  transferencia no contiene nombre directo y sí referencia a un Vendor del
  mismo tenant;
- ordenación documental determinista sin canonizar los valores factuales y sin
  deduplicar filas;
- composición conjunta mediante `RatContextBundleV1`, de modo que objeto
  canónico y snapshot se construyen desde los mismos objetos M2 cargados en una
  misma composición lógica. Esto no implica aislamiento de snapshot de base de
  datos bajo PostgreSQL `READ COMMITTED`.

El contrato y las decisiones anteriores quedaron documentados en
`modulo3-licitud-diseno.md`, incluida la definición del objeto canónico,
serialización/hash y snapshot documental v1.

Validación del checkpoint:

- `test_schemas_licitud.py` + `test_services_licitud.py`: **70 passed**;
- suite completa backend: **247 passed**;
- Black: **PASS**;
- Ruff: **PASS**;
- `git diff --check`: sin errores de whitespace.

La persistencia estructural, migración, modelos ORM, integridad tenant-aware y
RLS continúan respaldados por el checkpoint `fde0b4f`. El `alembic check`
global mantiene drift histórico preexistente ajeno a M3; no debe declararse
como limpio.

Pendiente para continuar M3-T1:

1. integrar contexto canónico, hash y snapshot documental con el guardado
   transaccional de evaluaciones;
2. implementar asignación segura de `next_version` bajo concurrencia y resolver
   la creación/obtención concurrente de series sin hacer `commit` o `rollback`
   dentro del service layer;
3. implementar ciclo de borrador, confirmación, reemplazo y revalidación del
   contexto RAT cuando corresponda;
4. completar validaciones programáticas específicas por base jurídica;
5. definir e implementar los contratos de consentimiento, LIA y condiciones
   especiales;
6. ampliar pruebas de persistencia, concurrencia, lifecycle y reglas jurídicas
   antes de cerrar M3-T1.

**Punto de reanudación:** contexto RAT v1 canónico y snapshot documental
implementados y validados; continuar por integración transaccional con la
persistencia ya existente, sin modificar el contrato de hash v1 salvo decisión
de diseño explícita.

No actualizar todavía `modules-roadmap.md` ni declarar M3-T1 como DONE.

## 2026-09-23 — M3-T1 Bases de Licitud: checkpoint de diseño canónico RAT v1

M3-T1 permanece **EN PROGRESO**. No debe considerarse cerrado.

La persistencia base del módulo quedó previamente implementada y comprometida
en `fde0b4f` (`feat(m3): add legal basis assessment persistence and RLS`),
incluyendo migración, modelos ORM, integridad tenant-aware, RLS y tests.

En la jornada actual se avanzó en el contrato de aplicación y quedó definido
en `modulo3-licitud-diseno.md` el contexto RAT canónico v1 utilizado por M3:

- `purpose_key` derivado mediante canonización textual v1 y SHA-256;
- canonización textual NFC, trim, colapso de whitespace Unicode y `casefold()`;
- tratamiento determinista de textos opcionales vacíos como `null`;
- separación explícita entre `rat_context_snapshot` documental y el objeto
  canónico utilizado para `rat_context_hash`;
- estructura canónica de 11 bloques: finalidad, rol de la organización,
  categorías de datos, titulares, fuentes, conservación, decisiones
  automatizadas, sistemas, terceros, transferencias internacionales y
  regímenes especiales;
- `systems` vacío en el objeto canónico v1, sin inferencias desde nombres,
  proveedores o texto libre;
- `special_regimes` derivado exclusivamente de indicadores estructurados del
  alcance seleccionado;
- serialización JSON determinista con claves ordenadas, separadores compactos,
  Unicode sin escape ASCII, UTF-8 y SHA-256 sobre los bytes exactos;
- claves de ordenación deterministas por bloque y tratamiento explícito de
  textos opcionales nulos;
- preservación de multiplicidad: la canonización no deduplica elementos.

`git diff --check -- ../docs/project/modulo3-licitud-diseno.md` finalizó sin
salida.

El trabajo de aplicación todavía no comprometido incluye schemas del contexto
RAT v1, canonización y hash, carga batch tenant-aware de Vendor y proyección
de terceros, resolución de finalidad por `purpose_key`, y selección canónica
de categorías y titulares con rechazo de duplicidad, inexistencia y ambigüedad.
La línea base de schemas y servicios se reprodujo: **39 passed in 0.17s**.

Continuación de integración M2→M3:

- proyección de `TreatmentDataSource` y `InternationalTransfer` al contrato
  canónico existente, preservando multiplicidad y excluyendo UUID/auditoría
  y metadatos administrativos;
- rechazo HTTP 400 de transferencias con país de destino vacío;
- `build_rat_context_from_m2_v1` compone los 11 bloques mediante las lecturas
  tenant-aware de M2 y los resolutores ya validados;
- categorías y titulares se limitan al alcance elegido; fuentes, terceros y
  transferencias provienen de la actividad completa porque M2 no dispone de
  selección por finalidad para esos bloques;
- no hay escritura de M2, persistencia del snapshot ni confirmación en este
  constructor; los errores de lectura se propagan;
- pruebas de equivalencia semántica, cambios por cada campo, multiplicidad,
  ausencia de bloques opcionales y filtros por tenant/tratamiento en las
  consultas reales del servicio M2 con sesión simulada. Estas últimas no
  sustituyen las pruebas RLS contra PostgreSQL.

Validación de esta continuación: **79 passed in 0.58s** en schemas y
servicios M2/M3 (`test_schemas_licitud.py`, `test_services_licitud.py`,
`test_schemas_rat.py`, `test_services_rat.py`), incluidos los 39 tests M3
previos y 25 casos nuevos. Ruff y Black pasan en los dos archivos Python
modificados. No se ejecutó la suite completa ni las pruebas RLS en esta
continuación; no se modificaron migraciones ni contratos Pydantic.

Pendiente para continuar M3-T1:

1. definir e implementar la composición exacta del snapshot documental;
2. integrar contexto/hash y snapshot en el guardado de borradores y la
   confirmación transaccional con revalidación del RAT;
3. continuar con validaciones por base jurídica, consentimiento, LIA,
   condiciones especiales y service layer;
4. ejecutar suite completa y pruebas RLS antes de cualquier cierre.

**Punto de reanudación:** constructor de contexto M2→M3 implementado;
continuar por snapshot documental y persistencia sin modificar el hash v1.

No actualizar todavía `modules-roadmap.md` ni declarar M3-T1 como DONE.

## M2-T3.8 — infraestructura E2E autenticada del RAT

Playwright/Chromium incorporado al frontend con login real de Supabase, fixture
E2E existente y limpieza de las actividades creadas por cada prueba. Se verifica
acceso sin sesión, preparación completa, rechazo server-side de activación
incompleta, activación, invalidación por requisito pendiente, retorno a
preparación, archivo, reactivación y persistencia en detalle/listado.

Validación en `feature/m2-t3-8-rat-finalization`:

- ejecución inicial corregida: **2 passed**;
- dos repeticiones consecutivas: **4 passed**, incluida limpieza API (204/404);
- type-check, lint, Prettier y `git diff --check`: **PASS**;
- backend `/health`: base de datos disponible.

Sesión solo en memoria, sin archivos de autenticación; capturas, trazas y vídeo
desactivados. Los escenarios afirmativos de relaciones y otros roles no forman
parte de esta suite mínima. No se modifican backend, migraciones ni comportamiento
de la aplicación. El seed existente se conserva sin cambios.

Preparación y límites: [E2E del frontend](frontend-e2e.md).

## 2026-09-16 — M2-T3.2: creación/edición de información general RAT

Se completó M2-T3.2 del Módulo 2 — creación y edición de la información general
de una actividad de tratamiento.

Implementado:

- formulario reutilizable de información general;
- creación de actividades mediante `POST /rat/treatments`;
- carga de detalle mediante `GET /rat/treatments/{treatment_id}`;
- edición mediante `PATCH /rat/treatments/{treatment_id}`;
- campos de nombre, descripción, área de negocio, rol de la organización,
  descripción del flujo de datos, fechas, regla de conservación, método de
  eliminación y decisiones automatizadas;
- navegación desde `/dashboard/rat/nuevo` hacia la ficha creada;
- reutilización de `/dashboard/rat/[treatmentId]` para edición;
- manejo de errores de API y estados HTTP 402/403;
- barra general de preparación basada en los 10 requisitos reales de activación;
- estado visual `borrador` presentado al usuario como `Registro en preparación`,
  sin modificar el estado interno del backend;
- leyenda explícita indicando que el avance mide preparación del registro para
  activación y no porcentaje de cumplimiento legal.

Validación funcional:

- creación de actividad: PASS;
- carga del detalle creado: PASS;
- edición y guardado de cambios: PASS;
- reflejo de cambios en el listado RAT: PASS;
- estado `Registro en preparación`: PASS;
- barra de avance calculada correctamente: 3 de 10 requisitos en la actividad
  de prueba;
- `npm run type-check`: PASS;
- `npm run build`: PASS.

La actividad permanece en estado interno `borrador` mientras no cumpla los
requisitos mínimos de activación. Las declaraciones de sistemas, proveedores y
transferencias internacionales deben estar resueltas en `si` o `no`; el valor
`pendiente` no satisface la validación de activación.

**Siguiente paso: M2-T3.3 — finalidades, categorías de datos, titulares y fuentes.**

## 2026-09-16 — M2-T3.1: listado RAT y navegación frontend

Se completó M2-T3.1 del Módulo 2 — frontend del Inventario / RAT.

Implementado:

- nueva ruta `/dashboard/rat`;
- listado de actividades de tratamiento consumiendo `GET /rat/treatments`;
- selector de organización reutilizando el patrón del autodiagnóstico;
- estados loading, empty y error;
- UX específica para HTTP 402 (suscripción) y 403 (sin acceso);
- CTA `Nueva actividad`;
- navegación hacia `/dashboard/rat/nuevo`;
- navegación hacia `/dashboard/rat/[treatmentId]`;
- tarjeta Inventario (RAT) habilitada en el dashboard;
- cliente API extendido con tipos RAT y `ApiError` con status HTTP.

Validación frontend:

- `npm run type-check`: PASS;
- `npm run build`: PASS;
- rutas `/dashboard/rat`, `/dashboard/rat/nuevo` y
  `/dashboard/rat/[treatmentId]` incluidas en el build;
- warning no bloqueante: Node.js 20 está deprecado por la versión actual de
  `@supabase/supabase-js`; actualizar a Node 22+ queda como mantenimiento técnico.

M2-T3.1 y M2-T3.2 dejan operativo el flujo de listado, creación, consulta y
edición de la información general de las actividades de tratamiento.

**Siguiente paso: M2-T3.3 — finalidades, categorías de datos, titulares y fuentes.**

## 2026-09-16 — M2-T3.0: declaraciones y activación del RAT

Se implementó el ajuste mínimo de backend previo a la interfaz M2-T3.1.
`Treatment` guarda ahora tres declaraciones explícitas: uso de sistemas,
participación de terceros/proveedores y transferencias internacionales. Cada una
acepta `si`, `no` o `pendiente`; `null` significa que todavía no fue declarada.
La migración append-only `0011_treatment_declarations_activation.py` agrega las
columnas y restricciones de dominio sin inferir valores desde relaciones o desde
los campos legacy.

La transición a `activo`, tanto desde `borrador` como desde `archivado`, exige
nombre y rol de la organización, al menos una finalidad, categoría de datos,
categoría de titulares y fuente de datos, regla de conservación y las tres
declaraciones. Una declaración `pendiente` registra que la organización revisó el punto pero aún
no lo ha resuelto, y por lo tanto no satisface la activación. Solo `si` o `no`
cumplen ese requisito. Las otras transiciones permitidas son
`activo → borrador`, `activo → archivado` y `borrador → archivado`. El service
rechaza las demás con HTTP 400; los valores fuera de dominio se rechazan en el
contrato HTTP y mediante restricciones de base de datos.

Validación local: tests específicos RAT, 166 tests backend, Ruff y Black PASS;
Alembic upgrade, downgrade y re-upgrade PASS. Módulo 1 freemium y benchmark no
se modificaron. M2-T3.1 y M2-T3.2 quedaron completados; siguiente paso: M2-T3.3, finalidades, categorías de datos, titulares y fuentes.

## 2026-09-15 — M2-T2 cerrado: servicio/API del RAT

Se completó M2-T2 del Módulo 2 — Inventario / RAT.

El backend del RAT dispone ahora de contratos Pydantic normalizados, service
layer, API REST, permisos y gate server-side de suscripción para módulos M2+.

Implementado:

- `require_active_subscription`: `active` y `grace` permiten acceso;
  `suspended` y `cancelled` bloquean con HTTP 402;
- validación previa de acceso al tenant para evitar consultar suscripciones de
  organizaciones ajenas;
- schemas RAT separados en `app/schemas/rat.py`;
- service layer tenant-aware en `app/services/rat.py`;
- router `/rat` con 22 operaciones HTTP;
- lectura con `view_content` y escritura con `edit_content`;
- CRUD de Treatment, System y Vendor;
- finalidades, categorías de datos, titulares y fuentes normalizadas;
- relaciones Treatment-System y Treatment-Vendor;
- transferencias internacionales;
- detalle agregado del tratamiento;
- tests HTTP ejecutados contra `app_user` con RLS activo.

Validación:

- gate de suscripción: **6 passed**;
- schemas RAT: **9 passed**;
- services RAT: **5 passed**;
- API RAT end-to-end: **6 passed**;
- M2-T2 específico: **26 passed**;
- suite backend completa: **162 passed**;
- Ruff: **PASS**;
- Black: **PASS**.

**M2-T0: DONE. M2-T1: DONE. M2-T2: DONE.**

M2 dispone de backend funcional, pero aún no de interfaz para el usuario.
**Siguiente paso: M2-T3 — frontend del RAT e integración funcional end-to-end.**

## 2026-09-15 — M2-T1 cerrado: persistencia normalizada del RAT

Se completó M2-T1 del Módulo 2 — Inventario / RAT.

Resultado: **PASS / DONE**.

Implementación:

- migración `0010_modulo2_rat_persistencia.py`;
- ampliación de `Treatment`, `System` y `Vendor` manteniendo compatibilidad
  transitoria con el scaffolding;
- nuevas entidades `treatment_purposes`, `treatment_data_categories`,
  `treatment_data_subjects`, `treatment_data_sources`, `treatment_systems`,
  `treatment_vendors` e `international_transfers`;
- FK compuestas con `organization_id` para impedir relaciones cross-tenant;
- RLS en todas las tablas nuevas con el patrón `auth_org_ids()`;
- coherencia tenant-aware agregada al vínculo `LegalBase → Treatment`;
- tests específicos en `tests/test_rls_isolation_rat.py`.

Validación:

- Alembic upgrade: PASS;
- downgrade a `d2e3f4a5b6c7`: PASS;
- re-upgrade a `e3f4a5b6c7d8`: PASS;
- tests específicos RAT: **7 passed**;
- suite backend completa: **136 passed**;
- Ruff, Black y `git diff --check`: PASS.

M2 sigue sin ser funcional de extremo a extremo: M2-T1 cubre persistencia.
M2-T2 quedó cerrado con service layer, API RAT, contratos Pydantic,
permisos y gate server-side de suscripción para M2+.
El siguiente paso es **M2-T3 — frontend del RAT e integración funcional end-to-end**.

# Estado actual del proyecto

## Checkpoint — cierre conceptual M2-T0 (2026-09-15)

**M2-T0 — Descubrimiento y diseño conceptual del Inventario / RAT: DONE.**

El [diseño del RAT](modulo2-rat-diseno.md) registra el cierre aprobado, alcance,
matriz canónica resumida, decisiones, frontera M2/M3/M5 y modelo conceptual.
`Treatment` representa una actividad; el objetivo incorpora catálogos, relaciones
N:M con sistemas/terceros, encargos y transferencias internacionales explícitas.
M3 determina, justifica y aprueba la base de legitimidad; M5 concentra el expediente
probatorio. El documento identifica el alcance del extracto de conversación disponible.

Se verificaron `CLAUDE.md` y `docs/backlog.md`: ambos reconocen el MVP del Módulo 1
completado. Los riesgos documentales 1 y 2 quedan resueltos en
[riesgos y asuntos abiertos](risks-open-items.md); los demás se conservan.

**Siguiente paso vigente: M2-T3 — frontend del RAT e integración funcional end-to-end.**
migraciones**, conforme al [roadmap](modules-roadmap.md). Sustituye la selección
genérica de próxima tarea del checkpoint anterior. Módulo 2 sigue sin implementar
funcionalmente; este cierre no modifica código, API, UI ni migraciones.

Base documental de trabajo: `origin/main` actualizado mediante fetch, commit
`146428e`; rama `feature/m2-t0-cierre-conceptual`. Los checkpoints siguientes
conservan su contexto histórico.

## Checkpoint operativo — cierre de jornada 2026-09-14

### Estado Git

- Rama vigente: `main`.
- `main` sincronizado con `origin/main`.
- Working tree limpio al cierre de la jornada.
- Checkpoint Git previo a este registro: `b665035` — `benchmark: conserva configuraciones Ornith F1.29A`.
- Commit previo de documentación operativa: `a52c853` — `docs: agrega runbook operativo de Qwen3.6 local`.

### Benchmark y modelo local

La exploración de modelos locales queda cerrada por ahora:

- F1.29A — Ornith-1.5-9B Q5_K_M: **NO PROMOTE**.
- F1.29B — Qwen3.5-9B Q5_K_M: **Gate 1 PASS / Gate 2 FAIL / STOP**.
- Qwen3.6-35B-A3B IQ4_XS queda ratificado como **modelo local principal de CumpleIA**.

No reabrir selección de modelos salvo que aparezca un candidato claramente superior, cambie el hardware/runtime o exista una limitación funcional concreta de Qwen3.6.

### Qwen3.6 — operación local

Se automatizó la operación diaria mediante:

`cumpleia-qwen`

Comandos principales:

- `cumpleia-qwen status` — revisar estado del servidor, bridge y GPU.
- `cumpleia-qwen start` — iniciar Qwen3.6 y el bridge local.
- `cumpleia-qwen stop` — detener el entorno y liberar recursos.
- `cumpleia-qwen restart` — reinicio completo.
- `cumpleia-qwen log` — seguir el log de `llama-server`.

Configuración operativa:

- modelo: Qwen3.6-35B-A3B IQ4_XS;
- contexto: 65536;
- `-ngl 99`;
- `-ncmoe 32`;
- llama-server: `127.0.0.1:8080`;
- endpoint operativo: `http://llm-local.cumpleia:18080`;
- bridge: `socat`;
- template Claude Code compatible: `qwen36-claude-code.jinja`.

El arranque observado del modelo en el OMEN fue aproximadamente 3 min 49 s.

La guía completa está en:

[`qwen36-operacion-local.md`](qwen36-operacion-local.md)

### Validación end-to-end

Se validó exitosamente el flujo real:

`Claude Code → llm-local.cumpleia:18080 → socat → llama-server → Qwen3.6 → Read tool → resultado`

La prueba utilizó un archivo con UUID aleatorio no incluido en el prompt y produjo:

- tool-use real;
- dos turnos;
- lectura correcta;
- respuesta final exacta.

Por tanto, el entorno local está operativo para desarrollo cotidiano con Claude Code.

### Próxima sesión

El benchmark deja de ser el foco principal. La próxima sesión debe volver al **desarrollo funcional de CumpleIA**.

Antes de comenzar:

1. Entrar a `~/projects/CumpleIA`.
2. Ejecutar `git status -sb`.
3. Ejecutar `cumpleia-qwen status`.
4. Si Qwen está detenido, ejecutar `cumpleia-qwen start`.
5. Confirmar:
   - `llama-server : OK`;
   - `SRT bridge : OK`.
6. Revisar conjuntamente:
   - `docs/project/status.md`;
   - `docs/project/modules-roadmap.md`;
   - `docs/project/risks-open-items.md`.
7. Seleccionar la siguiente fase/tarea funcional concreta de CumpleIA.
8. Usar Qwen3.6 para desarrollo cotidiano y Claude/DeepSeek cloud como segunda revisión en tareas críticas.

**Próximo foco vigente:** retomar el roadmap funcional del producto, no continuar exploración de modelos.

---


## Benchmark — cierre F1.29A y F1.29B (2026-09-14)

[F1.29A](../benchmark/F1.29A_Cierre_Ornith_1.5_9B_2026-09-14.md) cierra
Ornith-1.5-9B Q5_K_M como **NO PROMOTE**: r1 INVALID por contexto/Docker,
r2 FAIL funcional con overflow 64K (562.85 s) y siete errores TypeScript,
r3 TIMEOUT 128K (1810.79 s), incompleta y con errores persistentes.
[F1.29B](../benchmark/F1.29B_Cierre_Qwen3.5_9B_Q5_K_M_2026-09-14.md) cierra
Qwen3.5-9B Q5_K_M con **Gate 1 PASS / Gate 2 FAIL / STOP**, sin mini-agentic,
performance ni RAT: corregir HTTP 500 del template no logró un Read real.

Se ratifica **Qwen3.6-35B-A3B IQ4_XS**, seleccionado en
[F1.28](../benchmark/F1.28_Cierre_seleccion_modelos_locales_2026-09-11.md),
como principal local, preservando F1.25-B FAIL y la evidencia histórica.
El [estado del benchmark](../benchmark/status.md) consolida la decisión vigente.
Este cierre es documental; no modifica capacidad del producto.

## Benchmark — cierre F1.27 (2026-09-11)

El [cierre F1.27](../benchmark/F1.27_Cierre_DeepSeek_Coder_V2_Lite_2026-09-11.md)
registra DeepSeek-Coder-V2-Lite-Instruct Q4_K_M con `-ngl 20` canónico tras
calibrar el cliff de VRAM. **Performance PASS**: pp16384 936.06 ± 70.01 y
tg256 56.87 ± 10.13 tok/s; transporte directo, SRT y Claude Code básico PASS.
**Agentic tool compatibility FAIL con el stack actual**: mini-agentic sin
ediciones, 2 FAIL + 1 ERROR; intento textual de tool call sin ejecución real
y contenido inventado. Aunque hay tokens de herramientas, llama.cpp
`5202104b5 (322)` reporta `tool_mode: NONE` y `supports_tools: false`.

**RAT completa: no procede; no ejecutar. DeepSeek no seleccionado. Se mantiene
Qwen3.6-35B-A3B IQ4_XS como candidato local principal**, con las reservas de F1.25.
F1.27 queda cerrada sin ejecuciones pendientes. La reevaluación futura requiere
build/template/parser compatible con tool-calling de DeepSeek y evidencia nueva.
El [estado del benchmark](../benchmark/status.md) concentra el estado vigente;
este cierre es exclusivamente documental.

## Benchmark — cierre F1.26 (2026-09-11)

El [cierre F1.26](../benchmark/F1.26_Cierre_Qwen3_Coder_recalibrado_RAT_2026-09-11.md)
registra Qwen3-Coder-30B-A3B-Instruct Q4_K_M con `-ncmoe 32`, pruebas
sintéticas y transporte funcional, y mini-agentic PASS fuerte (~5m43s).
La RAT conserva TIMEOUT (1814.351633 s; límite 1800 s) y FAIL funcional real:
dos errores de type-check, fallback ausente incorrecto, selector reutilizable
y tests frontend incompletos, además del falso negativo nominal del verifier.

**Operational viability FAIL; no seleccionado. Qwen3.6-35B-A3B IQ4_XS sigue
como candidato local principal**, con las reservas documentadas en F1.25.
F1.26 está cerrada sin nuevas ejecuciones pendientes; el estado vigente se
consolida en [benchmark/status.md](../benchmark/status.md). Este cierre sólo
actualiza documentación y conserva los resultados históricos.

## Benchmark — cierre F1.25 (2026-09-10)

El estado vigente del benchmark está en [benchmark/status.md](../benchmark/status.md).
El [cierre F1.25](../benchmark/F1.25_Cierre_LLM_local_Claude_Code_RAT_2026-09-10.md)
confirma viabilidad de Qwen3.6-35B-A3B IQ4_XS en el OMEN con Claude Code,
con revisión de integración. Conserva A como calibración (16K insuficiente y
Docker apagado) y B como FAIL formal pese a exit 0 y checks generales PASS.
Incluye los defectos reales, la validación posterior y la trazabilidad trusted.
F1.24H conserva su hallazgo válido: 5.23 tok/s se obtuvo con MoE subóptimo
y no representa el límite del hardware/modelo.

No quedan ejecuciones pendientes para cerrar F1.25. Una futura calibración del
verifier debe tener evidencia separada. Este avance documental no modifica
capacidad del producto; los apartados anteriores del benchmark conservados
más abajo describen su secuencia histórica, no el próximo paso vigente.

## Snapshot Git observado

| Elemento | Valor observado |
|---|---|
| Repositorio de trabajo | `P_CumpleIA` |
| Rama checkout | `fix/modulo1-tarea6-backlog-y-tests-onupdate` |
| HEAD | `fcf5315` |
| `main` local | `4cedff1` |
| `origin/main` en el snapshot | `4cedff1` |
| Archivos trackeados | 142 |
| Migraciones Alembic | 9 |
| Archivos de tests backend | 16 |
| Python trackeado | 64 archivos |
| TSX trackeado | 20 archivos |
| TS trackeado | 7 archivos |

La rama actual contiene tres archivos modificados respecto de `main`: dos archivos de tests y `docs/backlog.md`.

## Inconsistencia a verificar en GitHub

El documento fechado **10-08-2026** afirma que el PR #20 quedó mergeado a `main`. Sin embargo, los refs Git incluidos en el ZIP muestran:

- `main` / `origin/main`: `4cedff1` - PR #19.
- rama `fix/modulo1-tarea6-backlog-y-tests-onupdate`: `fcf5315`.

Esto puede significar que el PR #20 fue mergeado después del último `fetch`, o que el documento anticipó el merge. No debe resolverse por memoria: al retomar, hacer `git fetch` y verificar el estado real remoto.

## Estado funcional por fases

### Fase 0 - Cimientos

**Completada según código y notas históricas.** Incluye:

- monorepo frontend/backend;
- autenticación con Supabase;
- aprovisionamiento JIT de perfiles;
- organizaciones y membresías;
- aislamiento multi-tenant con PostgreSQL RLS;
- rol runtime `app_user` sin `BYPASSRLS`;
- CI backend/frontend;
- RAG con pgvector;
- ingesta de fuentes legales;
- abstracción de proveedor LLM y embeddings.

### Fase 1 - Módulo 1 Autodiagnóstico

**Construido en el código del snapshot.** Incluye:

- catálogo versionado del cuestionario;
- 10 secciones y 50 preguntas según el seed vigente;
- panel superadmin para pesos y riesgo por pregunta;
- scoring determinista;
- hallazgos por riesgo;
- API de diagnóstico;
- narrativa de informe con IA y guardarraíles;
- RAG limitado a Ley 21.719 + guía CCS para el informe;
- exportación HTML;
- wizard frontend;
- dashboard de puntajes y hallazgos;
- generación/regeneración del informe;
- descarga del informe HTML;
- edición de datos de organización.

## Verificación de tests

No se ejecutó la suite completa durante esta revisión porque el entorno de análisis no tenía instalada la dependencia `pgvector`; `compileall` sí pasó para `app`, `scripts` y `tests`.

La nota del 10-08-2026 reporta **129/129 tests** como criterio esperado. El árbol fuente contiene 123 funciones de test directas; la diferencia puede corresponder a parametrizaciones. Antes de desarrollar, debe ejecutarse la suite real en el entorno del proyecto.

## Estado de la base de conocimiento RAG

La nota del 30-07-2026 reporta 198 chunks con embedding:

- `guia_ccs`: 76
- `ley_19628`: 31
- `ley_21719`: 91

Ese dato es **histórico**, no una consulta al Postgres actual. Debe verificarse en la base al retomar si es importante para la siguiente tarea.

## Checkpoint de entorno local - 31-08-2026

Se reconstruyó y validó el entorno local de desarrollo de CumpleIA en el nuevo equipo HP OMEN, utilizando WSL2 con Ubuntu 24.04 y Docker Desktop con integración WSL.

Estado verificado:

- repositorio en rama `main`, sincronizado con `origin/main` y working tree limpio antes de registrar este checkpoint;
- PostgreSQL 16 + pgvector operativo mediante Docker;
- migraciones Alembic aplicadas correctamente hasta `d2e3f4a5b6c7`;
- rol runtime `app_user` operativo, sin privilegios `SUPERUSER` ni `BYPASSRLS`;
- autenticación de `app_user` contra PostgreSQL validada desde el entorno Python local;
- políticas RLS verificadas en las tablas multi-tenant;
- seed del Módulo 1 ejecutado correctamente:
  - 8 obligaciones;
  - 10 secciones;
  - 50 preguntas;
  - configuración versión 1 activa;
- backend levantado correctamente y endpoint `/health` con estado `ok`;
- suite completa de backend ejecutada en el entorno local:
  - **129 tests collected**;
  - **129 passed**;
  - **0 failed**;
  - tiempo observado: **10.75 s**.

Este checkpoint reemplaza, para efectos del entorno local actual, la observación anterior de este documento que indicaba que la suite completa no había podido ejecutarse.

**Estado:** baseline local estable y validado para continuar el desarrollo y las pruebas.

**F1.16 — Sandbox Runtime:** completada y validada con resultado **PASS**.

La política SRT pre-final quedó documentada en:

`docs/benchmark/F1.16_SRT_validacion_2026-08-31.md`

La validación confirmó, entre otros controles, aislamiento de red, bloqueo de localhost y sockets Unix, protección de rutas sensibles y de `.git/config`, ejecución de Claude Code dentro de SRT y aislamiento de su configuración runtime.

**Próximo paso:** continuar con la etapa siguiente del Benchmark RAT posterior a F1.16.

**F1.17 — Managed Settings de Claude Code:** completada y validada con resultado **PASS**.

La política administrada quedó documentada en:

`docs/benchmark/F1.17_Managed_Settings_validacion_2026-08-31.md`

La configuración versionada utilizada por el benchmark se encuentra en:

`docs/benchmark/runner/managed-settings.json`

SHA-256 de referencia:

`f51e229df07d539fc1367654110ba028c64261f577e7477dae115049b66f2a0f`

La validación confirmó carga efectiva como `Enterprise managed settings (file)`, modo `dontAsk`, bloqueo de WebFetch y WebSearch, neutralización de bypass de permisos y bloqueo de sideload de MCP, custom agents y plugins.

**Próximo paso:** continuar con **F1.18 — transporte y backend de modelo**, revisando el diseño original del benchmark para incorporar de forma controlada tanto modelos remotos como una eventual LLM local en el HP OMEN.

**F1.18A — Contrato común de transporte:** implementada documentalmente; la validación de backends permanece pendiente.

El contrato neutral para candidatos cloud y local quedó documentado en:

`docs/benchmark/F1.18A_Contrato_comun_transporte_2026-09-01.md`

Sus archivos de configuración de referencia son:

- `docs/benchmark/runner/transport-contract.schema.json`;
- `docs/benchmark/runner/candidate-transport.example.json`.

El contrato fija nombre lógico, clase de backend, proveedor, endpoint, model ID, referencia de credencial y timeout. Las credenciales no se versionan: solo se declara el nombre de su variable de entorno, o `null` cuando el backend no requiere autenticación.

Python **3.12.3** permanece como baseline común. F1.18A no instala Ollama/Qwen, no selecciona modelos definitivos y no modifica la política SRT, la allowlist de red ni los managed settings de F1.17.

**Próximo paso:** continuar con **F1.18B — validación de transporte cloud** y posteriormente F1.18C para el transporte local controlado.

**F1.18B — Transporte cloud Anthropic:** completada y validada con resultado **PASS**.

La validación quedó documentada en:

`docs/benchmark/F1.18B_Transporte_cloud_Anthropic_validacion_2026-09-01.md`

Se confirmó una inferencia real de Claude Code hacia Anthropic dentro de SRT, manteniendo accesibles únicamente los dominios Anthropic previamente autorizados. El acceso a Internet general permaneció bloqueado mediante allowlist.

No fue necesario modificar la política SRT ni Managed Settings y no se incorporaron componentes de transporte local.

**Próximo paso:** validar el siguiente backend cloud del Benchmark RAT, verificando previamente endpoint, model ID, autenticación y allowlist mínima. La arquitectura de transporte local se abordará posteriormente como una etapa separada.
**F1.18C — Transporte cloud DeepSeek:** completada y validada con resultado **PASS**.

La validación quedó documentada en:

`docs/benchmark/F1.18C_Transporte_cloud_DeepSeek_validacion_2026-09-01.md`

Se validó DeepSeek como segundo backend cloud mediante tres niveles independientes: API nativa, interfaz Anthropic-compatible mediante SDK y ejecución real de Claude Code dentro de SRT utilizando DeepSeek como backend.

La política SRT fue ampliada exclusivamente con `api.deepseek.com`. Internet general permaneció bloqueado y no se habilitaron Unix sockets ni local binding.
Durante la ejecución con Claude Code 2.1.252 se observaron advertencias `unrecognized_model` asociadas a los identificadores DeepSeek utilizados por llamadas internas de Claude Code. Estas advertencias quedaron documentadas como una limitación de compatibilidad a vigilar, pero no impidieron completar correctamente la inferencia solicitada.

Las credenciales permanecen fuera del repositorio y al finalizar las pruebas no quedaron variables de autenticación persistentes en el entorno.

**Próximo paso:** definir y validar la arquitectura de transporte para un backend LLM local antes de instalar Ollama u otro runtime o descargar un modelo. El diseño deberá permitir la comunicación controlada desde SRT sin habilitar localhost, local binding o Unix sockets de forma general.
### F1.18D-A — Arquitectura de transporte local seguro

- Estado: PASS arquitectónico.
- Se descartó el diseño basado en Unix Domain Socket selectivo bajo SRT/Linux.
- No se habilitó `allowAllUnixSockets`.
- Se validó transporte local mediante hostname dedicado y proxy/allowlist SRT.
- `llm-local.cumpleia` autorizado alcanza un servicio loopback local.
- Acceso directo a `127.0.0.1` desde SRT continúa bloqueado.
- Un hostname alternativo no autorizado hacia el mismo servicio devuelve HTTP 403.
- `allowUnixSockets` permanece vacío.
- `allowLocalBinding` permanece en false.
- No se instalaron todavía llama.cpp, Ollama ni modelos locales.
- Próximo paso: validar el transporte con un runtime LLM real y posteriormente F1.18D-B para Claude Code.
### F1.18D-A2 — Validación del transporte con runtime LLM real

- Estado: **PASS**.
- Se instaló CUDA Toolkit 13.1 dentro de WSL, sin instalar drivers NVIDIA Linux.
- Se compiló `llama.cpp` tag `b10516`, commit `b95502b`, con `GGML_CUDA=ON` y arquitectura CUDA `120`.
- Se validó `llama-server` utilizando la NVIDIA GeForce RTX 5060 Laptop GPU.
- Modelo de validación: `Qwen3.5-0.8B-Q4_0.gguf`.
- El modelo se almacena físicamente en `D:\CumpleIA-LLM\models` y se accede desde el runtime mediante `~/runtime/local-llm/models`.
- Se endureció el transporte asignando `llm-local.cumpleia` al loopback dedicado `127.77.18.1`.
- `llama-server` escucha exclusivamente en `127.77.18.1:18080`.
- Se confirmó inferencia real fuera de SRT con resultado `F1.18D-A2-LOCAL-OK`.
- Se confirmó inferencia real dentro de SRT con resultado `F1.18D-A2-SRT-OK`.
- El acceso directo desde SRT a `127.0.0.1:18080` permanece bloqueado (`HTTP=000`).
- `nvidia-smi` confirmó `/llama-server` como proceso CUDA y aproximadamente 829 MiB de VRAM asignada durante la validación.
- No se detectaron listeners locales wildcard en `0.0.0.0` ni `[::]`.
- Se comprobó que `allowedDomains` de SRT controla hostname pero no puerto; por ello la ausencia de listeners wildcard pasa a ser un invariante de seguridad del benchmark.
- La evidencia completa quedó registrada en `docs/benchmark/F1.18D-A2_Validacion_runtime_LLM_local_2026-09-02.md`.

### F1.18D-B — Integración Claude Code con LLM local — PASS

- Se confirmó que `llama-server` expone un endpoint Anthropic-compatible `/v1/messages`.
- La primera integración con Claude Code falló por incompatibilidad del chat template original de Qwen3.5 (`System message must be at the beginning`).
- Se resolvió utilizando `--chat-template chatml`, sin introducir proxy o adaptador adicional.
- La ventana inicial de 4096 tokens fue insuficiente para Claude Code; se amplió a `16384`.
- Claude Code ejecutado fuera de SRT devolvió correctamente `F1.18D-B-CLAUDE-LOCAL-OK`.
- Dentro de SRT fue necesario redirigir `TMPDIR` a `/home/cumplebench/runtime/tmp`, evitando habilitar escritura general en `/tmp`.
- Claude Code ejecutado dentro de SRT devolvió correctamente `F1.18D-B-SRT-LOCAL-OK`.
- Se confirmó nuevamente que el acceso directo desde SRT a `127.0.0.1:18080` permanece bloqueado (`HTTP=000`).
- El identificador lógico `local` continúa generando el aviso no fatal `unrecognized_model`; para esta validación se utilizó temporalmente `CLAUDE_CODE_DISABLE_UNKNOWN_MODEL_WINDOW_ENFORCEMENT=1`.
- El modelo `Qwen3.5-0.8B-Q4_0.gguf` se mantiene como modelo de validación de transporte, no como candidato definitivo para generación de código.
- La evidencia completa quedó registrada en `docs/benchmark/F1.18D-B_Integracion_Claude_Code_LLM_local_2026-09-02.md`.

**Próximo paso:** iniciar **F1.19 — harness reproducible y confiable**, encargado de preparar/resetear el workspace y ejecutar fuera del sandbox del agente las verificaciones de confianza del benchmark.

### F1.19B — Workspace reproducible y aislamiento — PASS

- El workspace se materializa como clon Git independiente, sin hardlinks,
  alternates ni remotes, en detached HEAD del baseline exacto.
- La política SRT por corrida permite escritura solo en el workspace y runtime
  correspondientes; repositorio canónico y evidencia trusted quedan fuera.
- El preflight rechaza colisiones de workspace/runtime/evidencia y opera
  fail-closed.
- F1.19C reutilizó el mecanismo en una corrida integral y la regresión pasó.

### F1.19C — Reset de estado y verifier trusted `rat-default` — PASS

- PostgreSQL `pgvector/pg16` efímero sobre la red Docker internal
  `cumpleia-benchmark-net`.
- Runner mínimo con Python 3.12.3, filesystem read-only, sin Docker socket y
  workspace candidato montado read-only durante Alembic.
- Loader trusted del fixture Módulo 1 protegido por SHA-256, con IDs
  deterministas, 8 obligaciones, 10 secciones, 50 preguntas, v1 activa, 10
  pesos que suman 100 y 50 riesgos válidos.
- Tenants A/B, memberships y diagnósticos centinela deterministas.
- Verifier trusted de contenido, configuración, privilegios y aislamiento RLS.
- Generación fail-closed de `verification.json` y `tests.log` fuera del
  workspace, modo `0600`.
- Corrida integral `f119c-validation2-20260904`: PASS en los seis grupos de
  checks; PostgreSQL efímero eliminado al finalizar.

Documentación: `docs/benchmark/F1.19C_Reset_estado_verificacion_trusted_2026-09-04.md`.

**Próximo paso:** integrar la ejecución candidata y el perfil `rat-default` en
el ciclo completo que genera `result.json` y `manifest.sha256`.

### F1.19D — Ciclo completo, resultado y manifest — PASS

- `run-config` incorpora `taskFile`; tarea efectiva y hashes quedan preservados
  en evidencia.
- Preflight estricto de run, transport, baseline, tarea, perfil, timeout,
  credencial declarada y managed settings efectivos.
- Claude Code 2.1.252 se ejecuta dentro de SRT con entorno mínimo, runtime por
  corrida, timeout de grupo de procesos y sin acceso de lectura/escritura al
  repositorio canónico ni a evidencia trusted.
- Logs concurrentes limitados a 16 MiB, con redacción de la credencial efectiva
  antes de persistir y permisos `0600`.
- Estado final derivado únicamente por el harness: `PASS`, `FAIL`, `TIMEOUT` o
  `HARNESS_ERROR`.
- `result.json` autoritativo y `manifest.sha256` ordenado sobre toda la evidencia.
- Validaciones: ciclo controlado PASS, ejecutable externo bloqueado/FAIL,
  timeout real/TIMEOUT, manifest íntegro y 8 tests unitarios PASS.

Documentación:
`docs/benchmark/F1.19D_Ciclo_completo_resultado_manifest_2026-09-04.md`.

**Próximo paso:** F1.19E — retención/limpieza segura, validación de evidencia
cerrada y procedimiento operativo para rondas comparables entre candidatos.

### F1.19E — Retención, limpieza y cierre de evidencia — PASS

- Política versionada: workspace/runtime se eliminan solo después del cierre;
  evidencia se conserva y su borrado no está soportado.
- Validador independiente de cobertura y hashes del manifest, estructura JSON,
  coherencia cruzada, estados, tiempos, baseline, tarea y política SRT.
- Snapshot de managed settings incorporado a la evidencia.
- Cierre automático `0500` para el directorio y `0400` para sus archivos.
- Cualquier inconsistencia de cierre degrada el resultado a `HARNESS_ERROR`.
- Limpieza con dry-run por defecto y `--execute` explícito; objetivos derivados
  únicamente del runId bajo las raíces efímeras conocidas.
- Validación real: TIMEOUT coherente, evidencia PASS antes y después de limpiar,
  workspace/runtime eliminados y evidencia retenida.
- Suite trusted: 11 passed.

Documentación:
`docs/benchmark/F1.19E_Retencion_limpieza_evidencia_2026-09-04.md`.

**Próximo paso:** definir y ejecutar la primera ronda benchmark real con tarea,
candidatos, baseline y presupuesto comparables.

### F1.20A — Preflight de la primera ronda — PASS técnico

- Las imágenes Python 3.12.3 y pgvector/pg16 quedaron fijadas por digest.
- Los contenedores del runner eliminan todas las capacidades y aplican
  `no-new-privileges`, límite de 128 procesos y 256 MiB de memoria.
- La integración directa `f119f-hardening-20260904` repitió los seis grupos
  trusted con PASS y sin PostgreSQL residual.
- El ciclo completo `f119f-full-hardening-20260904` produjo TIMEOUT controlado,
  checks trusted PASS, evidencia cerrada/validada y limpieza efectiva.
- Dos pruebas de regresión cubren el pinning de imágenes y los argumentos de
  seguridad; la suite trusted completa terminó con 13 passed.
- Se estableció un gate funcional: `rat-default` valida infraestructura y
  baseline, pero no puede puntuar por sí solo una tarea nueva porque una
  solución vacía también puede superarlo.

Documentación:
`docs/benchmark/F1.20A_Preflight_primera_ronda_2026-09-04.md`.

**Próximo paso:** confirmar tarea y candidatos definitivos; después construir
el task file y verifier trusted específicos antes de consumir presupuesto de
modelos.

### F1.20B — Tarea y verifier N/A por sección — PASS

- La primera tarea funcional quedó fijada en
  `docs/benchmark/runner/tasks/na-section-v1.md`.
- El contrato exige conteos API `respondidas`/`no_aplica`, representación en
  dashboard y HTML, fórmula intacta, tests y alcance acotado.
- El perfil `rat-na-section-v1` encadena los seis checks de `rat-default` con
  cuatro pruebas funcionales aisladas y una validación trusted del diff.
- El código candidato se prueba sin red, secretos ni DB, en workspace
  read-only y con los límites de seguridad del runner.
- Validación negativa: el baseline intacto fue rechazado mientras los seis
  checks de infraestructura permanecieron en PASS.
- Validación positiva: una solución dorada temporal obtuvo 4 passed y superó
  el control de alcance; luego fue eliminada.
- Suite trusted: Ruff PASS, Black PASS, 15 passed y 1 skipped contextual.

Documentación:
`docs/benchmark/F1.20B_Tarea_y_verifier_NA_por_seccion_2026-09-04.md`.

**Próximo paso:** fijar este checkpoint como baseline y decidir candidatos,
timeout y presupuesto de la primera ronda.

### F1.20D — Cierre de la primera ronda RAT — CERRADA

- Tarea: `rat-na-section-v1` sobre el baseline común
  `f7d8eb223b8adbb97d7a042a24f7c9297447e99c`.
- Claude Sonnet 5: **FAIL**, 3/4 tests, 308.498130 s; faltó la
  representación explícita requerida de ambos conteos en dashboard.
- DeepSeek V4 Pro: **PASS**, 4/4 tests, 532.326318 s.
- Qwen3-4B local: **FAIL**, 1/4 tests, 60.880742 s; implementación incompleta
  en API, exportación HTML y contrato TypeScript/dashboard.
- Las tres evidencias y sus manifests pasaron el validador independiente
  trusted sin repetir corridas ni modificar evidencia o workspaces.
- Baseline, tarea, configuración y verifier de la ronda permanecen preservados.
- Una sola tarea no permite inferir un ranking general entre modelos.

Documentación:
`docs/benchmark/F1.20D_Cierre_primera_ronda_RAT_2026-09-04.md`.

**Próximo paso:** diseñar una segunda tarea representativa y fijar su verifier
trusted antes de ejecutar nuevos candidatos.

### F1.21A — Diseño de segunda tarea funcional — PASS

- Se fijó la tarea `organization-current-v1`: implementar
  `GET /organizations/current` con selección por `X-Organization-Id`, permiso
  `view_content`, lectura permitida a `viewer` miembro y rechazo de cruce
  entre tenants.
- El baseline actual no expone esa ruta, por lo que la validación negativa no
  dependerá de introducir una vulnerabilidad artificial.
- Aún no se ejecutaron candidatos ni se eligió/descargó un modelo local nuevo.
- F1.21B completó el perfil trusted y validó baseline negativo y solución
  dorada temporal.

Documentación:
`docs/benchmark/F1.21A_Diseno_segunda_tarea_organizacion_actual_2026-09-04.md`.

### F1.21B — Verifier trusted de organización actual — PASS

- Perfil `rat-organization-current-v1` encadenado a `rat-default`.
- Contenedor sin red, credenciales ni acceso de escritura al workspace.
- Contrato: 4/4 PASS con solución dorada temporal; 4/4 FAIL con baseline
  intacto, resultado esperado.
- Suite del harness: 17 passed, 2 skipped.
- La solución dorada y sus copias temporales fueron eliminadas tras validar.
- No se ejecutaron candidatos ni se modificaron evidencias existentes.

Documentación:
`docs/benchmark/F1.21B_Verifier_organizacion_actual_2026-09-04.md`.

**Próximo paso:** F1.21C — fijar commit baseline, hashes, candidatos, timeout
y presupuesto antes de ejecutar la segunda ronda.

### F1.21C — Configuración de segunda ronda RAT — PASS técnico

- Baseline: `4b3b4b74d71a312096b9329c6e80f5a31c40f03d`.
- Perfil: `rat-organization-current-v1`; tarea y hashes del verifier fijados.
- Candidatos comparables: Claude Sonnet 5, DeepSeek V4 Pro y Qwen3-4B local.
- Una ejecución por candidato, timeout común de 1.800 segundos y sin reintentos.
- No se incorpora aún un modelo local mayor: la RTX 5060 Laptop tiene 8 GiB
  de VRAM y Qwen3-8B ya resultó operacionalmente inviable en este transporte.
- Seis configuraciones validadas, preflight local PASS y suite trusted:
  21 passed, 2 skipped.

Documentación:
`docs/benchmark/F1.21C_Configuracion_segunda_ronda_RAT_2026-09-04.md`.

**Próximo paso:** autorizar explícitamente una ejecución autoritativa por cada
candidato de la segunda ronda.

### F1.21D — Reparación de sockets puente SRT — PASS

- Las corridas Qwen/Claude de segunda ronda no alcanzaron a ejecutar agentes:
  ambas reportaron fallo de creación de bridge sockets.
- Causa identificada: el `TMPDIR` por `runId` dejaba insuficiente margen bajo
  el límite Unix de 108 bytes para `cc-socks`.
- El harness ahora deriva un TMPDIR corto con hash, lo limita en SRT y lo
  elimina mediante limpieza trusted.
- Suite tras el cambio: 22 passed, 2 skipped; Ruff y Black PASS.
- Sonda aislada con TMPDIR corto y transporte local: PASS (`OK`), sin bridge
  socket error; sus directorios temporales fueron eliminados.

Documentación:
`docs/benchmark/F1.21D_Reparacion_sockets_SRT_2026-09-04.md`.

### F1.21E — Cierre de la segunda ronda RAT — CERRADA

- Tarea: `organization-current-v1` sobre baseline
  `4b3b4b74d71a312096b9329c6e80f5a31c40f03d`.
- Claude Sonnet 5: **PASS**, 4/4 tests, 261.639231 s.
- Qwen3-4B local: **FAIL**, 0/4 tests, 106.626028 s; no expuso la ruta y
  modificó un activo protegido de migración.
- DeepSeek V4 Pro: **FAIL**, 0/4 tests, 201.262959 s; no expuso la ruta ni
  agregó o modificó pruebas backend.
- Las tres evidencias efectivas y sus manifests pasaron el validador trusted.
- Los intentos previos cerrados por infraestructura o credencial permanecen
  preservados y no se usan como resultados comparables.
- Dos tareas aún no permiten inferir un ranking general entre modelos.

Documentación:
`docs/benchmark/F1.21E_Cierre_segunda_ronda_RAT_2026-09-04.md`.

**Próximo paso:** diseñar y validar una tercera tarea funcional independiente
antes de concluir rankings o reemplazar candidatos.

### F1.22A — Diseño de tercera tarea funcional: selector de organización activa — PASS

- Tarea `active-organization-selector-v1`: resolver la selección explícita de
  tenant en las pantallas de organización y autodiagnóstico para usuarios con
  múltiples membresías.
- El contexto activo viaja en el parámetro URL `organization`, se valida contra
  la lista obtenida por el servidor y nunca se reenvía un UUID ajeno al backend.
- Alcance independiente de F1.20/F1.21: Next.js, TypeScript, UI accesible y
  propagación de contexto existente; no cambia backend, RLS ni migraciones.
- F1.22B deberá probar baseline negativo, selector accesible, propagación del
  UUID válido y fallback seguro ante UUID ajeno.

Documentación:
`docs/benchmark/F1.22A_Diseno_tercera_tarea_selector_organizacion_2026-09-04.md`.

**Próximo paso:** F1.22B — implementar y validar el verifier trusted de la
tercera tarea antes de fijar candidatos.

### F1.22B — Verifier trusted de selector de organización activa — PASS

- Perfil `rat-active-organization-selector-v1` aislado y encadenado a
  `rat-default`.
- Baseline: 4 fallos esperados; solución dorada temporal: 6/6 PASS.
- Suite trusted: `23 passed, 3 skipped`; worktree dorado eliminado.

Documentación:
`docs/benchmark/F1.22B_Verifier_selector_organizacion_2026-09-04.md`.

**Próximo paso:** F1.22C — fijar baseline, hashes y candidatos.

### F1.22D — Cierre de tercera ronda RAT — CERRADA

- Qwen3-4B local: FAIL, 2/6, 112.377609 s.
- Claude Sonnet 5 r2: FAIL, 3/6, 350.831602 s.
- DeepSeek V4 Pro: FAIL, 2/6, 206.228365 s.
- Las tres evidencias efectivas pasaron validación trusted; la primera corrida
  de Claude se preserva como incidencia de etiqueta incorrecta.

Documentación:
`docs/benchmark/F1.22D_Cierre_tercera_ronda_RAT_2026-09-04.md`.

### F1.23A — Calibración del verifier de selector — PASS

- La solución retenida de Claude r2 cumplía el comportamiento de seguridad,
  pero F1.22 exigía un nombre literal de helper.
- F1.23B sustituirá esas convenciones por controles observables de validación,
  fallback, propagación de contexto y selector accesible.

Documentación:
`docs/benchmark/F1.23A_Calibracion_verifier_selector_2026-09-04.md`.

### F1.23B — Verifier calibrado de selector — PASS

- Perfil v2 conserva F1.22 histórico y elimina exigencias de nombres internos.
- Baseline FAIL; workspace retenido de Claude r2 PASS 4/4 en sólo lectura.

Documentación:
`docs/benchmark/F1.23B_Verifier_calibrado_selector_2026-09-04.md`.

### F1.23D — Cierre de ronda comparativa calibrada — CERRADA

- Claude Sonnet 5: **PASS**, 4/4, 523.724770 s.
- Qwen3-4B local: **FAIL**, 1/4, 176.574400 s.
- DeepSeek V4 Pro: **FAIL**, 1/4, 203.544294 s.
- Tres evidencias y manifests trusted verificados; la calibración eliminó el
  falso negativo de F1.22 por convención de nombre.

Documentación:
`docs/benchmark/F1.23D_Cierre_ronda_calibrada_RAT_2026-09-07.md`.

## 2026-09-02 — F1.19A cerrado: contrato y estructura del harness reproducible

Se completó F1.19A del benchmark.

Resultado: PASS.

Artefactos incorporados:

- `docs/benchmark/F1.19A_Contrato_harness_2026-09-02.md`
- `docs/benchmark/runner/run-config.schema.json`
- `docs/benchmark/runner/run-result.schema.json`
- `docs/benchmark/runner/run-config.example.json`

El diseño establece:

- separación explícita entre harness trusted y candidato untrusted;
- workspace efímero controlado por el harness;
- baseline identificado por commit Git completo;
- reutilización independiente del contrato de transporte F1.18A;
- estados autoritativos `PASS`, `FAIL`, `TIMEOUT` y `HARNESS_ERROR`;
- resultado estructurado `result.json`;
- evidencia por corrida con manifest SHA-256;
- prohibición de persistir secretos en configuración, logs o resultados;
- regla fail-closed ante fallas del entorno trusted;
- invariantes de reproducibilidad para comparación entre candidatos.

Los schemas fueron validados con JSON Schema Draft 2020-12.

Pruebas realizadas:

- configuración válida aceptada;
- resultado válido aceptado;
- commit corto rechazado;
- campo adicional rechazado;
- estado inválido rechazado;
- campo obligatorio faltante rechazado;
- ejemplo de configuración validado contra el schema.

La ubicación del workspace no es controlable por la configuración de corrida; será determinada exclusivamente por el harness trusted.

Siguiente etapa: F1.19B — workspace reproducible y aislamiento del repositorio canónico.

### §118 — correccion del arranque local

El primer arranque del frontend sobreescribia en memoria la clave publica de
.env.local con un valor de ejemplo del backend y causaba Invalid API key.
Se detuvo ese proceso y se reinicio Next usando su .env.local existente, sin
editar credenciales. La clave publica del frontend responde 200 en auth/v1/settings;
/login responde 200. Sesion personal y comprobacion administrativa aun pendientes.
No se registran claves ni tokens. Sin commit/push.

### Seguimiento de teclado del Paso 1 — 30/10/2026

- El usuario validó el recorrido de archivo inválido y sustitución por un archivo válido, conservando los campos del anexo.
- Informó que la barra espaciadora no abría/cerraba «Vínculos opcionales con riesgos y medidas». La prueba aislada con comportamiento nativo no reproducía el fallo; se añadió activación explícita con Espacio, cancelando la acción nativa para evitar un doble cambio y descartando la repetición al mantener la tecla pulsada.
- Se amplió la prueba para llegar con Tab desde «Sección relacionada», abrir/cerrar tres veces, mantener Espacio, usar Enter y clic, y conservar el código R1. Comprobado en 1280, 390 y 320 píxeles.
- Falta la validación manual del usuario en su navegador con este ajuste. No se considera una comprobación con lector de pantalla. Sin commit ni push de este paso todavía.

### Piloto poblado reejecutado sobre el esquema actual — 30/11/2026

- Se ejecutó `python -m scripts.run_populated_pilot` (desde `backend/`) sobre `main`, tras integrar la rama larga (PR #62 a #101). Antes se llevó la base de pruebas `cumpleia_eipd_tests_20261009` a la cabeza de migraciones `e7638d2c904a` (una migración: decisiones de Base y fundamento).
- Resultado: 1 prueba aprobada, 8 eventos históricos restaurados, `tables_checked` = 50 (la evidencia del 16/10/2026 comprobó 39 tablas), origen sin cambios, fixture poblado y API restaurada verificados.
- Evidencia nueva: `pilot-evidence/populated-history-restore-20261130.json` (huella `25bfbddc10b8ed1a413a2c131f355ad0b4ac343ae88828492fdce856a829d0a5`). El campo `restore_database` conserva el sufijo `20261016` porque el nombre está fijo en el test.
- La evidencia del 16/10/2026 se conserva sin cambios y sigue valiendo para esa fecha.
- No cambia ninguna garantía: no prueba restauración de producción, no habilita datos reales ni permite confirmar (`proves_production_restore`, `mvp_ready`, `allows_real_data` y `can_confirm` en falso; activación deshabilitada).
- El ejecutor sobrescribe `populated-history-restore-20261016.json` en cada corrida (ruta fija en el test): copiar el resultado a un archivo con fecha y restaurar el original con `git checkout`.
