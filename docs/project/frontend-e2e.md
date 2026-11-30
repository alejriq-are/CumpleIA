# Pruebas E2E del frontend — RAT

Playwright ejecuta Chromium contra Next.js, FastAPI y Supabase Auth reales. No hay
mocks, JWT fabricados ni bypass de permisos/RLS. La suite mínima cubre el acceso
sin sesión y un ciclo autenticado del RAT.

## Preparación

Desde el repositorio canónico y la rama de trabajo, usar el entorno Node del
proyecto: Node 22, fijado en `frontend/.nvmrc` y compartido con CI.
Con nvm, ejecutar `cd frontend`, `nvm install` y `nvm use` antes de iniciar
el frontend o las pruebas. La validacion §221 utilizo Node 22.23.3.

1. Mantener `E2E_USER_EMAIL` y `E2E_USER_PASSWORD` exclusivamente en `.env` de la
   raíz. No usar variables `NEXT_PUBLIC_*` para estas credenciales. No copiar
   secretos a comandos, archivos de pruebas, reportes ni al frontend.
2. Preparar PostgreSQL y migraciones según el procedimiento del proyecto.
3. Crear o verificar el fixture idempotente:

   ```bash
   cd backend
   ../.venv/bin/python -m scripts.seed_e2e
   cd ..
   ```

   El fixture usa Supabase Auth real y la organización dedicada
   `11000000-0000-0000-0000-000000000001`, con rol `owner` y suscripción `active`.
   La clave administrativa pertenece exclusivamente al seed/backend; Playwright
   solo utiliza email y contraseña del usuario E2E.
4. Iniciar el backend local en `http://localhost:8000` con la conexión runtime
   restringida `app_user`, nunca con el dueño de tablas. `/health` debe indicar
   `database: ok`. El seed y el backend deben apuntar a la misma base local.
5. Iniciar el frontend en `http://localhost:3000` con la configuración pública
   habitual de `frontend/.env.local` (mismo Supabase y API local). Ambos servicios
   deben estar iniciados antes de ejecutar Playwright; la suite no los detiene.

```bash
cd frontend
npm ci
npm run test:e2e:install
npm run dev
```

En otra terminal, desde `frontend`:

```bash
npm run test:e2e
# Comprobar repetibilidad: dos ejecuciones, dos actividades independientes.
npm run test:e2e -- --repeat-each=2
```

Para ejecutar solo el recorrido del RAT: `npm run test:e2e:rat`.

Si Chromium informa bibliotecas faltantes en Linux, instalarlas con
`npx playwright install --with-deps chromium` según los permisos del equipo.

## Cobertura y aislamiento

- Redirección del inventario a login sin sesión.
- Login mediante el formulario real; verificación del token contra la API y de
  membresía `owner` en el tenant E2E antes de crear datos.
- Listado → nueva actividad → detalle; bloqueo de activación incompleta tanto en
  UI como en backend (HTTP 400).
- Finalidad, categoría, titular, fuente y declaraciones negativas explícitas de
  sistemas, proveedores y transferencias: 10 de 10 requisitos persistidos.
- Activación, invalidación automática al dejar sistemas pendientes, resolución,
  retorno manual a preparación, archivo con confirmación y reactivación.
- Persistencia tras recarga y estado activo en el listado final.

Desde el espacio conectado (F8), las páginas `/dashboard/rat/*` solo redirigen a
`/dashboard/trabajo#/rat/<sección>` y el formulario muestra una sola sección a la vez
(`general`, `finalidades`, `categorias`, `titulares`, `fuentes`, `sistemas`,
`proveedores`, `transferencias`, `revision`). El spec cambia de sección con el
ayudante `goTo(<sección>)` antes de actuar sobre ella; el detalle de una actividad
queda en `/dashboard/trabajo#/rat/general?organizationId=…&treatmentId=…`.

