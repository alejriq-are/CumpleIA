// Mientras llega la Autoevaluación completa para organizaciones (F4), el módulo muestra este aviso.
// El cuestionario anterior se retiró (F1b) porque su contenido no está autorizado.
export function AutoevaluacionProximamente() {
  return (
    <section
      aria-labelledby="autoevaluacion-proximamente"
      className="max-w-2xl space-y-3"
      data-testid="autoevaluacion-proximamente"
    >
      <h1 id="autoevaluacion-proximamente" className="text-2xl font-bold text-gray-900">
        Autoevaluación
      </h1>
      <p className="rounded-lg bg-blue-50 px-4 py-3 text-sm text-blue-900">
        La Autoevaluación completa para tu organización estará disponible pronto. Mientras tanto,
        puedes seguir trabajando en el inventario de tratamientos (RAT) y en las bases de licitud.
      </p>
    </section>
  );
}
