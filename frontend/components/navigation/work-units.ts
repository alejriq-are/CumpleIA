import type { WorkLocation } from "./connected-navigation";
import type { WorkState } from "./work-unit-state";
export type WorkUnit = {
  id: string;
  label: string;
  location: WorkLocation;
  destination?: WorkLocation;
  origin: "form" | "temporary";
  state: WorkState;
};
export const workStatusLabels: Record<WorkState["status"], string> = {
  not_loaded: "Sin consultar",
  loading: "Consultando",
  ready: "Consultado sin cambios",
  edited: "Cambios sin guardar",
  saving: "Guardando",
  saved: "Guardado confirmado",
  error: "Error; revisa el formulario",
};
export const assessmentUnits: Record<
  string,
  { label: string; section: string; step?: number; temporary?: boolean }
> = {
  alcance: { label: "Revisión de alcance RAT asociado", section: "alcance", temporary: true },
  aplicabilidad: { label: "Determinación de aplicabilidad", section: "aplicabilidad" },
  base: { label: "Base de licitud y fundamento", section: "base" },
  eipd: { label: "Borrador EIPD · siete pasos", section: "eipd" },
  infancia: { label: "Antecedentes de infancia y adolescencia", section: "infancia" },
  preparar: {
    label: "Preparación de nueva versión de infancia",
    section: "preparar",
    temporary: true,
  },
  valoracion: { label: "Valoración de riesgos", section: "eipd", step: 3 },
  anexos: { label: "Anexo de respaldo en preparación", section: "anexos" },
};

// Qué debe hacer la persona para resolver cada pendiente, con el nombre exacto del botón.
export function pendingActionText(unit: WorkUnit): string {
  const id = unit.id;
  if (id.startsWith("create:"))
    return "Para resolverlo: pulsa «Crear borrador» en Evaluaciones y creación de borrador. Si no quieres crearla, usa «Descartar todos los pendientes»: «Cancelar creación» no borra los campos.";
  const kind = id.slice(id.lastIndexOf(":") + 1);
  const failed = unit.state.status === "error";
  const bar = (where: string) =>
    failed
      ? `Para resolverlo: corrige el aviso del formulario en ${where} y vuelve a pulsar «Guardar» en su barra. Si no quieres conservar los cambios, usa «Descartar todos los pendientes».`
      : `Para resolverlo: pulsa «Guardar» en la barra de ${where}. Si no quieres conservar los cambios, usa «Descartar todos los pendientes».`;
  switch (kind) {
    case "aplicabilidad":
      return bar("Determinar aplicabilidad");
    case "base":
      return bar("Base y fundamento");
    case "eipd":
      return bar("cualquiera de los siete pasos de Completar EIPD: guarda el borrador completo");
    case "valoracion":
      return bar("Valorar riesgos");
    case "infancia":
      return bar("Completar infancia y adolescencia");
    case "anexos":
      return "Para resolverlo: pulsa «Guardar anexo ficticio» en Anexos de respaldo. Si no lo quieres, usa «Descartar todos los pendientes».";
    case "preparar":
      return "Preparación temporal: se registra mediante una nueva versión documental. Para resolverlo: pulsa «Registrar nueva versión documental ficticia» en Preparar nueva versión documental de infancia, o usa «Descartar todos los pendientes».";
    case "alcance":
      return "Es una revisión de solo lectura: no se guarda nada. Se limpia al usar «Descartar todos los pendientes».";
    default:
      return unit.origin === "temporary"
        ? "Preparación temporal: se registra mediante una nueva versión documental."
        : "Formulario: utiliza su acción de guardado correspondiente. Si no quieres conservar los cambios, usa «Descartar todos los pendientes».";
  }
}
