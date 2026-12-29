"use client";
import { Fragment } from "react";
import { liaFieldCode, liaGroups, liaSectionCode, type LegalField } from "@/lib/licitud/lia-fields";
export type LegalDocument = Record<string, unknown>;
export function object(value: unknown): LegalDocument {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as LegalDocument)
    : {};
}
const inputClass = "block w-full rounded border border-slate-300 bg-white p-2 text-slate-950";
const answers = [
  ["si", "Sí"],
  ["no", "No"],
  ["pendiente", "Pendiente de analizar"],
];
export const consentQuestions = [
  ["consentimiento_libre", "¿El consentimiento es libre?"],
  ["consentimiento_informado", "¿El consentimiento es informado?"],
  ["consentimiento_especifico_finalidad", "¿Es específico para la finalidad?"],
  ["consentimiento_previo", "¿Es previo al tratamiento?"],
  ["voluntad_inequivoca", "¿La voluntad es inequívoca?"],
  ["accion_afirmativa_clara", "¿Existe una acción afirmativa clara?"],
  ["revocacion_posible", "¿Es posible revocar el consentimiento?"],
  ["revocacion_medio_equivalente", "¿La revocación dispone de un medio equivalente?"],
  ["revocacion_expedita", "¿La revocación es expedita?"],
  ["revocacion_fidedigna", "¿La revocación es fidedigna?"],
  ["revocacion_gratuita", "¿La revocación es gratuita?"],
  ["revocacion_disponible_permanentemente", "¿La revocación está disponible permanentemente?"],
  ["responsable_puede_acreditar", "¿El responsable puede acreditar el consentimiento?"],
  ["contexto_contrato_servicio", "¿Existe un contexto de contrato o servicio?"],
  ["mandatario_facultad_expresa", "¿El mandatario cuenta con facultad expresa?"],
  [
    "tratamiento_necesario_contrato_servicio",
    "¿El tratamiento es necesario para el contrato o servicio?",
  ],
] as const;
// Numeración del formulario de consentimiento. Es solo de presentación: no se guarda ni cambia las
// claves de los datos. Cada sección agrupa preguntas del contrato v1 en el orden en que se muestran.
export const consentSections = [
  { code: "S01", title: "Quién otorga y cómo", keys: ["given_by", "grant_method"] },
  {
    code: "S02",
    title: "Condiciones del consentimiento (art. 12)",
    keys: [
      "consentimiento_libre",
      "consentimiento_informado",
      "consentimiento_especifico_finalidad",
      "consentimiento_previo",
      "voluntad_inequivoca",
      "accion_afirmativa_clara",
    ],
  },
  {
    code: "S03",
    title: "Revocación",
    keys: [
      "revocacion_posible",
      "revocacion_medio_equivalente",
      "revocacion_expedita",
      "revocacion_fidedigna",
      "revocacion_gratuita",
      "revocacion_disponible_permanentemente",
    ],
  },
  {
    code: "S04",
    title: "Acreditación y contexto",
    keys: [
      "responsable_puede_acreditar",
      "contexto_contrato_servicio",
      "mandatario_facultad_expresa",
      "tratamiento_necesario_contrato_servicio",
    ],
  },
  { code: "S05", title: "Respaldo documental", keys: [] },
  { code: "S06", title: "Conclusión y notas", keys: ["conclusion", "conclusion_summary", "notes"] },
] as const;
/** Código de una pregunta o campo del consentimiento (S02-01…), o "" si no está numerado. */
export function consentCode(key: string) {
  for (const section of consentSections) {
    const index = (section.keys as readonly string[]).indexOf(key);
    if (index >= 0) return `${section.code}-${String(index + 1).padStart(2, "0")}`;
  }
  return "";
}
function SectionTitle({ code }: { code: string }) {
  const section = consentSections.find((s) => s.code === code);
  return section ? (
    <h4 className="rounded bg-blue-50 px-2 py-1 font-semibold">
      {section.code} · {section.title}
    </h4>
  ) : null;
}
function Select({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: unknown;
  options: readonly (readonly string[])[];
  onChange: (value: string) => void;
}) {
  return (
    <label className="block">
      {label}
      <select
        aria-label={label}
        className={inputClass}
        value={String(value ?? "")}
        onChange={(e) => onChange(e.target.value)}
      >
        <option value="">Sin responder</option>
        {options.map(([key, text]) => (
          <option key={key} value={key}>
            {text}
          </option>
        ))}
      </select>
    </label>
  );
}
function Text({
  label,
  value,
  onChange,
  type,
}: {
  label: string;
  value: unknown;
  onChange: (value: string) => void;
  type?: string;
}) {
  return (
    <label className="block">
      {label}
      {type ? (
        <input
          aria-label={label}
          type={type}
          className={inputClass}
          value={String(value ?? "")}
          onChange={(e) => onChange(e.target.value)}
        />
      ) : (
        <textarea
          aria-label={label}
          className={inputClass}
          value={String(value ?? "")}
          onChange={(e) => onChange(e.target.value)}
        />
      )}
    </label>
  );
}
function Response({
  label,
  value,
  onChange,
  allowNA = false,
}: {
  label: string;
  value: unknown;
  onChange: (value: unknown) => void;
  allowNA?: boolean;
}) {
  const current = object(value);
  return (
    <div className="space-y-2 rounded border p-3">
      <Select
        label={label}
        value={current.answer}
        options={
          allowNA || current.answer === "no_aplica"
            ? [...answers, ["no_aplica", "No aplica"]]
            : answers
        }
        onChange={(answer) => onChange(answer ? { ...current, answer } : null)}
      />
      <Text
        label={label + " — Fundamento"}
        value={current.comment}
        onChange={(comment) =>
          onChange({ ...current, answer: current.answer || "pendiente", comment: comment || null })
        }
      />
    </div>
  );
}
// Misma regla de comparación del servidor: sin mayúsculas ni espacios repetidos.
const canonicalText = (text: string) =>
  text.trim().normalize("NFC").toLocaleLowerCase().split(/\s+/).join(" ");