Cada ejecución usa un nombre aleatorio y elimina únicamente el ID creado por esa
prueba, mediante la API autenticada y el tenant E2E, incluso si una aserción falla.
La limpieza comprueba HTTP 204 y posterior 404. No vacía tablas ni borra el usuario,
organización o datos anteriores. Si se mata el proceso o cae la API durante la
limpieza puede quedar una actividad `E2E RAT …`; revisarla manualmente en el tenant
de pruebas. Los escenarios afirmativos de sistemas, proveedores y transferencias,
y los roles distintos de owner, quedan fuera de esta suite mínima.

## Secretos y diagnóstico

La sesión vive solamente en memoria, sin `storageState` en disco. Trazas, vídeo y
capturas están desactivados; no habilitarlos con credenciales reales. Los directorios
de resultados y autenticación están ignorados por Git; `preserveOutput: "never"`
elimina los artefactos de cada prueba al terminar. El login devuelve un error
genérico para no propagar argumentos sensibles de las acciones del navegador.
La limpieza usa `fetch` sin registrar headers ni cuerpos de respuesta autenticados.

Credenciales ausentes, servicios inaccesibles, login fallido o fixture inconsistente
hacen fallar la prueba; no se omite silenciosamente. Para fallos de acceso verificar
la configuración local sin imprimir valores. CI puede validar tipos/lint, pero el
E2E requiere este entorno completo y no se agrega al CI genérico sin su fixture.

Si el fixture falla con `La API debe aceptar la sesión real` (HTTP 401) y el registro
del backend muestra `ImmatureSignatureError`, el reloj local va atrasado respecto de
Supabase: la API valida el token sin tolerancia y el fixture lo usa de inmediato. En
WSL, resincronizar el reloj de Windows (PowerShell como administrador: `net stop
w32time`, `net start w32time`, `w32tm /resync /force`) y reiniciar WSL
(`wsl --shutdown`); los contenedores de Docker Desktop comparten ese reloj.

