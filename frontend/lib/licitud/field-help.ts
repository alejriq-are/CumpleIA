// Ayuda por pregunta para los formularios de LIA (interés legítimo) y Consentimiento. Es contenido
// fijo y de solo lectura: no escribe en el formulario ni evalúa lo que la persona escribió. Cuando
// cita la ley parafrasea los arts. 12 y 13 d) de la Ley N° 21.719 entregada por la usuaria
// (docs/fuentes/Ley-21719_13-DIC-2024.pdf). El resto es orientación de método de CumpleIA, adaptada
// de los cuestionarios de referencia, y sale marcada como borrador pendiente de validación
// jurídica. Todos los ejemplos son ficticios.
//
// Escenario ficticio de LIA: Academia Horizonte SpA envía correos con cursos afines a sus
// exalumnos. Escenario ficticio de Consentimiento: formulario web para recibir un boletín.

export type FieldHelp = {
  /** Qué significa la pregunta, en lenguaje simple. */
  means: string;
  /** Cómo pensar o escribir la respuesta. */
  how: string;
  /** Ejemplo ficticio. */
  example: string;
};

export const fieldHelpNotice =
  "Borrador pendiente de validación jurídica. Orientación de método; no es asesoría ni acredita cumplimiento. El ejemplo es ficticio.";

const yesNo =
  "Elige Sí, No o Pendiente y explica el porqué en «Fundamento». Una respuesta sin fundamento deja la pregunta débil.";

