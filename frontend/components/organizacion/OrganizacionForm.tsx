"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { FooterAction, footerButtonClass } from "@/components/navigation/FooterActions";
import { ApiError, api, type OrganizationMembershipOut } from "@/lib/api/client";
import { SIZE_TABLE, classifySize, parseUf, sizeLabel } from "@/lib/organizacion/size";

const EMAIL_PATTERN = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

// Asume una sola organización por usuario, igual que el resto del espacio de trabajo
// (no existe todavía un selector/contexto global de organización activa).
export function OrganizacionForm({
  organizacion,
  onPending,
  readOnly = false,
}: {
  organizacion: OrganizationMembershipOut | null;
  onPending?: (dirty: boolean) => void;
  readOnly?: boolean;
}) {
  const router = useRouter();
  const [name, setName] = useState(organizacion?.name ?? "");
  const [rut, setRut] = useState(organizacion?.rut ?? "");
  const [industry, setIndustry] = useState(organizacion?.industry ?? "");
  // El servidor devuelve texto decimal ("30000.00"); el campo muestra el número sin ceros.
  const [salesUf, setSalesUf] = useState(
    organizacion?.annual_sales_uf ? String(Number(organizacion.annual_sales_uf)) : ""
  );
  const [address, setAddress] = useState(organizacion?.address ?? "");
  const [commune, setCommune] = useState(organizacion?.commune ?? "");
  const [region, setRegion] = useState(organizacion?.region ?? "");
  const [repName, setRepName] = useState(organizacion?.legal_representative_name ?? "");
  const [repEmail, setRepEmail] = useState(organizacion?.legal_representative_email ?? "");
  const [dpoName, setDpoName] = useState(organizacion?.dpo_name ?? "");
  const [dpoEmail, setDpoEmail] = useState(organizacion?.dpo_email ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [exito, setExito] = useState<string | null>(null);

  const uf = parseUf(salesUf);
  const fingerprint = JSON.stringify([
    name,
    rut,
    industry,
    salesUf,
    address,
    commune,
    region,
    repName,
    repEmail,
    dpoName,
    dpoEmail,
  ]);
  const [baseline, setBaseline] = useState(fingerprint);
  const pending = fingerprint !== baseline;
  useEffect(() => onPending?.(pending), [pending, onPending]);
  async function handleGuardar() {
    if (!name.trim()) {
      setError("El nombre de la organización es obligatorio.");
      return;
    }
    if (salesUf.trim() && uf === null) {
      setError("Los ingresos anuales deben ser un número en UF, sin signo negativo.");
      return;
    }
    // Misma regla que el servidor: algo@dominio.ext. El navegador solo exige «@».
    const emailOk = (value: string) => !value.trim() || EMAIL_PATTERN.test(value.trim());
    if (!emailOk(repEmail)) {
      setError("El correo del representante legal no es válido. Usa el formato nombre@dominio.cl.");
      return;
    }
    if (!emailOk(dpoEmail)) {
      setError(
        "El correo del delegado de protección de datos no es válido. Usa el formato nombre@dominio.cl."
      );
      return;
    }
    setSaving(true);
    setError(null);
    setExito(null);

    try {
      const supabase = createClient();
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session) {
        throw new Error("Tu sesión expiró. Vuelve a iniciar sesión.");
      }

      const body = {
        name: name.trim(),
        rut: rut.trim() || undefined,
        industry: industry.trim() || undefined,
        annual_sales_uf: uf === null ? undefined : String(uf),
        address: address.trim() || undefined,
        commune: commune.trim() || undefined,
        region: region.trim() || undefined,
        legal_representative_name: repName.trim() || undefined,
        legal_representative_email: repEmail.trim() || undefined,
        dpo_name: dpoName.trim() || undefined,
        dpo_email: dpoEmail.trim() || undefined,
      };

      if (organizacion) {
        await api.organizations.update(session.access_token, organizacion.id, body);
        setExito("Datos actualizados.");
      } else {
        await api.organizations.create(session.access_token, body);
        setExito("Organización creada.");
      }
      setBaseline(fingerprint);
      router.refresh();
    } catch (e) {
      setError(
        e instanceof ApiError && e.status === 403 && !organizacion
          ? "Tu cuenta aún no está habilitada para crear una organización. Cuando se valide tu pago, te habilitaremos."
          : e instanceof ApiError && e.status === 422
            ? "Revisa los datos: alguno no tiene el formato esperado (por ejemplo, un correo o los ingresos en UF)."
            : e instanceof Error
              ? e.message
              : "No se pudieron guardar los cambios."
      );
    } finally {
      setSaving(false);
    }
  }

  const inputClass =
    "mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500";
  const textField = (
    id: string,
    label: string,
    value: string,
    set: (v: string) => void,
    placeholder: string,
    type: "text" | "email" = "text"
  ) => (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-gray-700">
        {label}
      </label>
      <input
        id={id}
        type={type}
        value={value}
        onChange={(e) => set(e.target.value)}
        placeholder={placeholder || undefined}
        className={inputClass}
      />
    </div>
  );

  return (
    <form
      id="organizacion-form"
      noValidate
      className="max-w-xl space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (!saving && !readOnly) void handleGuardar();
      }}
    >
      <div>
        <label htmlFor="name" className="block text-sm font-medium text-gray-700">
          Nombre de la organización
        </label>
        <input
          id="name"
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Ej: Comercial Los Alerces SpA"
          className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
        />
      </div>

      <div>
        <label htmlFor="rut" className="block text-sm font-medium text-gray-700">
          RUT
        </label>
        <input
          id="rut"
          type="text"
          value={rut}
          onChange={(e) => setRut(e.target.value)}
          placeholder="76.111.222-3"
          className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
        />
      </div>

      <div>
        <label htmlFor="industry" className="block text-sm font-medium text-gray-700">
          Rubro / industria
        </label>
        <input
          id="industry"
          type="text"
          value={industry}
          onChange={(e) => setIndustry(e.target.value)}
          placeholder="Ej: Comercio, Salud, Servicios profesionales"
          className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
        />
      </div>

      <div>
        <label htmlFor="annual-sales-uf" className="block text-sm font-medium text-gray-700">
          Ingresos anuales por ventas, servicios y otras actividades del giro (UF)
        </label>
        <input
          id="annual-sales-uf"
          type="number"
          min="0"
          step="0.01"
          inputMode="decimal"
          value={salesUf}
          onChange={(e) => setSalesUf(e.target.value)}
          aria-describedby="annual-sales-uf-help organization-size"
          placeholder="Ej: 18000"
          className={inputClass}
        />
        <p id="annual-sales-uf-help" className="mt-1 text-xs text-gray-600">
          Con este dato se clasifica el tamaño de la empresa según la Ley N.º 20.416.
        </p>
        <p id="organization-size" className="mt-2 text-sm" aria-live="polite">
          <span className="font-medium">Tamaño de la empresa: </span>
          {uf !== null ? (
            sizeLabel(classifySize(uf))
          ) : organizacion?.size ? (
            <>
              {sizeLabel(organizacion.size)}{" "}
              <span className="text-gray-600">
                (declarado antes; ingresa los ingresos anuales para clasificarlo)
              </span>
            </>
          ) : (
            <span className="text-gray-600">Sin clasificar</span>
          )}
        </p>
        <details className="mt-2 text-sm">
          <summary className="cursor-pointer font-medium text-blue-800">
            Ver tabla de tamaños (Ley N.º 20.416)
          </summary>
          <table className="mt-2 w-full border-collapse text-left text-sm">
            <caption className="sr-only">Tamaño de empresa según ingresos anuales en UF</caption>
            <thead>
              <tr>
                <th className="border-b py-1 pr-3 font-medium">Tamaño de empresa</th>
                <th className="border-b py-1 font-medium">Ventas anuales en UF</th>
              </tr>
            </thead>
            <tbody>
              {SIZE_TABLE.map((row) => (
                <tr key={row.size}>
                  <td className="border-b py-1 pr-3">{sizeLabel(row.size)}</td>
                  <td className="border-b py-1">{row.range}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </details>
      </div>

      <fieldset className="space-y-4">
        <legend className="text-sm font-semibold text-gray-900">Domicilio</legend>
        {textField("address", "Dirección", address, setAddress, "Ej: Av. Providencia 1234, of. 5")}
        {textField("commune", "Comuna", commune, setCommune, "Ej: Providencia")}
        {textField("region", "Región", region, setRegion, "Ej: Región Metropolitana")}
      </fieldset>

      <fieldset className="space-y-4">
        <legend className="text-sm font-semibold text-gray-900">Representante legal</legend>
        {textField("rep-name", "Nombre", repName, setRepName, "")}
        {textField("rep-email", "Correo", repEmail, setRepEmail, "", "email")}
      </fieldset>

      <fieldset className="space-y-4">
        <legend className="text-sm font-semibold text-gray-900">
          Delegado de protección de datos
        </legend>
        {textField("dpo-name", "Nombre", dpoName, setDpoName, "")}
        {textField("dpo-email", "Correo", dpoEmail, setDpoEmail, "", "email")}
      </fieldset>

      {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
      {exito && <p className="rounded-lg bg-green-50 px-3 py-2 text-sm text-green-700">{exito}</p>}

      <FooterAction
        formId="organizacion-form"
        disabled={saving || readOnly}
        className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50"
        barClassName={footerButtonClass}
      >
        {saving ? "Guardando…" : organizacion ? "Guardar cambios" : "Crear organización"}
      </FooterAction>
    </form>
  );
}
