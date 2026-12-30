"use client";
import { documentLabels } from "@/lib/licitud/document-labels";
import type { Support } from "@/lib/api/assessment-support";
import type { Dossier } from "@/lib/api/mvp-dossier";
import { legalBases } from "@/lib/api/licitud";
import { liaFieldCode, liaGroups, liaLegacyFields, liaSectionCode } from "@/lib/licitud/lia-fields";
import {
  consentCode,
  consentQuestions,
  consentReadQuestions,
  consentSections,
} from "./LegalBasisForms";
import { EipdDocumentView } from "./EipdDocumentFields";

type Value = Record<string, unknown>;
export function record(value: unknown): Value {
  return value && typeof value === "object" && !Array.isArray(value) ? (value as Value) : {};
}
const names: Record<string, string> = {
  category_code: "Código de categoría",
  category_name: "Categoría",
  source_type: "Tipo de fuente",
  description: "Descripción",
  name: "Nombre",
  purpose: "Finalidad",
  source: "Fuente",
  notes: "Notas",
  code: "Código",
  includes_children: "Incluye niños y niñas",
  is_vulnerable_group: "Grupo vulnerable",
  includes_adolescents: "Incluye adolescentes",
  includes_sensitive_data: "Incluye datos sensibles",
  includes_biometrics: "Incluye datos biométricos",
  organization_role: "Rol de la organización",
  role: "Rol",
  system_name: "Sistema",
  retention_period: "Plazo de conservación",
  retention_criteria: "Criterios de conservación",
  period: "Plazo",
  criteria: "Criterios",
  country: "País",
  recipient: "Destinatario",
  provider: "Proveedor",
  legal_basis: "Base propuesta",
  rationale: "Fundamento",
  answer: "Respuesta",
  reference: "Referencia",
  measures: "Medidas",
  comment: "Fundamento",
  mitigated_impact: "Impacto mitigado",
  evidence_type: "Tipo de evidencia",
  obtained_on: "Fecha de obtención",
  mechanism: "Mecanismo",

  public_benefit: "Beneficio declarado",
  data_subjects: "Titulares de los datos",
  data_categories: "Categorías de datos",
  data_sources: "Fuentes",
  systems: "Sistemas",
  retention: "Conservación",
  third_parties: "Terceros",
  international_transfers: "Transferencias internacionales",
  current: "Asociado al alcance al registrar",
  eipd: "EIPD",
  child: "Infancia y adolescencia",
  state: "Resultado",
  status: "Estado",
  revision: "Revisión",
  version: "Versión",
  readiness: "Requisitos documentales",
  issues: "Observaciones",
  message: "Descripción",
  policy_reference: "Referencia de la política",
  policy_version: "Versión de la política",
  created_at: "Fecha de registro",
  kind: "Tipo de respaldo",
  payload: "Contenido del respaldo",
};
const choices: Record<string, string> = {
  no_aplica: "No aplica",
  titular: "Titular",
  representante_legal: "Representante legal",
  mandatario: "Mandatario",
  escrito: "Escrito",
  verbal: "Verbal",
  electronico: "Electrónico",
  acto_afirmativo: "Acto afirmativo",
  otro_documentado: "Otro documentado",
  responsable: "Responsable",
  tercero: "Tercero",
  ambos: "Ambos",
  baja: "Baja",
  media: "Media",
  alta: "Alta",
  puede_basarse: "Se cumplen las condiciones",
  no_puede_basarse: "No se cumplen las condiciones",
  cumple_condiciones: "Se cumplen las condiciones",
  no_cumple_condiciones: "No se cumplen las condiciones",
  requiere_revision: "Requiere revisión",
  si: "Sí",
  no: "No",
  pendiente: "Pendiente",
  borrador: "Borrador",
  confirmado: "Confirmado",
  reemplazado: "Reemplazado",
};
export function ValueView({ value }: { value: unknown }) {
  if (value == null || value === "" || (Array.isArray(value) && !value.length))
    return <span>Sin información registrada</span>;
  if (typeof value === "boolean") return <span>{value ? "Sí" : "No"}</span>;
  if (Array.isArray(value))
    return (
      <ul className="list-disc space-y-2 pl-5">
        {value.map((item, i) => (
          <li key={i}>
            <ValueView value={item} />
          </li>
        ))}
      </ul>
    );
  if (typeof value === "object")
    return (
      <dl className="space-y-2">
        {Object.entries(record(value))
          .filter(
            ([key]) =>
              ![
                "id",
                "organization_id",
                "treatment_id",
                "schema_version",
                "context_binding",
              ].includes(key)
          )
          .map(([key, item]) => (
            <div key={key}>
              <dt className="rounded-t border border-blue-200 bg-blue-100 px-3 py-2 font-semibold text-blue-950">
                {key === "notes" && "includes_children" in record(value)
                  ? "Notas sobre los titulares y edades (opcional)"
                  : (names[key] ?? "Otro antecedente registrado")}
              </dt>
              <dd className="rounded-b border border-t-0 border-blue-200 bg-white px-3 py-3 whitespace-pre-wrap break-words text-slate-950">
                <ValueView value={item} />
              </dd>
            </div>
          ))}
      </dl>
    );
  return (
    <span className="whitespace-pre-wrap break-words">
      {choices[String(value)] ?? String(value)}
    </span>
  );
}
function Field({ label, value }: { label: string; value: unknown }) {
  return (
    <div>
      <dt className="rounded-t border border-blue-200 bg-blue-100 px-3 py-2 font-semibold text-blue-950">
        {label}
      </dt>
      <dd className="rounded-b border border-t-0 border-blue-200 bg-white px-3 py-3 whitespace-pre-wrap break-words text-slate-950">
        <ValueView value={value} />
      </dd>
    </div>
  );
}
export function DossierDocumentView({
  document: entry,
  support,
}: {
  document: Dossier["documents"][number];
  support?: Support | null;
}) {
  if (entry.status !== "disponible" || !entry.content) return <p>No hay documento guardado.</p>;
  const value = record(entry.content);
  if (entry.kind === "eipd") {
    const document = value.document ? record(value.document) : value;
    return (
      <div className="space-y-3">
        <dl className="space-y-3">
          <Field
            label="Referencia del documento EIPD"
            value={value.document_reference ?? document.document_reference}
          />
          <Field
            label={documentLabels.edition}
            value={value.document_version ?? document.document_version}
          />
        </dl>
        <EipdDocumentView
          value={document}
          expanded
          valuation={value.document ? null : support?.risk_evaluation}
        />
        <dl>
          <Field label="Notas del documento" value={document.notes ?? value.notes} />
        </dl>
        {!Array.isArray(document.risks) || !document.risks.length ? (
          <p>Sin riesgos registrados.</p>
        ) : null}
        {!Array.isArray(document.measures) || !document.measures.length ? (
          <p>Sin medidas registradas.</p>
        ) : null}
      </div>
    );
  }
  if (entry.kind === "rat")
    return (
      <dl className="space-y-4">
        {(
          [
            ["purpose", "Finalidad"],
            ["data_subjects", "Titulares"],
            ["data_categories", "Categorías de datos"],
            ["data_sources", "Fuentes"],
            ["systems", "Sistemas"],
            ["retention", "Conservación"],
            ["third_parties", "Terceros"],
            ["international_transfers", "Transferencias internacionales"],
            ["special_regimes", "Condiciones especiales"],
            ["organization_role", "Rol de la organización"],
            ["automated_decisions", "Decisiones automatizadas"],
          ] as const
        ).map(([key, label]) => (
          <Field key={key} label={label} value={value[key]} />
        ))}
      </dl>
    );
  return <SavedBasisDocumentView value={value} />;
}

