"use client";

// Panel de apoyo de una sección de la evaluación: estado de los cambios, guía de la sección
// y espacio de Ayuda. Es de solo lectura: no guarda ni valida nada. En pantallas anchas
// reparte los tres bloques en columnas; en estrechas los apila bajo el formulario.
// El espacio «Ayuda» muestra la ayuda fija del paso cuando existe (hoy, EIPD paso 2; sin IA)
// y, si no, informa que aún no está disponible. La ayuda no escribe en el formulario ni evalúa
// lo escrito, y siempre lleva el rótulo de borrador pendiente de validación jurídica.
import { eipdHelpNotice, type EipdStepHelp } from "@/lib/licitud/eipd-help";

function HelpList({ title, items }: { title: string; items: string[] }) {
  return (
    <>
      <h3 className="mt-3 font-semibold">{title}</h3>
      <ul className="list-disc pl-5">
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </>
  );
}

export function SectionSidePanel({
  guide,
  help,
  pendingForms,
}: {
  guide?: string;
  /** Ayuda fija del paso actual; si falta, se informa que aún no está disponible. */
  help?: EipdStepHelp | null;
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
        {help ? (
          <div className="mt-1 text-sm">
            <p
              data-testid="help-notice"
              className="rounded border border-amber-300 bg-amber-50 p-2"
            >
              {eipdHelpNotice}
            </p>
            <details data-testid="help-content" className="mt-2">
              <summary className="cursor-pointer font-semibold">Ver la ayuda de este paso</summary>
              <h3 className="mt-2 font-semibold">Qué se pide</h3>
              <p>{help.asks}</p>
              <HelpList title="Qué dice la ley" items={help.law} />
              <HelpList title="Preguntas para pensarlo" items={help.questions} />
              <HelpList title="Un buen fundamento debería…" items={help.checklist} />
              <HelpList title="Señales de alerta" items={help.warnings} />
              <h3 className="mt-3 font-semibold">Ejemplo</h3>
              <p>{help.example}</p>
            </details>
          </div>
        ) : (
          <p className="mt-1 text-sm">La ayuda de esta sección estará disponible próximamente.</p>
        )}
      </section>
    </aside>
  );
}
