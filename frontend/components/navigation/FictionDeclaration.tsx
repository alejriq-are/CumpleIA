"use client";
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";

type Shared = { declared: boolean; setDeclared: (value: boolean) => void };
const FictionContext = createContext<Shared | null>(null);

/** Declaración única por sesión: la casilla vive en la cinta superior del espacio conectado. */
export function FictionDeclarationProvider({ children }: { children: ReactNode }) {
  const [declared, setDeclaredState] = useState(false);
  const setDeclared = useCallback((value: boolean) => setDeclaredState(value), []);
  const value = useMemo(() => ({ declared, setDeclared }), [declared, setDeclared]);
  return <FictionContext.Provider value={value}>{children}</FictionContext.Provider>;
}

export function FictionRibbonCheckbox() {
  const shared = useContext(FictionContext);
  if (!shared) return null;
  return (
    <label className="fiction-ribbon-check">
      <input
        type="checkbox"
        checked={shared.declared}
        onChange={(e) => shared.setDeclared(e.target.checked)}
      />{" "}
      Declaro que esta sesión usa solo datos ficticios
    </label>
  );
}

/**
 * Devuelve [declarado, setter, compartido]. Dentro del espacio conectado la declaración es la de
 * la sesión (el setter local no la altera: solo la cinta la cambia) y los formularios no
 * muestran su propia casilla. Fuera de él (p. ej. pruebas aisladas) funciona como estado local.
 */
export function useFictionDeclaration(): [boolean, (value: boolean) => void, boolean] {
  const shared = useContext(FictionContext);
  const [local, setLocal] = useState(false);
  const noop = useCallback(() => {}, []);
  return shared ? [shared.declared, noop, true] : [local, setLocal, false];
}
