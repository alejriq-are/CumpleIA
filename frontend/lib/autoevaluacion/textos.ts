// Textos legales del formulario gratuito. El contenido definitivo lo redacta o valida el equipo
// jurídico (ver «Condiciones del servicio gratuito y aviso de privacidad»); no se escribe aquí
// texto jurídico de memoria. Al cargar el texto definitivo se cambia este archivo y se sube
// `NOTICE_VERSION` en backend/app/api/datos_comerciales.py.
export const TEXTO_LEGAL_PENDIENTE = {
  titulo: "Condiciones del servicio y aviso de privacidad",
  estado: "Borrador pendiente de validación jurídica",
  cuerpo:
    "Aquí se mostrarán las condiciones del servicio gratuito y el aviso de privacidad de CumpleIA, una vez validados. Mientras este texto esté en borrador, usa solo datos de prueba.",
};

export const ROTULO_LECTURA = "He leído las condiciones del servicio y el aviso de privacidad";
export const ROTULO_COMERCIAL = "Acepto que CumpleIA me contacte con información comercial";

export const AVISO_INDICE =
  "Es un resumen de lo que declaraste, no una medida de cumplimiento ni asesoría legal.";

export const INVITACION_SUSCRIPCION =
  "Para ver brechas, plan y documentos, solicita tu suscripción al equipo de CumpleIA.";

