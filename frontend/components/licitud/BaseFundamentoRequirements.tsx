import { consentCode, consentReadQuestions } from "./LegalBasisForms";
import { liaFieldCode, liaReadFields } from "@/lib/licitud/lia-fields";
import { documentDisclosureClass } from "./document-focus";
import { useFieldNavigation } from "./field-navigation";
import { issueLocation } from "./field-location";
import type { BaseMaterial, Requirement } from "./BaseFundamentoVersionTypes";

const messages: Record<string, string> = {
  base_pendiente: "La base de licitud está pendiente de definir.",
  fundamento_ausente: "Falta documentar el fundamento.",
  pregunta_omitida: "Falta responder esta pregunta.",
  respuesta_pendiente: "La respuesta está pendiente.",
  campo_obligatorio: "Falta completar este dato.",
  aplicabilidad_sin_resolver: "Falta determinar si este requisito aplica al tratamiento.",
  respuesta_no_aplicable:
    "La pregunta no aplica y conserva una respuesta incompatible. Selecciona No aplica o Sin responder en el borrador y guarda. La justificación se registra durante la revisión.",
  referencia_de_respaldo_ausente: "Falta una referencia que permita comprobar el respaldo.",
  evidencia_ausente: "Falta un respaldo documental.",
  evidencia_incompleta: "El respaldo registrado tiene datos incompletos.",
  tipo_evidencia_vacio: "Falta identificar el tipo de respaldo.",
  diagnostico_no_habilitado:
    "El diagnóstico conservado no se pudo verificar con las reglas del piloto.",
};

// Campos generales del borrador y dónde se corrigen.
const generalFields: Record<string, string> = {
  legal_basis: "Base de licitud propuesta",
  evidence: "Anexos de respaldo",
};

// Varios campos de la LIA comparten un mismo criterio del diagnóstico («Contexto y
// expectativas de los titulares»): el título añade la pregunta para distinguirlos.
export function requirementTitle(item: Requirement, material: BaseMaterial) {
  const question = consentReadQuestions.find(([key]) => item.field === `answers.${key}`);
  if (question)
    return consentCode(question[0]) ? `${consentCode(question[0])} · ${question[1]}` : question[1];
  const criterion = material.diagnostic.criteria.find((c) => c.id === item.criterion_id)?.label;
  const lia = liaReadFields.find(([group, key]) => item.field === `${group}.${key}`);
  const field = lia
    ? liaFieldCode(lia[0], lia[1])
      ? `${liaFieldCode(lia[0], lia[1])} · ${lia[2]}`
      : lia[2]
    : generalFields[item.field];
  if (criterion && field && field !== criterion) return `${criterion} · ${field}`;
  return criterion ?? field ?? "Requisito por aclarar";
}

// Orden por número de sección y pregunta (S01-02 antes de S04-01); sin número, al final.
const requirementOrder = (item: Requirement, material: BaseMaterial) =>
  requirementTitle(item, material).match(/S\d\d(?:-\d\d)?/)?.[0] ?? "~";

export function BaseFundamentoRequirements({
  requirements,
  material,
}: {
  requirements: Requirement[];
  material: BaseMaterial;
}) {
  const goToField = useFieldNavigation();
  const formKind =
    material.primary_form?.kind === "consent_assessment"
      ? "consent"
      : material.primary_form?.kind === "lia_assessment"
        ? "lia"
        : null;
  const unresolved = (r: Requirement) =>
    !r.criterion_id || r.code === "aplicabilidad_sin_resolver" || r.code === "aplicabilidad";
  const incompatibleAnswers = new Set(
    requirements.filter((r) => r.code === "respuesta_no_aplicable").map((r) => r.field)
  );
  const groups = [
    {
      title: "Requisitos esenciales que bloquean Favorable",
      help: "Corrige cada punto en Base y fundamento (o en Anexos de respaldo si se trata del respaldo), guarda el borrador y registra una nueva versión antes de solicitar una revisión Favorable.",
      items: requirements.filter((r) => !r.resolution && !unresolved(r)),
    },
    {
      title: "Información por aclarar",
      help: "Si falta información sobre el requisito o su aplicabilidad, corresponde Requiere cambios. Indica qué falta aclarar.",
      items: requirements.filter((r) => !r.resolution && unresolved(r)),
    },
    {
      title: "Requisitos que no aplican",
      help: "En la revisión, justifica por qué cada requisito no aplica a este tratamiento. Sin justificación queda pendiente.",
      items: requirements.filter(
        (r) => r.resolution === "no_aplica" && !incompatibleAnswers.has(r.field)
      ),
    },
    {
      title: "Requisitos que admiten respaldo equivalente",
      help: "En la revisión, indica qué hecho acredita el respaldo y dónde puede consultarse, por ejemplo, en un correo fechado o en una bitácora.",
      items: requirements.filter((r) => r.resolution === "respaldo_equivalente"),
    },
  ];
  return (
    <div className="space-y-3">
      {!requirements.length && <p>No hay requisitos pendientes de resolver para Favorable.</p>}
      {groups
        .map((group) => ({
          ...group,
          items: [...group.items].sort((a, b) =>
            requirementOrder(a, material).localeCompare(requirementOrder(b, material))
          ),
        }))
        .filter((group) => group.items.length)
        .map((group) => (
          <section
            key={group.title}
            aria-label={group.title}
            className="space-y-1 rounded border bg-white p-3"
          >
            <h5 className="font-semibold">{group.title}</h5>
            <p>{group.help}</p>
            <ul className="list-disc space-y-1 pl-5">
              {group.items.map((r, index) => (
                <li key={index}>
                  <strong>{requirementTitle(r, material)}</strong>
                  {r.resolution !== "no_aplica" &&
                    ` · ${messages[r.code] ?? "Revisa este punto en el contenido conservado."}`}
                  {goToField && formKind && issueLocation(formKind, r.field) && (
                    <>
                      {" "}
                      <button
                        type="button"
                        className="rounded border border-blue-400 px-2 py-0.5 text-sm text-blue-800 underline"
                        onClick={() => goToField(issueLocation(formKind, r.field)!.code)}
                      >
                        Ir a la pregunta {issueLocation(formKind, r.field)!.code}
                      </button>
                    </>
                  )}
                </li>
              ))}
            </ul>
          </section>
        ))}
      <p>
        <strong>Observaciones de seguimiento.</strong> Si queda un pendiente menor que no cambia la
        conclusión, puedes registrar una observación con responsable y plazo.
      </p>
      {requirements.length > 0 && (
        <details>
          <summary className={documentDisclosureClass}>
            Ver detalle técnico de los requisitos
          </summary>
          <ul className="list-disc break-words pl-5">
            {requirements.map((r, index) => (
              <li key={index}>
                {r.field} · {r.code}
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}
