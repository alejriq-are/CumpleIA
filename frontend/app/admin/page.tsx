import Link from "next/link";

const SECCIONES = [
  {
    href: "/admin/personas",
    titulo: "Personas y suscriptoras",
    texto:
      "Registradas: quién se registró, su autoevaluación y la habilitación para crear una organización. Suscriptoras: las organizaciones y su suscripción.",
  },
  {
    href: "/admin/catalogo-autoevaluacion",
    titulo: "Catálogo de la autoevaluación",
    texto:
      "Preguntas con su riesgo base y el fundamento propuesto para cada nivel. Solo lectura, para la revisión jurídica.",
  },
  {
    href: "/admin/eipd-validation",
    titulo: "Validación EIPD",
    texto: "Consulta interna de revisiones EIPD.",
  },
  {
    href: "/admin/licitud-validation",
    titulo: "Validación de licitud",
    texto: "Consulta interna de revisiones de licitud.",
  },
];

export default function AdminHomePage() {
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">Panel interno</h1>
      <ul className="grid gap-4 sm:grid-cols-2">
        {SECCIONES.map((s) => (
          <li key={s.href}>
            <Link
              href={s.href}
              className="block h-full rounded border border-gray-200 bg-white p-4 hover:border-blue-400"
            >
              <span className="font-semibold text-blue-800">{s.titulo}</span>
              <span className="mt-1 block text-sm text-gray-600">{s.texto}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
