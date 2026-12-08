"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { NAV_ITEMS } from "@/lib/nav";
import NavIcon from "./NavIcon";
import { ModuleIcon } from "@/app/(portal)/visual-lab/moduleMeta";

const PERFILES_SUBMENU = [
  { label: "PRISMA", href: "/perfiles/prisma" },
  { label: "KERATOS", href: "/perfiles/keratos" },
  { label: "AVANZA", href: "/perfiles/avanza" },
];

/**
 * Rutas reales de los 4 modulos (comprobadas contra el arbol de rutas:
 * play/react/tools tienen su propio segmento literal -> page.tsx propio;
 * frame NO tiene carpeta literal, cae al comodin [modality]/page.tsx con
 * modality="frame" - las 4 son rutas que ya existen hoy, ninguna nueva).
 * Icono + color de cada una reutilizados tal cual de moduleMeta.tsx
 * (ModuleIcon + los mismos tonos que ya usa MODULE_CARD_THEME/el hero de
 * Play en visual-lab/page.tsx) - sky para play/react (mismo tono que el
 * hero de Play, ya probado sobre este mismo fondo navy-950), navy-400
 * para frame (un paso mas claro que el navy-500 de MODULE_CARD_THEME,
 * para que no se pierda contra el fondo oscuro) y el verde propio de
 * ORION Tools (orion-accent), sin tocar ninguno de los 3.
 */
const VISUAL_LAB_SUBMENU = [
  { id: "play", label: "PLAY", href: "/visual-lab/play", iconColor: "text-orion-sky" },
  { id: "react", label: "REACT", href: "/visual-lab/react", iconColor: "text-orion-sky" },
  { id: "frame", label: "FRAME", href: "/visual-lab/frame", iconColor: "text-orion-navy-400" },
  { id: "tools", label: "TOOLS", href: "/visual-lab/tools", iconColor: "text-orion-accent" },
];

/** Activo si es exactamente esa ruta o cualquier cosa debajo de ella
 * (p.ej. /visual-lab/tools/optotipos sigue siendo "Tools" seleccionado) -
 * mismo criterio que ya usa el item de nivel superior mas abajo. */
function isSubmenuItemActive(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}

const EXPANDED_WIDTH = "15rem";
const COLLAPSED_WIDTH = "4.5rem";

/**
 * Menu lateral universal (desktop). El submenu de Perfiles
 * (PRISMA/KERATOS/AVANZA) reproduce el flujo original de ORION
 * (FLUJO ORION.pdf) — el resto de secciones no tienen submenu
 * definido todavia en ese flujo.
 *
 * El ancho se fija por estilo inline (no solo por clase de Tailwind)
 * para garantizar que el colapso se aplique siempre, y el contenedor
 * hermano (contenido principal) se reajusta automaticamente porque
 * este aside es un item flex sin flex-grow.
 */
