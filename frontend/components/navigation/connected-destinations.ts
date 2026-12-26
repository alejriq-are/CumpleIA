import { documentLabels } from "@/lib/licitud/document-labels";
import { modules, type ModuleId } from "./prototype-data";
import { eipdSections, ratSections, type WorkLocation } from "./connected-navigation";

// Visible names belong to destinations; route IDs and server values stay unchanged.
export const connectedDestinations = {
  rat: {
    catalogo: "Inventario de tratamientos",
    resumen: "Inventario de tratamientos",
    nuevo: "Nueva actividad",
  },
  diagnostico: {
    cuestionario: "Cuestionario",
    resultados: "Resultado de la autoevaluación",
    informe: "Resultado de la autoevaluación",
  },
  licitud: {
    catalogo: "Actividad y evaluaciones",
    resumen: "Resumen de la evaluación",
    aplicabilidad: "Determinar aplicabilidad",
    alcance: "Alcance de la evaluación",
    base: "Base y fundamento",
    anexos: "Anexos de respaldo",
    infancia: "Completar infancia y adolescencia",
    preparar: documentLabels.prepareChild,
    revisar: "Versiones registradas",
    historial: "Historial y descargas",
  },
  documentos: {
    referencias: "Referencias normativas",
    plantillas: "Plantillas",
    politicas: "Mis políticas",
    historial: "Historial y descargas",
  },
  organizacion: {
    resumen: "Datos de la organización",
    personas: "Personas y roles",
    facultades: "Facultades sobre los documentos",
  },
  evidencia: {
    resumen: "Resumen",
    evidencias: "Evidencias",
    paquetes: "Paquetes de exportación",
    bitacora: "Bitácora e integridad",
  },
} as const;

// El paso 1 (antes «Borrador EIPD guardado») ya no existe: el borrador se ve en Completar EIPD.
// Se conserva la numeración para no romper enlaces guardados.
export const savedDocumentSections = [
  { step: 3, label: "Alcance guardado de la evaluación" },
  { step: 2, label: "Versiones de Base y fundamento" },
  { step: 0, label: "Versiones EIPD" },
  { step: 4, label: "Versiones de infancia y adolescencia" },
] as const;
// Cada documento tiene su propia entrada; los otros pasos son consultas de solo lectura.
export const savedDocumentSteps = { eipd: 0, base: 2, infancia: 4 } as const;

export function connectedDestinationLabel(
  location: WorkLocation,
  diagnosticItems: { id: string; label: string }[] = []
): string {
  if (location.module === "diagnostico") {
    const section = diagnosticItems.find((item) => item.id === location.section);
    if (section) return section.label;
  }
  if (location.module === "rat") {
    const section = ratSections.find(([id]) => id === location.section);
    if (section) return section[1];
  }
  if (location.module === "licitud" && location.section === "eipd")
    return eipdSections[location.step];
  if (location.module === "licitud" && location.section === "revisar" && location.step)
    return (
      savedDocumentSections.find((item) => item.step === location.step)?.label ??
      connectedDestinations.licitud.revisar
    );
  const destinations: Partial<Record<ModuleId, Readonly<Record<string, string>>>> =
    connectedDestinations;
  const label = destinations[location.module]?.[location.section];
  return label ?? modules.find((item) => item.id === location.module)?.title ?? "Panel principal";
}
