"use client";
import { Fragment, type ReactNode } from "react";
import { consentHelp, liaHelp } from "@/lib/licitud/field-help";
import { FieldHelpPanel } from "./FieldHelpPanel";
import {
  liaFieldCode,
  liaGroups,
  liaSectionCode,
  type FieldRequirement,
  type LegalField,
} from "@/lib/licitud/lia-fields";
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
  ["otorgamiento_expedito", "¿El medio para otorgar el consentimiento es expedito?"],
  ["otorgamiento_fidedigno", "¿El medio para otorgar el consentimiento es fidedigno?"],
  ["otorgamiento_gratuito", "¿El medio para otorgar el consentimiento es gratuito?"],
  [
    "otorgamiento_disponible_permanentemente",
    "¿El medio para otorgar el consentimiento está disponible permanentemente?",
  ],
  ["consentimiento_libre", "¿El consentimiento es libre?"],
  ["consentimiento_informado", "¿El consentimiento es informado?"],
  ["consentimiento_especifico_finalidad", "¿Es específico para la finalidad?"],
  ["consentimiento_previo", "¿Es previo al tratamiento?"],
  [
    "voluntad_inequivoca",
    "¿La voluntad es inequívoca, mediante una declaración o un acto afirmativo claro?",
  ],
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
/** Pregunta que el formulario ya no hace (se fusionó con «voluntad_inequivoca»): solo para leer. */
export const consentLegacyQuestions = [
  ["accion_afirmativa_clara", "¿Existe una acción afirmativa clara? (pregunta anterior)"],
] as const;
export const consentReadQuestions: readonly (readonly [string, string])[] = [
  ...consentQuestions,
  ...consentLegacyQuestions,
];
// Numeración del formulario de consentimiento. Es solo de presentación: no se guarda ni cambia las
// claves de los datos. Cada sección agrupa preguntas del contrato v1 en el orden en que se muestran.
export const consentSections = [
  {
    code: "S01",
    title: "Quién otorga y cómo",
    keys: [
      "given_by",
      "grant_method",
      "otorgamiento_expedito",
      "otorgamiento_fidedigno",
      "otorgamiento_gratuito",
      "otorgamiento_disponible_permanentemente",
    ],
  },
  {
    code: "S02",
    title: "Condiciones del consentimiento (art. 12)",
    keys: [
      "consentimiento_libre",
      "consentimiento_informado",
      "consentimiento_especifico_finalidad",
      "consentimiento_previo",
      "voluntad_inequivoca",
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
  { code: "S06", title: "Conclusión y observaciones", keys: ["conclusion", "notes"] },
] as const;
/** Código de una pregunta o campo del consentimiento (S02-01…), o "" si no está numerado. */
export function consentCode(key: string) {
  for (const section of consentSections) {
    const index = (section.keys as readonly string[]).indexOf(key);
    if (index >= 0) return `${section.code}-${String(index + 1).padStart(2, "0")}`;
  }
  return "";
}
const requirementLabel: Record<FieldRequirement, string> = {
  obligatoria: "Obligatoria",
  condicional: "Condicional",
  opcional: "Opcional",
};
const requirementHelp: Record<FieldRequirement, string> = {
  obligatoria:
    "Si queda sin responder, la persona revisora no podrá entregar un resultado Favorable.",
  condicional:
    "Se completa solo cuando la habilita otra respuesta. Si está habilitada y queda vacía, no podrá entregarse un resultado Favorable.",
  opcional: "No bloquea el resultado Favorable; suma solidez a la evaluación.",
};
type Enabling = { enabled: boolean; notice: string };
/** Marca de obligatoriedad, aviso de habilitación y bloqueo de la pregunta condicional. */
function Framed({
  req,
  enabling,
  helpKey,
  code,
  children,
}: {
  req: FieldRequirement;
  enabling?: Enabling | null;
  /** Clave de la ayuda: «grupo.campo» en LIA o la pregunta en Consentimiento. */
  helpKey?: string;
  code?: string;
  children: ReactNode;
}) {
  const help = helpKey ? (liaHelp[helpKey] ?? consentHelp[helpKey]) : undefined;
  const blocked = Boolean(enabling && !enabling.enabled);
  return (
    <div className="space-y-1 rounded" data-field-code={code} tabIndex={code ? -1 : undefined}>
      <p className="text-sm text-slate-800">
        <span className="mr-1 rounded border border-slate-400 bg-slate-100 px-1.5 py-0.5 font-semibold">
          {requirementLabel[req]}
        </span>
        {requirementHelp[req]}
      </p>
      {blocked && enabling && (
        <p role="note" className="rounded border border-amber-300 bg-amber-50 p-2 text-sm">
          {enabling.notice}
        </p>
      )}
      {help && code && <FieldHelpPanel code={code} help={help} req={req} />}
      <fieldset disabled={blocked} className="min-w-0 space-y-2 border-0 p-0">
        {children}
      </fieldset>
    </div>
  );
}
function SupportNotice({
  document,
  name,
  count,
  onViewAnnexes,
}: {
  document: "consentimiento" | "lia";
  name: string;
  count: number | null | undefined;
  onViewAnnexes?: () => void;
}) {
  return (
    <section
      aria-label={`Respaldo documental de ${name}`}
      className="space-y-2 rounded border border-blue-200 bg-blue-50 p-3 text-sm"
    >
      <p>
        Si tienes respaldo de este análisis, súbelo en la pestaña «Anexos de respaldo» e indica que
        respalda el documento «{name}» y, si quieres, la sección o pregunta. Es un dato de
        referencia: el sistema no evalúa el contenido del anexo.
      </p>
      <p>
        {count == null
          ? "Aún no se han consultado los anexos de esta evaluación."
          : `Anexos que respaldan ${document === "lia" ? "la LIA" : "el consentimiento"}: ${count}.`}
      </p>
      {onViewAnnexes && (
        <button
          type="button"
          className="rounded border border-blue-400 bg-white p-2"
          onClick={onViewAnnexes}
        >
          Ir a Anexos de respaldo
        </button>
      )}
    </section>
  );
}
type AnnexRef = { supports_document?: string | null };
const supporting = (annexes: AnnexRef[] | null | undefined, document: string) =>
  annexes ? annexes.filter((a) => a.supports_document === document).length : null;
const shown = (item: unknown) =>
  typeof item === "string" && item.trim() ? item : "Pendiente de completar";
const liaBenefitHolders: Record<string, string[]> = {
  controller_benefit: ["responsable", "ambos"],
  third_party_benefit: ["tercero", "ambos"],
};
const ratBased: Record<string, string> = {
  informed_at_direct_collection: "el origen de los datos del RAT (datos recogidos del titular)",
  third_party_information: "el origen de los datos del RAT (datos obtenidos de terceros)",
  special_rules_description: "los regímenes especiales del RAT",
  vulnerable_people_impact: "los datos de niños, adolescentes o grupos vulnerables del RAT",
};
function liaEnabling(
  group: string,
  key: string,
  value: LegalDocument,
  applicability: Record<string, string>
): Enabling | null {
  const code = (g: string, k: string) => liaFieldCode(g, k);
  if (key in liaBenefitHolders) {
    const holder = object(value.purpose_and_interest).interest_holder;
    return {
      enabled: typeof holder === "string" && liaBenefitHolders[key].includes(holder),
      notice: `Se habilita al responder ${code("purpose_and_interest", "interest_holder")} con ${
        key === "controller_benefit" ? "«Responsable» o «Ambos»" : "«Tercero» o «Ambos»"
      }.`,
    };
  }
  if (key === "relationship_description") {
    const prior = object(object(value.reasonable_expectations).prior_relationship).answer;
    return {
      enabled: prior === "si",
      notice: `Se habilita al responder «Sí» en ${code("reasonable_expectations", "prior_relationship")}.`,
    };
  }
  if (key in ratBased) {
    return {
      enabled: applicability[`${group}.${key}`] !== "no_aplicable",
      notice: `No aplica en esta evaluación: se habilita según ${ratBased[key]}.`,
    };
  }
  if (key === "measures") {
    const impact = object(value.impact);
    const high = [impact.severity, impact.likelihood].some((r) => r === "media" || r === "alta");
    const yes = [
      "loss_of_control",
      "reasonable_opposition_likelihood",
      "relevant_unmitigated_impacts",
    ]
      .map((k) => object(impact[k]).answer)
      .includes("si");
    return {
      enabled: high || yes,
      notice: `Se habilita cuando ${code("impact", "severity")} o ${code("impact", "likelihood")} sea Media o Alta, o cuando ${code("impact", "loss_of_control")}, ${code("impact", "reasonable_opposition_likelihood")} o ${code("impact", "relevant_unmitigated_impacts")} sea «Sí».`,
    };
  }
  return null;
}
function LiaSummary({ value }: { value: LegalDocument }) {
  const interest = object(value.purpose_and_interest);
  const necessity = object(value.necessity);
  const impact = object(value.impact);
  const measures = (
    Array.isArray(object(value.safeguards).measures) ? object(value.safeguards).measures : []
  ) as LegalDocument[];
  const rows: [string, string][] = [
    ["Interés identificado", shown(interest.legitimate_interest)],
    [
      "Necesidad y proporcionalidad",
      `${shown(necessity.necessity_analysis)} / ${shown(necessity.proportionality_analysis)}`,
    ],
    [
      "Impactos principales",
      `${shown(impact.negative_effects)} (gravedad: ${shown(impact.severity)}; probabilidad: ${shown(impact.likelihood)})`,
    ],
    [
      "Salvaguardas relevantes",
      measures.length
        ? measures.map((m) => shown(m.description)).join("; ")
        : "Sin medidas registradas",
    ],
  ];
  return (
    <section
      aria-label="Resumen del análisis"
      className="space-y-2 rounded border border-slate-300 bg-slate-50 p-3"
    >
      <h4 className="font-semibold">Resumen del análisis (armado con tus respuestas anteriores)</h4>
      <p className="text-sm">
        Solo lectura: se arma con lo que respondiste antes. Corrige cada dato en su pregunta.
      </p>
      <dl className="space-y-1">
        {rows.map(([title, text]) => (
          <div key={title}>
            <dt className="font-semibold">{title}</dt>
            <dd className="break-words whitespace-pre-wrap">{text}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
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
  annexes,
  onViewAnnexes,
}: {
  value: LegalDocument;
  onChange: (value: LegalDocument) => void;
  disabled: boolean;
  applicability: Record<string, string>;
  /** Finalidad guardada de la evaluación (viene del RAT). Si existe, el campo es de solo lectura. */
  purpose?: string;
  onViewScope?: () => void;
  /** Anexos guardados de la evaluación (null si aún no se consultan). */
  annexes?: AnnexRef[] | null;
  onViewAnnexes?: () => void;
}) {
  function update(group: string, key: string, item: unknown) {
    onChange({ ...value, schema_version: 1, [group]: { ...object(value[group]), [key]: item } });
  }
  function field(group: string, f: LegalField) {
    return (
      <Framed
        key={f.key}
        req={f.req ?? "obligatoria"}
        enabling={liaEnabling(group, f.key, value, applicability)}
        helpKey={`${group}.${f.key}`}
        code={liaFieldCode(group, f.key)}
      >
        {fieldControl(group, f)}
      </Framed>
    );
  }
  function fieldControl(group: string, f: LegalField) {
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
      <p role="note" className="rounded border border-blue-200 bg-blue-50 p-3 text-sm">
        Cada pregunta indica si es Obligatoria, Condicional u Opcional. Si una pregunta obligatoria
        queda sin responder, la persona revisora no podrá entregar un resultado Favorable. Las
        condicionales solo se completan cuando las habilita otra respuesta o el RAT; las opcionales
        no bloquean.
      </p>
      {liaGroups.map((group) => (
        <fieldset key={group.key} className="space-y-3 rounded border p-4">
          <legend className="bg-blue-50 px-2 font-semibold">
            {liaSectionCode(group.key)} · {group.label}
          </legend>
          {group.key === "conclusion" && <LiaSummary value={value} />}
          {group.fields.map((f) => field(group.key, f))}
        </fieldset>
      ))}
      <SupportNotice
        document="lia"
        name="LIA"
        count={supporting(annexes, "lia")}
        onViewAnnexes={onViewAnnexes}
      />
    </fieldset>
  );
}
export function ConsentForm({
  value,
  onChange,
  disabled,
  includesMinors = false,
  annexes,
  onViewAnnexes,
}: {
  value: LegalDocument;
  onChange: (value: LegalDocument) => void;
  disabled: boolean;
  includesMinors?: boolean;
  /** Anexos guardados de la evaluación (null si aún no se consultan). */
  annexes?: AnnexRef[] | null;
  onViewAnnexes?: () => void;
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
  function enabling(key: string): Enabling | null {
    if (key === "mandatario_facultad_expresa")
      return {
        enabled: value.given_by === "mandatario",
        notice: `Se habilita al elegir «Mandatario» en ${consentCode("given_by")}.`,
      };
    if (key === "tratamiento_necesario_contrato_servicio")
      return {
        enabled: contractContext === "si",
        notice: `Se habilita al responder «Sí» en ${consentCode("contexto_contrato_servicio")}.`,
      };
    return null;
  }
  const conditionalQuestions = [
    "mandatario_facultad_expresa",
    "tratamiento_necesario_contrato_servicio",
  ];
  return (
    <fieldset disabled={disabled} className="space-y-4">
      <legend className="text-xl font-semibold">Consentimiento: análisis en borrador</legend>
      <p>
        Registra únicamente datos ficticios. Esta entrega utiliza los controles del contrato v1; no
        sustituye el desglose de las 19 prácticas originales ni acredita consentimiento válido. Las
        preguntas condicionales se habilitan solo cuando otra respuesta las hace aplicables.
      </p>
      <p role="note" className="rounded border border-blue-200 bg-blue-50 p-3 text-sm">
        Cada pregunta indica si es Obligatoria, Condicional u Opcional. Si una pregunta obligatoria
        queda sin responder, la persona revisora no podrá entregar un resultado Favorable. Las
        condicionales solo se completan cuando las habilita otra respuesta; las opcionales no
        bloquean.
      </p>
      <SectionTitle code="S01" />
      <Framed req="obligatoria" helpKey="given_by" code={consentCode("given_by")}>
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
      </Framed>
      <Framed req="obligatoria" helpKey="grant_method" code={consentCode("grant_method")}>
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
      </Framed>
      {consentQuestions.map(([key, label]) => (
        <Fragment key={key}>
          {consentCode(key).endsWith("-01") && <SectionTitle code={consentCode(key).slice(0, 3)} />}
          <Framed
            req={conditionalQuestions.includes(key) ? "condicional" : "obligatoria"}
            enabling={enabling(key)}
            helpKey={key}
            code={consentCode(key)}
          >
            <Response
              label={`${consentCode(key)} · ${label}`}
              value={stored.find((a) => a.question_id === key)}
              onChange={(item) =>
                update("answers", [
                  ...stored.filter((a) => a.question_id !== key),
                  ...(item ? [{ ...object(item), question_id: key }] : []),
                ])
              }
            />
          </Framed>
        </Fragment>
      ))}
      {stored
        .filter((a) => a.question_id === "accion_afirmativa_clara")
        .map((a) => (
          <p
            key="accion_afirmativa_clara"
            role="note"
            className="rounded border border-amber-300 bg-amber-50 p-2 text-sm"
          >
            Este borrador tiene una respuesta anterior a «¿Existe una acción afirmativa clara?»:{" "}
            {String(a.answer)}. Esa pregunta se fusionó con {consentCode("voluntad_inequivoca")};
            revisa que su respuesta la considere.
          </p>
        ))}
      <SectionTitle code="S05" />
      <SupportNotice
        document="consentimiento"
        name="Consentimiento"
        count={supporting(annexes, "consentimiento")}
        onViewAnnexes={onViewAnnexes}
      />
      {evidence.length > 0 && (
        <section
          aria-label="Referencias documentales anteriores"
          className="space-y-1 rounded border p-3 text-sm"
        >
          <h4 className="font-semibold">Referencias documentales anteriores (solo lectura)</h4>
          <ul className="list-disc pl-5">
            {evidence.map((item, index) => (
              <li key={index}>
                {shown(item.evidence_type)}
                {typeof item.reference === "string" && item.reference ? ` — ${item.reference}` : ""}
              </li>
            ))}
          </ul>
        </section>
      )}
      <fieldset className="space-y-2 rounded border p-3">
        <legend className="font-semibold">S06 · Conclusión y observaciones</legend>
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
        <Framed req="obligatoria" helpKey="conclusion" code={consentCode("conclusion")}>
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
        </Framed>
        {typeof conclusion.summary === "string" && conclusion.summary.trim() && (
          <p role="note" className="rounded border border-slate-300 bg-slate-50 p-2 text-sm">
            Resumen anterior de la conclusión (solo lectura; ahora se escribe en Observaciones):{" "}
            {conclusion.summary}
          </p>
        )}
        <Framed req="opcional" helpKey="notes" code={consentCode("notes")}>
          <Text
            label={`${consentCode("notes")} · Observaciones`}
            value={value.notes}
            onChange={(v) => update("notes", v || null)}
          />
        </Framed>
      </fieldset>
    </fieldset>
  );
}
