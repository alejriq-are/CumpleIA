"use client";

// Informe para el cliente dentro de Historial y descargas. Se consulta al pedirlo y es de solo
// lectura: no cambia los flujos de revisión ni de decisión. Si el servidor responde algo que no
// calza con el expediente, no se muestra nada.
import { useState } from "react";
import { ApiError } from "@/lib/api/client";
import { loadClientReport, type ClientReport, type ReportScope } from "@/lib/api/client-report";
import { ClientReportView } from "./ClientReportView";

export function ClientReportPanel({ scope }: { scope: () => Promise<ReportScope> }) {
  const [report, setReport] = useState<ClientReport | null>(null);
  const [state, setState] = useState<"idle" | "loading" | "error">("idle");
  const [message, setMessage] = useState("");
  async function open() {
    setState("loading");
    setReport(null);
    try {
      setReport(await loadClientReport(await scope()));
      setState("idle");
    } catch (error) {
      setMessage(
        error instanceof ApiError && error.status === 409
          ? "El informe no está disponible en este entorno."
          : "No se pudo consultar el informe. Intenta de nuevo más tarde."
      );
      setState("error");
    }
  }
  return (
    <section aria-label="Informe para el cliente" className="space-y-3">
      <h3 className="text-lg font-semibold">Informe para el cliente</h3>
      <p className="text-sm">
        Resume lo registrado en este expediente para la organización y su consultor. Solo lectura:
        no cambia revisiones ni decisiones.
      </p>
      <button
        type="button"
        onClick={() => void open()}
        disabled={state === "loading"}
        className="rounded border border-blue-800 bg-blue-800 px-3 py-2 text-sm font-semibold !text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 disabled:opacity-60"
      >
        Ver informe
      </button>
      {state === "loading" && <p role="status">Consultando el informe…</p>}
      {state === "error" && <p role="alert">{message}</p>}
      {report && <ClientReportView report={report} />}
    </section>
  );
}
