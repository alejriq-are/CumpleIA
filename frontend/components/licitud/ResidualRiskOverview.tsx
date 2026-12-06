"use client";
import type { RiskEvaluation } from "@/lib/api/assessment-support";
import { Level } from "./EipdRiskTable";
import { residualLevelLabels, residualRows } from "@/lib/licitud/residual-check";

type Value = Record<string, unknown>;

// Solo lectura: reúne por riesgo lo ya registrado en los pasos 3, 4 y 5 para decidir la conclusión.
export function ResidualRiskOverview({
  value,
  valuation,
}: {
  value: Value;
  valuation?: RiskEvaluation | null;
}) {
  const list = residualRows(value, valuation);
  const current = valuation?.current ? valuation : null;
  const cell = "whitespace-pre-wrap break-words border border-slate-300 p-3 align-top";
  return (
    <section
      aria-label="Riesgo residual por riesgo"
      className="space-y-3 rounded border border-slate-300 p-3"
    >
      <h3 className="rounded bg-blue-100 p-2 text-base font-semibold text-blue-950">
        Riesgo residual de cada riesgo (solo lectura)
      </h3>
      <p className="text-sm">
        Es un resumen de lo guardado en Describir riesgos, Valorar riesgos y Medidas de mitigación;
        no se edita aquí. La conclusión general está más abajo. Los niveles son orientativos y no
        autorizan el tratamiento.{" "}
        {current
          ? `Valoración guardada, revisión ${current.revision}.`
          : valuation
            ? `La valoración revisión ${valuation.revision} es histórica: sus niveles no se muestran como actuales.`
            : "Sin valoración vigente: completa y guarda Valorar riesgos para ver los niveles."}
      </p>
      {list.length === 0 ? (
        <p>
          Aún no hay riesgos registrados. Descríbelos en la sección Describir riesgos y asígnales un
          código; después aparecerán aquí.
        </p>
      ) : (
        <div
          role="region"
          tabIndex={0}
          aria-label="Riesgo residual por riesgo; desplazamiento horizontal"
          className="max-w-full overflow-x-auto rounded border border-slate-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-700"
        >
          <table
            aria-label="Riesgo residual por riesgo"
            className="w-full min-w-[760px] border-collapse text-left"
          >
            <thead className="bg-blue-900 text-white">
              <tr>
                {[
                  "Riesgo",
                  "Residual previsto",
                  "Residual actual verificado",
                  "Medidas asociadas (implementación declarada)",
                  "Conclusión de este riesgo",
                ].map((title) => (
                  <th key={title} scope="col" className={cell}>
                    {title}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {list.map((row, index) => (
                <tr key={index} className="bg-white even:bg-slate-50">
                  <th scope="row" className={`${cell} font-semibold`}>
                    {row.riskId || `Sin identificador ${index + 1}`}
                    {row.description && (
                      <span className="block font-normal">
                        {row.description.length > 90
                          ? `${row.description.slice(0, 90)}…`
                          : row.description}
                      </span>
                    )}
                  </th>
                  <td className={cell}>
                    <Level
                      level={row.projected ?? undefined}
                      stale={!current && !!valuation}
                      none={!valuation}
                    />
                  </td>
                  <td className={cell}>
                    <Level
                      level={row.residual ?? undefined}
                      stale={!current && !!valuation}
                      none={!valuation}
                    />
                  </td>
                  <td className={cell}>
                    {row.measures.length
                      ? row.measures.map((m) => `${m.id}: ${m.implemented}`).join("; ")
                      : "Sin medidas asociadas"}
                  </td>
                  <td className={cell}>
                    {row.conclusion
                      ? (residualLevelLabels[row.conclusion] ?? row.conclusion)
                      : "Sin concluir"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {list.length > 0 && (
        <p className="text-sm">
          La conclusión de cada riesgo se registra en las fichas «Conclusión residual por riesgo»,
          más abajo. Esta tabla solo resume lo guardado y la valoración; no decide el nivel.
        </p>
      )}
    </section>
  );
}
