"use client";

// Panel de apoyo de una sección de la evaluación: estado de los cambios, guía de la sección
// y espacio de Ayuda. Es de solo lectura: no guarda ni valida nada. En pantallas anchas
// reparte los tres bloques en columnas; en estrechas los apila bajo el formulario.
// El espacio «Ayuda» queda reservado para la ayuda con IA (propuesta de IA, Fase 1); mientras
// tanto solo informa que aún no está disponible y no ofrece contenido jurídico.
export function SectionSidePanel({
  guide,
  pendingForms,
}: {
  guide?: string;
  /** Formularios de la sección con cambios sin guardar. */
  pendingForms: number;
}) {
  return (
    <aside
      aria-label="Apoyo de la sección"
      data-testid="section-side-panel"
      className="mt-6 grid gap-3 rounded border bg-white p-3 md:grid-cols-3"
    >
      <section aria-labelledby="side-status-title" data-testid="section-status">
        <h2 id="side-status-title" className="font-semibold">
          Estado de la sección
        </h2>
        <p className="mt-1 text-sm">
          {pendingForms === 0
            ? "Cambios por guardar: ninguno."
            : pendingForms === 1
              ? "Cambios por guardar: 1 formulario."
              : `Cambios por guardar: ${pendingForms} formularios.`}
        </p>
      </section>
      {guide ? (
        <details data-testid="section-guide">
          <summary className="cursor-pointer font-semibold">Guía de esta sección</summary>
          <p className="mt-2">{guide}</p>
        </details>
      ) : (
        <div aria-hidden="true" className="hidden md:block" />
      )}
      <section aria-labelledby="side-help-title" data-testid="section-help">
        <h2 id="side-help-title" className="font-semibold">
          Ayuda
        </h2>
        <p className="mt-1 text-sm">La ayuda de esta sección estará disponible próximamente.</p>
      </section>
    </aside>
  );
}
