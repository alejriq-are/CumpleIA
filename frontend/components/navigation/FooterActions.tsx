"use client";

// Acciones de registro al pie. Un formulario declara aquí su botón de enviar y, si la página
// tiene la barra de acciones, el botón se dibuja en ella (siempre al pie) en vez de dentro del
// formulario. El botón sigue siendo un envío nativo del mismo formulario (atributo `form`):
// no cambia ninguna regla ni validación. Sin barra (pantallas aisladas) o con el formulario
// oculto, el comportamiento es el de siempre: el botón queda en su lugar o no se muestra.
import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
  type Ref,
} from "react";
import { createPortal } from "react-dom";

/** Botón de registro en la barra: contorno azul; el principal relleno sigue siendo «Siguiente». */
export const footerButtonClass =
  "rounded border border-blue-800 bg-white px-4 py-2 text-sm font-semibold text-blue-900 hover:bg-blue-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 disabled:cursor-not-allowed disabled:opacity-50";

type Slot = { target: HTMLElement | null; setTarget: (element: HTMLElement | null) => void };
const SlotContext = createContext<Slot | null>(null);

export function FooterActionsProvider({ children }: { children: ReactNode }) {
  const [target, setTarget] = useState<HTMLElement | null>(null);
  return <SlotContext.Provider value={{ target, setTarget }}>{children}</SlotContext.Provider>;
}

/** Lugar de la barra donde se dibujan los botones de registro. `contents`: no altera la rejilla. */
export function FooterActionsSlot() {
  const slot = useContext(SlotContext);
  if (!slot) return null;
  return (
    <div
      ref={slot.setTarget as Ref<HTMLDivElement>}
      className="contents"
      data-testid="footer-actions"
    />
  );
}

export function FooterAction({
  formId,
  disabled,
  className,
  barClassName,
  children,
}: {
  /** `id` del formulario que envía el botón. */
  formId: string;
  disabled: boolean;
  /** Clase del botón cuando queda dentro del formulario. */
  className?: string;
  /** Clase del botón cuando va en la barra. */
  barClassName?: string;
  children: ReactNode;
}) {
  const slot = useContext(SlotContext);
  const marker = useRef<HTMLSpanElement>(null);
  const [visible, setVisible] = useState(true);
  const target = slot?.target ?? null;
  useEffect(() => {
    if (!target) return;
    const check = () => setVisible(!!marker.current && !marker.current.closest("[hidden]"));
    check();
    // Las secciones se ocultan con `hidden` sin desmontarse: solo se muestra el botón de la visible.
    const observer = new MutationObserver(check);
    observer.observe(document.body, {
      attributes: true,
      attributeFilter: ["hidden"],
      subtree: true,
    });
    return () => observer.disconnect();
  }, [target]);
  if (!target) {
    return (
      <button type="submit" form={formId} className={className} disabled={disabled}>
        {children}
      </button>
    );
  }
  return (
    <>
      <span ref={marker} hidden={false} aria-hidden="true" />
      {visible &&
        createPortal(
          <button type="submit" form={formId} className={barClassName} disabled={disabled}>
            {children}
          </button>,
          target
        )}
    </>
  );
}

/**
 * Barra de acciones al pie de una pantalla que no es una evaluación (p. ej. Mi organización).
 * Va al final del contenido de la pantalla y recibe los botones de registro de sus formularios.
 * Cada barra lleva su propio proveedor, para no mezclar sus botones con los de otra pantalla.
 */
export function PageActionBar({ label, hint }: { label: string; hint?: string }) {
  return (
    <nav
      aria-label={label}
      data-testid="page-action-bar"
      className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded border bg-white p-3"
    >
      <span className="text-sm">{hint}</span>
      <FooterActionsSlot />
    </nav>
  );
}