export const liaHelp: Record<string, FieldHelp> = {
  "purpose_and_interest.purpose_description": {
    means:
      "Para qué se tratan los datos. Se toma de la finalidad del RAT para que ambos documentos digan lo mismo.",
    how: "Si necesitas corregirla, cámbiala en el RAT y no aquí. Debe ser una sola finalidad concreta.",
    example:
      "[FICTICIA] Enviar a exalumnos de Academia Horizonte SpA información de cursos afines a lo que estudiaron.",
  },
  "purpose_and_interest.legitimate_interest": {
    means:
      "El interés propio o de un tercero que justifica el tratamiento. El art. 13 d) lo exige real y que no afecte los derechos y libertades de las personas.",
    how: "Escribe el interés como un beneficio concreto, no como una repetición de la finalidad. Evita frases como «es nuestro interés comercial» sin explicar cuál.",
    example:
      "[FICTICIA] Mantener el vínculo con exalumnos y dar a conocer cursos que les pueden servir, para sostener la matrícula de la academia.",
  },
  "purpose_and_interest.interest_holder": {
    means: "Quién se beneficia del tratamiento: el responsable, un tercero o ambos.",
    how: "Tu elección habilita las preguntas de beneficio. Si eliges Responsable o Ambos se habilita el beneficio para el responsable; si eliges Tercero o Ambos, el de terceros.",
    example: "[FICTICIA] Responsable: se beneficia solo la academia.",
  },
  "purpose_and_interest.controller_benefit": {
    means: "Qué gana el responsable con el tratamiento.",
    how: "Descríbelo con hechos que se puedan verificar (ingresos, continuidad, eficiencia), sin exagerarlo.",
    example:
      "[FICTICIA] Aumentar la inscripción en cursos de extensión, que financian parte de la operación.",
  },
  "purpose_and_interest.third_party_benefit": {
    means: "Qué ganan terceros (otra empresa, las propias personas u otros) con el tratamiento.",
    how: "Nombra quién es el tercero y cuál es su beneficio. Si no hay tercero beneficiado, no se habilita.",
    example: "[FICTICIA] Las exalumnas y exalumnos conocen oportunidades de perfeccionamiento.",
  },
  "purpose_and_interest.interest_importance": {
    means:
      "Qué tan importante es el interés, para poder pesarlo después frente a los derechos de las personas.",
    how: "Explica por qué importa y qué lo respalda (una norma, una necesidad del negocio, un beneficio para las personas). Un interés más importante pesa más en el balance.",
    example:
      "[FICTICIA] Moderada: el interés es comercial y legítimo, pero no es indispensable para operar.",
  },
  "purpose_and_interest.consequences_without_processing": {
    means: "Qué pasaría si no se hiciera el tratamiento.",
    how: "Sé honesto: si el efecto es pequeño o hay otras vías, dilo. Esto alimenta el análisis de necesidad.",
    example:
      "[FICTICIA] La academia seguiría funcionando, pero llegaría a menos exalumnos con sus ofertas.",
  },
  "purpose_and_interest.other_considerations": {
    means:
      "Cualquier otro dato que ayude a entender el interés: beneficio público, normas aplicables o aspectos éticos.",
    how: "Úsala solo si aporta algo; reemplaza tres preguntas anteriores. Si no hay nada que agregar, déjala vacía.",
    example:
      "[FICTICIA] No hay norma específica; se cuidó que los mensajes no presionen a una decisión de compra.",
  },
  "necessity.contributes_to_purpose": {
    means: "Si el tratamiento sirve realmente para lograr la finalidad.",
    how: yesNo,
    example:
      "[FICTICIA] Sí: sin el correo electrónico de la persona no se puede enviarle la oferta.",
  },
  "necessity.linked_to_interest": {
    means: "Si el tratamiento está vinculado de forma directa al interés declarado.",
    how: yesNo,
    example:
      "[FICTICIA] Sí: el envío de ofertas es el medio con que se persigue mantener el vínculo.",
  },
  "necessity.achievable_without_personal_data": {
    means:
      "Si la finalidad podría lograrse sin usar datos personales (por ejemplo, con datos anónimos).",
    how: "Si la respuesta es Sí, probablemente el tratamiento no es necesario. Explica por qué no se puede.",
    example: "[FICTICIA] No: para escribir a cada persona se necesita su correo.",
  },
  "necessity.less_intrusive_alternative": {
    means: "Si existe otra forma de lograr lo mismo que afecte menos a las personas.",
    how: "Piensa en alternativas (publicar en redes, avisar solo a quien lo pide) y explica por qué las descartas o las adoptas.",
    example:
      "[FICTICIA] Sí: avisar solo a quienes se suscriben; se evaluó, pero llegaría a muy pocas personas.",
  },
  "necessity.fewer_data_possible": {
    means: "Si se podría cumplir la finalidad con menos datos.",
    how: yesNo,
    example: "[FICTICIA] No: solo se usan nombre, correo y curso cursado.",
  },
  "necessity.categories_necessary_and_relevant": {
    means: "Si cada categoría de datos usada es necesaria y pertinente.",
    how: "Revisa el RAT categoría por categoría; si hay una que no se necesita, retírala del tratamiento.",
    example: "[FICTICIA] Sí: nombre, correo y curso cursado; no se usan notas ni datos de pago.",
  },
  "necessity.necessity_analysis": {
    means:
      "Tu conclusión sobre si el tratamiento es necesario, apoyada en las seis preguntas anteriores.",
    how: "Resume en pocas líneas cómo llegaste a esa conclusión; no repitas cada respuesta.",
    example:
      "[FICTICIA] Es necesario usar nombre y correo; no hay forma equivalente de llegar a cada persona.",
  },
  "necessity.proportionality_analysis": {
    means: "Si lo que se hace con los datos es proporcional al interés que se busca.",
    how: "Compara cuánto se usa de los datos con la importancia del interés. Un uso mayor al necesario no es proporcional.",
    example:
      "[FICTICIA] Proporcional: un correo mensual como máximo, con un pie para dejar de recibirlos.",
  },
  "nature_and_scope.exclusively_professional_context": {
    means:
      "Si los datos se usan solo en un contexto profesional (por ejemplo, personas actuando como representantes de una empresa).",
    how: yesNo,
    example: "[FICTICIA] No: se escribe a personas naturales a título personal.",
  },
  "nature_and_scope.special_rules_description": {
    means:
      "Reglas especiales que apliquen a estos datos, por ejemplo por tratarse de datos de niños o de datos sensibles.",
    how: "Se habilita según lo que declaró el RAT. Si está habilitada, nombra la regla y cómo se cumple.",
    example:
      "[FICTICIA] Se incluyen estudiantes menores de edad; se envía solo al correo de su apoderado.",
  },
  "reasonable_expectations.prior_relationship": {
    means: "Si hay una relación previa con las personas (clientes, alumnos, socios).",
    how: "Si respondes Sí se habilita la descripción de la relación. Una relación previa hace más razonable que esperen el contacto.",
    example: "[FICTICIA] Sí: fueron alumnas y alumnos de la academia.",
  },
  "reasonable_expectations.relationship_description": {
    means: "Cómo es esa relación y desde cuándo.",
    how: "Descríbela en pocas líneas, con el tipo de relación y su vigencia.",
    example: "[FICTICIA] Exalumnos que terminaron un curso en los últimos tres años.",
  },
  "reasonable_expectations.significant_change_of_use": {
    means:
      "Si el uso actual de los datos se aleja del motivo original por el que la persona los entregó.",
    how: "Un cambio importante hace menos esperable el tratamiento. Si respondes Sí, explica por qué se justifica igual.",
    example:
      "[FICTICIA] No: el correo se entregó al matricular y se usa para informar cursos de la misma academia.",
  },
  "reasonable_expectations.informed_at_direct_collection": {
    means: "Si, cuando los datos se recogieron de la propia persona, se le informó de este uso.",
    how: "Se habilita según el origen de los datos del RAT. Indica cuándo y cómo se informó.",
    example:
      "[FICTICIA] Sí: el formulario de matrícula informa que se enviarán novedades de cursos.",
  },
  "reasonable_expectations.third_party_information": {
    means:
      "Cómo se informa a las personas cuando los datos no vienen de ellas sino de otra fuente.",
    how: "Se habilita según el origen de los datos del RAT. Explica cuándo y por qué medio se les informa.",
    example:
      "[FICTICIA] Los datos vienen de una base de egresados de un convenio; se informa en el primer correo.",
  },
  "reasonable_expectations.foreseeable_purpose_and_method": {
    means:
      "Si una persona podría prever razonablemente la finalidad y el método con que se usan sus datos.",
    how: "Ponte en el lugar de la persona al momento de entregar sus datos. Explica por qué lo preverían o no.",
    example: "[FICTICIA] Sí: es habitual que una academia informe cursos a sus exalumnos.",
  },
  "reasonable_expectations.innovative_processing": {
    means: "Si el tratamiento usa una tecnología o forma nueva que la gente no suele esperar.",
    how: "Algo nuevo o poco común reduce lo que las personas esperan. Si es Sí, explica cómo lo compensas.",
    example: "[FICTICIA] No: se usa el correo electrónico habitual.",
  },
  "reasonable_expectations.expectations_analysis": {
    means:
      "Tu conclusión sobre qué esperarían razonablemente las personas. Es el lugar para citar la evidencia que la apoya.",
    how: "Cita los antecedentes (textos informativos, políticas, reclamos previos) y súbelos en «Anexos de respaldo» si los tienes.",
    example:
      "[FICTICIA] Esperarían recibir información de cursos; así lo informa el formulario de matrícula, subido como anexo.",
  },
  "impact.negative_effects": {
    means:
      "Qué efectos negativos podría sufrir una persona por este tratamiento, aunque sean improbables.",
    how: "Piensa en molestia, pérdida de privacidad, discriminación, daño económico o de reputación. Descríbelos sin minimizarlos.",
    example:
      "[FICTICIA] Molestia por recibir mensajes no deseados; riesgo menor de exposición del correo.",
  },
  "impact.severity": {
    means: "Qué tan grave sería el efecto si ocurriera.",
    how: "Si eliges Media o Alta se habilitan las medidas de salvaguarda. Sé coherente con los efectos que describiste.",
    example: "[FICTICIA] Baja: una molestia que se resuelve dejando de recibir los correos.",
  },
  "impact.likelihood": {
    means: "Qué tan probable es que el efecto ocurra.",
    how: "Si eliges Media o Alta se habilitan las medidas de salvaguarda. Apóyate en la experiencia previa.",
    example: "[FICTICIA] Media: algunas personas pueden no recordar haber aceptado.",
  },
  "impact.loss_of_control": {
    means:
      "Si las personas perderían control sobre sus datos (no saben quién los tiene ni para qué).",
    how: "Un Sí habilita las medidas de salvaguarda. " + yesNo,
    example: "[FICTICIA] No: pueden pedir la baja desde cada correo y los datos no se comparten.",
  },
  "impact.intrusion_analysis": {
    means: "Qué tan intrusivo es el tratamiento en la vida de las personas.",
    how: "Considera frecuencia, canal y qué tan personal es el contenido.",
    example: "[FICTICIA] Poco intrusivo: un correo mensual con contenido general.",
  },
  "impact.reasonable_opposition_likelihood": {
    means: "Si es razonable esperar que algunas personas se opongan a este tratamiento.",
    how: "Un Sí habilita las medidas de salvaguarda. Piensa en reclamos o bajas de casos similares.",
    example: "[FICTICIA] Sí: una parte de los exalumnos podría preferir no recibirlos.",
  },
  "impact.rights_and_freedoms_analysis": {
    means:
      "Tu análisis de cómo el tratamiento afecta los derechos y libertades de las personas, que el art. 13 d) exige no afectar.",
    how: "Resume qué derechos podrían verse afectados y por qué el efecto es aceptable o no.",
    example:
      "[FICTICIA] Afecta levemente la privacidad; el derecho de oposición está disponible en cada mensaje.",
  },
  "impact.vulnerable_people_impact": {
    means: "Cómo afecta el tratamiento a niños, adolescentes u otros grupos vulnerables.",
    how: "Se habilita según lo que declaró el RAT. Explica qué cuidado adicional se aplica.",
    example:
      "[FICTICIA] Las y los menores no reciben los correos directamente; se envían a su apoderado.",
  },
  "impact.transparently_explainable": {
    means: "Si puedes explicar el tratamiento a las personas de forma clara y honesta.",
    how: yesNo,
    example: "[FICTICIA] Sí: cada correo indica por qué lo reciben.",
  },
  "impact.relevant_unmitigated_impacts": {
    means: "Si queda algún impacto importante que no logras reducir.",
    how: "Un Sí habilita las medidas de salvaguarda y suele pedir revisar si el tratamiento es viable.",
    example: "[FICTICIA] No: los impactos previstos se mitigan con baja y límite de frecuencia.",
  },
  "safeguards.measures": {
    means: "Medidas concretas que reducen los impactos, indicando cuál impacto mitiga cada una.",
    how: "Se habilita cuando la gravedad o la probabilidad es Media o Alta, o una pregunta de riesgo es «Sí». Una medida por línea, que se pueda verificar.",
    example: "[FICTICIA] Enlace de baja en cada correo — mitiga: recibir mensajes no deseados.",
  },
  "safeguards.safeguards_analysis": {
    means: "Tu valoración de si las medidas bastan para proteger a las personas.",
    how: "Explica por qué las medidas son suficientes y qué impacto residual queda.",
    example:
      "[FICTICIA] Con la baja inmediata y el límite de un correo mensual, el impacto residual es bajo.",
  },
  "transparency_and_opposition.information_method": {
    means: "Por qué medio informas a las personas sobre el tratamiento.",
    how: "Nombra el medio (aviso de privacidad, correo, formulario) y dónde lo encuentran.",
    example: "[FICTICIA] Aviso de privacidad en la web y pie de cada correo.",
  },
  "transparency_and_opposition.interest_communication": {
    means:
      "Cómo se comunica a las personas cuál es el interés legítimo. El art. 13 d) les permite exigir ser informadas de él.",
    how: "Indica dónde y con qué palabras se explica el interés.",
    example: "[FICTICIA] El aviso explica que se usan los datos para informar cursos afines.",
  },
  "transparency_and_opposition.opposition_channel": {
    means: "Por dónde puede oponerse una persona al tratamiento.",
    how: "Debe ser un canal fácil y gratuito, que realmente funcione.",
    example: "[FICTICIA] Enlace «Darme de baja» y correo privacidad@ejemplo.invalid.",
  },
  "transparency_and_opposition.opposition_procedure": {
    means: "Qué pasa cuando alguien se opone: pasos y plazos.",
    how: "Describe quién recibe la solicitud, en cuánto tiempo se atiende y cómo se confirma.",
    example:
      "[FICTICIA] La baja se aplica de inmediato y se confirma por correo en dos días hábiles.",
  },
  "transparency_and_opposition.responsible_area": {
    means: "Qué área o cargo se hace cargo de atender las oposiciones.",
    how: "Nombra un área o cargo, no a una persona en particular.",
    example: "[FICTICIA] Secretaría académica.",
  },
  "conclusion.balancing_summary": {
    means: "Tu balance final: pesa el interés frente a los impactos y las medidas.",
    how: "Apóyate en el resumen de solo lectura de arriba. Explica por qué el interés prevalece o no sobre los derechos de las personas.",
    example:
      "[FICTICIA] El interés es legítimo y los impactos son bajos y mitigados; el interés puede prevalecer.",
  },
  "conclusion.decision": {
    means: "Tu conclusión propuesta. No acredita por sí sola que el interés legítimo sea válido.",
    how: "Debe ser coherente con tu balance. Si hay dudas importantes, elige la opción que pide revisión.",
    example: "[FICTICIA] Requiere revisión por la persona responsable.",
  },
};

