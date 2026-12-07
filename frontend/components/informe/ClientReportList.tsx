"use client";

// Listado de expedientes del Panel principal: el estado registrado de cada documento (EIPD, Base y
// fundamento, Infancia) y la apertura del informe de cada uno. Solo lectura: no cambia los flujos
// de revisión ni de decisión. Se consulta al pedirlo.
import { useId, useState } from "react";
import { ApiError } from "@/lib/api/client";
import {
  loadClientReport,
  loadClientReportList,
  type ClientReport,
  type ClientReportList as ReportList,
  type ReportDocumentKey,
  type ReportDocumentState,
  type ReportListItem,
} from "@/lib/api/client-report";
import { legalBases } from "@/lib/api/licitud";
import { Chip, Table, chooserClass } from "@/components/navigation/MaquetaParts";
import { documentState } from "@/lib/informe/report-labels";
import { ClientReportView } from "./ClientReportView";

const documentChoices: { key: ReportDocumentKey; label: string }[] = [
  { key: "eipd", label: "Documento EIPD" },
  { key: "base", label: "Base de licitud y fundamento" },
  { key: "infancia", label: "Infancia y adolescencia" },
];
const stateChoices: { key: "todos" | ReportDocumentState; label: string }[] = [
  { key: "todos", label: "Todos" },
  { key: "con_decision", label: "Con decisión" },
  { key: "con_revision", label: "Con revisión, sin decisión" },
  { key: "version_registrada", label: "Versión registrada, sin revisar" },
  { key: "sin_version", label: "Sin versión" },
];
const basisLabel = (value: string | null) =>
  value ? (legalBases.find(([code]) => code === value)?.[1] ?? value) : "Sin base registrada";

export function ClientReportList({
  organizationId,
  token,
}: {
  organizationId: string;
  token: () => Promise<string>;
}) {
  const group = useId();
  const [list, setList] = useState<ReportList | null>(null);
  const [state, setState] = useState<"idle" | "loading" | "error">("idle");
  const [documentKey, setDocumentKey] = useState<ReportDocumentKey>("eipd");
  const [filter, setFilter] = useState<"todos" | ReportDocumentState>("todos");
  const [report, setReport] = useState<ClientReport | null>(null);
  const [reportState, setReportState] = useState<"idle" | "loading" | "error">("idle");
  const [reportMessage, setReportMessage] = useState("");

  async function load() {
    setState("loading");
    setList(null);
    setReport(null);
    setReportState("idle");
    try {
      setList(await loadClientReportList({ organizationId, token: await token() }));
      setState("idle");
    } catch {
      setState("error");
    }
  }
  async function open(item: ReportListItem) {
    setReportState("loading");
    setReport(null);
    try {
      setReport(
        await loadClientReport({
          organizationId,
          treatmentId: item.treatment_id,
          assessmentId: item.assessment_id,
          token: await token(),
        })
      );
      setReportState("idle");
    } catch (error) {
      setReportMessage(
        error instanceof ApiError && error.status === 409
          ? "El informe no está disponible en este entorno."
          : "No se pudo consultar el informe. Intenta de nuevo más tarde."
      );
      setReportState("error");
    }
  }
  const items =
    list?.items.filter(
      (item) =>
        filter === "todos" || item.documents.find((d) => d.key === documentKey)?.state === filter
    ) ?? [];
  return (
    <section aria-label="Informes de expedientes" className="space-y-3">
      <h2 className="text-xl font-bold">Informe para el cliente</h2>
      <p className="text-sm">
        Revisa el estado registrado de cada documento de los expedientes de tu organización y abre
        el informe de cada uno. Solo lectura: no cambia revisiones ni decisiones.
      </p>
      <button
        type="button"
        onClick={() => void load()}
        disabled={state === "loading"}
        className="rounded border border-blue-800 bg-blue-800 px-3 py-2 text-sm font-semibold !text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 disabled:opacity-60"
      >
        {list ? "Actualizar expedientes" : "Ver expedientes"}
      </button>
      {state === "loading" && <p role="status">Consultando los expedientes…</p>}
      {state === "error" && (
        <p role="alert">No se pudieron consultar los expedientes. Intenta de nuevo más tarde.</p>
      )}
      {list && (
        <div className="space-y-3">
          <div role="group" aria-labelledby={`${group}-doc`} className="flex flex-wrap gap-2">
            <span id={`${group}-doc`} className="text-sm font-semibold">
              Filtrar por documento:
            </span>
            {documentChoices.map((d) => (
              <button
                key={d.key}
                type="button"
                aria-pressed={documentKey === d.key}
                className={chooserClass(documentKey === d.key)}
                onClick={() => setDocumentKey(d.key)}
              >
                {d.label}
              </button>
            ))}
          </div>
          <div role="group" aria-labelledby={`${group}-state`} className="flex flex-wrap gap-2">
            <span id={`${group}-state`} className="text-sm font-semibold">
              Estado:
            </span>
            {stateChoices.map((s) => (
              <button
                key={s.key}
                type="button"
                aria-pressed={filter === s.key}
                className={chooserClass(filter === s.key)}
                onClick={() => setFilter(s.key)}
              >
                {s.label}
              </button>
            ))}
          </div>
          <Table
            label="Expedientes"
            head={["Tratamiento", "Base de licitud", ...documentChoices.map((d) => d.label), ""]}
          >
            {items.map((item) => (
              <tr key={item.assessment_id}>
                <td>{item.treatment_name}</td>
                <td>{basisLabel(item.legal_basis)}</td>
                {documentChoices.map((d) => {
                  const doc = item.documents.find((x) => x.key === d.key);
                  const s = doc && documentState(doc);
                  return (
                    <td key={d.key} data-document={d.key}>
                      {s && <Chip tone={s.tone}>{s.label}</Chip>}
                    </td>
                  );
                })}
                <td>
                  <button
                    type="button"
                    className={chooserClass(report?.assessment_id === item.assessment_id)}
                    aria-label={`Abrir informe de ${item.treatment_name}`}
                    onClick={() => void open(item)}
                  >
                    Abrir informe
                  </button>
                </td>
              </tr>
            ))}
          </Table>
          {list.items.length === 0 && <p>Aún no hay expedientes en esta organización.</p>}
          {list.items.length > 0 && items.length === 0 && <p>No hay expedientes en este estado.</p>}
        </div>
      )}
      {reportState === "loading" && <p role="status">Consultando el informe…</p>}
      {reportState === "error" && <p role="alert">{reportMessage}</p>}
      {report && <ClientReportView report={report} />}
    </section>
  );
}
