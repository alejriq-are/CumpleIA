"use client";
import { encodeWork } from "@/components/navigation/connected-navigation";

// Las facultades de revisar y decidir se otorgan y revocan en un solo lugar: Mi organización →
// Facultades sobre los documentos. Las pantallas de versiones solo muestran el enlace.
export function FacultiesLink({
  organizationId,
  treatmentId,
  assessmentId,
}: {
  organizationId: string;
  treatmentId: string;
  // El RAT se administra por actividad: no tiene evaluación.
  assessmentId?: string;
}) {
  return (
    <p className="text-sm" data-testid="faculties-link">
      Las facultades de revisión y decisión se otorgan y revocan, y se consulta su historial, en{" "}
      <a
        href={encodeWork({
          module: "organizacion",
          section: "facultades",
          organizationId,
          treatmentId,
          assessmentId: assessmentId ?? "",
          step: 0,
        })}
        className="font-semibold text-blue-800 underline"
      >
        Mi organización → Facultades sobre los documentos
      </a>
      .
    </p>
  );
}
