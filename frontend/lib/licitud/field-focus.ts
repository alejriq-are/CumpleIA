// Lleva el foco a una pregunta del formulario de LIA o Consentimiento por su código (S01-03…).
// Solo mueve la pantalla: no cambia respuestas ni resultados.
export function focusField(code: string): boolean {
  const target = document.querySelector<HTMLElement>(`[data-field-code="${code}"]`);
  if (!target || target.getClientRects().length === 0) return false;
  target.scrollIntoView({ block: "center", behavior: "smooth" });
  const control = target.querySelector<HTMLElement>(
    "input:not([disabled]), select:not([disabled]), textarea:not([disabled])"
  );
  (control ?? target).focus({ preventScroll: true });
  target.classList.add("ring-2", "ring-blue-600");
  window.setTimeout(() => target.classList.remove("ring-2", "ring-blue-600"), 2500);
  return true;
}
