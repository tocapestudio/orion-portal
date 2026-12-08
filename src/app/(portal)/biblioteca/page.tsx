import Link from "next/link";
import SecondaryScreenShell from "@/components/layout/SecondaryScreenShell";
import NavIcon from "@/components/layout/NavIcon";
import {
  ActivityIcon,
  FileTextIcon,
  ClipboardCheckIcon,
  BooksStackIcon,
  ToolboxIcon,
  ShieldCheckIcon,
} from "./BibliotecaIcons";

/**
 * Nueva arquitectura de la pantalla principal de Biblioteca (sustituye
 * a "Crear y gestionar" + "Catálogo ORION"): 3 bloques fijos -
 * Recursos ORION (protagonista, ancho completo) / Mi espacio de
 * trabajo (cuadrícula 2x2) / Mis documentos (ancho completo, todavía
 * sin ruta propia - ver el bloque C más abajo). "Mis fichas" y
 * "Recursos guardados" se retiran de ESTA pantalla (decisión
 * explícita) - sus carpetas/rutas/datos siguen existiendo intactos,
 * simplemente ya no se enlazan desde aquí.
 */
const WORKSPACE_ITEMS = [
  {
    href: "/biblioteca/mis-sesiones",
    label: "Mis sesiones",
    description: "Rutinas reutilizables para tus sesiones",
    Icon: BooksStackIcon,
  },
  {
    href: "/biblioteca/mis-ejercicios",
    label: "Mis ejercicios",
    description: "Ejercicios diseñados y guardados",
    Icon: ActivityIcon,
  },
  {
    href: "/biblioteca/mis-evaluaciones",
    label: "Mis evaluaciones",
    description: "Protocolos y evaluaciones",
    Icon: ClipboardCheckIcon,
  },
  {
    href: "/biblioteca/mis-materiales",
    label: "Mis materiales",
    description: "Inventario físico real de tu consulta",
    Icon: ToolboxIcon,
  },
];

export default function BibliotecaPage() {
  return (
    <SecondaryScreenShell
      backHref="/inicio"
      backSlot={
        // items-start (no items-center): el icono ya no se centra contra
        // el bloque entero titulo+subtitulo. mt-1 en el icono lo alinea
        // con el centro vertical real de "Biblioteca" (text-3xl, altura
        // de linea 36px; icono 28px -> (36-28)/2 = 4px de margen superior
        // para quedar centrado solo respecto al titulo, sin que el
        // subtitulo condicione nada).
        <div className="flex items-start gap-3">
          <NavIcon href="/biblioteca" className="mt-1 h-7 w-7 text-orion-navy-700" />
          <div>
            <h1 className="text-3xl font-bold text-orion-navy-900">Biblioteca</h1>
            <p className="text-sm text-orion-navy-500">Organiza tus recursos de entrenamiento visual</p>
          </div>
        </div>
      }
    >
      <div className="mx-auto max-w-5xl space-y-4">
        {/* A. Recursos ORION - primer elemento, protagonista (icono
        mayor 14x14, acento pistacho, unico bloque con ese acento en
        toda la pantalla). Enlaza tal cual a la ruta ya existente - el
        propio catalogo interno NO se toca en esta tarea (ver informe:
        hoy solo cubre fichas/sesiones/material fisico oficiales, no
        Play/React/Frame/Tools todavia). */}
        <Link
          href="/biblioteca/recursos-orion"
          className="flex items-start gap-4 rounded-xl border border-orion-navy-100 bg-white p-5 shadow-sm transition hover:border-orion-pistachio-600 hover:shadow-md active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orion-navy-400 focus-visible:ring-offset-2"
        >
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg bg-orion-pistachio-200">
            <ShieldCheckIcon className="h-7 w-7 text-orion-pistachio-700" />
          </div>
          <div className="min-w-0">
            <h3 className="text-lg font-semibold text-orion-navy-900">Recursos ORION</h3>
            <p className="mt-0.5 text-sm text-orion-navy-500">Catálogo oficial de contenido de ORION</p>
          </div>
        </Link>

        {/* B. Mi espacio de trabajo - cuadrícula 2x2, 4 tarjetas de
        igual tamaño/importancia, mismas rutas/iconos/descripciones de
        siempre (Mis fichas ya no aparece aquí). */}
        <section>
          <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide text-orion-navy-500">
            Mi espacio de trabajo
          </h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {WORKSPACE_ITEMS.map(({ href, label, description, Icon }) => (
              <Link
                key={href}
                href={href}
                className="flex items-start gap-4 rounded-xl border border-orion-navy-100 bg-white p-4 shadow-sm transition hover:border-orion-navy-400 hover:shadow-md active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orion-navy-400 focus-visible:ring-offset-2"
              >
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-orion-navy-100">
                  <Icon className="h-6 w-6 text-orion-navy-700" />
                </div>
                <div className="min-w-0">
                  <h3 className="font-semibold text-orion-navy-900">{label}</h3>
                  <p className="mt-0.5 text-sm text-orion-navy-500">{description}</p>
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* C. Mis documentos - sin ruta propia todavia (confirmado por
        busqueda explicita en todo el proyecto: no existe ninguna ruta
        ni funcionalidad de "mis-documentos"). Por eso NO es un <Link>:
        tarjeta no interactiva, sin cursor-pointer ni hover, con una
        etiqueta "Proximamente" visible - evita simular una navegacion
        que no existe todavia. Mismo icono que usaba "Mis fichas"
        (FileTextIcon, libre tras retirar esa tarjeta de aqui - el
        propio archivo de Mis fichas sigue intacto y sigue usando su
        propio icono igual que siempre). */}
        <div className="flex items-start gap-4 rounded-xl border border-orion-navy-100 bg-white p-5 shadow-sm opacity-80">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-orion-navy-100">
            <FileTextIcon className="h-6 w-6 text-orion-navy-700" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-semibold text-orion-navy-900">Mis documentos</h3>
              <span className="rounded-full bg-orion-navy-100 px-2 py-0.5 text-xs font-medium text-orion-navy-500">
                Próximamente
              </span>
            </div>
            <p className="mt-0.5 text-sm text-orion-navy-500">Guías, documentos y materiales de consulta</p>
          </div>
        </div>
      </div>
    </SecondaryScreenShell>
  );
}