export function SavedBasisDocumentView({ value }: { value: Value }) {
  return (
    <div className="space-y-4">
      <dl className="space-y-4">
        <Field label="Finalidad evaluada" value={value.purpose_snapshot} />
        <Field label="Estado de la evaluación" value={value.status} />
        <Field
          label="Base de licitud propuesta"
          value={
            value.legal_basis
              ? (legalBases.find(([code]) => code === value.legal_basis)?.[1] ??
                "Base registrada; consultar antecedentes")
              : "Pendiente de definir"
          }
        />
        <Field label="Fundamento" value={value.justification} />
      </dl>
      {value.consent_assessment != null && (
        <section className="space-y-3" aria-label="Consentimiento guardado">
          <h4 className="font-semibold">
            {value.legal_basis === "consentimiento_art12"
              ? "Consentimiento guardado"
              : "Consentimiento guardado como antecedente previo"}
          </h4>
          {value.legal_basis !== "consentimiento_art12" && (
            <p>Se conserva para consulta. No fundamenta la base propuesta actualmente.</p>
          )}
          <dl className="space-y-3">
            {consentSections.map((section) => {
              const consent = record(value.consent_assessment);
              const stored = (Array.isArray(consent.answers) ? consent.answers : []) as Record<
                string,
                unknown
              >[];
              const questions = consentReadQuestions.filter(
                ([key]) =>
                  (section.keys as readonly string[]).includes(key) ||
                  (section.code === "S06" &&
                    key === "accion_afirmativa_clara" &&
                    stored.some((a) => a.question_id === key))
              );
              return (
                <div key={section.code} className="space-y-3">
                  <h5 className="font-semibold">
                    {section.code} · {section.title}
                  </h5>
                  {section.code === "S01" && (
                    <>
                      <Field
                        label={`${consentCode("given_by")} · Quién otorga el consentimiento`}
                        value={consent.given_by}
                      />
                      <Field
                        label={`${consentCode("grant_method")} · Método de otorgamiento`}
                        value={consent.grant_method}
                      />
                    </>
                  )}
                  {questions
                    .filter(
                      ([key]) =>
                        consentQuestions.some((q) => q[0] === key) ||
                        stored.some((a) => a.question_id === key)
                    )
                    .map(([key, label]) => {
                      const answer = stored.find((a) => a.question_id === key);
                      return (
                        <Field
                          key={key}
                          label={consentCode(key) ? `${consentCode(key)} · ${label}` : label}
                          value={answer ? { answer: answer.answer, comment: answer.comment } : null}
                        />
                      );
                    })}
                  {section.code === "S05" && (
                    <Field
                      label="Referencias documentales del consentimiento"
                      value={consent.evidence}
                    />
                  )}
                  {section.code === "S06" && (
                    <>
                      <Field
                        label={`${consentCode("conclusion")} · Conclusión propuesta`}
                        value={record(consent.conclusion).decision}
                      />
                      {Boolean(record(consent.conclusion).summary) && (
                        <Field
                          label="Resumen de la conclusión (campo anterior)"
                          value={record(consent.conclusion).summary}
                        />
                      )}
                      <Field
                        label={`${consentCode("notes")} · Observaciones del consentimiento`}
                        value={consent.notes}
                      />
                    </>
                  )}
                </div>
              );
            })}
          </dl>
        </section>
      )}
      {value.lia_assessment != null && (
        <section
          aria-label={
            value.legal_basis === "interes_legitimo_art13d"
              ? "Evaluación del interés legítimo (LIA)"
              : "LIA guardada como antecedente previo"
          }
        >
          <h4 className="font-semibold">
            {value.legal_basis === "interes_legitimo_art13d"
              ? "Evaluación del interés legítimo (LIA)"
              : "LIA guardada como antecedente previo"}
          </h4>
          {value.legal_basis !== "interes_legitimo_art13d" && (
            <p>
              Se conserva para consulta. No fundamenta la base de licitud propuesta actualmente.
            </p>
          )}
          <dl className="space-y-3">
            {liaGroups.map((group) => {
              const document = record(value.lia_assessment)[group.key];
              const legacy = liaLegacyFields.filter(
                ([g, k]) => g === group.key && Boolean(record(document)[k])
              );
              return (
                <div key={group.key} className="space-y-3">
                  <h5 className="font-semibold">
                    {liaSectionCode(group.key)} · {group.label}
                  </h5>
                  {group.fields.map((f) => (
                    <Field
                      key={f.key}
                      label={`${liaFieldCode(group.key, f.key)} · ${f.label}`}
                      value={record(document)[f.key]}
                    />
                  ))}
                  {legacy.map(([, key, label]) => (
                    <Field key={key} label={label} value={record(document)[key]} />
                  ))}
                </div>
              );
            })}
          </dl>
        </section>
      )}
      <p>
        Esta vista resume la evaluación. La descarga y el detalle técnico conservan todos los
        antecedentes guardados.
      </p>
    </div>
  );
}