export default function Sidebar() {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [perfilesOpen, setPerfilesOpen] = useState(pathname.startsWith("/perfiles"));
  const [visualLabOpen, setVisualLabOpen] = useState(pathname.startsWith("/visual-lab"));

  return (
    <aside
      style={{ width: collapsed ? COLLAPSED_WIDTH : EXPANDED_WIDTH }}
      className="hidden shrink-0 grow-0 flex-col overflow-hidden border-r border-orion-navy-100 bg-orion-navy-950 text-white transition-[width] duration-200 md:flex"
    >
      <div
        className={`flex items-center border-b border-white/10 py-5 ${
          collapsed ? "justify-center px-3" : "px-4"
        }`}
      >
        <Link href="/inicio" aria-label="Ir a Inicio" className="inline-flex shrink-0 items-center">
          {collapsed ? (
            <Image
              src="/brand/sidebar-icon.png"
              alt="ORION Visual Lab"
              width={134}
              height={100}
              className="h-8 w-auto shrink-0"
              priority
            />
          ) : (
            <Image
              src="/brand/sidebar-logo-full.png"
              alt="ORION Visual Lab"
              width={343}
              height={100}
              className="h-10 w-auto shrink-0"
              priority
            />
          )}
        </Link>
      </div>

      <nav className="flex-1 space-y-1 px-3 py-4">
        {NAV_ITEMS.map((item) => {
          const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
          const isPerfiles = item.href === "/perfiles";
          const isVisualLab = item.href === "/visual-lab";
          const hasSubmenu = isPerfiles || isVisualLab;
          const submenuOpen = isPerfiles ? perfilesOpen : visualLabOpen;
          const toggleSubmenu = isPerfiles ? setPerfilesOpen : setVisualLabOpen;
          const inactiveTone =
            item.href === "/configuracion" ? "text-orion-navy-300" : "text-orion-navy-200";

          return (
            <div key={item.href}>
              <div className="flex items-center">
                <Link
                  href={item.href}
                  className={`group/tip relative flex flex-1 items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition ${
                    collapsed ? "justify-center" : ""
                  } ${
                    active
                      ? "bg-orion-navy-600 text-white"
                      : `${inactiveTone} hover:bg-white/5 hover:text-white`
                  }`}
                >
                  <NavIcon
                    href={item.href}
                    className={`h-4 w-4 shrink-0 ${!active && item.href === "/chat" ? "text-orion-pistachio-400" : ""}`}
                  />
                  {!collapsed && (
                    <span className="truncate whitespace-nowrap">{item.label.toUpperCase()}</span>
                  )}
                  {collapsed && (
                    <span className="pointer-events-none absolute left-full ml-2 whitespace-nowrap rounded-md bg-orion-navy-900 px-2 py-1 text-xs font-medium text-white opacity-0 shadow-lg transition-opacity group-hover/tip:opacity-100 z-20">
                      {item.label}
                    </span>
                  )}
                </Link>
                {hasSubmenu && !collapsed && (
                  <button
                    type="button"
                    onClick={() => toggleSubmenu((v) => !v)}
                    aria-label={`Desplegar submenú de ${item.label}`}
                    className="px-2 py-2 text-orion-navy-300 hover:text-white"
                  >
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={1.8}
                      className={`h-3.5 w-3.5 transition-transform ${submenuOpen ? "rotate-90" : ""}`}
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" d="M9 6l6 6-6 6" />
                    </svg>
                  </button>
                )}
              </div>

              {isVisualLab && visualLabOpen && !collapsed && (
                <div className="ml-6 mt-1 space-y-0.5 border-l border-white/10 pl-3">
                  {VISUAL_LAB_SUBMENU.map((sub) => {
                    const subActive = isSubmenuItemActive(pathname, sub.href);
                    return (
                      <Link
                        key={sub.href}
                        href={sub.href}
                        className={`flex items-center gap-2 rounded-md px-2 py-1.5 text-xs font-medium ${
                          subActive ? "bg-orion-navy-600 text-white" : "text-orion-navy-300 hover:text-white"
                        }`}
                      >
                        <ModuleIcon moduleId={sub.id} className={`h-3.5 w-3.5 shrink-0 ${sub.iconColor}`} />
                        {sub.label}
                      </Link>
                    );
                  })}
                </div>
              )}

              {isPerfiles && perfilesOpen && !collapsed && (
                <div className="ml-6 mt-1 space-y-0.5 border-l border-white/10 pl-3">
                  {PERFILES_SUBMENU.map((sub) => {
                    const subActive = pathname === sub.href;
                    return (
                      <Link
                        key={sub.href}
                        href={sub.href}
                        className={`block rounded-md px-2 py-1.5 text-xs font-medium ${
                          subActive ? "text-white" : "text-orion-navy-300 hover:text-white"
                        }`}
                      >
                        {sub.label}
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}

        <button
          type="button"
          onClick={() => setCollapsed((prev) => !prev)}
          aria-label={collapsed ? "Desplegar menú" : "Recoger menú"}
          aria-pressed={collapsed}
          className="mx-auto mt-4 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white text-sm leading-none font-semibold text-orion-navy-700 shadow transition hover:bg-orion-navy-100"
        >
          {collapsed ? ">" : "<"}
        </button>
      </nav>
    </aside>
  );
}
