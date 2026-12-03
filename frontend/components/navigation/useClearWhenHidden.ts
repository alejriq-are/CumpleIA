"use client";

import { useEffect, useRef } from "react";

// Las secciones de la evaluación se ocultan, no se desmontan. Sin esto, un aviso «guardado» de
// un formulario seguía visible al volver a la sección, mucho después de haber guardado.
// Vigila el elemento raíz del formulario y ejecuta `clear` cuando la sección se oculta.
export function useClearWhenHidden<T extends HTMLElement>(clear: () => void) {
  const ref = useRef<T>(null);
  const latest = useRef(clear);
  latest.current = clear;
  useEffect(() => {
    const element = ref.current;
    if (!element || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => {
      if (element.offsetParent === null) latest.current();
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return ref;
}