// Autoevaluación completa (organizaciones con suscripción vigente).
export const COMPLETA = {
  titulo: "Autoevaluación",
  etapa1: "Etapa 1 · Obligaciones generales",
  etapa2: "Etapa 2 · Definición de supuestos",
  lectura: "Tienes acceso de solo lectura: puedes consultar las respuestas, pero no modificarlas.",
  ultimoCambio: "Último cambio",
  sinDeclaracion:
    "Para guardar cambios, marca arriba «Declaro que esta sesión usa solo datos ficticios». Mientras tanto puedes consultar, pero no modificar.",
  importarTitulo: "Trae tus respuestas de la autoevaluación gratuita",
  importarDetalle:
    "Se copian una sola vez a la evaluación de tu organización. Tu autoevaluación gratuita no cambia.",
  importarBoton: "Traer mis respuestas",
  supuestosAyuda:
    "Marca qué situaciones se dan en tu organización. Si aún no lo sabes, déjalo en «Pendiente de determinar»: no se cuenta como cumplido ni como no aplicable. Puedes marcar más de un supuesto: cada uno se evalúa por separado. Cambiar una decisión ya guardada exige indicar el motivo, y nunca borra respuestas ni notas.",
  motivoCambio: "Motivo del cambio (obligatorio)",
  sinGuardarNoAplicable: "Sin guardar: «No aplicable» exige indicar el motivo.",
  sinGuardarRespuesta: "Sin guardar: cambiar una respuesta ya guardada exige un motivo.",
  sinGuardarCambio: "Sin guardar: cambiar una decisión ya guardada exige un motivo.",
  etapa3: "Etapa 3 · Obligaciones condicionadas",
  etapa4: "Etapa 4 · Complementarias",
  resultados: "Resultados de avance",
  plan: "Brechas y plan",
  planAviso:
    "Una brecha es una obligación legal que hoy aplica a tu organización y respondiste «No» o «Parcial». El riesgo y la fecha son una orientación inicial: puedes ajustarlos indicando el motivo. No es asesoría legal.",
  planSinBrechas: "Todavía no hay brechas registradas. Responde las etapas 1 y 3 para ver tu plan.",
  planOportunidades: "Oportunidades de mejora (voluntarias)",
  planOportunidadesAyuda:
    "Son buenas prácticas y compromisos voluntarios: no se consideran brechas ni cambian el riesgo.",
  informeBoton: "Descargar informe (HTML)",
  informeAyuda:
    "Un solo archivo que se abre sin conexión y se imprime desde el navegador. No registra quién lo emitió ni cuándo.",
  informeError: "No se pudo preparar la descarga. Inténtalo de nuevo.",
  revisionToggle: "Revisión y decisión",
  revisionSin: "Sin revisión",
  decisionSin: "Sin decisión",
  revisionEstado: "Revisión",
  decisionEstado: "Decisión",
  revisionRegistrar: "Registrar revisión",
  decisionRegistrar: "Registrar decisión",
  revisionConfirmar: "Confirmar revisión",
  decisionConfirmar: "Confirmar decisión",
  revisionResultado: "Resultado de la revisión",
  decisionResultado: "Resultado de la decisión",
  revisionMotivo: "Motivo",
  revisionReferencia: "Referencia (acta, correo o ID de documento)",
  revisionCambio:
    "El estado cambió mientras preparabas el registro. Se actualizó la información: revisa y confirma de nuevo.",
  decisionAviso:
    "«Acepta» es la aceptación documental de la organización sobre esta versión exacta. No acredita cumplimiento ni licitud, y no se hereda a las versiones siguientes.",
  funcionesTitulo: "Funciones de revisión y decisión",
  funcionesAyuda:
    "Revisar y decidir requieren una función otorgada por la administración. Ser Administrador o Propietario no la concede. Quien registró una versión no puede revisarla ni decidir sobre ella.",
  funcionesPersona: "Persona",
  funcionesAccion: "Acción",
  funcionesVence: "Vence (opcional)",
  funcionesCompat: "Compatibilidad entre revisar y decidir (si la misma persona hace ambas)",
  funcionesGuardar: "Guardar función",
  versionesTitulo: "Versiones registradas",
  funcionesGestionar: "Gestionar en Mi organización › Facultades sobre los documentos",
  versionesEnlace:
    "Para dejar una fotografía fechada e inalterable de este plan, y revisarla o decidir sobre ella, ve a",
  versionesSinDeclaracion:
    "Para registrar versiones, revisar o decidir, marca arriba «Declaro que esta sesión usa solo datos ficticios». Mientras tanto solo puedes consultar.",
  versionesAyuda:
    "Una versión es una fotografía fechada e inalterable de lo que declaraste y de tu plan, con las reglas de plazo de ese día. Puedes seguir trabajando después: la próxima será la versión siguiente.",
  versionesVacio: "Todavía no hay versiones registradas.",
  versionesRegistrar: "Registrar versión",
  versionesGuardarAntes:
    "Se registra solo lo ya guardado: guarda antes los cambios del plan que tengas en pantalla.",
  versionesNota: "Nota de la versión (opcional)",
  versionesConfirmar: "Confirmar registro",
  versionesCancelar: "Cancelar",
  versionesVerInforme: "Descargar informe de esta versión",
  versionesSinEvaluacion: "Todavía no hay respuestas guardadas: no hay nada que registrar.",
  versionesCambio:
    "La evaluación cambió mientras preparabas el registro. Revisa la vista previa actualizada y confirma de nuevo.",
  versionesError: "No se pudo completar la acción. Inténtalo de nuevo.",
  planGuardar: "Guardar plan",
  aplicabilidadTitulo: "Aplicabilidad de esta pregunta",
  aplicabilidadAyuda:
    "Por defecto sigue las reglas de la autoevaluación. Si en tu organización esta pregunta no corresponde (o sí corresponde aunque el supuesto no esté marcado), indícalo con su motivo. Tus respuestas y notas no se borran.",
  aplicabilidadNoAplicable:
    "Esta pregunta fue marcada como no aplicable y no se cuenta en el avance ni en las brechas.",
  aplicabilidadGuardar: "Guardar aplicabilidad",
  etapa3Aviso:
    "Las preguntas condicionadas de los supuestos aplicables se responden en la Etapa 3.",
  sinCondicionadas:
    "Aún no hay preguntas condicionadas aplicables. Define los supuestos de la Etapa 2 y marca «Aplicable» los que se den en tu organización.",
  complementariasAyuda:
    "Son buenas prácticas y compromisos voluntarios. Se muestran siempre y no se consideran brechas de cumplimiento.",
  complementariasResumen: "Voluntarias: no se consideran brechas.",
  resultadosAviso:
    "El avance cuenta las preguntas respondidas sobre las que hoy aplican según tus supuestos. No mide cumplimiento.",
} as const;