export function withRatPurpose(value: LegalDocument, purpose: string): LegalDocument {
  return {
    ...value,
    purpose_and_interest: { ...object(value.purpose_and_interest), purpose_description: purpose },
  };
}
export function LiaForm({
  value,
  onChange,
  disabled,
  applicability,
  purpose,
  onViewScope,
}: {
  value: LegalDocument;
  onChange: (value: LegalDocument) => void;
  disabled: boolean;
  applicability: Record<string, string>;
  /** Finalidad guardada de la evaluación (viene del RAT). Si existe, el campo es de solo lectura. */
  purpose?: string;
  onViewScope?: () => void;
}) {
  function update(group: string, key: string, item: unknown) {
    onChange({ ...value, schema_version: 1, [group]: { ...object(value[group]), [key]: item } });
  }
  function field(group: string, f: LegalField) {
    const current = object(value[group])[f.key];
    const code = liaFieldCode(group, f.key);
    const label = `${code} · ${f.label}`;
    if (purpose && group === "purpose_and_interest" && f.key === "purpose_description") {
      const typed = typeof current === "string" ? current : "";
      return (
        <div key={f.key} className="space-y-1">
          <h4 className="font-semibold">{label}</h4>
          <p className="rounded border border-slate-300 bg-slate-50 p-2 break-words">{purpose}</p>
          <p className="text-sm">
            Viene del RAT y no se edita aquí: la evaluación corresponde a una sola finalidad.
            {onViewScope && (
              <>
                {" "}
                <button type="button" className="text-blue-800 underline" onClick={onViewScope}>
                  Ver o corregir en Alcance de la evaluación
                </button>
              </>
            )}
          </p>
          {typed.trim() && canonicalText(typed) !== canonicalText(purpose) && (
            <p role="status" className="rounded border border-amber-300 bg-amber-50 p-2 text-sm">
              El texto guardado antes difiere de la finalidad del RAT. Al guardar se reemplazará por
              la finalidad del RAT.
            </p>
          )}
        </div>
      );
    }
    if (f.kind === "response")
      return (
        <Response
          key={f.key}
          label={label}
          value={current}
          allowNA={applicability[group + "." + f.key] === "no_aplicable"}
          onChange={(v) => update(group, f.key, v)}
        />
      );
    if (f.kind === "measures") {
      const measures = (Array.isArray(current) ? current : []) as LegalDocument[];
      return (
        <div key={f.key} className="space-y-3">
          <h4 className="font-semibold">{label}</h4>
          {measures.map((measure, index) => (
            <div className="space-y-2 rounded border p-3" key={index}>
              <Text
                label={`${code} · Medida ${index + 1} — Descripción`}
                value={measure.description}
                onChange={(v) =>
                  update(
                    group,
                    f.key,
                    measures.map((m, i) => (i === index ? { ...m, description: v } : m))
                  )
                }
              />
              <Text
                label={`${code} · Medida ${index + 1} — Impacto mitigado`}
                value={measure.mitigated_impact}
                onChange={(v) =>
                  update(
                    group,
                    f.key,
                    measures.map((m, i) =>
                      i === index ? { ...m, mitigated_impact: v || null } : m
                    )
                  )
                }
              />
              <button
                type="button"
                className="rounded border bg-blue-50 p-2"
                onClick={() =>
                  update(
                    group,
                    f.key,
                    measures.filter((_, i) => i !== index)
                  )
                }
              >
                Quitar medida {index + 1}
              </button>
            </div>
          ))}
          <button
            type="button"
            className="rounded border bg-blue-50 p-2"
            onClick={() =>
              update(group, f.key, [...measures, { description: "", mitigated_impact: null }])
            }
          >
            Agregar medida de la LIA
          </button>
        </div>
      );
    }
    return f.kind ? (
      <Select
        key={f.key}
        label={label}
        value={current}
        options={f.kind.split("|").map((v) => v.split(":"))}
        onChange={(v) => update(group, f.key, v || null)}
      />
    ) : (
      <Text
        key={f.key}
        label={label}
        value={current}
        onChange={(v) => update(group, f.key, v || null)}
      />
    );
  }
  return (
    <fieldset disabled={disabled} className="space-y-4">
      <legend className="text-xl font-semibold">LIA: análisis en borrador</legend>
      <p>
        Completa los ocho grupos. Las respuestas y la conclusión propuesta requieren revisión;
        guardar no aprueba el tratamiento. La escala de impactos LIA es distinta de la matriz EIPD.
      </p>
      {liaGroups.map((group) => (
        <fieldset key={group.key} className="space-y-3 rounded border p-4">
          <legend className="bg-blue-50 px-2 font-semibold">
            {liaSectionCode(group.key)} · {group.label}
          </legend>
          {group.fields.map((f) => field(group.key, f))}
        </fieldset>
      ))}
    </fieldset>
  );
}
export function ConsentForm({
  value,
  onChange,
  disabled,
  includesMinors = false,
}: {
  value: LegalDocument;
  onChange: (value: LegalDocument) => void;
  disabled: boolean;
  includesMinors?: boolean;
}) {
  const stored = (Array.isArray(value.answers) ? value.answers : []) as LegalDocument[];
  const contractContext = stored.find(
    (answer) => answer.question_id === "contexto_contrato_servicio"
  )?.answer;
  const evidence = (Array.isArray(value.evidence) ? value.evidence : []) as LegalDocument[];
  const conclusion = object(value.conclusion);
  function updateConclusion(key: string, item: unknown) {
    onChange({
      ...value,
      schema_version: 1,
      conclusion: { ...conclusion, [key]: item },
    });
  }
  function update(key: string, item: unknown) {
    onChange({ ...value, schema_version: 1, [key]: item });
  }
  return (
    <fieldset disabled={disabled} className="space-y-4">
      <legend className="text-xl font-semibold">Consentimiento: análisis en borrador</legend>
      <p>
        Registra únicamente datos ficticios. Esta entrega utiliza los 16 controles del contrato v1;
        no sustituye el desglose de las 19 prácticas originales ni acredita consentimiento válido.
        No aplica está disponible en las preguntas condicionales cuando las respuestas del borrador
        indican que quedan fuera de alcance. La persona revisora deberá justificarlo.
      </p>
      <SectionTitle code="S01" />
      <Select
        label={`${consentCode("given_by")} · Quién otorga el consentimiento`}
        value={value.given_by}
        options={[
          ["titular", "Titular"],
          ["representante_legal", "Representante legal"],
          ["mandatario", "Mandatario"],
        ]}
        onChange={(v) => update("given_by", v || null)}
      />
      <Select
        label={`${consentCode("grant_method")} · Método de otorgamiento`}
        value={value.grant_method}
        options={[
          ["escrito", "Escrito"],
          ["verbal", "Verbal"],
          ["electronico", "Electrónico"],
          ["acto_afirmativo", "Acto afirmativo"],
          ["otro_documentado", "Otro documentado"],
        ]}
        onChange={(v) => update("grant_method", v || null)}
      />
      {consentQuestions.map(([key, label]) => (
        <Fragment key={key}>
          {consentCode(key).endsWith("-01") && <SectionTitle code={consentCode(key).slice(0, 3)} />}
          <Response
            label={`${consentCode(key)} · ${label}`}
            value={stored.find((a) => a.question_id === key)}
            allowNA={
              (key === "mandatario_facultad_expresa" &&
                (value.given_by === "titular" || value.given_by === "representante_legal")) ||
              (key === "tratamiento_necesario_contrato_servicio" && contractContext === "no")
            }
            onChange={(item) =>
              update("answers", [
                ...stored.filter((a) => a.question_id !== key),
                ...(item ? [{ ...object(item), question_id: key }] : []),
              ])
            }
          />
        </Fragment>
      ))}
      <SectionTitle code="S05" />
      <h4 className="font-semibold">Referencias documentales del consentimiento</h4>
      <p>
        Son metadatos; escribir una referencia no adjunta un archivo ni lo vincula a un criterio.
      </p>
      {evidence.map((item, index) => (
        <fieldset key={index} className="space-y-2 rounded border p-3">
          <legend>Referencia {index + 1}</legend>
          {[
            ["evidence_type", "Tipo de evidencia"],
            ["reference", "Referencia"],
            ["obtained_on", "Fecha de obtención"],
            ["mechanism", "Mecanismo"],
            ["notes", "Notas de la evidencia"],
          ].map(([key, label]) => (
            <Text
              key={key}
              label={`${label} ${index + 1}`}
              type={key === "obtained_on" ? "date" : undefined}
              value={item[key]}
              onChange={(v) =>
                update(
                  "evidence",
                  evidence.map((m, i) =>
                    i === index ? { ...m, [key]: key === "evidence_type" ? v : v || null } : m
                  )
                )
              }
            />
          ))}
          <button
            type="button"
            className="rounded border bg-blue-50 p-2"
            onClick={() =>
              update(
                "evidence",
                evidence.filter((_, i) => i !== index)
              )
            }
          >
            Quitar referencia {index + 1}
          </button>
        </fieldset>
      ))}
      <button
        type="button"
        className="rounded border bg-blue-50 p-2"
        onClick={() =>
          update("evidence", [
            ...evidence,
            { evidence_type: "", reference: null, obtained_on: null, mechanism: null, notes: null },
          ])
        }
      >
        Agregar referencia de evidencia
      </button>
      <fieldset className="space-y-2 rounded border p-3">
        <legend className="font-semibold">S06 · Conclusión y notas</legend>
        <p>
          Declara si, a tu juicio, el consentimiento cumple las condiciones (libre, informado,
          específico, previo, inequívoco y revocable). Es una conclusión tuya: no acredita por sí
          sola un consentimiento válido.
        </p>
        {includesMinors && (
          <p role="note" className="rounded border border-blue-200 bg-blue-50 p-3 text-sm">
            El alcance incluye niños, niñas o adolescentes. Las condiciones propias de menores
            (quién otorga el consentimiento, interés superior, autonomía progresiva y autorización,
            art. 16 quáter) se documentan en Infancia y adolescencia.
          </p>
        )}
        <Select
          label={`${consentCode("conclusion")} · Conclusión propuesta`}
          value={conclusion.decision}
          options={[
            ["cumple_condiciones", "Se cumplen las condiciones"],
            ["no_cumple_condiciones", "No se cumplen las condiciones"],
            ["requiere_revision", "Requiere revisión"],
          ]}
          onChange={(v) => updateConclusion("decision", v || null)}
        />
        <Text
          label={`${consentCode("conclusion_summary")} · Resumen de la conclusión`}
          value={conclusion.summary}
          onChange={(v) => updateConclusion("summary", v || null)}
        />
      </fieldset>
      <Text
        label={`${consentCode("notes")} · Notas del consentimiento`}
        value={value.notes}
        onChange={(v) => update("notes", v || null)}
      />
    </fieldset>
  );
}
