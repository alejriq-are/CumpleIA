"use client";
import { createContext, useContext } from "react";

/** Permite ir a una pregunta del formulario desde otra pestaña (p. ej. los requisitos de una versión). */
export const FieldNavigationContext = createContext<((code: string) => void) | null>(null);
export const useFieldNavigation = () => useContext(FieldNavigationContext);
