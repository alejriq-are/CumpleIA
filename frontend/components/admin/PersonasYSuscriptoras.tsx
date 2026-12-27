"use client";

import { useState } from "react";
import { PersonasRegistradas, type PersonasRegistradasProps } from "./PersonasRegistradas";
import {
  SuscriptorasOrganizaciones,
  type SuscriptorasOrganizacionesProps,
} from "./SuscriptorasOrganizaciones";

type Tab = "registradas" | "suscriptoras";

const TABS: { id: Tab; label: string }[] = [
  { id: "registradas", label: "Registradas" },
  { id: "suscriptoras", label: "Suscriptoras" },
];

// Dos vistas de un mismo panel: personas con cuenta (para habilitar) y organizaciones suscriptoras.
export function PersonasYSuscriptoras(
  props: PersonasRegistradasProps & SuscriptorasOrganizacionesProps
) {
  const [tab, setTab] = useState<Tab>("registradas");
  return (
    <div className="space-y-6">
      <div role="tablist" aria-label="Personas y suscriptoras" className="flex gap-2 border-b">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            id={`tab-${t.id}`}
            aria-selected={tab === t.id}
            aria-controls={`panel-${t.id}`}
            onClick={() => setTab(t.id)}
            className={`-mb-px border-b-2 px-4 py-2 text-sm font-medium ${
              tab === t.id
                ? "border-blue-700 text-blue-800"
                : "border-transparent text-gray-600 hover:text-gray-900"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>
      <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`}>
        {tab === "registradas" ? (
          <PersonasRegistradas
            loadPeople={props.loadPeople}
            grant={props.grant}
            revoke={props.revoke}
            loadHistory={props.loadHistory}
          />
        ) : (
          <SuscriptorasOrganizaciones loadOrganizations={props.loadOrganizations} />
        )}
      </div>
    </div>
  );
}