Referencias: [configuración de Playwright](https://playwright.dev/docs/test-configuration)
y [sesiones autenticadas](https://playwright.dev/docs/auth).

### Cliente de revision EIPD (§159)

`npm run test:eipd-client` ejecuta `e2e/eipd-api-client.spec.ts` con Playwright
como runner, sin fixture page/browser ni red real. No requiere servicios locales,
sesion personal ni base de datos; fetch se simula/restaura en cada caso.
Once casos de contratos, headers, alcance, cache y errores. Estos checks no sustituyen
una futura prueba real de interfaz ni autorizacion del backend.

### Consulta interna EIPD (§160)

`npm run test:eipd-consultation` compila el componente React real en un directorio
temporal, eliminado al terminar, y ejecuta cuatro interacciones en Chromium.
No usa servicios, JWT personal ni base de datos; callbacks sinteticos prueban carga,
limpieza de contexto, errores y lectura historica. No sustituye prueba de layout
administrativo/autenticacion ni integracion de la sesion personal contra API real.
Pantalla: `/admin/licitud-validation`, solo lectura con UUID explicitos del expediente.

### Validacion manual local de consulta interna (§160)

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

## 2026-10-12 — M3-T1 §176: medicion de desbordamiento a 390 pixeles

Captura del usuario en Edge Responsive 390 x 749, Investigacion y detalle abiertos:
expresion document.documentElement.scrollWidth > document.documentElement.clientWidth
retorna false. El elemento raiz no presenta ancho de contenido superior al visible
en ese estado. Complementa comprobacion visual de §175; no acredita otros estados,
anchuras, overflow interno de cada elemento o dispositivo fisico.

Sin cambios de codigo, datos ni permisos. Registro documental; tests no repetidos.
M3-T1 EN PROGRESO; fuentes/aceptacion y API entre cuentas pendientes;
confirmacion/activacion bloqueadas.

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

## 2026-10-12 — M3-T1 §182: organizacion obligatoria en vista movil

Captura del usuario Edge Responsive 390 x 749 tras pulsar Consultar requisitos con
campos vacios: foco en Organizacion y aviso nativo Rellene este campo. No resultados
visibles debajo de formularios. Comprobacion visual de restriccion HTML requerida;
no captura de red ni prueba directa de validacion backend. Otros campos obligatorios
no comprobados por esta imagen.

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

## 2026-10-12 — M3-T1 §184: revision obligatoria en vista movil

Captura Edge Responsive 390 x 749 con tres identificadores de expediente completos
y Revision vacia, tras instruccion de pulsar Consultar revision: foco en Revision y
aviso nativo Rellene este campo. No resultado historico visible. Completa secuencia
visual de campos requeridos §182-§184. Evidencia HTML nativa; no captura de red ni
prueba directa backend. No implica confirmacion, activacion o decision nueva.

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

## 2026-10-12 — M3-T1 §186: recuperacion tras formato invalido

Tras reemplazar Revision prueba por identificador valido y consultar, captura del
usuario Edge Responsive 390 x 749 muestra Requiere cambios y referencia
PRUEBA-REVISION-LECTURA-20261010, fundamento/fecha originales, politica y metadata
historica. Aviso de formato ausente; aviso de identidad historica conservado.
Recuperacion manual de consulta tras §185 comprobada visualmente, sin trazas de red.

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

## 2026-10-12 — M3-T1 §191: segunda cuenta redirigida desde consulta interna

Usuario informa redireccion al panel al abrir consulta interna con segunda cuenta
personal. Captura Edge Responsive 390 x 749 muestra /dashboard, identidad de segunda
cuenta y panel general; consulta interna y expediente no visibles. Comprobacion
manual de barrera de navegacion administrativa, complementando §190.
No acredita rechazo de endpoints EIPD con token de segunda cuenta ni aislamiento
integral RLS/API. Sin cambios de permisos, sesiones, codigo o datos.

Registro documental; tests no repetidos. M3-T1 EN PROGRESO; fuentes/aceptacion y
prueba directa API entre cuentas pendientes; confirmacion/activacion bloqueadas.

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

## 2026-10-13 — M3-T1 §217: estados ficticios de politica en interfaz

Nueva interaccion con tres combinaciones sinteticas: fuentes verificadas/aceptacion
pendiente/deshabilitada; verificadas/aceptada/deshabilitada; verificadas/aceptada/
habilitada. Labels segun registro, aviso sin autoridad, requisitos pendientes y
sin botones de confirmar/activar/aprobar en todos los casos. Mock del componente;
no politica publicada ni cambio de registro operativo. 9 interacciones Chromium
aprobadas (3.7 s), tipos/lint correctos. Cliente/backend sin cambios; tests/docs solo.
No captura CSS real ni aceptacion juridica. M3-T1 EN PROGRESO;
revisiones ficticias hasta MVP; confirmacion/activacion operativas bloqueadas.

## 2026-10-13 — M3-T1 §218: aviso visible de pruebas ficticias

La consulta interna recuerda utilizar unicamente datos ficticios hasta disponer de
la version MVP, conforme al acuerdo de desarrollo del usuario. Mantiene el aviso
M3-T1 en progreso y confirmacion/activacion bloqueadas. Es una instruccion visible,
no un detector automatico de datos reales ni una nueva barrera de servidor.
Sin cambios de politica, permisos, datos o endpoints. Comprobacion de visibilidad
incluida en la interaccion existente de consulta; 9 interacciones Chromium aprobadas
(3.9 s), tipos y lint correctos. No comprobacion de CSS real ni sesion integrada.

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

### Ejecutar recorrido integrado aislado

Con Node/npm disponibles en PATH y desde backend:

```text
../.venv/bin/python -m scripts.run_eipd_browser_test
```

El ejecutor fija destino de pruebas, verifica head/roles/registro vacio y no admite
argumentos. No iniciar el spec integrado directamente contra servicios operativos.
No exige claves nuevas ni exportar tokens personales. Sin CUMPLEIA_UI_API el spec
Playwright se omite; el runner la deriva de su servidor temporal. Sin
CUMPLEIA_UI_INTEGRATION=1 el test pytest integrado se omite en suites ordinarias.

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