export const consentHelp: Record<string, FieldHelp> = {
  given_by: {
    means:
      "Quién otorga el consentimiento: la propia persona titular, su representante legal o un mandatario.",
    how: "Si eliges Mandatario se habilita la pregunta sobre su facultad expresa (art. 12: debe estar expresamente premunido de esa facultad).",
    example: "[FICTICIA] Titular: la persona se inscribe ella misma.",
  },
  grant_method: {
    means:
      "Cómo se manifiesta el consentimiento: por escrito, verbal, por medio electrónico o con un acto afirmativo.",
    how: "Elige el medio que realmente se usa. El art. 12 acepta declaración verbal, escrita, electrónica equivalente o un acto afirmativo que muestre con claridad la voluntad.",
    example: "[FICTICIA] Electrónico: casilla del formulario web.",
  },
  otorgamiento_expedito: {
    means:
      "Si el medio con que la persona da su consentimiento es rápido y sin trabas. El art. 12 exige que los medios de otorgamiento y de revocación sean expeditos.",
    how:
      "Cuenta los pasos que debe hacer la persona. Si pedir el consentimiento exige trámites innecesarios, no es expedito. " +
      yesNo,
    example: "[FICTICIA] Sí: se otorga con una casilla en el formulario web, en un solo paso.",
  },
  otorgamiento_fidedigno: {
    means:
      "Si el medio es confiable: queda constancia de quién consintió, cuándo y qué aceptó. El art. 12 exige medios fidedignos.",
    how: "Indica qué registro queda (fecha, hora, texto aceptado). Si no queda constancia, difícilmente podrás acreditarlo después.",
    example: "[FICTICIA] Sí: se guarda fecha, hora y versión del texto aceptado.",
  },
  otorgamiento_gratuito: {
    means:
      "Si otorgar el consentimiento no le cuesta nada a la persona. El art. 12 exige medios gratuitos.",
    how: yesNo,
    example: "[FICTICIA] Sí: no tiene costo para la persona.",
  },
  otorgamiento_disponible_permanentemente: {
    means:
      "Si el medio para otorgar el consentimiento está siempre disponible. El art. 12 exige que esté permanentemente disponible.",
    how:
      "Un medio que funciona solo en ciertos horarios o fechas no está disponible permanentemente. " +
      yesNo,
    example: "[FICTICIA] Sí: el formulario web funciona todo el año.",
  },
  consentimiento_libre: {
    means: "Si la persona pudo decidir sin presión ni consecuencias injustas por negarse.",
    how: "Revisa que no sea condición para algo que no lo necesita. " + yesNo,
    example: "[FICTICIA] Sí: el boletín es opcional y no condiciona la inscripción.",
  },
  consentimiento_informado: {
    means: "Si la persona supo qué datos se tratan, quién los trata y para qué antes de aceptar.",
    how: yesNo,
    example: "[FICTICIA] Sí: el texto junto a la casilla explica responsable y finalidad.",
  },
  consentimiento_especifico_finalidad: {
    means:
      "Si el consentimiento se refiere a una finalidad concreta y no a varias mezcladas (art. 12).",
    how: "Si hay varias finalidades, cada una debería poder aceptarse por separado.",
    example: "[FICTICIA] Sí: la casilla es solo para el boletín, sin otros usos.",
  },
  consentimiento_previo: {
    means: "Si el consentimiento se obtuvo antes de empezar el tratamiento.",
    how: yesNo,
    example: "[FICTICIA] Sí: no se envía nada hasta que la persona acepta.",
  },
  voluntad_inequivoca: {
    means:
      "Si la voluntad de la persona es clara, por una declaración o por un acto afirmativo que no deje dudas.",
    how:
      "Una casilla marcada por defecto o el silencio no suelen mostrar una voluntad clara. " +
      yesNo,
    example: "[FICTICIA] Sí: la persona marca una casilla que viene vacía.",
  },
  revocacion_posible: {
    means:
      "Si la persona puede retirar su consentimiento en cualquier momento y sin dar razones (art. 12).",
    how: yesNo,
    example: "[FICTICIA] Sí: puede hacerlo cuando quiera, sin expresar causa.",
  },
  revocacion_medio_equivalente: {
    means:
      "Si para revocar hay un medio similar o equivalente al usado para otorgar el consentimiento.",
    how: "Si se aceptó con un clic, debería poder retirarse con algo igual de simple.",
    example: "[FICTICIA] Sí: se acepta con una casilla y se revoca con un enlace.",
  },
  revocacion_expedita: {
    means: "Si revocar es rápido y sin trabas.",
    how: "Cuenta los pasos. Pedir una carta firmada para algo que se aceptó con un clic no es expedito.",
    example: "[FICTICIA] Sí: un clic en el enlace de cada correo.",
  },
  revocacion_fidedigna: {
    means: "Si el medio de revocación es confiable: queda constancia y se puede comprobar.",
    how: "Indica cómo queda registrada la revocación.",
    example: "[FICTICIA] Sí: se registra fecha y hora de la baja.",
  },
  revocacion_gratuita: {
    means: "Si revocar no cuesta nada a la persona.",
    how: yesNo,
    example: "[FICTICIA] Sí: no tiene costo.",
  },
  revocacion_disponible_permanentemente: {
    means: "Si el medio para revocar está disponible en todo momento.",
    how: "Un canal que funciona solo en ciertos horarios o fechas no está disponible permanentemente.",
    example: "[FICTICIA] Sí: el enlace está en todos los correos.",
  },
  responsable_puede_acreditar: {
    means:
      "Si el responsable puede probar que contó con el consentimiento (art. 12 le entrega la prueba).",
    how: "Piensa en qué registro lo demostraría y súbelo en «Anexos de respaldo», indicando que respalda el Consentimiento.",
    example: "[FICTICIA] Sí: se guarda fecha, hora y texto aceptado de cada inscripción.",
  },
  contexto_contrato_servicio: {
    means:
      "Si el consentimiento se pide en el marco de un contrato o servicio. El art. 12 presume que no fue libre si se recaba en un contrato donde esa recolección no era necesaria.",
    how: "Si respondes Sí se habilita la pregunta sobre si el tratamiento es necesario para el contrato o servicio.",
    example: "[FICTICIA] No: el boletín no forma parte de ningún contrato.",
  },
  mandatario_facultad_expresa: {
    means: "Si quien consintió en nombre de la persona tenía facultad expresa para ello (art. 12).",
    how: "Se habilita cuando eliges Mandatario. Indica qué documento le da esa facultad.",
    example: "[FICTICIA] Sí: poder escrito que menciona datos personales.",
  },
  tratamiento_necesario_contrato_servicio: {
    means: "Si los datos pedidos son necesarios para ejecutar el contrato o prestar el servicio.",
    how: "Se habilita si hay contexto de contrato o servicio. Si no es necesario, el consentimiento se presume no libre.",
    example: "[FICTICIA] No es necesario: por eso se ofrece como opción separada.",
  },
  conclusion: {
    means:
      "Tu conclusión propuesta sobre si se cumplen las condiciones del consentimiento. No acredita por sí sola un consentimiento válido.",
    how: "Debe ser coherente con tus respuestas: si hay respuestas desfavorables, la conclusión no puede ser que se cumple.",
    example: "[FICTICIA] Requiere revisión: falta confirmar el registro de aceptaciones.",
  },
  notes: {
    means:
      "Observaciones libres sobre el consentimiento (reemplaza al antiguo resumen y a las notas).",
    how: "Úsalas para dudas, pendientes o aclaraciones que no caben en otra pregunta. Es opcional.",
    example: "[FICTICIA] Falta confirmar que el enlace de baja funcione desde el móvil.",
  },
};
